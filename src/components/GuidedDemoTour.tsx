import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import {
  AppRoute,
  ComputedProduct,
  DemoFilter,
  HERO_PRODUCT_ID,
  RowDecision,
  formatINR,
} from '../engine';

interface TourStepConfig {
  stepNumber: number;
  title: string;
  body: string;
  route: AppRoute;
  selector: string;
  actionLabel?: string;
}

const TOUR_STEPS: TourStepConfig[] = [
  {
    stepNumber: 1,
    title: 'Load the sample CSV',
    body: 'Start by loading GreenLeaf Organics’ 14-SKU sample CSV (synthetic). Price Pulse parses every product, cost, stock level, and 6-month price & sales history locally in milliseconds.',
    route: 'overview',
    selector: '[data-tour="upload-csv"]',
    actionLabel: 'Re-run sample CSV load',
  },
  {
    stepNumber: 2,
    title: 'See price position for every product',
    body: 'This Overview chart plots all 14 products against the unit-matched market median (horizontal axis) and 3-month sales trend (vertical axis).',
    route: 'overview',
    selector: '[data-tour="price-position"]',
  },
  {
    stepNumber: 3,
    title: 'Inspect an overpriced product',
    body: 'Cold-Pressed Coconut Oil (1 L) sits above the market median at ₹520 while 3-month sales dropped 18%. Price Pulse flags it Overpriced and suggests ₹469.',
    route: 'products',
    selector: '#demo-row-coconut-oil-1l',
  },
  {
    stepNumber: 4,
    title: 'Spot an underpriced bestseller',
    body: 'Organic Jaggery Powder (500 g) is priced at ₹140—below the ₹162 median—while sales jumped +22%. Price Pulse recommends raising it to ₹158.',
    route: 'products',
    selector: '#demo-row-jaggery-powder-500g',
  },
  {
    stepNumber: 5,
    title: 'Read the reason and calculation',
    body: 'Open any product row to see plain-language reasons, unit-normalised competitor dots (excluding off-product matches under 60), and the exact formula.',
    route: 'products',
    selector: '[data-tour="drawer-calculation"]',
  },
  {
    stepNumber: 6,
    title: 'Run a what-if (and test the margin floor)',
    body: 'Drag the simulator slider or try setting ₹400 below the ₹440 guardrail floor—Price Pulse locks the recommendation at the floor so you never sell below your minimum margin.',
    route: 'products',
    selector: '[data-tour="drawer-whatif"]',
    actionLabel: 'Try ₹400 (clamped to floor)',
  },
  {
    stepNumber: 7,
    title: 'Check 6-month price trends and verdicts',
    body: 'Review how your selling prices moved alongside the market median over 6 months, and inspect "Did it work?" verdicts showing what happened to units and profit after past changes.',
    route: 'trends',
    selector: '[data-tour="trends-main-chart"]',
  },
  {
    stepNumber: 8,
    title: 'Accept a recommendation and watch KPIs update',
    body: 'Click Accept on a product (or Accept all on Overview) to immediately update your simulated projected gross margin and accepted-decisions KPI.',
    route: 'overview',
    selector: '[data-tour="overview-kpis"]',
    actionLabel: 'Accept Coconut Oil now',
  },
];

