// Carte d'un produit dans le catalogue et la recherche : nom, prix, prix unitaire, Nutri-Score, allergènes, stock.
import { Link } from 'react-router'
import { formatAllergens, formatBells, formatLabel, formatUnitPrice, isEdible } from '../../lib/format'
import { cx } from '../../lib/cx'
import type { Product } from '../../types'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { NutriScoreBadge } from '../ui/NutriScoreBadge'
import { StockStatus } from '../ui/StockStatus'
import { ProductImage } from './ProductImage'

type ProductCardProps = {
  product: Product
  href: string
  onAdd: (product: Product) => void
  usual?: boolean
  compared?: boolean
  // Déjà 3 produits cochés : la case reste visible mais grisée, avec la raison lue par le lecteur d'écran.
  compareDisabled?: boolean
  // Transmis au lien de la fiche : d'où vient la visite (événement product_viewed, issue #7)
  linkState?: { source: 'catalog' | 'search' | 'recommendation' | 'cart'; feature?: string }
  // Appelé quand on ouvre la fiche depuis la carte (événement search_result_clicked)
  onOpen?: () => void
  onToggleCompare?: (product: Product, compared: boolean) => void
}

export function ProductCard({ product, href, onAdd, usual = false, compared, compareDisabled = false, onToggleCompare, linkState, onOpen }: ProductCardProps) {
  const outOfStock = product.stock <= 0
  const edible = isEdible(product)
  const details = [...product.labels.map(formatLabel), ...(edible ? [formatAllergens(product.allergens)] : [])].join(' · ')

  return (
    <article
      className={cx(
        'carte-produit flex w-full flex-col gap-2.5 rounded-card border-2 bg-papier p-3 pb-4 md:p-3.5 shadow-plat transition-transform hover:-translate-y-0.5',
        compared ? 'border-cacao-900' : 'border-transparent',
      )}
    >
      <ProductImage category={product.category} className="h-20 md:h-28" />
      {usual && <Badge className="self-start">Vous l'achetez souvent</Badge>}
      <h3 className="m-0 font-sans text-base leading-snug font-bold">
        <Link to={href} state={linkState} onClick={onOpen} className="text-cacao-900 no-underline hover:underline">
          {product.name}
        </Link>
      </h3>
      <div className="flex items-center justify-between gap-2 border-b-2 border-dashed border-sable-300 pb-2">
        <p className="m-0">
          <strong className="text-lg md:text-xl">{formatBells(product.price)}</strong>{' '}
          <span className="text-[0.9375rem] whitespace-nowrap text-cacao-500">{formatUnitPrice(product)}</span>
        </p>
        {edible && <NutriScoreBadge score={product.nutriscore} />}
      </div>
      {details && <p className="m-0 text-[1rem] text-cacao-500">{details}</p>}
      <StockStatus stock={product.stock} />
      {onToggleCompare && (
        <label className={cx('flex min-h-10 items-center gap-2.5 font-bold', compareDisabled ? 'cursor-not-allowed text-cacao-500' : 'cursor-pointer')}>
          <input
            type="checkbox"
            checked={compared ?? false}
            disabled={compareDisabled}
            onChange={(event) => onToggleCompare(product, event.target.checked)}
            className="size-5.5 cursor-pointer disabled:cursor-not-allowed"
          />
          Comparer
          {compareDisabled && <span className="text-[0.9375rem] font-normal">(3 produits au plus)</span>}
        </label>
      )}
      <Button className="mt-auto" fullWidth disabled={outOfStock} onClick={() => onAdd(product)}>
        {outOfStock ? 'En rupture' : 'Ajouter'}
      </Button>
    </article>
  )
}
