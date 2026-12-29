// Visuel d'un produit : motif de couleur et icône de son rayon (pas de photo dans le catalogue).
import { cx } from '../../lib/cx'
import { rayonByName } from '../../lib/rayons'
import { RayonIcon } from '../ui/RayonIcon'

type ProductImageProps = {
  category: string
  className?: string
}

// En attendant de vraies photos : fond à pois teinté selon le rayon, avec son picto et son nom.
export function ProductImage({ category, className }: ProductImageProps) {
  const rayon = rayonByName(category)
  return (
    <div
      aria-hidden="true"
      className={cx('relative flex items-center justify-center gap-2 overflow-hidden rounded-image', className)}
      style={{
        backgroundColor: rayon?.tint ?? '#EFE3CE',
        backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.55) 2.2px, transparent 2.6px)',
        backgroundSize: '18px 18px',
      }}
    >
      <span className="relative flex items-center gap-1.5 rounded-full bg-papier px-3 py-0.5 text-[0.875rem] font-extrabold text-cacao-500">
        {rayon && <RayonIcon path={rayon.icon} size={18} />}
        {category}
      </span>
    </div>
  )
}