export function GuidedDemoTour({
  stepIndex,
  onChangeStep,
  onClose,
  onNavigateApp,
  onSetProductFilter,
  onSetOpenDrawerId,
  onLoadSampleCsv,
  onTryBelowFloorWhatIf,
  onAcceptProduct,
  computedProducts,
  decisions,
}: {
  stepIndex: number | null;
  onChangeStep: (next: number) => void;
  onClose: () => void;
  onNavigateApp: (route: AppRoute) => void;
  onSetProductFilter: (filter: DemoFilter) => void;
  onSetOpenDrawerId: (id: string | null) => void;
  onLoadSampleCsv: () => void;
  onTryBelowFloorWhatIf: (productId: string, attemptedPrice: number) => void;
  onAcceptProduct: (productId: string) => void;
  computedProducts: ComputedProduct[];
  decisions: Record<string, RowDecision>;
}) {
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [stepFeedback, setStepFeedback] = useState<string | null>(null);

  const step = stepIndex !== null ? TOUR_STEPS[stepIndex] : null;

  useEffect(() => {
    if (stepIndex === null || !step) return;
    setStepFeedback(null);

    onNavigateApp(step.route);

    if (step.stepNumber === 3 || step.stepNumber === 4) {
      onSetProductFilter('all');
      onSetOpenDrawerId(null);
    } else if (step.stepNumber === 5 || step.stepNumber === 6) {
      onSetProductFilter('all');
      onSetOpenDrawerId(HERO_PRODUCT_ID);
    }

    const findAndMeasure = () => {
      const el = document.querySelector(step.selector);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        window.setTimeout(() => {
          const rect = el.getBoundingClientRect();
          setTargetRect(rect);
        }, 240);
      } else {
        setTargetRect(null);
      }
    };

    const timer = window.setTimeout(findAndMeasure, 140);
    const onResizeOrScroll = () => {
      const el = document.querySelector(step.selector);
      if (el) setTargetRect(el.getBoundingClientRect());
    };
    window.addEventListener('resize', onResizeOrScroll);
    window.addEventListener('scroll', onResizeOrScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', onResizeOrScroll);
      window.removeEventListener('scroll', onResizeOrScroll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIndex]);

  useEffect(() => {
    if (stepIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [stepIndex, onClose]);

  if (stepIndex === null || !step) return null;

  const coconut = computedProducts.find((p) => p.raw.id === HERO_PRODUCT_ID);

  const handleStepAction = () => {
    if (step.stepNumber === 1) {
      onLoadSampleCsv();
      setStepFeedback(`Loaded ${computedProducts.length}-SKU GreenLeaf sample CSV and measured calculation timing.`);
    } else if (step.stepNumber === 6 && coconut) {
      onTryBelowFloorWhatIf(coconut.raw.id, 400);
      setStepFeedback(
        `Attempted ₹400 — clamped automatically to your ${formatINR(coconut.floorPrice)} margin floor.`
      );
    } else if (step.stepNumber === 8 && coconut) {
      onAcceptProduct(coconut.raw.id);
      setStepFeedback(
        decisions[coconut.raw.id] === 'accepted'
          ? `${coconut.raw.name} is already Accepted — watch the KPIs above.`
          : `Accepted ${formatINR(coconut.recommendedPrice)} for ${coconut.raw.name}! KPIs updated.`
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="guided-tour-title"
      className="fixed inset-0 z-50 pointer-events-none"
    >
      {/* Highlight ring around real DOM element */}
      {targetRect && (
        <div
          aria-hidden="true"
          style={{
            top: Math.max(4, targetRect.top - 6),
            left: Math.max(4, targetRect.left - 6),
            width: Math.min(window.innerWidth - 8, targetRect.width + 12),
            height: targetRect.height + 12,
          }}
          className="fixed rounded-[12px] border-[3px] border-[#FFC93C] shadow-[0_0_0_9999px_rgba(16,27,63,0.42)] transition-all duration-200 pointer-events-none"
        />
      )}

      {/* Docked tour control card (works cleanly on mobile 360px and desktop) */}
      <div className="fixed bottom-4 left-3 right-3 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[400px] pointer-events-auto rounded-[16px] border-2 border-[#101B3F] bg-[#FFFFFF] p-4 sm:p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-block rounded-[6px] bg-[#FFC93C] px-2.5 py-0.5 text-[12px] font-bold text-[#101B3F] tabular-price">
              Guided demo · Step {step.stepNumber} of {TOUR_STEPS.length}
            </span>
            <h2
              id="guided-tour-title"
              className="mt-2 font-display text-[18px] font-extrabold text-[#101B3F]"
            >
              {step.title}
            </h2>
          </div>

          <button
            type="button"
            data-action="tour-close"
            aria-label="Skip guided demo"
            onClick={onClose}
            className="rounded-[6px] p-1.5 text-[#101B3F] hover:bg-[#E6EDFA]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 text-[14px] leading-[1.55] text-[#2D3A5F]">
          {step.body}
        </p>

        {step.actionLabel && (
          <div className="mt-3">
            <button
              type="button"
              data-action="tour-step-action"
              onClick={handleStepAction}
              className="rounded-[6px] border border-[#2B4FD8] bg-[#E6EDFA] px-3 py-1.5 text-[13px] font-bold text-[#101B3F] hover:bg-[#2B4FD8] hover:text-white transition-colors"
            >
              {step.actionLabel}
            </button>
          </div>
        )}

        {stepFeedback && (
          <p className="mt-2.5 rounded-[6px] bg-[#F4F7FC] border border-[#D5DEF0] px-3 py-2 text-[12.5px] font-semibold text-[#15803D]">
            {stepFeedback}
          </p>
        )}

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#D5DEF0] pt-3">
          <button
            type="button"
            data-action="tour-skip"
            onClick={onClose}
            className="text-[13px] font-semibold text-[#3D4A6B] hover:text-[#101B3F] hover:underline"
          >
            Skip
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-action="tour-back"
              disabled={stepIndex === 0}
              onClick={() => onChangeStep(Math.max(0, stepIndex - 1))}
              className="inline-flex items-center gap-1 rounded-[6px] border border-[#D5DEF0] bg-[#FFFFFF] px-3 py-1.5 text-[13px] font-semibold text-[#101B3F] disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>

            {stepIndex < TOUR_STEPS.length - 1 ? (
              <button
                type="button"
                data-action="tour-next"
                onClick={() => onChangeStep(stepIndex + 1)}
                className="inline-flex items-center gap-1 rounded-[6px] bg-[#2B4FD8] px-3.5 py-1.5 text-[13px] font-semibold text-white hover:bg-[#2240B5]"
              >
                <span>Next</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                data-action="tour-finish"
                onClick={onClose}
                className="rounded-[6px] bg-[#15803D] px-3.5 py-1.5 text-[13px] font-semibold text-white hover:opacity-95"
              >
                Finish tour
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
