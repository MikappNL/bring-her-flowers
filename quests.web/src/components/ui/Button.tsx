import type { ButtonHTMLAttributes } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'quiet' };

/** Pink is the one main action on a screen; everything else is quiet. */
export function Button({ variant = 'primary', className = '', type = 'button', ...props }: Props) {
  const look =
    variant === 'primary'
      ? 'bg-accent text-on-accent hover:bg-accent-hover title text-xl px-5'
      : 'text-on-night-muted hover:text-on-night underline underline-offset-4 px-2';
  return (
    <button
      type={type}
      className={`min-h-12 cursor-pointer disabled:cursor-wait disabled:opacity-70 ${look} ${className}`}
      {...props}
    />
  );
}
