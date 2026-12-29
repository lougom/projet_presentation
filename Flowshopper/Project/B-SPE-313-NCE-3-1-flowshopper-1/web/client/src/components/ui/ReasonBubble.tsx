// Encadré « Pourquoi ? » qui affiche la raison d'une suggestion.
import { cx } from '../../lib/cx'

type ReasonBubbleProps = {
  reason: string
  id?: string
  className?: string
}

export function ReasonBubble({ reason, id, className }: ReasonBubbleProps) {
  return (
    <p
      id={id}
      className={cx(
        'm-0 rounded-[14px_14px_14px_4px] border border-sable-300 bg-white px-3 py-2 text-[1rem] leading-snug',
        className,
      )}
    >
      <strong>Pourquoi ?</strong> {reason}
    </p>
  )
}
