import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  ChevronRight,
  Globe,
  Loader2,
  LocateFixed,
  MapPin,
  Phone,
  QrCode,
  Search,
  Share2,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import type { AppSettings, GiftThemeId } from '../../types/app';
import { resolveBoxPalette } from '../../shared/giftThemes';
import { OTHER_CITY_VALUE, US_STATES, type UsStateOption } from '../../shared/usLocations';
import { LocationDropdown } from './LocationDropdown';
import { TermsModal } from './TermsModal';
import { getPublicLandingUrl, playDopamineChime } from './shareQrCard';
import { AmbassadorAvatar } from '../shared/AmbassadorAvatar';

export interface ActiveReferralInfo {
  code: string;
  name: string;
  avatarUrl?: string | null;
}

export interface AddressCoords {
  lat: number;
  lng: number;
}

interface StructuredGeoAddress {
  street: string;
  city: string;
  stateCode: string;
  zip: string;
}

interface GeoAddressSuggestion {
  id: string;
  primaryText: string;
  secondaryText: string;
  structured: StructuredGeoAddress;
  coords: AddressCoords;
}

interface PhotonFeature {
  geometry?: {
    coordinates?: [number, number];
  };
  properties?: {
    osm_id?: number | string;
    housenumber?: string;
    street?: string;
    name?: string;
    city?: string;
    locality?: string;
    district?: string;
    state?: string;
    postcode?: string;
    countrycode?: string;
  };
}

interface NominatimAddress {
  house_number?: string;
  road?: string;
  pedestrian?: string;
  residential?: string;
  city?: string;
  town?: string;
  village?: string;
  hamlet?: string;
  suburb?: string;
  municipality?: string;
  state?: string;
  'ISO3166-2-lvl4'?: string;
  postcode?: string;
}

interface NominatimResult {
  place_id?: number | string;
  display_name?: string;
  lat?: string;
  lon?: string;
  address?: NominatimAddress;
}

const US_STATE_LOOKUP = (() => {
  const map = new Map<string, string>();
  for (const st of US_STATES) {
    map.set(st.code.toLowerCase(), st.code);
    map.set(st.name.toLowerCase(), st.code);
  }
  map.set('washington, d.c.', 'DC');
  map.set('washington d.c.', 'DC');
  map.set('washington dc', 'DC');
  return map;
})();

const CITY_NAME_ALIASES: Record<string, string> = {
  'new york': 'New York City',
  'nyc': 'New York City',
  'washington': 'Washington, D.C.',
  'washington dc': 'Washington, D.C.',
  'washington d.c.': 'Washington, D.C.',
  'st petersburg': 'St. Petersburg',
  'saint petersburg': 'St. Petersburg',
  'st louis': 'St. Louis',
  'saint louis': 'St. Louis',
  'st paul': 'Saint Paul',
  'st. paul': 'Saint Paul',
};

function resolveUsStateCode(raw?: string | null, isoCode?: string | null): string {
  if (isoCode) {
    const isoMatch = /^us-([a-z]{2})$/i.exec(isoCode.trim());
    if (isoMatch) {
      const code = isoMatch[1].toUpperCase();
      if (US_STATE_LOOKUP.has(code.toLowerCase())) return code;
    }
  }
  if (!raw) return '';
  return US_STATE_LOOKUP.get(raw.trim().toLowerCase()) || '';
}

function matchCityToState(
  stateObj: UsStateOption | null,
  rawCity: string
): { selectedCity: string; customCity: string } {
  const cleaned = rawCity.trim();
  if (!cleaned) return { selectedCity: '', customCity: '' };
  if (!stateObj) return { selectedCity: OTHER_CITY_VALUE, customCity: cleaned };

  const lower = cleaned.toLowerCase();
  const aliased = CITY_NAME_ALIASES[lower];
  const matched = stateObj.cities.find(
    (c) => c.toLowerCase() === lower || (aliased && c.toLowerCase() === aliased.toLowerCase())
  );
  if (matched) {
    return { selectedCity: matched, customCity: '' };
  }
  return { selectedCity: OTHER_CITY_VALUE, customCity: cleaned };
}

