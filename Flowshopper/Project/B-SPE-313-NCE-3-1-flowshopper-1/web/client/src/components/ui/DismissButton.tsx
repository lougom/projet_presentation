// Bouton « Ignorer » d'une suggestion.
import { cx } from '../../lib/cx'
import { XIcon } from './icons'

type DismissButtonProps = {
  // Nom complet lu par le lecteur d'écran ; il commence par le texte visible « Ignorer »
  label: string
  onClick: () => void
  className?: string
}

export function DismissButton({ label, onClick, className }: DismissButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cx(
        'inline-flex min-h-12 cursor-pointer items-center justify-center gap-1.5 rounded-full border-2 border-sable-500 bg-white px-4 font-bold text-cacao-900 hover:bg-sable-100',
        className,
      )}
    >
      <XIcon />
      Ignorer
    </button>
  )
}
