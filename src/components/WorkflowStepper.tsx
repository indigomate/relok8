import type { CSSProperties } from 'react';
import { Check } from 'lucide-react';

export interface WorkflowStepperStage {
  title: string;
  description?: string;
}

interface WorkflowStepperProps {
  steps: WorkflowStepperStage[];
  activeStep: number;
  completed?: boolean[];
  onStepChange?: (step: number) => void;
  label: string;
  compact?: boolean;
  className?: string;
  statusLabel?: (step: number, complete: boolean, active: boolean) => string;
}

export function WorkflowStepper({
  steps,
  activeStep,
  completed,
  onStepChange,
  label,
  compact = false,
  className = '',
  statusLabel,
}: WorkflowStepperProps) {
  if (!steps.length) return null;
  const clampedActive = Math.max(0, Math.min(activeStep, steps.length));

  return (
    <nav
      className={`r8-premium-stepper ${compact ? 'is-compact' : ''} ${className}`.trim()}
      aria-label={label}
      style={{ '--r8-step-count': steps.length } as CSSProperties}
    >
      <ol className="r8-stepper-list">
        {steps.map((step, index) => {
          const isActive = index === clampedActive;
          const isComplete = completed?.[index] ?? index < clampedActive;
          const StepTag = onStepChange ? 'button' : 'span';
          return (
            <li key={`${step.title}-${index}`} className="r8-stepper-item">
              {index > 0 && (
                <span className={`r8-stepper-connector ${completed?.[index - 1] ?? index <= clampedActive ? 'is-complete' : ''}`} aria-hidden="true">
                  <span />
                </span>
              )}
              <StepTag
                {...(onStepChange ? { type: 'button' as const, onClick: () => onStepChange(index) } : {})}
                className={`r8-stepper-stage ${isActive ? 'is-active' : ''} ${isComplete ? 'is-complete' : ''}`}
                aria-current={isActive ? 'step' : undefined}
                aria-label={`${step.title}${statusLabel ? `, ${statusLabel(index, isComplete, isActive)}` : ''}`}
              >
                <span className="r8-stepper-marker" aria-hidden="true">
                  {isComplete ? <Check size={15} strokeWidth={2.6} /> : index + 1}
                </span>
                <span className="r8-stepper-copy">
                  <strong>{step.title}</strong>
                  {!compact && step.description && <small>{step.description}</small>}
                  {statusLabel && <small className="r8-stepper-status">{statusLabel(index, isComplete, isActive)}</small>}
                </span>
              </StepTag>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
