import { useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Lightbulb,
  X,
} from 'lucide-react';
import {
  WALKTHROUGH_STEPS,
  type WalkthroughActionType,
} from '../utils/walkthroughSteps';

interface WalkthroughTourProps {
  open: boolean;
  stepIndex: number;
  onChangeStep: (nextIndex: number) => void;
  onTriggerAction: (action: WalkthroughActionType) => void;
  onClose: (completed: boolean) => void;
}

export function WalkthroughTour({
  open,
  stepIndex,
  onChangeStep,
  onTriggerAction,
  onClose,
}: WalkthroughTourProps) {
  const total = WALKTHROUGH_STEPS.length;
  const step = WALKTHROUGH_STEPS[stepIndex] ?? WALKTHROUGH_STEPS[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === total - 1;

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === 'Escape') {
        onClose(false);
      } else if (e.key === 'ArrowRight' && !isLast) {
        onChangeStep(stepIndex + 1);
      } else if (e.key === 'ArrowLeft' && !isFirst) {
        onChangeStep(stepIndex - 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, stepIndex, isFirst, isLast, onChangeStep, onClose]);

  if (!open || !step) return null;

  const progressPercent = Math.round(((stepIndex + 1) / total) * 100);

  return (
    <aside
      role="dialog"
      aria-modal="false"
      aria-labelledby="walkthrough-step-title"
      aria-label="Interactive App Walkthrough"
      className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-[420px] z-40 bg-white border border-slate-300 rounded-xl shadow-2xl overflow-hidden"
    >
      {/* Top Progress Bar */}
      <div className="h-1 bg-slate-100 w-full">
        <div
          className="h-full bg-blue-700 transition-all duration-200"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Header */}
      <div className="px-5 pt-4 pb-3 border-b border-slate-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
          <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="font-mono tabular-nums">
            App Tour · Step {stepIndex + 1} of {total}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onClose(false)}
          aria-label="Close app tour"
          className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Body */}
      <div className="p-5 space-y-3.5">
        <h2
          id="walkthrough-step-title"
          className="font-display text-base font-bold text-slate-900"
        >
          {step.title}
        </h2>

        <p className="text-sm text-slate-600 leading-relaxed">{step.description}</p>

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed">
          <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{step.tip}</span>
        </div>

        {step.actionLabel && step.actionType && (
          <button
            type="button"
            onClick={() => onTriggerAction(step.actionType!)}
            className="w-full py-2 px-3 text-xs font-semibold text-blue-700 bg-blue-50/70 border border-blue-200 rounded-lg hover:bg-blue-100/70 transition-colors cursor-pointer"
          >
            {step.actionLabel}
          </button>
        )}
      </div>

      {/* Footer Navigation */}
      <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
        {/* Step Jump Dots */}
        <div className="flex items-center gap-1.5" role="tablist" aria-label="Tour steps">
          {WALKTHROUGH_STEPS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={idx === stepIndex}
              aria-label={`Go to ${s.title}`}
              onClick={() => onChangeStep(idx)}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                idx === stepIndex
                  ? 'w-5 bg-blue-700'
                  : idx < stepIndex
                  ? 'w-2 bg-blue-300 hover:bg-blue-400'
                  : 'w-2 bg-slate-300 hover:bg-slate-400'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isFirst && (
            <button
              type="button"
              onClick={() => onChangeStep(stepIndex - 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>
          )}

          {isLast ? (
            <button
              type="button"
              onClick={() => onClose(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Finish Tour</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onChangeStep(stepIndex + 1)}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Next</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
