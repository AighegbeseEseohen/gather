interface Option<T extends string> {
  value: T;
  label: string;
}

export function Chips<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  variant = "jade",
}: {
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
  ariaLabel: string;
  variant?: "jade" | "ghost";
}) {
  return (
    <div className={`chips chips-${variant}`} role="radiogroup" aria-label={ariaLabel}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          className={o.value === value ? "chip active" : "chip"}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