function parsePhotonFeature(feature: PhotonFeature, index: number): GeoAddressSuggestion | null {
  const coordsArr = feature.geometry?.coordinates;
  const props = feature.properties;
  if (!coordsArr || coordsArr.length < 2 || !props) return null;

  const lng = Number(coordsArr[0]);
  const lat = Number(coordsArr[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (props.countrycode && props.countrycode.toUpperCase() !== 'US') return null;

  const streetParts = [props.housenumber, props.street].filter(Boolean).join(' ').trim();
  const street = streetParts || (props.name && props.name !== props.city ? props.name : '') || '';
  const city = props.city || props.locality || props.district || '';
  const stateCode = resolveUsStateCode(props.state);
  const zip = (props.postcode || '').trim();

  if (!street && !city && !stateCode) return null;

  const primaryText = street || city || stateCode;
  const secondaryText = [city, [stateCode, zip].filter(Boolean).join(' ')].filter(Boolean).join(', ') || 'USA';

  return {
    id: `photon-${props.osm_id ?? index}-${lat.toFixed(5)}-${lng.toFixed(5)}`,
    primaryText,
    secondaryText,
    structured: { street, city, stateCode, zip },
    coords: { lat, lng },
  };
}

function parseNominatimResult(item: NominatimResult, index: number): GeoAddressSuggestion | null {
  const lat = Number(item.lat);
  const lng = Number(item.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const addr = item.address || {};
  const road = addr.road || addr.pedestrian || addr.residential || '';
  const street = [addr.house_number, road].filter(Boolean).join(' ').trim();
  const city =
    addr.city ||
    addr.town ||
    addr.village ||
    addr.hamlet ||
    addr.municipality ||
    addr.suburb ||
    '';
  const stateCode = resolveUsStateCode(addr.state, addr['ISO3166-2-lvl4']);
  const zip = (addr.postcode || '').trim();

  if (!street && !city && !stateCode) return null;

  const primaryText = street || city || (item.display_name || '').trim();
  const secondaryText = [city, [stateCode, zip].filter(Boolean).join(' ')].filter(Boolean).join(', ') || 'USA';

  return {
    id: `nom-${item.place_id ?? index}-${lat.toFixed(5)}-${lng.toFixed(5)}`,
    primaryText,
    secondaryText,
    structured: { street, city, stateCode, zip },
    coords: { lat, lng },
  };
}

function dedupeGeoSuggestions(items: GeoAddressSuggestion[]): GeoAddressSuggestion[] {
  const seen = new Set<string>();
  const result: GeoAddressSuggestion[] = [];
  for (const item of items) {
    const key = `${item.primaryText}|${item.secondaryText}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result.slice(0, 5);
}

async function searchUsAddresses(query: string, signal: AbortSignal): Promise<GeoAddressSuggestion[]> {
  const encoded = encodeURIComponent(query);

  try {
    const photonUrl = `https://photon.komoot.io/api/?q=${encoded}&limit=5&lang=en&bbox=-125.0,24.0,-66.5,49.5`;
    const res = await fetch(photonUrl, {
      signal,
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = (await res.json()) as { features?: PhotonFeature[] };
      const parsed = (data.features || [])
        .map((feat, idx) => parsePhotonFeature(feat, idx))
        .filter((s): s is GeoAddressSuggestion => Boolean(s));
      const deduped = dedupeGeoSuggestions(parsed);
      if (deduped.length > 0) return deduped;
    }
  } catch (err) {
    if ((err as DOMException)?.name === 'AbortError') throw err;
  }

  if (signal.aborted) return [];

  try {
    const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&countrycodes=us&limit=5&q=${encoded}`;
    const res = await fetch(nomUrl, {
      signal,
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = (await res.json()) as NominatimResult[];
      const parsed = (Array.isArray(data) ? data : [])
        .map((item, idx) => parseNominatimResult(item, idx))
        .filter((s): s is GeoAddressSuggestion => Boolean(s));
      return dedupeGeoSuggestions(parsed);
    }
  } catch (err) {
    if ((err as DOMException)?.name === 'AbortError') throw err;
  }

  return [];
}

async function reverseGeocodeUs(
  lat: number,
  lng: number,
  signal?: AbortSignal
): Promise<StructuredGeoAddress | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&lat=${lat}&lon=${lng}`,
      { signal, headers: { Accept: 'application/json' } }
    );
    if (res.ok) {
      const data = (await res.json()) as NominatimResult;
      const parsed = parseNominatimResult(data, 0);
      if (parsed) return parsed.structured;
    }
  } catch {
    // Fallback to Photon reverse
  }

  try {
    const res = await fetch(
      `https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&lang=en`,
      { signal, headers: { Accept: 'application/json' } }
    );
    if (res.ok) {
      const data = (await res.json()) as { features?: PhotonFeature[] };
      const first = data.features?.[0];
      if (first) {
        const parsed = parsePhotonFeature(first, 0);
        if (parsed) return parsed.structured;
      }
    }
  } catch {
    // Return null if both fail
  }

  return null;
}

interface LeadFormCardProps {
  settings: AppSettings;
  referralPartner?: ActiveReferralInfo | null;
  referralCode?: string | null;
  onSubmit: (data: {
    name: string;
    phone: string;
    address: string;
    addressCoords?: AddressCoords | null;
    acceptedTerms: boolean;
  }) => Promise<void>;
}

function StylizedHeroGift3D({
  giftTheme,
  customBoxColor,
  compact = false,
}: {
  giftTheme?: GiftThemeId;
  customBoxColor?: string;
  compact?: boolean;
}) {
  const prefersReduced = useReducedMotion();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [supportsFineHover, setSupportsFineHover] = useState(false);
  const palette = resolveBoxPalette(giftTheme, customBoxColor, 0);

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      setSupportsFineHover(window.matchMedia('(hover: hover) and (pointer: fine)').matches);
    }
  }, []);

  return (
    <motion.div
      className={`relative flex items-center justify-center perspective-1000 select-none shrink-0 ${
        compact ? 'h-16 w-16' : 'mx-auto mb-5 h-32 w-32'
      }`}
      onMouseMove={
        supportsFineHover && !prefersReduced
          ? (e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const px = (e.clientX - rect.left) / rect.width;
              const py = (e.clientY - rect.top) / rect.height;
              setTilt({ rx: (0.5 - py) * 20, ry: (px - 0.5) * 24 });
            }
          : undefined
      }
      onMouseLeave={supportsFineHover ? () => setTilt({ rx: 0, ry: 0 }) : undefined}
      initial={{ scale: 0.88, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 20 }}
    >
      {/* Glowing radial aura matching the active theme */}
      <motion.div
        className="absolute inset-0.5 rounded-full blur-xl will-change-transform"
        style={{ background: palette.glow }}
        animate={prefersReduced ? { opacity: 0.7 } : { scale: [0.95, 1.15, 0.95], opacity: [0.55, 0.9, 0.55] }}
        transition={prefersReduced ? undefined : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Floating 3D gift box */}
      <motion.div
        animate={prefersReduced ? undefined : { y: [0, compact ? -4 : -7, 0], rotateZ: [-1.2, 1.2, -1.2] }}
        transition={prefersReduced ? undefined : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: 'transform 140ms ease-out',
        }}
        className={`relative flex items-center justify-center will-change-transform ${compact ? 'h-14 w-14' : 'h-28 w-28'}`}
      >
        <svg viewBox="0 0 130 130" className="w-full h-full drop-shadow-[0_14px_18px_rgba(34,21,14,0.38)]" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="heroGoldRibbon" x1="0" y1="0" x2="130" y2="130" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={palette.ribbonStart} />
              <stop offset="50%" stopColor={palette.ribbonMid} />
              <stop offset="100%" stopColor={palette.ribbonEnd} />
            </linearGradient>
          </defs>

          {/* Pedestal ground shadow */}
          <ellipse cx="65" cy="116" rx="40" ry="7" fill="rgba(34,21,14,0.28)" />

          {/* Left Front 3D Face */}
          <polygon
            points="23,58 65,78 65,114 23,94"
            fill={palette.front}
            stroke="#F4CA73"
            strokeOpacity="0.45"
            strokeWidth="0.9"
          />
          {/* Right Shaded 3D Face */}
          <polygon
            points="65,78 107,58 107,94 65,114"
            fill={palette.side}
            stroke="#F4CA73"
            strokeOpacity="0.35"
            strokeWidth="0.9"
          />

          {/* Vertical Gold Ribbons on Box Sides */}
          <polygon points="40,66 48,70 48,106 40,102" fill="url(#heroGoldRibbon)" />
          <polygon points="82,70 90,66 90,102 82,106" fill="url(#heroGoldRibbon)" opacity="0.9" />

          {/* Lid Left Rim */}
          <polygon points="19,48 65,70 65,80 19,58" fill={palette.lid} />
          {/* Lid Right Rim */}
          <polygon points="65,70 111,48 111,58 65,80" fill={palette.front} />
          {/* Lid Top Diamond */}
          <polygon
            points="65,26 111,48 65,70 19,48"
            fill={palette.lid}
            stroke="#FDE68A"
            strokeOpacity="0.6"
            strokeWidth="1"
          />

          {/* Cross Gold Ribbons Across Lid */}
          <polygon points="39,38 47,34 93,56 85,60" fill="url(#heroGoldRibbon)" />
          <polygon points="83,34 91,38 45,60 37,56" fill="url(#heroGoldRibbon)" />

          {/* Lid Rim Ribbon Extensions */}
          <polygon points="38,57 46,61 46,71 38,67" fill="url(#heroGoldRibbon)" />
          <polygon points="84,61 92,57 92,67 84,71" fill="url(#heroGoldRibbon)" />

          {/* 3D Sculpted Gold Bow Loops */}
          <path
            d="M65 48 C48 28, 34 36, 46 47 C52 52, 60 50, 65 48 Z"
            fill="url(#heroGoldRibbon)"
            stroke="#78350F"
            strokeWidth="0.9"
          />
          <path
            d="M65 48 C82 28, 96 36, 84 47 C78 52, 70 50, 65 48 Z"
            fill="url(#heroGoldRibbon)"
            stroke="#78350F"
            strokeWidth="0.9"
          />
          <circle cx="65" cy="48" r="5.5" fill="#FEF08A" stroke="#92400E" strokeWidth="1.2" />

          {/* Specular Sparkle Accents */}
          <circle cx="28" cy="30" r="2.2" fill="#FDE68A" />
          <circle cx="102" cy="32" r="2.5" fill="#FDE68A" />
          <circle cx="65" cy="16" r="1.8" fill="#FEF08A" />
        </svg>
      </motion.div>
    </motion.div>
  );
}

