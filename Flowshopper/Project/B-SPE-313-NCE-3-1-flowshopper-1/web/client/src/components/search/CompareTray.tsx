// Barre de comparaison : les 2 ou 3 produits choisis et le bouton pour les comparer.
import { Link } from 'react-router'
import { MAX_COMPARED } from '../../lib/search'
import { track } from '../../lib/tracker'
import type { Product } from '../../types'
import { Button } from '../ui/Button'

type CompareTrayProps = {
  products: Pick<Product, 'id' | 'name'>[]
  onRemove: (id: string) => void
  onClear: () => void
}

// Barre fixée en bas de l'écran tant qu'au moins un produit est coché « Comparer ».
export function CompareTray({ products, onRemove, onClear }: CompareTrayProps) {
  if (products.length === 0) return null
  const ready = products.length >= 2

  return (
    <section aria-label="Comparaison" className="sticky bottom-4 z-10 mt-6 rounded-card bg-cacao-900 p-4 text-white shadow-plat">
      <div className="flex flex-wrap items-center gap-3">
        <p className="m-0 font-extrabold">
          {products.length} sur {MAX_COMPARED} produits à comparer
        </p>
        <ul className="m-0 flex flex-1 list-none flex-wrap gap-2 p-0">
          {products.map((product) => (
            <li key={product.id}>
              <button
                type="button"
                onClick={() => onRemove(product.id)}
                aria-label={`Retirer ${product.name} de la comparaison`}
                className="flex min-h-10 cursor-pointer items-center gap-2 rounded-full bg-white/15 px-3 text-left text-[0.9375rem] font-bold text-white hover:bg-white/25"
              >
                {product.name}
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <Button variant="link" onClick={onClear} className="text-white hover:text-white">
            Vider
          </Button>
          {ready ? (
            <Link
              to={`/comparer?ids=${products.map((p) => p.id).join(',')}`}
              onClick={() => track('feature_used', { name: 'compare' })}
              className="inline-flex min-h-12 items-center rounded-full bg-white px-6 font-extrabold text-cacao-900 no-underline hover:bg-creme hover:text-cacao-900"
            >
              Comparer
            </Link>
          ) : (
            <p className="m-0 self-center text-[0.9375rem]">Cochez un autre produit</p>
          )}
        </div>
      </div>
    </section>
  )
}
