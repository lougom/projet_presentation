// Case à cocher en forme de pastille (filtres de recherche, préférences).
import { cx } from '../../lib/cx'

type CheckboxChipProps = {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  shape?: 'card' | 'pill'
}

export function CheckboxChip({ label, checked, onChange, shape = 'card' }: CheckboxChipProps) {
  return (
    // Le focus est dessiné sur toute l'étiquette (has-[:focus-visible]) plutôt que sur la petite case.
    <label
      className={cx(
        'inline-flex cursor-pointer items-center gap-3 border-2 px-4 font-bold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-cacao-900',
        shape === 'card' ? 'min-h-13 rounded-xl' : 'min-h-12 rounded-full',
        checked ? 'border-terracotta-500 bg-terracotta-50' : 'border-sable-500 bg-white hover:bg-sable-100',
      )}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-5.5 cursor-pointer focus-visible:outline-none"
      />
      {label}
    </label>
  )
}
