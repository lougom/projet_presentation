// Choix de la quantité avec − et +, ou en tapant le nombre.
import { useState } from 'react'

type QuantityStepperProps = {
  value: number
  onChange: (value: number) => void
  itemName: string
  min?: number
  max?: number
}

// Deux façons de choisir la quantité : les boutons − et +, ou taper le nombre au milieu.
export function QuantityStepper({ value, onChange, itemName, min = 1, max = 99 }: QuantityStepperProps) {
  // Ce qui est en cours de saisie ; null = on affiche la quantité actuelle
  const [draft, setDraft] = useState<string | null>(null)

  // Validée en quittant le champ ou avec Entrée, ramenée entre min et max ; un champ vide garde l'ancienne quantité
  const commit = () => {
    if (draft === null) return
    setDraft(null)
    const typed = Number.parseInt(draft, 10)
    if (Number.isNaN(typed)) return
    const next = Math.min(max, Math.max(min, typed))
    if (next !== value) onChange(next)
  }

  const buttonClass =
    'size-12 cursor-pointer bg-white text-2xl font-extrabold text-cacao-900 hover:bg-sable-100 disabled:cursor-not-allowed disabled:text-sable-500'
  return (
    <div
      role="group"
      aria-label={`Quantité : ${itemName}`}
      className="inline-flex items-center overflow-hidden rounded-full border-2 border-sable-500 bg-white"
    >
      <button
        type="button"
        aria-label={`Retirer un : ${itemName}`}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
        className={buttonClass}
      >
        −
      </button>
      <input
        type="text"
        inputMode="numeric"
        aria-label={`Quantité de ${itemName}, entre ${min} et ${max}`}
        value={draft ?? String(value)}
        onChange={(event) => setDraft(event.target.value.replace(/\D/g, '').slice(0, 3))}
        onFocus={(event) => event.target.select()}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit()
          if (event.key === 'Escape') setDraft(null)
        }}
        className="h-12 w-12 bg-transparent text-center text-xl font-extrabold text-cacao-900"
      />
      {/* Le lecteur d'écran annonce la nouvelle quantité après chaque clic sur − ou +. */}
      <span aria-live="polite" className="sr-only">
        {draft === null ? `${value}` : ''}
      </span>
      <button
        type="button"
        aria-label={`Ajouter un : ${itemName}`}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        className={buttonClass}
      >
        +
      </button>
    </div>
  )
}
