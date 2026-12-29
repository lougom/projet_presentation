// Carte d'une suggestion : produit, prix, raison « Pourquoi ? », boutons Ajouter et Ignorer.
import { useId } from 'react'
import { Link } from 'react-router'
import { formatBells, formatUnitPrice, isEdible } from '../../lib/format'
import type { Product, Suggestion } from '../../types'
import { Button } from '../ui/Button'
import { DismissButton } from '../ui/DismissButton'
import { NutriScoreBadge } from '../ui/NutriScoreBadge'
import { ReasonBubble } from '../ui/ReasonBubble'
import { ProductImage } from './ProductImage'

type SuggestionCardProps = {
  suggestion: Suggestion
  onDismiss: (suggestion: Suggestion) => void
  onAdd?: (product: Product) => void
  // Appelé quand on ouvre la fiche depuis la carte (événement recommendation_clicked)
  onOpen?: () => void
  href?: string
}

// Carte de suggestion utilisée partout (issue #14) : le produit, la raison en mots simples et « Ignorer ».
export function SuggestionCard({ suggestion, onDismiss, onAdd, onOpen, href }: SuggestionCardProps) {
  const { product, reason, feature } = suggestion
  const reasonId = useId()
  const outOfStock = product.stock <= 0

  return (
    <article className="flex h-full flex-col gap-2.5 rounded-card border-2 border-dashed border-sable-400 bg-papier p-3 shadow-plat md:p-4">
      <ProductImage category={product.category} className="h-20 md:h-27" />
      <h3 className="m-0 font-sans text-base leading-snug font-bold">
        {/* La raison est lue par le lecteur d'écran avec le nom du produit */}
        <Link
          to={href ?? `/produits/${product.id}`}
          state={{ source: 'recommendation', feature }}
          onClick={onOpen}
          aria-describedby={reasonId}
          className="text-cacao-900 no-underline hover:underline"
        >
          {product.name}
        </Link>
      </h3>
      <div className="flex items-center justify-between gap-2">
        <p className="m-0">
          <strong className="text-lg md:text-xl">{formatBells(product.price)}</strong>{' '}
          <span className="text-[0.9375rem] whitespace-nowrap text-cacao-500">{formatUnitPrice(product)}</span>
        </p>
        {isEdible(product) && <NutriScoreBadge score={product.nutriscore} />}
      </div>
      <ReasonBubble id={reasonId} reason={reason} />
      <div className="mt-auto flex flex-wrap gap-2">
        {/* Rien n'est ajouté au panier sans action du villageois : seul ce bouton ajoute. */}
        {onAdd && (
          <Button
            className="flex-1"
            disabled={outOfStock}
            aria-label={outOfStock ? undefined : `Ajouter ${product.name} au panier`}
            onClick={() => onAdd(product)}
          >
            {outOfStock ? 'En rupture' : 'Ajouter'}
          </Button>
        )}
        <DismissButton
          label={`Ignorer la suggestion ${product.name}`}
          onClick={() => onDismiss(suggestion)}
          className={onAdd ? undefined : 'flex-1'}
        />
      </div>
    </article>
  )
}
