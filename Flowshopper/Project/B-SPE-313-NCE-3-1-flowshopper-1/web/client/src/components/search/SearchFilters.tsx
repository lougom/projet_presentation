// Filtres de la recherche : rayon, régime, allergènes à exclure, Nutri-Score, prix.
import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { RAYONS } from '../../lib/rayons'
import { ALLERGEN_OPTIONS, DIET_OPTIONS, NUTRISCORE_OPTIONS, type SearchState } from '../../lib/search'
import { Button } from '../ui/Button'

type SearchFiltersProps = {
  state: SearchState
  onChange: (changes: Partial<SearchState>) => void
  onReset: () => void
}

const field = 'min-h-12 w-full rounded-field border-2 border-sable-500 bg-white px-3 text-cacao-900 focus:border-terracotta-500'

function Group({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="m-0 flex flex-col gap-1 border-0 border-t border-sable-300 p-0 pt-4">
      <legend className="mb-2 p-0 font-extrabold">{legend}</legend>
      {children}
    </fieldset>
  )
}

function Check({ checked, onChange, children }: { checked: boolean; onChange: (checked: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-5.5 cursor-pointer" />
      {children}
    </label>
  )
}

const toggle = (values: string[], value: string, on: boolean) => (on ? [...values, value] : values.filter((v) => v !== value))

// Chaque filtre s'applique dès qu'on le change, sauf le prix, validé avec Entrée ou le bouton (pas de recherche à chaque chiffre tapé).
export function SearchFilters({ state, onChange, onReset }: SearchFiltersProps) {
  const id = useId()
  const [price, setPrice] = useState(state.maxPrice)

  function applyPrice(event: FormEvent) {
    event.preventDefault()
    onChange({ maxPrice: /^\d+$/.test(price) ? price : '' })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-rayon`} className="font-extrabold">
          Rayon
        </label>
        <select id={`${id}-rayon`} value={state.rayon} onChange={(e) => onChange({ rayon: e.target.value })} className={field}>
          <option value="">Tous les rayons</option>
          {RAYONS.map((rayon) => (
            <option key={rayon.key} value={rayon.key}>
              {rayon.name}
            </option>
          ))}
        </select>
      </div>

      <Group legend="Régime">
        {DIET_OPTIONS.map((diet) => (
          <Check key={diet.value} checked={state.diets.includes(diet.value)} onChange={(on) => onChange({ diets: toggle(state.diets, diet.value, on) })}>
            {diet.label}
          </Check>
        ))}
      </Group>

      <Group legend="Sans allergène">
        <p className="m-0 mb-1 text-[1rem] text-cacao-500">Les produits aux allergènes non renseignés sont aussi retirés.</p>
        {ALLERGEN_OPTIONS.map((allergen) => (
          <Check
            key={allergen.value}
            checked={state.excludeAllergens.includes(allergen.value)}
            onChange={(on) => onChange({ excludeAllergens: toggle(state.excludeAllergens, allergen.value, on) })}
          >
            Sans {allergen.label.toLowerCase()}
          </Check>
        ))}
      </Group>

      <div className="flex flex-col gap-1 border-t border-sable-300 pt-4">
        <label htmlFor={`${id}-nutri`} className="font-extrabold">
          Nutri-Score
        </label>
        <select id={`${id}-nutri`} value={state.nutriscore} onChange={(e) => onChange({ nutriscore: e.target.value })} className={field}>
          <option value="">Tous</option>
          {NUTRISCORE_OPTIONS.map((score) => (
            <option key={score} value={score}>
              {score === 'A' ? 'A seulement' : `${score} ou mieux`}
            </option>
          ))}
        </select>
      </div>

      <form onSubmit={applyPrice} className="flex flex-col gap-1 border-t border-sable-300 pt-4">
        <label htmlFor={`${id}-prix`} className="font-extrabold">
          Prix maximum (clochettes)
        </label>
        <div className="flex gap-2">
          <input
            id={`${id}-prix`}
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className={`${field} min-w-0 flex-1`}
          />
          <Button type="submit" variant="secondary">
            Appliquer
          </Button>
        </div>
      </form>

      <Button variant="link" onClick={onReset} className="self-start px-0">
        Effacer les filtres
      </Button>
    </div>
  )
}
