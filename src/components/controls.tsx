// Controlli condivisi tra le schermate del gioco

export function Arrow() {
  return (
    <svg className="arrow" width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path
        d="M3 9h11m-4-4.5L14.5 9 10 13.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export type StepperProps = {
  id: string;
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
};

export function Stepper({ id, label, hint, value, min, max, onChange }: StepperProps) {
  return (
    <div className="flex items-center justify-between gap-4" role="group" aria-labelledby={`${id}-label`}>
      <div>
        <p id={`${id}-label`} className="font-medium">
          {label}
        </p>
        {hint && <p className="text-sm text-muted">{hint}</p>}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="step-btn"
          onClick={() => onChange(value - 1)}
          disabled={value <= min}
          aria-label={`${label}: meno`}
        >
          −
        </button>
        <output id={id} aria-live="polite" className="w-10 text-center font-mono text-2xl font-medium tabular-nums">
          {value}
        </output>
        <button
          type="button"
          className="step-btn"
          onClick={() => onChange(value + 1)}
          disabled={value >= max}
          aria-label={`${label}: più`}
        >
          +
        </button>
      </div>
    </div>
  );
}
