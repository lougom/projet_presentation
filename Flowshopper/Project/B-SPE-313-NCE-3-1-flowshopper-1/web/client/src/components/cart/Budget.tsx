// Budget du panier (issue #40) : une jauge lisible par tous, et des remplacements moins chers quand on le dépasse.
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { fetchSuggestions } from '../../api/recommendations'
import type { CartLine } from '../../api/cart'
import { useCart } from '../../lib/cart'
import { cx } from '../../lib/cx'
import { formatBells } from '../../lib/format'
import { track } from '../../lib/tracker'
import type { Product } from '../../types'
import { Button } from '../ui/Button'

type GaugeProps = { total: number; budget: number | null; onSave: (budget: number | null) => void }

// Jauge du budget : la phrase dit tout (dépensé, reste ou dépassement), la barre ne fait que l'illustrer
export function BudgetGauge({ total, budget, onSave }: GaugeProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(budget ? String(budget) : '')
  const [error, setError] = useState<string | null>(null)
  const inputId = useId()
  const errorId = useId()
  // Après l'enregistrement, le focus va au titre du budget au lieu de se perdre
  const headingRef = useRef<HTMLHeadingElement>(null)
  const focusHeading = useRef(false)

  useEffect(() => {
    if (!editing && focusHeading.current) {
      focusHeading.current = false
      headingRef.current?.focus()
    }
  }, [editing])

  function submit(event: FormEvent) {
    event.preventDefault()
    const value = Number(draft.replace(/\s/g, ''))
    if (!Number.isInteger(value) || value <= 0) {
      setError('Indiquez un nombre entier de clochettes, par exemple 2000.')
      return
    }
    setError(null)
    focusHeading.current = true
    onSave(value)
    setEditing(false)
  }

  if (editing) {
    return (
      <form onSubmit={submit} className="flex flex-col gap-2 border-t-2 border-dashed border-sable-300 pt-4">
        <label htmlFor={inputId} className="font-bold">
          Mon budget pour ces courses
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <input
            id={inputId}
            autoFocus
            inputMode="numeric"
            autoComplete="off"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            aria-invalid={error !== null}
            aria-describedby={error ? errorId : undefined}
            className="min-h-12 w-32 rounded-2xl border-2 border-sable-500 bg-white px-3 text-lg focus:border-terracotta-500"
          />
          <span>clochettes</span>
        </div>
        {error && (
          <p id={errorId} className="m-0 font-bold text-framboise-700">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="secondary">
            Enregistrer
          </Button>
          <Button type="button" variant="link" onClick={() => setEditing(false)}>
            Annuler
          </Button>
        </div>
      </form>
    )
  }

  if (budget === null) {
    return (
      <div className="border-t-2 border-dashed border-sable-300 pt-4">
        <Button variant="secondary" onClick={() => setEditing(true)}>
          Fixer un budget
        </Button>
      </div>
    )
  }
  const over = total > budget
  const ratio = Math.min(total / budget, 1)
  const summary = over
    ? `Budget dépassé de ${formatBells(total - budget)}`
    : `Il vous reste ${formatBells(budget - total)}`

  return (
    <section aria-labelledby="budget" className="flex flex-col gap-2 border-t-2 border-dashed border-sable-300 pt-4">
      <h3 id="budget" ref={headingRef} tabIndex={-1} className="m-0 font-sans text-lg font-extrabold">
        Mon budget : {formatBells(budget)}
      </h3>
      {/* La barre est décorative : la phrase en dessous, mise à jour à chaque changement, est lue par le lecteur d'écran */}
      <div aria-hidden="true" className="h-4 overflow-hidden rounded-full border-2 border-cacao-900 bg-white">
        <div className={cx('h-full', over ? 'bg-framboise-700' : 'bg-olive-500')} style={{ width: `${ratio * 100}%` }} />
      </div>
      <p role="status" className={cx('m-0 font-bold', over ? 'text-framboise-700' : 'text-cacao-900')}>
        {summary} ({formatBells(total)} dans le panier)
      </p>
      <div className="flex flex-wrap gap-x-4">
        <Button variant="link" onClick={() => setEditing(true)}>
          Modifier le budget
        </Button>
        <Button variant="link" onClick={() => onSave(null)}>
          Retirer le budget
        </Button>
      </div>
    </section>
  )
}

type Swap = { line: CartLine; replacement: Product; reason: string; requestId: string | null; saving: number }

// Les 3 lignes les plus chères, chacune avec le produit similaire du même rayon le moins cher, moins cher aussi à l'unité
const LINES_CHECKED = 3

async function cheaperFor(line: CartLine): Promise<Swap | null> {
  const list = await fetchSuggestions({ feature: 'similar', productId: line.product.id, k: 10 })
  const cheaper = list.items
    .filter(
      (s) =>
        s.product.category === line.product.category &&
        s.product.stock >= line.quantity &&
        s.product.price < line.product.price &&
        // Vraiment moins cher : aussi au kilo, au litre ou à la pièce, pas seulement un plus petit paquet
        s.product.unitBasis === line.product.unitBasis &&
        s.product.unitPrice < line.product.unitPrice,
    )
    .sort((a, b) => a.product.price - b.product.price)[0]
  if (!cheaper) return null
  return {
    line,
    replacement: cheaper.product,
    reason: cheaper.reason,
    requestId: list.requestId,
    saving: (line.product.price - cheaper.product.price) * line.quantity,
  }
}

export function CheaperAlternatives({ lines, overBy }: { lines: CartLine[]; overBy: number }) {
  const { add, remove, notify } = useCart()
  const [swaps, setSwaps] = useState<Swap[] | null>(null)
  // Recherche relancée seulement quand le panier change vraiment (produits ou quantités)
  const linesKey = lines.map((l) => `${l.product.id}x${l.quantity}`).join(',')
  const linesRef = useRef(lines)
  linesRef.current = lines

  useEffect(() => {
    let cancelled = false
    const candidates = [...linesRef.current]
      .filter((l) => l.available)
      .sort((a, b) => b.product.price * b.quantity - a.product.price * a.quantity)
      .slice(0, LINES_CHECKED)
    Promise.all(candidates.map(cheaperFor)).then((found) => {
      if (!cancelled) setSwaps(found.filter((s): s is Swap => s !== null))
    })
    return () => {
      cancelled = true
    }
  }, [linesKey])

  if (swaps === null) return <p role="status">Recherche de produits moins chers…</p>

  async function replace({ line, replacement, requestId, saving }: Swap) {
    if (!(await add(replacement, line.quantity, 'similar', requestId))) return
    if (requestId) track('recommendation_added', { feature: 'similar', requestId, productId: replacement.id })
    await remove(line.product)
    notify(`${line.product.name} remplacé par ${replacement.name} : ${formatBells(saving)} d'économie.`)
  }

  return (
    <section aria-labelledby="moins-cher" className="flex flex-col gap-3 rounded-card border-2 border-dashed border-framboise-700 bg-papier p-4">
      <h3 id="moins-cher" className="m-0 font-sans text-lg font-extrabold">
        Pour revenir dans votre budget ({formatBells(overBy)} de trop)
      </h3>
      {swaps.length === 0 ? (
        <p className="m-0">Pas de produit similaire moins cher pour vos articles les plus chers. Vous pouvez baisser une quantité ou retirer un produit.</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {swaps.map((swap) => (
            <li key={swap.line.product.id} className="flex flex-wrap items-center gap-3">
              <p className="m-0 min-w-0 flex-[1_1_16rem]">
                <strong>{swap.replacement.name}</strong> au lieu de {swap.line.product.name} : {formatBells(swap.saving)} d'économie.
                <span className="block text-cacao-500">Pourquoi ? {swap.reason}</span>
              </p>
              <Button
                variant="secondary"
                onClick={() => void replace(swap)}
                aria-label={`Remplacer ${swap.line.product.name} par ${swap.replacement.name}`}
              >
                Remplacer
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
