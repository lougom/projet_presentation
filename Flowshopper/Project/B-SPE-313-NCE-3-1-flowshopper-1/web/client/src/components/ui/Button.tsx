// Bouton commun du site, en plusieurs variantes (principal, secondaire, sombre, danger, lien).
import type { ComponentProps } from 'react'
import { cx } from '../../lib/cx'

type Variant = 'primary' | 'secondary' | 'neutral' | 'dark' | 'danger' | 'link'
type Size = 'md' | 'lg'

type ButtonProps = ComponentProps<'button'> & {
  variant?: Variant
  size?: Size
  fullWidth?: boolean
}

const variants: Record<Variant, string> = {
  primary: 'bg-terracotta-500 text-white shadow-bouton hover:bg-terracotta-700 active:translate-y-1 active:shadow-none',
  secondary: 'border-2 border-terracotta-500 bg-white text-terracotta-500 hover:bg-terracotta-50',
  neutral: 'border-2 border-sable-500 bg-white text-cacao-900 hover:bg-sable-100',
  dark: 'bg-cacao-900 text-white shadow-[0_4px_0_#000] hover:bg-black active:translate-y-1 active:shadow-none',
  // Action définitive (effacement) : rouge plein, jamais confondu avec un bouton ordinaire
  danger: 'bg-framboise-700 text-white shadow-[0_4px_0_#5c0a1c] hover:bg-[#7d0e26] active:translate-y-1 active:shadow-none',
  link: 'bg-transparent text-terracotta-500 underline hover:text-terracotta-700',
}

const sizes: Record<Size, string> = {
  md: 'min-h-12 px-6 text-base',
  lg: 'min-h-14 px-8 text-xl font-extrabold',
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  type = 'button',
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        'inline-flex cursor-pointer items-center justify-center gap-2 rounded-full font-bold transition-colors disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none',
        variants[variant],
        sizes[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    />
  )
}
