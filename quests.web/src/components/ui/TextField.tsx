import { useId, type InputHTMLAttributes } from 'react';

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string };

export function TextField({ label, hint, className = '', ...props }: Props) {
  const id = useId();
  const hintId = `${id}-hint`;

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-[15px] text-on-night-muted">
        {label}
      </label>
      <input
        id={id}
        aria-describedby={hint ? hintId : undefined}
        // 16px text, so iOS does not zoom in on focus.
        className="min-h-12 w-full border border-night-line bg-night-raised px-3 text-base text-on-night placeholder:text-on-night-muted focus-visible:border-accent"
        {...props}
      />
      {hint && (
        <p id={hintId} className="mt-1 text-[15px] text-on-night-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
