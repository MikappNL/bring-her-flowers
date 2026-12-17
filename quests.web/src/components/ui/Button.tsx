import type { ButtonHTMLAttributes } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'quiet' };

/** The one main action on a screen (pink, or framed in the North theme); everything else is quiet. */
export function Button({ variant = 'primary', className = '', type = 'button', ...props }: Props) {
  const look =
    variant === 'primary'
      ? 'main-action title text-xl px-5'
      : 'text-on-night-muted hover:text-on-night px-2';
  return (
    <button
      type={type}
      className={`min-h-12 cursor-pointer disabled:cursor-wait disabled:opacity-70 ${look} ${className}`}
      {...props}
    />
  );
}
