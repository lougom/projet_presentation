// Stock d'un produit écrit en toutes lettres (en stock, stock bas, rupture), jamais seulement par une couleur.
import { cx } from '../../lib/cx'

type StockStatusProps = {
  stock: number
  lowThreshold?: number
}

export function StockStatus({ stock, lowThreshold = 15 }: StockStatusProps) {
  if (stock <= 0) {
    return <Status dot="bg-framboise-700" text="text-framboise-700" label="Rupture de stock" />
  }
  if (stock < lowThreshold) {
    return <Status dot="bg-moutarde-900" text="text-moutarde-900" label={`Plus que ${stock} en stock`} />
  }
  return <Status dot="bg-olive-500" text="text-olive-500" label={`En stock : ${stock} disponibles`} />
}

function Status({ dot, text, label }: { dot: string; text: string; label: string }) {
  return (
    <p className={cx('m-0 flex items-center gap-2 font-bold', text)}>
      <span aria-hidden="true" className={cx('size-2.5 rounded-full', dot)} />
      {label}
    </p>
  )
}
