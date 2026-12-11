import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  LocateFixed,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import { US_STATES } from '../../shared/usLocations';
import { DsbSelect, type DsbSelectOption } from './DsbSelect';

export interface SmartAddressInputProps {
  value: string;
  coords?: { lat: number; lng: number } | null;
  onChange: (formattedAddress: string, coords?: { lat: number; lng: number } | null) => void;
  placeholder?: string;
}

interface StructuredAddress {
  street: string;
  city: string;
  stateCode: string;
  zip: string;
}

interface AddressSuggestion {
  id: string;
  primaryText: string;
  secondaryText: string;
  structured: StructuredAddress;
  formatted: string;
  coords: { lat: number; lng: number };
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
    county?: string;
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
  county?: string;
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

const STATE_LOOKUP = (() => {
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

function resolveUsStateCode(raw?: string | null, isoCode?: string | null): string {
  if (isoCode) {
    const isoMatch = /^us-([a-z]{2})$/i.exec(isoCode.trim());
    if (isoMatch) {
      const code = isoMatch[1].toUpperCase();
      if (STATE_LOOKUP.has(code.toLowerCase())) return code;
    }
  }
  if (!raw) return '';
  const cleaned = raw.trim().toLowerCase();
  return STATE_LOOKUP.get(cleaned) || '';
}

function isValidCoords(coords?: { lat: number; lng: number } | null): coords is { lat: number; lng: number } {
  return Boolean(
    coords &&
      typeof coords.lat === 'number' &&
      typeof coords.lng === 'number' &&
      Number.isFinite(coords.lat) &&
      Number.isFinite(coords.lng)
  );
}

function composeCanonicalAddress(fields: StructuredAddress): string {
  const street = fields.street.trim();
  const city = fields.city.trim();
  const stateCode = fields.stateCode.trim().toUpperCase();
  const zip = fields.zip.trim();

  if (!street && !city && !stateCode && !zip) return '';

  const stateZip = [stateCode, zip].filter(Boolean).join(' ');
  const parts = [street, city, stateZip].filter(Boolean);

  if (city || stateCode || zip) {
    return `${parts.join(', ')}, USA`;
  }
  return street;
}

function parseAddressString(raw: string): StructuredAddress {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    return { street: '', city: '', stateCode: '', zip: '' };
  }

  const withoutCountry = trimmed
    .replace(/,\s*(usa|united states|united states of america|u\.s\.a\.|us)\s*$/i, '')
    .trim();

  const segments = withoutCountry
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (segments.length === 0) {
    return { street: '', city: '', stateCode: '', zip: '' };
  }

  if (segments.length === 1) {
    // Check if single segment is "ST 12345" or just state
    const stateZipMatch = /^([A-Za-z.\s]+?)\s+(\d{5}(?:-\d{4})?)$/.exec(segments[0]);
    if (stateZipMatch) {
      const code = resolveUsStateCode(stateZipMatch[1]);
      if (code) {
        return { street: '', city: '', stateCode: code, zip: stateZipMatch[2] };
      }
    }
    const onlyState = resolveUsStateCode(segments[0]);
    if (onlyState) {
      return { street: '', city: '', stateCode: onlyState, zip: '' };
    }
    return { street: segments[0], city: '', stateCode: '', zip: '' };
  }

  let street = '';
  let city = '';
  let stateCode = '';
  let zip = '';

  const last = segments[segments.length - 1];
  const stateZipMatch = /^([A-Za-z.\s]+?)\s+(\d{5}(?:-\d{4})?)$/.exec(last);
  const zipOnlyMatch = /^(\d{5}(?:-\d{4})?)$/.exec(last);
  const stateOnlyCode = resolveUsStateCode(last);

  let remaining = segments;
  if (stateZipMatch && resolveUsStateCode(stateZipMatch[1])) {
    stateCode = resolveUsStateCode(stateZipMatch[1]);
    zip = stateZipMatch[2];
    remaining = segments.slice(0, -1);
  } else if (zipOnlyMatch) {
    zip = zipOnlyMatch[1];
    remaining = segments.slice(0, -1);
    if (remaining.length > 0) {
      const maybeState = resolveUsStateCode(remaining[remaining.length - 1]);
      if (maybeState) {
        stateCode = maybeState;
        remaining = remaining.slice(0, -1);
      }
    }
  } else if (stateOnlyCode) {
    stateCode = stateOnlyCode;
    remaining = segments.slice(0, -1);
  }

  if (remaining.length >= 2) {
    city = remaining[remaining.length - 1];
    street = remaining.slice(0, -1).join(', ');
  } else if (remaining.length === 1) {
    if (stateCode || zip) {
      // Heuristic: if it starts with digits, likely a street; otherwise city
      if (/^\d+\s+/.test(remaining[0])) {
        street = remaining[0];
      } else {
        city = remaining[0];
      }
    } else {
      street = remaining[0];
    }
  }

  return { street, city, stateCode, zip };
}

function parsePhotonFeature(feature: PhotonFeature, index: number): AddressSuggestion | null {
  const coordsArr = feature.geometry?.coordinates;
  const props = feature.properties;
  if (!coordsArr || coordsArr.length < 2 || !props) return null;

  const lng = Number(coordsArr[0]);
  const lat = Number(coordsArr[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  if (props.countrycode && props.countrycode.toUpperCase() !== 'US') {
    return null;
  }

  const streetParts = [props.housenumber, props.street].filter(Boolean).join(' ').trim();
  const street = streetParts || (props.name && props.name !== props.city ? props.name : '') || '';
  const city = props.city || props.locality || props.district || '';
  const stateCode = resolveUsStateCode(props.state);
  const zip = (props.postcode || '').trim();

  const structured: StructuredAddress = { street, city, stateCode, zip };
  const formatted = composeCanonicalAddress(structured);
  if (!formatted) return null;

  const primaryText = street || city || formatted;
  const secondaryText = [city, [stateCode, zip].filter(Boolean).join(' ')].filter(Boolean).join(', ');

  return {
    id: `photon-${props.osm_id ?? index}-${lat.toFixed(5)}-${lng.toFixed(5)}`,
    primaryText,
    secondaryText: secondaryText || 'USA',
    structured,
    formatted,
    coords: { lat, lng },
  };
}

function parseNominatimResult(item: NominatimResult, index: number): AddressSuggestion | null {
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

  const structured: StructuredAddress = { street, city, stateCode, zip };
  const formatted = composeCanonicalAddress(structured) || (item.display_name || '').trim();
  if (!formatted) return null;

  const primaryText = street || city || formatted;
  const secondaryText = [city, [stateCode, zip].filter(Boolean).join(' ')].filter(Boolean).join(', ');

  return {
    id: `nom-${item.place_id ?? index}-${lat.toFixed(5)}-${lng.toFixed(5)}`,
    primaryText,
    secondaryText: secondaryText || 'USA',
    structured,
    formatted,
    coords: { lat, lng },
  };
}

function dedupeSuggestions(items: AddressSuggestion[]): AddressSuggestion[] {
  const seen = new Set<string>();
  const result: AddressSuggestion[] = [];
  for (const item of items) {
    const key = item.formatted.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result.slice(0, 5);
}

async function searchUsAddresses(
  query: string,
  signal: AbortSignal
): Promise<AddressSuggestion[]> {
  const encoded = encodeURIComponent(query);

  // 1) Primary: Photon (fast, free, US bbox)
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
        .filter((s): s is AddressSuggestion => Boolean(s));
      const deduped = dedupeSuggestions(parsed);
      if (deduped.length > 0) return deduped;
    }
  } catch (err) {
    if ((err as DOMException)?.name === 'AbortError') throw err;
    // Silent fallback to Nominatim below
  }

  if (signal.aborted) return [];

  // 2) Fallback: Nominatim (US only)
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
        .filter((s): s is AddressSuggestion => Boolean(s));
      return dedupeSuggestions(parsed);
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
): Promise<StructuredAddress | null> {
  // 1) Try Nominatim reverse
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

  // 2) Fallback: Photon reverse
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

export const SmartAddressInput: React.FC<SmartAddressInputProps> = ({
  value,
  coords,
  onChange,
  placeholder = 'Buscar dirección en EE. UU. (ej. 1420 Brickell Ave, Miami)...',
}) => {
  const cityListId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const lastEmittedRef = useRef<string>(value || '');

  const [fields, setFields] = useState<StructuredAddress>(() => parseAddressString(value || ''));
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [searchAttempted, setSearchAttempted] = useState(false);

  const [isLocating, setIsLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  // Sync from external `value` changes (e.g., parent reset or switching lead in edit modal)
  useEffect(() => {
    const normalized = value || '';
    if (normalized !== lastEmittedRef.current) {
      lastEmittedRef.current = normalized;
      setFields(parseAddressString(normalized));
      if (!normalized) {
        setSearchQuery('');
        setSuggestions([]);
        setDropdownOpen(false);
        setGeoError(null);
      }
    }
  }, [value]);

  // Close autocomplete dropdown on outside click
  useEffect(() => {
    if (!dropdownOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (target && containerRef.current?.contains(target)) return;
      setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleOutside, true);
    document.addEventListener('touchstart', handleOutside, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside, true);
      document.removeEventListener('touchstart', handleOutside, true);
    };
  }, [dropdownOpen]);

  // Debounced live US address autocomplete (350ms + AbortController)
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 3) {
      setSuggestions([]);
      setIsSearching(false);
      setSearchAttempted(false);
      setActiveIndex(-1);
      return;
    }

    const controller = new AbortController();
    setIsSearching(true);
    setDropdownOpen(true);

    const timer = window.setTimeout(async () => {
      try {
        const results = await searchUsAddresses(trimmed, controller.signal);
        if (!controller.signal.aborted) {
          setSuggestions(results);
          setSearchAttempted(true);
          setActiveIndex(results.length > 0 ? 0 : -1);
          setIsSearching(false);
        }
      } catch (err) {
        if ((err as DOMException)?.name !== 'AbortError' && !controller.signal.aborted) {
          setSuggestions([]);
          setSearchAttempted(true);
          setIsSearching(false);
        }
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  const selectedState = useMemo(
    () => US_STATES.find((st) => st.code === fields.stateCode) || null,
    [fields.stateCode]
  );

  const stateSelectOptions = useMemo<DsbSelectOption[]>(
    () => [
      { value: '', label: 'Seleccionar estado…' },
      ...US_STATES.map((st) => ({
        value: st.code,
        label: `${st.name} (${st.code})`,
      })),
    ],
    []
  );

  const emitChange = useCallback(
    (nextFields: StructuredAddress, nextCoords: { lat: number; lng: number } | null) => {
      const formatted = composeCanonicalAddress(nextFields);
      lastEmittedRef.current = formatted;
      onChange(formatted, nextCoords);
    },
    [onChange]
  );

  const handleFieldChange = (key: keyof StructuredAddress, nextVal: string) => {
    setGeoError(null);
    const nextFields: StructuredAddress = {
      ...fields,
      [key]: nextVal,
    };
    setFields(nextFields);
    // Manual edits clear previously locked GPS coordinates so they never point to an old location
    emitChange(nextFields, null);
  };

  const handleSelectSuggestion = (item: AddressSuggestion) => {
    setGeoError(null);
    setFields(item.structured);
    setSearchQuery('');
    setSuggestions([]);
    setDropdownOpen(false);
    setSearchAttempted(false);
    setActiveIndex(-1);
    lastEmittedRef.current = item.formatted;
    onChange(item.formatted, item.coords);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!dropdownOpen || suggestions.length === 0) {
      if (e.key === 'Escape') setDropdownOpen(false);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const picked = suggestions[activeIndex >= 0 ? activeIndex : 0];
      if (picked) handleSelectSuggestion(picked);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setDropdownOpen(false);
    }
  };

  const handleUseGps = () => {
    setGeoError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoError('Tu navegador no soporta geolocalización GPS.');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        const exactCoords = { lat, lng };

        try {
          const reversed = await reverseGeocodeUs(lat, lng);
          if (reversed) {
            setFields(reversed);
            const formatted = composeCanonicalAddress(reversed);
            lastEmittedRef.current = formatted;
            onChange(formatted, exactCoords);
          } else {
            const fallbackAddr =
              composeCanonicalAddress(fields) || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
            lastEmittedRef.current = fallbackAddr;
            onChange(fallbackAddr, exactCoords);
          }
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        setIsLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError('Permiso de ubicación denegado. Actívalo en tu navegador o escribe la dirección.');
        } else if (err.code === err.TIMEOUT) {
          setGeoError('Tiempo de espera agotado al obtener señal GPS. Intenta de nuevo.');
        } else {
          setGeoError('No se pudo obtener tu ubicación actual. Escribe la dirección manualmente.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  };

  const hasExactCoords = isValidCoords(coords);
  const formattedPreview = composeCanonicalAddress(fields) || (value || '').trim();
  const showPreview = Boolean(formattedPreview || hasExactCoords);

  const mapsPreviewUrl = hasExactCoords
    ? `https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`
    : formattedPreview
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(formattedPreview)}`
      : '';

  const inputBaseClass =
    'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200/70 transition-colors';

  return (
    <div ref={containerRef} className="space-y-2.5 min-w-0 max-w-full">
      {/* Live Autocomplete Search + GPS Button */}
      <div className="flex flex-col sm:flex-row gap-2 min-w-0">
        <div className="relative flex-1 min-w-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => {
              if (suggestions.length > 0 || searchAttempted) setDropdownOpen(true);
            }}
            onKeyDown={handleSearchKeyDown}
            placeholder={placeholder}
            autoComplete="off"
            aria-label="Buscar dirección en Estados Unidos"
            className={`${inputBaseClass} pl-8.5 pr-8 min-w-0`}
          />
          {isSearching ? (
            <Loader2 className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 animate-spin text-sky-600" />
          ) : searchQuery ? (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSuggestions([]);
                setDropdownOpen(false);
                setSearchAttempted(false);
              }}
              aria-label="Limpiar búsqueda"
              className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-5 w-5 items-center justify-center rounded-md text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}

          {/* Autocomplete Dropdown */}
          {dropdownOpen && (isSearching || suggestions.length > 0 || searchAttempted) && (
            <div
              role="listbox"
              aria-label="Sugerencias de dirección"
              className="dsb-glass-strong absolute left-0 right-0 top-[calc(100%+6px)] z-40 w-full max-w-full overflow-hidden rounded-xl border border-sky-200/80 shadow-xl"
            >
              {isSearching && suggestions.length === 0 ? (
                <div className="flex items-center gap-2 px-3 py-2.5 text-xs text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-600 shrink-0" />
                  <span className="truncate">Buscando direcciones en EE. UU.…</span>
                </div>
              ) : suggestions.length > 0 ? (
                <ul className="divide-y divide-slate-200/60 max-h-56 sm:max-h-60 overflow-y-auto overscroll-contain">
                  {suggestions.map((item, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <li key={item.id} role="option" aria-selected={isActive}>
                        <button
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => handleSelectSuggestion(item)}
                          className={`flex w-full min-w-0 max-w-full items-start gap-2.5 px-3 py-2 text-left transition-colors cursor-pointer ${
                            isActive ? 'bg-sky-50/90' : 'hover:bg-slate-50'
                          }`}
                        >
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-slate-900 truncate">
                              {item.primaryText}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {item.secondaryText}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-700">
                            GPS
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="px-3 py-2.5 text-xs text-slate-500">
                  No se encontraron coincidencias exactas. Completa los campos abajo.
                </div>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleUseGps}
          disabled={isLocating}
          className="inline-flex min-h-[40px] sm:min-h-[38px] w-full sm:w-auto max-w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-800 hover:bg-sky-100 disabled:opacity-60 transition-colors cursor-pointer"
        >
          {isLocating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
          ) : (
            <LocateFixed className="h-3.5 w-3.5 shrink-0" />
          )}
          <span className="truncate">{isLocating ? 'Ubicando…' : 'Usar mi ubicación GPS'}</span>
        </button>
      </div>

      {geoError && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900">
          <span className="min-w-0 break-words">{geoError}</span>
          <button
            type="button"
            onClick={() => setGeoError(null)}
            aria-label="Cerrar aviso"
            className="shrink-0 text-amber-700 hover:text-amber-950 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Structured US Address Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 min-w-0">
        <div className="sm:col-span-12 min-w-0">
          <label className="block text-[10.5px] font-bold uppercase tracking-[0.08em] text-slate-500 mb-1">
            Calle y número / Apt
          </label>
          <input
            type="text"
            value={fields.street}
            onChange={(e) => handleFieldChange('street', e.target.value)}
            placeholder="Ej. 1420 Brickell Ave, Apt 4B"
            className={inputBaseClass}
          />
        </div>

        <div className="sm:col-span-5 min-w-0">
          <label className="block text-[10.5px] font-bold uppercase tracking-[0.08em] text-slate-500 mb-1">
            Estado
          </label>
          <DsbSelect
            value={fields.stateCode}
            onChange={(val) => handleFieldChange('stateCode', val)}
            options={stateSelectOptions}
            placeholder="Seleccionar estado…"
            ariaLabel="Estado"
            searchable
            size="sm"
          />
        </div>

        <div className="sm:col-span-4 min-w-0">
          <label className="block text-[10.5px] font-bold uppercase tracking-[0.08em] text-slate-500 mb-1">
            Ciudad
          </label>
          <input
            type="text"
            list={selectedState ? cityListId : undefined}
            value={fields.city}
            onChange={(e) => handleFieldChange('city', e.target.value)}
            placeholder={selectedState ? `Ej. ${selectedState.cities[0] || 'Ciudad'}` : 'Ej. Miami'}
            className={inputBaseClass}
          />
          {selectedState && (
            <datalist id={cityListId}>
              {selectedState.cities.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          )}
        </div>

        <div className="sm:col-span-3 min-w-0">
          <label className="block text-[10.5px] font-bold uppercase tracking-[0.08em] text-slate-500 mb-1">
            Código Postal (ZIP)
          </label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={10}
            value={fields.zip}
            onChange={(e) => handleFieldChange('zip', e.target.value)}
            placeholder="33131"
            className={`${inputBaseClass} tabular-nums`}
          />
        </div>
      </div>

      {/* Live Preview & Pin Check */}
      {showPreview && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-slate-50 px-3 py-2 min-w-0">
          <div className="flex items-start gap-2 min-w-0 flex-1">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-600" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">
                  Vista previa Maps / Waze
                </span>
                {hasExactCoords && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-[1px] text-[10px] font-bold text-emerald-700">
                    <CheckCircle2 className="h-2.5 w-2.5 shrink-0" />
                    Pin GPS exacto
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs font-semibold text-slate-800 break-words leading-snug">
                {formattedPreview ||
                  (hasExactCoords ? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}` : '')}
              </p>
            </div>
          </div>

          {mapsPreviewUrl && (
            <a
              href={mapsPreviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[36px] sm:min-h-0 w-full sm:w-auto shrink-0 items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 transition-colors"
            >
              <span>Verificar en Maps</span>
              <ExternalLink className="h-3 w-3 shrink-0" />
            </a>
          )}
        </div>
      )}
    </div>
  );
};
