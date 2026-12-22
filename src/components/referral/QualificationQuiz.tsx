import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Check,
  ChefHat,
  CreditCard,
  Droplets,
  Gift,
  GlassWater,
  Share2,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import type {
  CreditTier,
  HouseholdRoleOption,
  HouseholdWorkStatus,
  LeadQualification,
  WaterSourceOption,
} from '../../types/app';
import {
  ROYAL_PRESTIGE_PRODUCTS,
  RoyalProductIcon,
  type RoyalProductKey,
} from '../shared/RoyalProductIcon';

interface QualificationQuizProps {
  leadName: string;
  onComplete: (qualification: LeadQualification) => void;
}

type QuizStage =
  | 'who_cooks'
  | 'household_work'
  | 'water_source'
  | 'golden_ticket'
  | 'future_product'
  | 'us_credit';

type UsCreditValue = 'yes' | 'building' | 'no';
type GoldenTicketAction = 'use' | 'cede';

interface UsCreditOption {
  id: string;
  value: UsCreditValue;
  shortLabel: string;
  label: string;
  sublabel: string;
  tier: CreditTier;
  minScore: number;
  maxScore: number;
}

interface WhoCooksOption {
  id: string;
  value: HouseholdRoleOption;
  label: string;
  shortLabel: string;
  sublabel: string;
  points: number;
  icon: React.ComponentType<{ className?: string }>;
}

interface HouseholdWorkOption {
  id: string;
  value: HouseholdWorkStatus;
  label: string;
  sublabel: string;
  points: number;
  icon: React.ComponentType<{ className?: string }>;
}

interface WaterSourceItem {
  id: string;
  value: WaterSourceOption;
  label: string;
  shortLabel: string;
  sublabel: string;
  points: number;
  icon: React.ComponentType<{ className?: string }>;
}

interface GoldenTicketOption {
  id: string;
  action: GoldenTicketAction;
  badge: string;
  label: string;
  sublabel: string;
  points: number;
}

interface ProductOptionItem {
  id: string;
  productKey: RoyalProductKey;
  value: string;
  label: string;
  shortLabel: string;
  description: string;
}

const WHO_COOKS_OPTIONS: readonly WhoCooksOption[] = [
  {
    id: 'cooks-usted',
    value: 'usted',
    label: 'Usted',
    shortLabel: 'Usted',
    sublabel: 'Yo preparo los alimentos principalmente en casa.',
    points: 20,
    icon: User,
  },
  {
    id: 'cooks-pareja',
    value: 'pareja',
    label: 'Su esposo/a',
    shortLabel: 'Su esposo/a',
    sublabel: 'Mi esposo/a o pareja cocina normalmente en casa.',
    points: 15,
    icon: ChefHat,
  },
  {
    id: 'cooks-ambos',
    value: 'ambos',
    label: 'Ambos',
    shortLabel: 'Ambos',
    sublabel: 'Compartimos la cocina entre los dos en casa.',
    points: 25,
    icon: Users,
  },
];

const HOUSEHOLD_WORK_OPTIONS: readonly HouseholdWorkOption[] = [
  {
    id: 'work-ambos',
    value: 'ambos',
    label: 'Trabajan los dos',
    sublabel: 'Ambos generamos ingresos actualmente en el hogar.',
    points: 30,
    icon: Users,
  },
  {
    id: 'work-uno-solo',
    value: 'uno_solo',
    label: 'Trabaja uno solo',
    sublabel: 'Actualmente una sola persona trabaja en casa.',
    points: 18,
    icon: Briefcase,
  },
];

const WATER_SOURCE_OPTIONS: readonly WaterSourceItem[] = [
  {
    id: 'water-compran',
    value: 'compran',
    label: 'Compran agua',
    shortLabel: 'Compran agua',
    sublabel: 'Compramos botellón, garrafón o agua embotellada.',
    points: 25,
    icon: GlassWater,
  },
  {
    id: 'water-llave',
    value: 'llave',
    label: 'De la llave, grifo, sink o plumilla',
    shortLabel: 'Llave / grifo / sink / plumilla',
    sublabel: 'Tomamos agua directamente de la llave / grifo / sink / plumilla.',
    points: 20,
    icon: Droplets,
  },
];

