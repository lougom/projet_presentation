// Pastille Nutri-Score (A à E), avec la lettre écrite et un nom lisible au lecteur d'écran.
import { cx } from '../../lib/cx'
import type { NutriScore } from '../../types'

type NutriScoreBadgeProps = {
  score: NutriScore | null
  size?: 'sm' | 'md'
  withLabel?: boolean
}

const colors: Record<NutriScore, string> = {
  A: 'bg-nutri-a text-white',
  B: 'bg-nutri-b text-nutri-ink',
  C: 'bg-nutri-c text-nutri-ink',
  D: 'bg-nutri-d text-nutri-ink',
  E: 'bg-nutri-e text-white',
}

export function NutriScoreBadge({ score, size = 'sm', withLabel = false }: NutriScoreBadgeProps) {
  // La lettre est toujours écrite : la couleur seule ne suffit pas (daltonisme, lecteur d'écran).
  const label = score ? `Nutri-Score ${score}` : 'Nutri-Score non renseigné'
  return (
    <span
      role="img"
      aria-label={label}
      className={cx(
        'inline-flex shrink-0 items-center justify-center rounded-lg font-extrabold',
        score ? colors[score] : 'border-2 border-dashed border-sable-500 text-cacao-500',
        size === 'sm' ? 'size-8' : 'h-10 px-3.5',
        withLabel && size === 'sm' && 'w-auto px-3',
      )}
    >
      {withLabel ? label : (score ?? '?')}
    </span>
  )
}