export const LeadFormCard: React.FC<LeadFormCardProps> = ({
  settings,
  referralPartner = null,
  referralCode = null,
  onSubmit,
}) => {
  const prefersReduced = Boolean(useReducedMotion());
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedStateCode, setSelectedStateCode] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [customCity, setCustomCity] = useState('');
  const [address, setAddress] = useState('');
  const [addressCoords, setAddressCoords] = useState<AddressCoords | null>(null);
  const [geoSearchQuery, setGeoSearchQuery] = useState('');
  const [geoSuggestions, setGeoSuggestions] = useState<GeoAddressSuggestion[]>([]);
  const [geoSearching, setGeoSearching] = useState(false);
  const [geoDropdownOpen, setGeoDropdownOpen] = useState(false);
  const [geoSearchAttempted, setGeoSearchAttempted] = useState(false);
  const [geoActiveIndex, setGeoActiveIndex] = useState(-1);
  const [isLocating, setIsLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [touched, setTouched] = useState({
    name: false,
    phone: false,
    state: false,
    city: false,
    customCity: false,
  });
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const shareTimerRef = useRef<number | null>(null);
  const geoContainerRef = useRef<HTMLDivElement | null>(null);
  const skipNextGeoSearchRef = useRef(false);

  useEffect(() => {
    return () => {
      if (shareTimerRef.current !== null) {
        window.clearTimeout(shareTimerRef.current);
      }
    };
  }, []);

  // Close smart address autocomplete dropdown on outside click
  useEffect(() => {
    if (!geoDropdownOpen) return;
    const handleOutside = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (target && geoContainerRef.current?.contains(target)) return;
      setGeoDropdownOpen(false);
    };
    document.addEventListener('pointerdown', handleOutside, true);
    return () => {
      document.removeEventListener('pointerdown', handleOutside, true);
    };
  }, [geoDropdownOpen]);

  // Debounced live US address autocomplete (350ms + AbortController)
  useEffect(() => {
    if (skipNextGeoSearchRef.current) {
      skipNextGeoSearchRef.current = false;
      return;
    }

    const trimmed = geoSearchQuery.trim();
    if (trimmed.length < 3) {
      setGeoSuggestions([]);
      setGeoSearching(false);
      setGeoSearchAttempted(false);
      setGeoActiveIndex(-1);
      return;
    }

    const controller = new AbortController();
    setGeoSearching(true);
    setGeoDropdownOpen(true);

    const timer = window.setTimeout(async () => {
      try {
        const results = await searchUsAddresses(trimmed, controller.signal);
        if (!controller.signal.aborted) {
          setGeoSuggestions(results);
          setGeoSearchAttempted(true);
          setGeoActiveIndex(results.length > 0 ? 0 : -1);
          setGeoSearching(false);
        }
      } catch (err) {
        if ((err as DOMException)?.name !== 'AbortError' && !controller.signal.aborted) {
          setGeoSuggestions([]);
          setGeoSearchAttempted(true);
          setGeoSearching(false);
        }
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [geoSearchQuery]);

  const selectedState = useMemo(
    () => US_STATES.find((s) => s.code === selectedStateCode) || null,
    [selectedStateCode]
  );

  const stateItems = useMemo(
    () =>
      US_STATES.map((s) => ({
        value: s.code,
        label: s.name,
        badge: s.code,
      })),
    []
  );

  const cityItems = useMemo(() => {
    if (!selectedState) return [];
    return [
      ...selectedState.cities.map((c) => ({
        value: c,
        label: c,
      })),
      {
        value: OTHER_CITY_VALUE,
        label: 'Otra ciudad en este estado...',
      },
    ];
  }, [selectedState]);

  const isOtherCity = selectedCity === OTHER_CITY_VALUE;
  const resolvedCity = isOtherCity ? customCity.trim() : selectedCity.trim();

  const nameValid = name.trim().length >= 3;
  const phoneDigits = phone.replace(/\D/g, '');
  const phoneValid = phoneDigits.length >= 8 && phoneDigits.length <= 15;
  const stateValid = Boolean(selectedState);
  const cityValid = resolvedCity.length >= 2;

  const showNameError = touched.name && !nameValid;
  const showPhoneError = touched.phone && !phoneValid;
  const showStateError = touched.state && !stateValid;
  const showCityError = (touched.city || (isOtherCity && touched.customCity)) && !cityValid;

  const activeQrCode = (referralPartner?.code || referralCode || '').trim().toUpperCase();
  const hasQrChannel = Boolean(referralPartner || activeQrCode);

  const rawHostTitle = settings.hostTitle?.trim() || 'QR Caliente';
  const cleanHostTitle =
    rawHostTitle.toLowerCase().includes('ciprian') || rawHostTitle.toLowerCase().includes('cyprianos')
      ? 'QR Caliente'
      : rawHostTitle;

  const applyStructuredAddress = (structured: StructuredGeoAddress, coords: AddressCoords) => {
    const stateObj = US_STATES.find((s) => s.code === structured.stateCode) || null;
    if (stateObj) {
      setSelectedStateCode(stateObj.code);
      if (structured.city) {
        const matchedCity = matchCityToState(stateObj, structured.city);
        setSelectedCity(matchedCity.selectedCity);
        setCustomCity(matchedCity.customCity);
      } else {
        setSelectedCity('');
        setCustomCity('');
      }
    } else if (structured.city) {
      setSelectedCity(OTHER_CITY_VALUE);
      setCustomCity(structured.city);
    }

    const streetLine = [structured.street, structured.zip].filter(Boolean).join(' ').trim();
    if (streetLine) {
      setAddress(streetLine);
    }

    setAddressCoords(coords);
    setGeoMessage(null);
    setTouched((prev) => ({
      ...prev,
      state: Boolean(stateObj) || prev.state,
      city: Boolean(structured.city) || prev.city,
      customCity: Boolean(structured.city) || prev.customCity,
    }));
  };

  const handleSelectGeoSuggestion = (suggestion: GeoAddressSuggestion) => {
    applyStructuredAddress(suggestion.structured, suggestion.coords);
    skipNextGeoSearchRef.current = true;
    const summaryLabel = suggestion.structured.street
      ? `${suggestion.primaryText}, ${suggestion.secondaryText}`
      : suggestion.secondaryText;
    setGeoSearchQuery(summaryLabel);
    setGeoDropdownOpen(false);
    setGeoSuggestions([]);
    setGeoSearchAttempted(false);
    setGeoActiveIndex(-1);
  };

  const handleGeoInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!geoDropdownOpen || geoSuggestions.length === 0) {
      if (e.key === 'Escape') {
        setGeoDropdownOpen(false);
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setGeoActiveIndex((prev) => (prev + 1) % geoSuggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setGeoActiveIndex((prev) => (prev <= 0 ? geoSuggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter') {
      const picked = geoSuggestions[geoActiveIndex >= 0 ? geoActiveIndex : 0];
      if (picked) {
        e.preventDefault();
        handleSelectGeoSuggestion(picked);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setGeoDropdownOpen(false);
    }
  };

  const handleUseMyLocation = () => {
    if (isLocating) return;
    setGeoMessage(null);
    setGeoDropdownOpen(false);

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoMessage(
        'Tu navegador no permite detectar la ubicación automáticamente. Selecciona tu estado y ciudad abajo.'
      );
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        const coords: AddressCoords = { lat, lng };
        setAddressCoords(coords);

        try {
          const structured = await reverseGeocodeUs(lat, lng);
          if (structured && (structured.stateCode || structured.city || structured.street)) {
            applyStructuredAddress(structured, coords);
            const displayLine = [
              structured.street,
              structured.city,
              [structured.stateCode, structured.zip].filter(Boolean).join(' '),
            ]
              .filter(Boolean)
              .join(', ');
            if (displayLine) {
              skipNextGeoSearchRef.current = true;
              setGeoSearchQuery(displayLine);
            }
            if (!structured.stateCode) {
              setGeoMessage(
                'Coordenadas GPS capturadas. Confirma tu estado y ciudad de residencia abajo.'
              );
            }
          } else {
            setGeoMessage(
              'Coordenadas GPS capturadas. Confirma tu estado y ciudad de residencia abajo.'
            );
          }
        } catch {
          setGeoMessage(
            'Coordenadas GPS capturadas. Confirma tu estado y ciudad de residencia abajo.'
          );
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        setIsLocating(false);
        if (err.code === 1) {
          setGeoMessage(
            'Permiso de ubicación denegado. Puedes escribir tu dirección o elegir tu estado y ciudad manualmente.'
          );
        } else if (err.code === 2) {
          setGeoMessage(
            'No pudimos detectar tu ubicación en este momento. Escribe tu dirección o elige estado y ciudad.'
          );
        } else if (err.code === 3) {
          setGeoMessage(
            'La detección de ubicación tardó demasiado. Escribe tu dirección o selecciona estado y ciudad.'
          );
        } else {
          setGeoMessage('No se pudo obtener tu ubicación. Selecciona tu estado y ciudad manualmente.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  };

  const handleStateChange = (nextCode: string) => {
    setSelectedStateCode(nextCode);
    setSelectedCity('');
    setCustomCity('');
    setAddressCoords(null);
    setTouched((prev) => ({ ...prev, state: true, city: false, customCity: false }));
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({
      name: true,
      phone: true,
      state: true,
      city: true,
      customCity: true,
    });
    setSubmitError(null);

    if (!nameValid || !phoneValid || !stateValid || !cityValid || !accepted) {
      return;
    }

    const locationLabel = selectedState ? `${resolvedCity}, ${selectedState.name}` : resolvedCity;
    const composedAddress = address.trim() ? `${address.trim()} · ${locationLabel}` : locationLabel;

    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        phone: phone.trim(),
        address: composedAddress,
        addressCoords,
        acceptedTerms: accepted,
      });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Ocurrió un problema al registrar tus datos.');
      setSubmitting(false);
    }
  };

  const showShareToast = (message: string) => {
    setShareFeedback(message);
    playDopamineChime(2, prefersReduced);
    if (shareTimerRef.current !== null) {
      window.clearTimeout(shareTimerRef.current);
    }
    shareTimerRef.current = window.setTimeout(() => {
      setShareFeedback(null);
    }, 3000);
  };

  const handleShareInvite = async () => {
    const shareUrl = getPublicLandingUrl(referralPartner?.code || referralCode);
    const text =
      'Regístrate para participar con probabilidad de ganar uno de los obsequios Royal Prestige (no es un premio asegurado) y comparte este acceso para participar por hasta $2,000 USD con QR Caliente.';
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'QR Caliente · Experiencia Royal Prestige',
          text,
          url: shareUrl,
        });
        showShareToast('¡Invitación VIP compartida!');
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
        // Fallback to clipboard below
      }
    }
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const input = document.createElement('textarea');
        input.value = shareUrl;
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      showShareToast('¡Enlace VIP copiado!');
    } catch {
      setShareFeedback(null);
    }
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20, scale: 0.97 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-[500px] mx-auto"
      >
        {/* Outer subtle champagne glow */}
        <div className="pointer-events-none -inset-1 absolute rounded-[36px] bg-gradient-to-br from-[#E5AE4E]/35 via-[#B84A27]/15 to-[#4B644A]/25 blur-xl opacity-75" />

        <div className="relative rounded-[26px] sm:rounded-[32px] bg-[#FFFDF9]/74 backdrop-blur-xl border border-[#DFC9AB]/80 autumn-card-shadow px-4 py-5 sm:px-9 sm:py-9">
          {/* Clipped decorative border & top foil stripe so dropdowns inside can overflow freely */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[26px] sm:rounded-[32px]">
            <div className="absolute inset-2 sm:inset-2.5 rounded-[20px] sm:rounded-[24px] border border-[#E6D5BF]/60" />
            <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#B84A27] via-[#E5AE4E] to-[#4B644A]" />
          </div>

          {/* Luxury Circular QR Caliente Logo Medallion + Brand Wordmark */}
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 mb-3.5 sm:mb-4 flex flex-col items-center text-center"
          >
            <div className="mx-auto flex h-24 w-24 sm:h-32 sm:w-32 items-center justify-center rounded-full bg-[#090909] border-2 border-[#D4A437]/85 shadow-[0_14px_32px_-8px_rgba(140,51,24,0.38)] overflow-hidden">
              <img
                src="/logo.jpg"
                alt={cleanHostTitle}
                className="h-full w-full rounded-full object-cover"
              />
            </div>

            <div className="mt-2.5 sm:mt-3">
              <p className="font-brand-caliente brand-caliente-text text-[22px] sm:text-[28px] font-extrabold tracking-[0.03em]">
                QR Caliente
              </p>
              <div className="mt-1 flex items-center justify-center gap-2">
                <span className="h-px w-5 sm:w-7 bg-gradient-to-r from-transparent to-[#C88A2B]/65" />
                <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8C5A24]">
                  Experiencia Royal Prestige
                </span>
                <span className="h-px w-5 sm:w-7 bg-gradient-to-l from-transparent to-[#C88A2B]/65" />
              </div>
            </div>
          </motion.div>

          {/* Explicit Official QR Channel Badge (rendered whenever referralPartner or referralCode is present) */}
          <AnimatePresence>
            {hasQrChannel && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.96 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 mb-3.5 sm:mb-4 flex justify-center"
              >
                <div
                  role="status"
                  aria-live="polite"
                  className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 rounded-2xl sm:rounded-full border border-[#D4A437]/75 bg-gradient-to-r from-[#FAF0DF] via-[#FFF9EE] to-[#FAF0DF] px-3 py-1.5 text-[11.5px] sm:text-xs text-[#5C4332] shadow-[0_8px_20px_-10px_rgba(140,51,24,0.34)] text-center leading-snug"
                >
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#8C3318] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FFF8E7]">
                    <QrCode className="h-3 w-3 shrink-0" />
                    <span>Registro por QR Oficial</span>
                  </span>
                  {referralPartner ? (
                    <span className="inline-flex items-center gap-1.5">
                      <AmbassadorAvatar
                        name={referralPartner.name}
                        avatarUrl={referralPartner.avatarUrl}
                        size="xs"
                        ring="gold"
                        className="h-6 w-6 text-[10px] shrink-0"
                      />
                      <strong className="font-semibold text-[#3D2114]">
                        {referralPartner.name}
                      </strong>
                    </span>
                  ) : null}
                  {activeQrCode && (
                    <span className="inline-flex items-center gap-1">
                      <span className="text-[#C88A2B]/80" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono text-[10.5px] sm:text-[11px] font-bold tracking-wider text-[#8C3318] uppercase">
                        Tag {activeQrCode}
                      </span>
                    </span>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Hero Copy */}
          <div className="relative z-10 text-center space-y-2 sm:space-y-2.5 mb-4 sm:mb-5">
            <h1 className="font-serif text-[20px] sm:text-[26px] leading-[1.24] font-semibold tracking-tight text-[#22150E]">
              Participa por la probabilidad de ganar un obsequio exclusivo y hasta{' '}
              <span className="gold-foil-text font-bold">$2,000 USD</span> en productos Royal Prestige.
            </h1>

            <p className="text-xs sm:text-[13.5px] text-[#4E382B] leading-relaxed">
              Registra tus datos para participar con probabilidad de ganar uno de los obsequios exhibidos
              (no constituye un premio asegurado) y comparte nuestro código QR con amigos o familiares para
              participar por hasta <strong className="text-[#8C3318]">$2,000 USD</strong> en productos exclusivos
              de la marca.
            </p>

            <p className="text-[11.5px] sm:text-xs text-[#6E5341] leading-relaxed">
              Al participar, acepto los{' '}
              <button
                type="button"
                onClick={() => setTermsOpen(true)}
                className="inline-block py-1.5 -my-1 px-0.5 font-semibold text-[#9E4725] underline decoration-[#C88A2B]/60 underline-offset-2 hover:text-[#7B2D13] cursor-pointer"
              >
                Términos y Condiciones
              </button>{' '}
              · <span className="font-medium text-[#3D2A1E]">Sin costo ni obligación de compra.</span>
            </p>
          </div>

          {/* Clean Hairline Divider */}
          <div className="relative z-10 h-px w-full bg-gradient-to-r from-transparent via-[#DFCBB3] to-transparent mb-4 sm:mb-5" />

          {/* Compact 3-Step Experience Progress Strip */}
          <ol
            aria-label="Pasos para registrar tu participación"
            className="relative z-10 mb-3.5 sm:mb-4 grid grid-cols-3 gap-1.5 sm:gap-2"
          >
            <li className="flex items-center gap-1.5 rounded-xl border border-[#C88A2B]/65 bg-gradient-to-br from-[#FFF9EE] to-[#F8E9CF] px-2 py-1.5 sm:px-2.5 sm:py-2 shadow-2xs">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#8C3318] to-[#C88A2B] text-[10px] font-extrabold text-[#FFFDF9] tabular-nums">
                1
              </span>
              <span className="text-[10px] sm:text-[11px] font-bold leading-tight text-[#22150E]">
                Datos y ubicación
              </span>
            </li>
            <li className="flex items-center gap-1.5 rounded-xl border border-[#E6D5BF]/80 bg-[#FAF3E8]/65 px-2 py-1.5 sm:px-2.5 sm:py-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#D4A437]/60 bg-[#FFFDF9] text-[10px] font-bold text-[#8C5A24] tabular-nums">
                2
              </span>
              <span className="text-[10px] sm:text-[11px] font-semibold leading-tight text-[#5C4332]">
                Cualificación rápida
              </span>
            </li>
            <li className="flex items-center gap-1.5 rounded-xl border border-[#E6D5BF]/80 bg-[#FAF3E8]/65 px-2 py-1.5 sm:px-2.5 sm:py-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#D4A437]/60 bg-[#FFFDF9] text-[10px] font-bold text-[#8C5A24] tabular-nums">
                3
              </span>
              <span className="text-[10px] sm:text-[11px] font-semibold leading-tight text-[#5C4332]">
                Elige tu cajita
              </span>
            </li>
          </ol>

          {/* Form Header with adapted 3D Gift Box */}
          <div className="relative z-10 mb-4 sm:mb-5 flex items-center justify-between gap-3 rounded-2xl bg-[#FAF3E8]/70 border border-[#E6D5BF]/80 px-3.5 py-2.5 sm:px-4 sm:py-3">
            <div className="min-w-0">
              <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#22150E] leading-tight">
                Registra tu participación
              </h2>
              <p className="text-xs sm:text-[13px] text-[#5C4332] mt-1 leading-snug">
                Completa tus datos, responde unas breves preguntas y participa con probabilidad de ganar uno de nuestros obsequios.
              </p>
            </div>
            <StylizedHeroGift3D
              compact
              giftTheme={settings.giftTheme}
              customBoxColor={settings.customBoxColor}
            />
          </div>

          <form onSubmit={handleFormSubmit} noValidate className="space-y-3.5 sm:space-y-4">
            {/* Name input */}
            <div>
              <label htmlFor="lead-name" className="sr-only">
                Nombre completo
              </label>
              <div
                className={`group relative flex min-h-[48px] items-center rounded-2xl border bg-[#FCF8F2] transition-all duration-200 ${
                  showNameError
                    ? 'border-red-500 ring-2 ring-red-500/15 bg-red-50/30'
                    : 'border-[#DFCBB3] focus-within:border-[#B84A27] focus-within:bg-white focus-within:ring-4 focus-within:ring-amber-500/10'
                }`}
              >
                <span className="pl-4 pr-2.5 text-[#8C6E58] group-focus-within:text-[#B84A27] transition-colors">
                  <User className="h-[18px] w-[18px]" />
                </span>
                <input
                  id="lead-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Nombre completo"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
                  className="w-full bg-transparent py-3 sm:py-3.5 pr-4 text-base sm:text-[15px] text-[#22150E] placeholder:text-[#9D8370] focus:outline-none"
                />
                {showNameError && (
                  <span className="pr-3.5 text-red-500" aria-hidden="true">
                    <AlertCircle className="h-5 w-5 fill-red-500 text-white" />
                  </span>
                )}
              </div>
              <AnimatePresence>
                {showNameError && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="mt-1.5 pl-2 text-xs font-medium text-red-600"
                  >
                    Ingresa tu nombre completo.
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            {/* Phone input */}
            <div>
              <label htmlFor="lead-phone" className="sr-only">
                Teléfono
              </label>
              <div
                className={`group relative flex min-h-[48px] items-center rounded-2xl border bg-[#FCF8F2] transition-all duration-200 ${
                  showPhoneError
                    ? 'border-red-500 ring-2 ring-red-500/15 bg-red-50/30'
                    : 'border-[#DFCBB3] focus-within:border-[#B84A27] focus-within:bg-white focus-within:ring-4 focus-within:ring-amber-500/10'
                }`}
              >
                <span className="pl-4 pr-2.5 text-[#8C6E58] group-focus-within:text-[#B84A27] transition-colors">
                  <Phone className="h-[18px] w-[18px]" />
                </span>
                <input
                  id="lead-phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="Teléfono (ej. 305 555 0148)"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, phone: true }))}
                  className="w-full bg-transparent py-3 sm:py-3.5 pr-4 text-base sm:text-[15px] text-[#22150E] placeholder:text-[#9D8370] focus:outline-none tabular-nums"
                />
                {showPhoneError && (
                  <span className="pr-3.5 text-red-500" aria-hidden="true">
                    <AlertCircle className="h-5 w-5 fill-red-500 text-white" />
                  </span>
                )}
              </div>
              <AnimatePresence>
                {showPhoneError && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="mt-1.5 pl-2 text-xs font-medium text-red-600"
                  >
                    Ingresa un número de teléfono válido.
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            {/* Smart Location Selector: Live Street Autocomplete + 1-Tap GPS + State/City Dropdowns */}
            <div
              ref={geoContainerRef}
              className="relative z-20 space-y-3 rounded-2xl border border-[#E6D5BF]/85 bg-[#FAF3E8]/55 p-3 sm:p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.1em] text-[#7A3516]">
                  <MapPin className="h-3.5 w-3.5 text-[#B84A27]" />
                  <span>Ubicación rápida</span>
                </span>
                <button
                  type="button"
                  onClick={handleUseMyLocation}
                  disabled={isLocating}
                  className="inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-full border border-[#D4A437]/75 bg-[#FFFDF9] px-3 py-1 text-[11.5px] font-bold text-[#7A3516] shadow-2xs hover:bg-[#FFF6E5] hover:border-[#B84A27]/60 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-65"
                >
                  {isLocating ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B84A27]" />
                      <span>Ubicando...</span>
                    </>
                  ) : (
                    <>
                      <LocateFixed className="h-3.5 w-3.5 text-[#B84A27]" />
                      <span>Usar mi ubicación</span>
                    </>
                  )}
                </button>
              </div>

              {/* Live US Street / Address Autocomplete */}
              <div className="relative">
                <label htmlFor="lead-smart-address" className="sr-only">
                  Buscar dirección en EE. UU.
                </label>
                <div className="group relative flex min-h-[46px] items-center rounded-2xl border border-[#DFCBB3] bg-[#FFFDF9] transition-all duration-200 focus-within:border-[#B84A27] focus-within:bg-white focus-within:ring-4 focus-within:ring-amber-500/10">
                  <span className="pl-3.5 pr-2 text-[#8C6E58] group-focus-within:text-[#B84A27] transition-colors">
                    {geoSearching ? (
                      <Loader2 className="h-4 w-4 animate-spin text-[#B84A27]" />
                    ) : (
                      <Search className="h-4 w-4" />
                    )}
                  </span>
                  <input
                    id="lead-smart-address"
                    type="text"
                    autoComplete="off"
                    role="combobox"
                    aria-expanded={geoDropdownOpen && (geoSuggestions.length > 0 || geoSearchAttempted)}
                    aria-controls="lead-geo-suggestions"
                    placeholder="Buscar calle, ciudad o ZIP (EE. UU.)..."
                    value={geoSearchQuery}
                    onChange={(e) => {
                      const next = e.target.value;
                      setGeoSearchQuery(next);
                      setGeoMessage(null);
                      if (next.trim().length >= 3) {
                        setGeoDropdownOpen(true);
                      } else {
                        setGeoDropdownOpen(false);
                      }
                    }}
                    onFocus={() => {
                      if (geoSuggestions.length > 0) {
                        setGeoDropdownOpen(true);
                      }
                    }}
                    onKeyDown={handleGeoInputKeyDown}
                    className="w-full bg-transparent py-2.5 pr-2 text-base sm:text-[14.5px] text-[#22150E] placeholder:text-[#9D8370] focus:outline-none"
                  />
                  {geoSearchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setGeoSearchQuery('');
                        setGeoSuggestions([]);
                        setGeoDropdownOpen(false);
                        setGeoSearchAttempted(false);
                        setGeoActiveIndex(-1);
                      }}
                      aria-label="Limpiar búsqueda de dirección"
                      className="mr-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#8C6E58] hover:bg-[#FAF3E8] hover:text-[#22150E] transition-colors cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Live Autocomplete Suggestions Dropdown */}
                <AnimatePresence>
                  {geoDropdownOpen && (geoSearching || geoSuggestions.length > 0 || geoSearchAttempted) && (
                    <motion.div
                      id="lead-geo-suggestions"
                      role="listbox"
                      initial={{ opacity: 0, y: -4, scale: 0.99 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -4, scale: 0.99 }}
                      transition={{ duration: 0.16 }}
                      className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 max-h-60 overflow-y-auto rounded-2xl border border-[#DFCBB3] bg-[#FFFDF9] p-1.5 shadow-[0_18px_38px_-14px_rgba(34,21,14,0.28)]"
                    >
                      {geoSearching && geoSuggestions.length === 0 ? (
                        <div className="flex items-center gap-2 px-3 py-2.5 text-xs font-medium text-[#6E5341]">
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B84A27]" />
                          <span>Buscando direcciones en EE. UU...</span>
                        </div>
                      ) : geoSuggestions.length > 0 ? (
                        <ul className="space-y-0.5">
                          {geoSuggestions.map((item, idx) => {
                            const isActive = idx === geoActiveIndex;
                            return (
                              <li key={item.id} role="option" aria-selected={isActive}>
                                <button
                                  type="button"
                                  onClick={() => handleSelectGeoSuggestion(item)}
                                  onMouseEnter={() => setGeoActiveIndex(idx)}
                                  className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left transition-colors cursor-pointer ${
                                    isActive
                                      ? 'bg-[#FAF0DF] text-[#22150E]'
                                      : 'hover:bg-[#FAF3E8] text-[#3D2A1E]'
                                  }`}
                                >
                                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#B84A27]" />
                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate text-[13px] font-semibold text-[#22150E]">
                                      {item.primaryText}
                                    </span>
                                    <span className="block truncate text-[11.5px] text-[#6E5341]">
                                      {item.secondaryText}
                                    </span>
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <p className="px-3 py-2.5 text-xs text-[#6E5341]">
                          Sin coincidencias exactas. Selecciona tu estado y ciudad abajo manualmente.
                        </p>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Confirmed GPS Pill */}
              <AnimatePresence>
                {addressCoords && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="flex items-center justify-between gap-2 rounded-xl border border-emerald-600/30 bg-emerald-50/90 px-3 py-1.5 text-[11.5px] font-semibold text-emerald-800"
                  >
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span className="truncate">
                        GPS confirmado
                        {selectedState
                          ? ` · ${resolvedCity ? `${resolvedCity}, ` : ''}${selectedState.code}`
                          : ` · ${addressCoords.lat.toFixed(4)}, ${addressCoords.lng.toFixed(4)}`}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setAddressCoords(null)}
                      aria-label="Quitar coordenadas GPS"
                      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-emerald-700 hover:bg-emerald-100 transition-colors cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Friendly Geolocation Status / Error Message */}
              <AnimatePresence>
                {geoMessage && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    role="status"
                    className="rounded-xl border border-amber-500/35 bg-amber-50/90 px-3 py-2 text-[11.5px] font-medium leading-snug text-amber-900"
                  >
                    {geoMessage}
                  </motion.p>
                )}
              </AnimatePresence>

              {/* US State & City of Residence Dropdowns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <LocationDropdown
                    id="lead-state"
                    label="Estado de residencia (EE. UU.)"
                    placeholder="Estado de residencia"
                    searchPlaceholder="Buscar estado..."
                    value={selectedStateCode}
                    items={stateItems}
                    hasError={showStateError}
                    icon={<Globe className="h-[18px] w-[18px]" />}
                    onChange={handleStateChange}
                    onBlurValidate={() => setTouched((prev) => ({ ...prev, state: true }))}
                  />
                  <AnimatePresence>
                    {showStateError && (
                      <motion.p
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        className="mt-1.5 pl-2 text-xs font-medium text-red-600"
                      >
                        Selecciona tu estado de residencia.
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>

                <div>
                  <LocationDropdown
                    id="lead-city"
                    label="Ciudad de residencia"
                    placeholder={selectedState ? 'Ciudad de residencia' : 'Primero elige un estado'}
                    searchPlaceholder="Buscar ciudad..."
                    value={selectedCity}
                    items={cityItems}
                    disabled={!selectedState}
                    hasError={showCityError && !isOtherCity}
                    icon={<Building2 className="h-[18px] w-[18px]" />}
                    onChange={(val) => {
                      setSelectedCity(val);
                      if (val !== OTHER_CITY_VALUE) setCustomCity('');
                      setTouched((prev) => ({ ...prev, city: true }));
                    }}
                    onBlurValidate={() => setTouched((prev) => ({ ...prev, city: true }))}
                  />
                  <AnimatePresence>
                    {showCityError && !isOtherCity && (
                      <motion.p
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        className="mt-1.5 pl-2 text-xs font-medium text-red-600"
                      >
                        Selecciona tu ciudad de residencia.
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Custom City input when user selects "Otra ciudad en este estado..." */}
              <AnimatePresence>
                {isOtherCity && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <div
                      className={`group relative flex min-h-[48px] items-center rounded-2xl border bg-[#FFFDF9] transition-all duration-200 ${
                        showCityError
                          ? 'border-red-500 ring-2 ring-red-500/15 bg-red-50/30'
                          : 'border-[#DFCBB3] focus-within:border-[#B84A27] focus-within:bg-white focus-within:ring-4 focus-within:ring-amber-500/10'
                      }`}
                    >
                      <span className="pl-4 pr-2.5 text-[#8C6E58] group-focus-within:text-[#B84A27] transition-colors">
                        <Building2 className="h-[18px] w-[18px]" />
                      </span>
                      <input
                        type="text"
                        placeholder={`Escribe tu ciudad en ${selectedState?.name || 'EE. UU.'}`}
                        value={customCity}
                        onChange={(e) => setCustomCity(e.target.value)}
                        onBlur={() => setTouched((prev) => ({ ...prev, customCity: true }))}
                        className="w-full bg-transparent py-3 sm:py-3.5 pr-4 text-base sm:text-[15px] text-[#22150E] placeholder:text-[#9D8370] focus:outline-none"
                      />
                      {showCityError && (
                        <span className="pr-3.5 text-red-500" aria-hidden="true">
                          <AlertCircle className="h-5 w-5 fill-red-500 text-white" />
                        </span>
                      )}
                    </div>
                    {showCityError && (
                      <p className="mt-1.5 pl-2 text-xs font-medium text-red-600">
                        Escribe el nombre de tu ciudad de residencia.
                      </p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Street / Housing Address input (auto-filled by autocomplete or GPS, editable for apt/unit) */}
              <div>
                <label htmlFor="lead-address" className="sr-only">
                  Calle, número o apartamento (opcional)
                </label>
                <div className="group relative flex min-h-[46px] items-center rounded-2xl border border-[#DFCBB3] bg-[#FFFDF9] transition-all duration-200 focus-within:border-[#B84A27] focus-within:bg-white focus-within:ring-4 focus-within:ring-amber-500/10">
                  <span className="pl-4 pr-2.5 text-[#8C6E58] group-focus-within:text-[#B84A27] transition-colors">
                    <MapPin className="h-[18px] w-[18px]" />
                  </span>
                  <input
                    id="lead-address"
                    type="text"
                    autoComplete="street-address"
                    placeholder="Calle, número / apto. (opcional)"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full bg-transparent py-2.5 sm:py-3 pr-4 text-base sm:text-[15px] text-[#22150E] placeholder:text-[#9D8370] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Consent Checkbox */}
            <label className="flex min-h-[48px] items-start gap-3 rounded-2xl border border-[#EFE2D0] bg-[#FAF3E8]/60 p-3.5 cursor-pointer hover:bg-[#FAF3E8] transition-colors">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 rounded border-[#C6A787] accent-[#8C3318] cursor-pointer"
              />
              <span className="text-[12.5px] leading-snug text-[#4E382B]">
                Confirmo que soy mayor de 18 años, comprendo que mi registro otorga una probabilidad de ganar
                (no es un premio asegurado) y autorizo que un asesor me contacte por llamada, mensaje de texto
                o WhatsApp para validar mi participación.
              </span>
            </label>

            {submitError && (
              <p className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {submitError}
              </p>
            )}

            {/* Conditional CTA button revealed smoothly on acceptance */}
            <AnimatePresence>
              {accepted && (
                <motion.div
                  initial={{ opacity: 0, y: 12, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                >
                  <button
                    type="submit"
                    disabled={submitting}
                    className="relative min-h-[50px] w-full overflow-hidden rounded-full bg-gradient-to-r from-[#22150E] via-[#5C2918] to-[#8C3318] py-3.5 sm:py-4 px-6 text-base font-semibold text-[#FFFDF9] shadow-lg shadow-[#5C2918]/25 hover:shadow-xl hover:brightness-110 active:scale-[0.985] transition-all cursor-pointer disabled:opacity-70"
                  >
                    <span className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-amber-200/25 to-transparent animate-shimmer" />
                    <span className="relative flex items-center justify-center gap-2">
                      {submitting ? 'Activando experiencia...' : 'Continuar'}
                      <ChevronRight className="h-5 w-5" />
                    </span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </form>

          {/* Masterized QR / VIP Ambassador Invite Share Strip */}
          <div className="relative z-10 mt-5 pt-4 border-t border-[#E6D5BF]/75">
            <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-3 rounded-2xl border border-[#E5C17B]/65 bg-gradient-to-r from-[#FAF1E0] via-[#FFF9EE] to-[#FAF1E0] px-3.5 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
              <div className="min-w-0">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#9E4725] inline-flex items-center gap-1">
                  <Sparkles className="h-3 w-3 text-[#C88A2B]" />
                  Comparte y multiplica tus oportunidades
                </p>
                <p className="mt-0.5 text-[11.5px] text-[#5C4332] leading-snug">
                  Comparte este acceso QR y participa por hasta{' '}
                  <strong className="text-[#8C3318]">$2,000 USD</strong>.
                </p>
              </div>
              <motion.button
                type="button"
                onClick={handleShareInvite}
                whileHover={prefersReduced ? undefined : { scale: 1.03, y: -1 }}
                whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                className="relative w-full sm:w-auto shrink-0 min-h-[44px] overflow-hidden inline-flex items-center justify-center gap-1.5 rounded-full border border-[#D4942A]/75 bg-gradient-to-r from-[#26150C] via-[#4D2612] to-[#7A3516] px-4 py-2 text-xs font-bold text-[#FEF08A] shadow-[0_8px_20px_-8px_rgba(92,41,24,0.55)] hover:brightness-110 transition-all cursor-pointer"
              >
                {!prefersReduced && (
                  <motion.span
                    aria-hidden="true"
                    animate={{ x: ['-140%', '260%'] }}
                    transition={{ duration: 2.3, repeat: Infinity, repeatDelay: 2.6, ease: 'easeInOut' }}
                    className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                  />
                )}
                <span className="relative inline-flex items-center gap-1.5">
                  {shareFeedback ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-300" />
                      <span className="text-emerald-200">{shareFeedback}</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="h-3.5 w-3.5 text-[#FDE047]" />
                      <span>Compartir invitación</span>
                    </>
                  )}
                </span>
              </motion.button>
            </div>
          </div>
        </div>
      </motion.div>

      <TermsModal open={termsOpen} onClose={() => setTermsOpen(false)} hostTitle={settings.hostTitle} />
    </>
  );
};