const GOLDEN_TICKET_OPTIONS: readonly GoldenTicketOption[] = [
  {
    id: 'use-ticket',
    action: 'use',
    badge: 'Participación Activa',
    label: 'Usar mi Boleto Dorado ahora',
    sublabel:
      'Quiero participar con probabilidad de ganar uno de los obsequios de cocina (no es un premio asegurado) y conocer nuestro catálogo exclusivo.',
    points: 20,
  },
  {
    id: 'cede-ticket',
    action: 'cede',
    badge: 'Hasta $2,000 USD',
    label: 'Ceder mi Boleto Dorado a un amigo/familiar y compartir QR ($2,000 USD)',
    sublabel:
      'Abre el Folleto Dorado interactivo 3D, comparte tu código QR y multiplica tus probabilidades de ganar (no constituye un premio asegurado).',
    points: 12,
  },
];

const FUTURE_PRODUCTS: readonly ProductOptionItem[] = ROYAL_PRESTIGE_PRODUCTS.map((product) => ({
  id: product.key,
  productKey: product.key,
  value: product.value,
  label: product.label,
  shortLabel: product.shortLabel,
  description: product.description,
}));

const US_CREDIT_OPTIONS: readonly UsCreditOption[] = [
  {
    id: 'us-credit-yes',
    value: 'yes',
    shortLabel: 'Crédito establecido en EE. UU.',
    label: 'Sí, ya tengo crédito establecido en EE. UU.',
    sublabel: 'Cuento con tarjetas de crédito, financiamiento o historial crediticio activo.',
    tier: 'alto',
    minScore: 82,
    maxScore: 100,
  },
  {
    id: 'us-credit-building',
    value: 'building',
    shortLabel: 'Construyendo crédito en EE. UU.',
    label: 'Estoy empezando a construir mi crédito en EE. UU.',
    sublabel: 'Tengo historial reciente o estoy fortaleciendo mi perfil crediticio.',
    tier: 'medio',
    minScore: 52,
    maxScore: 72,
  },
  {
    id: 'us-credit-no',
    value: 'no',
    shortLabel: 'Sin crédito establecido en EE. UU.',
    label: 'Aún no he establecido crédito en EE. UU.',
    sublabel: 'Todavía no cuento con historial crediticio en Estados Unidos.',
    tier: 'basico',
    minScore: 20,
    maxScore: 42,
  },
];

