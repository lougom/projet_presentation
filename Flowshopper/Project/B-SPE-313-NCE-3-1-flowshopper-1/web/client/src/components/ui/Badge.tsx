// Petite étiquette (label d'un produit, « Vous l'achetez souvent »).
import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'

type BadgeProps = {
  children: ReactNode
  className?: string
}

export function Badge({ children, className }: BadgeProps) {
  return (
    <span
      className={cx(
        'inline-flex items-center rounded-full bg-terracotta-50 px-3 py-0.5 text-[1rem] font-bold text-terracotta-700',
        className,
      )}
    >
      {children}
    </span>
  )
}