export const QualificationQuiz: React.FC<QualificationQuizProps> = ({ leadName, onComplete }) => {
  const prefersReduced = useReducedMotion();
  const [stage, setStage] = useState<QuizStage>('who_cooks');
  const [pickedId, setPickedId] = useState<string | null>(null);

  const [whoCooks, setWhoCooks] = useState<HouseholdRoleOption | null>(null);
  const [householdWorkStatus, setHouseholdWorkStatus] = useState<HouseholdWorkStatus | null>(null);
  const [waterSource, setWaterSource] = useState<WaterSourceOption | null>(null);
  const [goldenTicketAction, setGoldenTicketAction] = useState<GoldenTicketAction | null>(null);
  const [selectedProductKeys, setSelectedProductKeys] = useState<RoyalProductKey[]>([]);

  const timerRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const firstName = leadName.trim().split(/\s+/)[0] || 'Invitado';

  const isCedePath = goldenTicketAction === 'cede' || pickedId === 'cede-ticket';
  const totalSteps = isCedePath ? 5 : 6;
  const currentStep = (() => {
    if (stage === 'who_cooks') return 1;
    if (stage === 'household_work') return 2;
    if (stage === 'water_source') return 3;
    if (stage === 'golden_ticket') return 4;
    if (stage === 'future_product') return 5;
    return totalSteps;
  })();

  const progressRatio = Math.min(1, currentStep / totalSteps);
  const stepLabel = stage === 'us_credit' ? 'Último paso' : `Paso ${currentStep} de ${totalSteps}`;

  const advanceWithDelay = (choiceId: string, callback: () => void) => {
    if (pickedId || completedRef.current) return;
    setPickedId(choiceId);
    const delayMs = prefersReduced ? 60 : 240;
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setPickedId(null);
      callback();
    }, delayMs);
  };

  const completeQuiz = (
    action: GoldenTicketAction,
    productKeys: RoyalProductKey[],
    creditOpt: UsCreditOption
  ) => {
    if (completedRef.current) return;
    completedRef.current = true;

    const cooksChoice = WHO_COOKS_OPTIONS.find((item) => item.value === whoCooks) ?? null;
    const workChoice =
      HOUSEHOLD_WORK_OPTIONS.find((item) => item.value === householdWorkStatus) ?? null;
    const waterChoice = WATER_SOURCE_OPTIONS.find((item) => item.value === waterSource) ?? null;

    const isCede = action === 'cede';
    const usesGoldenTicket = !isCede;

    const selectedProducts = usesGoldenTicket
      ? productKeys
          .map((key) => FUTURE_PRODUCTS.find((item) => item.productKey === key))
          .filter((item): item is ProductOptionItem => Boolean(item))
          .slice(0, 2)
      : [];

    const goldenTicketArticles =
      usesGoldenTicket && selectedProducts.length > 0
        ? selectedProducts.map((item) => item.value)
        : null;
    const goldenTicketArticle =
      goldenTicketArticles && goldenTicketArticles.length > 0
        ? goldenTicketArticles.join(' + ')
        : null;
    const desiredProductLabel =
      usesGoldenTicket && selectedProducts.length > 0
        ? selectedProducts.map((item) => item.value).join(' + ')
        : undefined;
    const selectedShortSummary =
      usesGoldenTicket && selectedProducts.length > 0
        ? selectedProducts.map((item) => item.shortLabel).join(' + ')
        : 'Compartir QR · Programa de Anfitrión';

    const cooksPts = cooksChoice?.points ?? 20;
    const workPts = workChoice?.points ?? 18;
    const waterPts = waterChoice?.points ?? 20;
    const ticketPts = isCede ? 12 : 20 + (selectedProducts.length >= 2 ? 10 : 5);
    const householdRatio = Math.min(1, Math.max(0, (cooksPts + workPts + waterPts + ticketPts) / 110));
    const score = Math.round(
      creditOpt.minScore + householdRatio * (creditOpt.maxScore - creditOpt.minScore)
    );
    const tier: CreditTier = creditOpt.tier;

    const householdProfileSummary = [
      creditOpt.shortLabel,
      cooksChoice ? `Cocina: ${cooksChoice.shortLabel}` : null,
      workChoice ? workChoice.label : null,
    ]
      .filter(Boolean)
      .join(' · ');

    const housingStatusSummary = [
      waterChoice ? `Agua: ${waterChoice.shortLabel}` : null,
      isCede ? 'Cede Boleto Dorado (QR)' : 'Usa Boleto Dorado',
    ]
      .filter(Boolean)
      .join(' · ');

    const payload: LeadQualification = {
      whoCooks: whoCooks ?? null,
      householdWorkStatus: householdWorkStatus ?? null,
      waterSource: waterSource ?? null,
      usesGoldenTicket,
      cedeGoldenTicket: isCede,
      goldenTicketArticles,
      goldenTicketArticle,
      ...(desiredProductLabel ? { desiredProduct: desiredProductLabel } : {}),
      usCreditEstablished: creditOpt.value,
      usCreditLabel: creditOpt.shortLabel,
      score,
      tier,
      creditProfile: householdProfileSummary || creditOpt.shortLabel,
      housingStatus: housingStatusSummary || 'Cualificación completada',
      investmentPriority: selectedShortSummary,
    };

    onComplete(payload);
  };

  const handleSelectWhoCooks = (opt: WhoCooksOption) => {
    advanceWithDelay(opt.id, () => {
      setWhoCooks(opt.value);
      setStage('household_work');
    });
  };

  const handleSelectHouseholdWork = (opt: HouseholdWorkOption) => {
    advanceWithDelay(opt.id, () => {
      setHouseholdWorkStatus(opt.value);
      setStage('water_source');
    });
  };

  const handleSelectWaterSource = (opt: WaterSourceItem) => {
    advanceWithDelay(opt.id, () => {
      setWaterSource(opt.value);
      setStage('golden_ticket');
    });
  };

  const handleSelectGoldenTicket = (opt: GoldenTicketOption) => {
    advanceWithDelay(opt.id, () => {
      setGoldenTicketAction(opt.action);
      if (opt.action === 'cede') {
        setSelectedProductKeys([]);
        setStage('us_credit');
      } else {
        setStage('future_product');
      }
    });
  };

  const handleToggleProduct = (productKey: RoyalProductKey) => {
    if (pickedId || completedRef.current) return;
    setSelectedProductKeys((prev) => {
      if (prev.includes(productKey)) {
        return prev.filter((item) => item !== productKey);
      }
      if (prev.length < 2) {
        return [...prev, productKey];
      }
      return [prev[1], productKey];
    });
  };

  const handleContinueFromProducts = () => {
    if (pickedId || completedRef.current || selectedProductKeys.length === 0) return;
    setStage('us_credit');
  };

  const handleSelectUsCredit = (opt: UsCreditOption) => {
    advanceWithDelay(opt.id, () => {
      completeQuiz(goldenTicketAction ?? 'use', selectedProductKeys, opt);
    });
  };

  const handleBack = () => {
    if (pickedId || completedRef.current) return;
    if (stage === 'household_work') {
      setStage('who_cooks');
    } else if (stage === 'water_source') {
      setStage('household_work');
    } else if (stage === 'golden_ticket') {
      setStage('water_source');
    } else if (stage === 'future_product') {
      setStage('golden_ticket');
    } else if (stage === 'us_credit') {
      setStage(goldenTicketAction === 'cede' ? 'golden_ticket' : 'future_product');
    }
  };

  const stageMotionProps = {
    initial: prefersReduced ? { opacity: 0 } : { opacity: 0, x: 22 },
    animate: { opacity: 1, x: 0 },
    exit: prefersReduced ? { opacity: 0 } : { opacity: 0, x: -22 },
    transition: { duration: prefersReduced ? 0.12 : 0.26, ease: [0.22, 1, 0.36, 1] as const },
  };

  return (
    <motion.div
      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -20, scale: 0.97 }}
      transition={{ duration: prefersReduced ? 0.15 : 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="relative w-full max-w-[560px] mx-auto"
    >
      <div className="relative overflow-hidden rounded-[26px] sm:rounded-[32px] bg-[#FFFDF9]/82 backdrop-blur-xl border border-[#DFC9AB]/80 autumn-card-shadow px-4 py-5 sm:px-9 sm:py-9">
        <div className="pointer-events-none absolute inset-2 sm:inset-2.5 rounded-[20px] sm:rounded-[24px] border border-[#E6D5BF]/60" />
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#8C3318] via-[#E5AE4E] to-[#B84A27]" />

        {/* Progress header + bar */}
        <div className="relative z-10 mb-5 sm:mb-6">
          <div className="mb-2 flex items-center justify-between gap-2 text-[11px] sm:text-xs font-semibold">
            <span className="min-w-0 truncate text-[#8C4A19]">Hola, {firstName}</span>
            <span className="shrink-0 rounded-full border border-[#E5C17B]/70 bg-[#FFF6E3] px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#7A3F12] tabular-nums">
              {stepLabel}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E8DAC5]">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#8C3318] via-[#C88A2B] to-[#E5AE4E]"
              animate={{ width: `${Math.round(progressRatio * 100)}%` }}
              transition={{ duration: prefersReduced ? 0.05 : 0.35, ease: 'easeOut' }}
            />
          </div>
        </div>

        <AnimatePresence mode="wait">
          {stage === 'who_cooks' && (
            <motion.div key="stage-who-cooks" {...stageMotionProps} className="relative z-10">
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#E5C17B]/75 bg-[#FFF4DC] px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#8C4A19]">
                <ChefHat className="h-3.5 w-3.5 shrink-0" />
                <span>Tu cocina en casa</span>
              </div>
              <h2 className="font-serif text-[20px] sm:text-[26px] font-semibold text-[#22150E] leading-snug break-words">
                ¿Quién cocina en su casa: usted, su esposo/a o ambos?
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-[#5C4332]">
                Selecciona una opción para personalizar tu experiencia y avanzar en tu participación.
              </p>

              <div className="mt-4 sm:mt-5 space-y-2.5 sm:space-y-3">
                {WHO_COOKS_OPTIONS.map((opt) => {
                  const selected = pickedId === opt.id || whoCooks === opt.value;
                  const Icon = opt.icon;
                  return (
                    <motion.button
                      key={opt.id}
                      type="button"
                      whileHover={prefersReduced ? undefined : { y: -2 }}
                      whileTap={prefersReduced ? undefined : { scale: 0.985 }}
                      onClick={() => handleSelectWhoCooks(opt)}
                      className={`min-h-[58px] w-full rounded-2xl border p-3.5 sm:p-4 text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        selected
                          ? 'border-[#8C3318] bg-[#FAF0E0] ring-2 ring-[#C88A2B]/35'
                          : 'border-[#DFCBB3] bg-[#FCF8F2]/90 hover:border-[#C88A2B] hover:bg-white'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <span
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                            selected
                              ? 'border-[#C88A2B] bg-[#FFF4DC] text-[#8C3318]'
                              : 'border-[#E6D5BF] bg-[#FAF3E8] text-[#7A5236]'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[15px] sm:text-base font-semibold text-[#22150E] leading-snug break-words">
                            {opt.label}
                          </p>
                          <p className="mt-0.5 text-xs text-[#6E5341] leading-relaxed break-words">
                            {opt.sublabel}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'border-[#8C3318] bg-[#8C3318] text-white'
                            : 'border-[#C6A787] bg-white'
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {stage === 'household_work' && (
            <motion.div key="stage-household-work" {...stageMotionProps} className="relative z-10">
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#E5C17B]/75 bg-[#FFF4DC] px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#8C4A19]">
                <Briefcase className="h-3.5 w-3.5 shrink-0" />
                <span>Organización del hogar</span>
              </div>
              <h2 className="font-serif text-[20px] sm:text-[26px] font-semibold text-[#22150E] leading-snug break-words">
                ¿Trabaja uno solo o los dos?
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-[#5C4332]">
                ¿Trabajan los dos en el hogar o solo una persona?
              </p>

              <div className="mt-4 sm:mt-5 space-y-2.5 sm:space-y-3">
                {HOUSEHOLD_WORK_OPTIONS.map((opt) => {
                  const selected = pickedId === opt.id || householdWorkStatus === opt.value;
                  const Icon = opt.icon;
                  return (
                    <motion.button
                      key={opt.id}
                      type="button"
                      whileHover={prefersReduced ? undefined : { y: -2 }}
                      whileTap={prefersReduced ? undefined : { scale: 0.985 }}
                      onClick={() => handleSelectHouseholdWork(opt)}
                      className={`min-h-[60px] w-full rounded-2xl border p-3.5 sm:p-4 text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        selected
                          ? 'border-[#8C3318] bg-[#FAF0E0] ring-2 ring-[#C88A2B]/35'
                          : 'border-[#DFCBB3] bg-[#FCF8F2]/90 hover:border-[#C88A2B] hover:bg-white'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <span
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                            selected
                              ? 'border-[#C88A2B] bg-[#FFF4DC] text-[#8C3318]'
                              : 'border-[#E6D5BF] bg-[#FAF3E8] text-[#7A5236]'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[15px] sm:text-base font-semibold text-[#22150E] leading-snug break-words">
                            {opt.label}
                          </p>
                          <p className="mt-0.5 text-xs text-[#6E5341] leading-relaxed break-words">
                            {opt.sublabel}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'border-[#8C3318] bg-[#8C3318] text-white'
                            : 'border-[#C6A787] bg-white'
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {stage === 'water_source' && (
            <motion.div key="stage-water-source" {...stageMotionProps} className="relative z-10">
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#E5C17B]/75 bg-[#FFF4DC] px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#8C4A19]">
                <Droplets className="h-3.5 w-3.5 shrink-0" />
                <span>Agua en tu hogar</span>
              </div>
              <h2 className="font-serif text-[20px] sm:text-[26px] font-semibold text-[#22150E] leading-snug break-words">
                ¿Ustedes compran agua o se la beben de la llave, grifo, sink o plumilla?
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-[#5C4332]">
                Indícanos cómo obtienen habitualmente el agua para beber en casa.
              </p>

              <div className="mt-4 sm:mt-5 space-y-2.5 sm:space-y-3">
                {WATER_SOURCE_OPTIONS.map((opt) => {
                  const selected = pickedId === opt.id || waterSource === opt.value;
                  const Icon = opt.icon;
                  return (
                    <motion.button
                      key={opt.id}
                      type="button"
                      whileHover={prefersReduced ? undefined : { y: -2 }}
                      whileTap={prefersReduced ? undefined : { scale: 0.985 }}
                      onClick={() => handleSelectWaterSource(opt)}
                      className={`min-h-[60px] w-full rounded-2xl border p-3.5 sm:p-4 text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        selected
                          ? 'border-[#8C3318] bg-[#FAF0E0] ring-2 ring-[#C88A2B]/35'
                          : 'border-[#DFCBB3] bg-[#FCF8F2]/90 hover:border-[#C88A2B] hover:bg-white'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <span
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                            selected
                              ? 'border-[#C88A2B] bg-[#FFF4DC] text-[#8C3318]'
                              : 'border-[#E6D5BF] bg-[#FAF3E8] text-[#7A5236]'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[15px] sm:text-base font-semibold text-[#22150E] leading-snug break-words">
                            {opt.label}
                          </p>
                          <p className="mt-0.5 text-xs text-[#6E5341] leading-relaxed break-words">
                            {opt.sublabel}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'border-[#8C3318] bg-[#8C3318] text-white'
                            : 'border-[#C6A787] bg-white'
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {stage === 'golden_ticket' && (
            <motion.div key="stage-golden-ticket" {...stageMotionProps} className="relative z-10">
              {/* Gleaming Metallic Mini-Ticket VIP Header Badge */}
              <motion.div
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 340, damping: 22 }}
                className="relative inline-flex max-w-full flex-wrap items-center gap-1.5 sm:gap-2 overflow-hidden rounded-full border border-[#E5AE4E] bg-gradient-to-r from-[#2A150A] via-[#593112] to-[#2A150A] px-3 sm:px-3.5 py-1.5 text-[10px] sm:text-[10.5px] font-bold uppercase tracking-[0.12em] sm:tracking-[0.16em] text-[#FEF08A] shadow-[0_10px_24px_-10px_rgba(140,74,25,0.65)] mb-3"
              >
                {!prefersReduced && (
                  <motion.span
                    aria-hidden="true"
                    animate={{ x: ['-140%', '260%'] }}
                    transition={{
                      duration: 2.1,
                      repeat: Infinity,
                      repeatDelay: 2.2,
                      ease: 'easeInOut',
                    }}
                    className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent"
                  />
                )}
                <Sparkles className="relative h-3.5 w-3.5 shrink-0 text-[#FDE047]" />
                <span className="relative">Boleto Dorado VIP · Participación Exclusiva</span>
              </motion.div>

              <h2 className="font-serif text-[20px] sm:text-[26px] font-semibold text-[#22150E] leading-snug break-words">
                ¿Cómo deseas usar tu <span className="gold-foil-text font-bold">Boleto Dorado</span>?
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-[#5C4332] leading-relaxed">
                Si en un futuro tuviera la oportunidad de utilizar nuestro bono especial, ¿lo
                utilizaría con algún producto de nuestro catálogo exclusivo o prefiere cederlo a un
                amigo o familiar?
              </p>

              <div className="mt-4 sm:mt-5 space-y-3">
                {GOLDEN_TICKET_OPTIONS.map((opt, idx) => {
                  const selected = pickedId === opt.id || goldenTicketAction === opt.action;
                  const isCede = opt.action === 'cede';
                  return (
                    <motion.button
                      key={opt.id}
                      type="button"
                      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        type: 'spring',
                        stiffness: 320,
                        damping: 24,
                        delay: prefersReduced ? 0 : idx * 0.08,
                      }}
                      whileHover={prefersReduced ? undefined : { y: -2.5, scale: 1.01 }}
                      whileTap={prefersReduced ? undefined : { scale: 0.975 }}
                      onClick={() => handleSelectGoldenTicket(opt)}
                      className={`group relative overflow-hidden min-h-[64px] w-full rounded-2xl border p-3.5 sm:p-4 text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        selected
                          ? 'border-[#B8791F] bg-gradient-to-r from-[#FFF6E0] via-[#FAF0DC] to-[#FFF6E0] ring-2 ring-[#E5AE4E]/55 shadow-[0_12px_28px_-10px_rgba(200,138,43,0.45)]'
                          : isCede
                            ? 'border-[#D8A54B]/80 bg-gradient-to-r from-[#2A150B] via-[#3A1E10] to-[#231108] text-[#FFFDF9] shadow-[0_14px_30px_-12px_rgba(34,21,14,0.65)] hover:border-[#FEF08A]'
                            : 'border-[#DFCBB3] bg-[#FCF8F2]/95 hover:border-[#C88A2B] hover:bg-white hover:shadow-[0_10px_24px_-12px_rgba(200,138,43,0.35)]'
                      }`}
                    >
                      {isCede && !prefersReduced && (
                        <motion.span
                          aria-hidden="true"
                          animate={{ x: ['-140%', '260%'] }}
                          transition={{
                            duration: 2.6,
                            repeat: Infinity,
                            repeatDelay: 2.8,
                            ease: 'easeInOut',
                          }}
                          className="pointer-events-none absolute inset-y-0 left-0 w-1/4 -skew-x-12 bg-gradient-to-r from-transparent via-[#FEF08A]/18 to-transparent"
                        />
                      )}
                      <div className="relative flex items-start gap-3 min-w-0 flex-1">
                        <span
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                            isCede && !selected
                              ? 'border-[#F4CA73]/50 bg-[#E5AE4E]/15 text-[#FEF08A]'
                              : 'border-[#E5C17B] bg-[#FFF4DC] text-[#8C4A19]'
                          }`}
                        >
                          {isCede ? <Share2 className="h-4 w-4" /> : <Gift className="h-4 w-4" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] mb-1 ${
                              isCede && !selected
                                ? 'bg-[#E5AE4E]/20 border border-[#FDE68A]/45 text-[#FEF08A]'
                                : 'bg-[#FAF0E0] border border-[#E5C17B]/75 text-[#8C4A19]'
                            }`}
                          >
                            {opt.badge}
                          </span>
                          <p
                            className={`text-sm sm:text-[15px] font-semibold leading-snug break-words ${
                              isCede && !selected ? 'text-[#FFFDF9]' : 'text-[#22150E]'
                            }`}
                          >
                            {opt.label}
                          </p>
                          <p
                            className={`mt-1 text-xs leading-relaxed break-words ${
                              isCede && !selected ? 'text-[#E3CEB6]' : 'text-[#6E5341]'
                            }`}
                          >
                            {opt.sublabel}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'border-[#8C3318] bg-[#8C3318] text-white'
                            : isCede
                              ? 'border-[#F4CA73]/60 bg-[#1B0E07]/70'
                              : 'border-[#C6A787] bg-white'
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {stage === 'future_product' && (
            <motion.div key="stage-future-product" {...stageMotionProps} className="relative z-10">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5C17B]/75 bg-[#FFF4DC] px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#8C4A19]">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span>Catálogo Royal Prestige</span>
                </span>
                <span className="text-[11px] font-bold text-[#7A3F12] tabular-nums">
                  {selectedProductKeys.length}/2 seleccionados
                </span>
              </div>

              <h2 className="font-serif text-[20px] sm:text-[25px] font-semibold text-[#22150E] leading-snug break-words">
                En un futuro, ¿qué producto le gustaría tener en su casa?
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-[#5C4332]">
                Puedes seleccionar 1 o hasta 2 artículos de nuestra colección exclusiva.
              </p>

              <div className="mt-4 sm:mt-5 space-y-2.5">
                {FUTURE_PRODUCTS.map((opt) => {
                  const selectedIdx = selectedProductKeys.indexOf(opt.productKey);
                  const selected = selectedIdx !== -1;
                  return (
                    <motion.button
                      key={opt.id}
                      type="button"
                      whileHover={prefersReduced ? undefined : { y: -1.5 }}
                      whileTap={prefersReduced ? undefined : { scale: 0.985 }}
                      onClick={() => handleToggleProduct(opt.productKey)}
                      aria-pressed={selected}
                      className={`min-h-[68px] sm:min-h-[74px] w-full rounded-2xl border px-3 sm:px-4 py-2.5 sm:py-3 text-left transition-all cursor-pointer flex items-center justify-between gap-2.5 sm:gap-3.5 ${
                        selected
                          ? 'border-[#8C3318] bg-[#FAF0E0] ring-2 ring-[#C88A2B]/35'
                          : 'border-[#DFCBB3] bg-[#FCF8F2]/90 hover:border-[#C88A2B] hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
                        <span
                          className={`flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                            selected
                              ? 'border-[#D9A75A] bg-[#FFFDF9] shadow-xs'
                              : 'border-[#EAD9C2] bg-[#FAF3E8]'
                          }`}
                        >
                          <RoyalProductIcon
                            productKey={opt.productKey}
                            className="h-10 w-10 sm:h-11 sm:w-11 shrink-0"
                          />
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="block text-sm sm:text-[15px] font-bold text-[#22150E] leading-snug break-words">
                            {opt.shortLabel}
                          </span>
                          <span className="mt-0.5 block text-[11.5px] sm:text-xs font-medium text-[#6E5341] leading-snug break-words">
                            {opt.description}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`flex h-6 min-w-[24px] shrink-0 items-center justify-center rounded-full border px-1.5 text-[11px] font-bold tabular-nums ${
                          selected
                            ? 'border-[#8C3318] bg-[#8C3318] text-white'
                            : 'border-[#C6A787] bg-white text-transparent'
                        }`}
                      >
                        {selected ? `#${selectedIdx + 1}` : <Check className="h-3 w-3 opacity-0" />}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              <div className="mt-4 sm:mt-5">
                <motion.button
                  type="button"
                  disabled={selectedProductKeys.length === 0}
                  whileHover={
                    prefersReduced || selectedProductKeys.length === 0 ? undefined : { y: -1.5 }
                  }
                  whileTap={
                    prefersReduced || selectedProductKeys.length === 0
                      ? undefined
                      : { scale: 0.985 }
                  }
                  onClick={handleContinueFromProducts}
                  className={`min-h-[48px] w-full rounded-2xl px-5 py-3 text-sm sm:text-[15px] font-bold transition-all inline-flex items-center justify-center gap-2 ${
                    selectedProductKeys.length > 0
                      ? 'bg-gradient-to-r from-[#7A2711] via-[#A63A17] to-[#C88A2B] text-white shadow-[0_12px_24px_-10px_rgba(140,51,24,0.65)] hover:brightness-105 cursor-pointer'
                      : 'border border-[#E2D0BA] bg-[#F3E9DC] text-[#9A816E] cursor-not-allowed'
                  }`}
                >
                  <span>
                    {selectedProductKeys.length === 0
                      ? 'Selecciona 1 o 2 productos para continuar'
                      : selectedProductKeys.length === 1
                        ? 'Continuar con 1 producto'
                        : 'Continuar con 2 productos'}
                  </span>
                  {selectedProductKeys.length > 0 && <ArrowRight className="h-4 w-4 shrink-0" />}
                </motion.button>
              </div>
            </motion.div>
          )}

          {stage === 'us_credit' && (
            <motion.div key="stage-us-credit" {...stageMotionProps} className="relative z-10">
              <span className="inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-full border border-[#E5C17B] bg-[#FFF4DC] px-2.5 py-0.5 text-[10.5px] sm:text-[11px] font-bold uppercase tracking-[0.1em] sm:tracking-[0.12em] text-[#8C4A19] mb-2">
                <CreditCard className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {goldenTicketAction === 'cede'
                    ? 'Último paso · Para abrir tu Folleto Dorado'
                    : 'Último paso · Para elegir tu cajita participante'}
                </span>
              </span>
              <h2 className="font-serif text-[20px] sm:text-[26px] font-semibold text-[#22150E] leading-snug break-words">
                ¿Has establecido historial de crédito en Estados Unidos?
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-[#5C4332]">
                Esta información es confidencial y nos ayuda a personalizar los beneficios disponibles
                para ti.
              </p>

              <div className="mt-4 sm:mt-5 space-y-2.5 sm:space-y-3">
                {US_CREDIT_OPTIONS.map((opt) => {
                  const selected = pickedId === opt.id;
                  return (
                    <motion.button
                      key={opt.id}
                      type="button"
                      whileHover={prefersReduced ? undefined : { y: -2 }}
                      whileTap={prefersReduced ? undefined : { scale: 0.985 }}
                      onClick={() => handleSelectUsCredit(opt)}
                      className={`min-h-[58px] w-full rounded-2xl border p-3.5 sm:p-4 text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        selected
                          ? 'border-[#8C3318] bg-[#FAF0E0] ring-2 ring-[#C88A2B]/35'
                          : 'border-[#DFCBB3] bg-[#FCF8F2]/90 hover:border-[#C88A2B] hover:bg-white'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm sm:text-[15px] font-semibold text-[#22150E] leading-snug break-words">
                          {opt.label}
                        </p>
                        <p className="mt-1 text-xs text-[#6E5341] leading-relaxed break-words">
                          {opt.sublabel}
                        </p>
                      </div>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'border-[#8C3318] bg-[#8C3318] text-white'
                            : 'border-[#C6A787] bg-white'
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {stage !== 'who_cooks' && (
          <div className="relative z-10 mt-5 sm:mt-6 pt-3.5 sm:pt-4 border-t border-[#E8DAC5] flex justify-start">
            <button
              type="button"
              disabled={Boolean(pickedId)}
              onClick={handleBack}
              className="min-h-[44px] -ml-2.5 px-3 py-2 rounded-xl inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold text-[#5C4332] hover:text-[#22150E] hover:bg-[#FAF3E8]/80 transition-colors cursor-pointer disabled:opacity-50"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              Pregunta anterior
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
};
