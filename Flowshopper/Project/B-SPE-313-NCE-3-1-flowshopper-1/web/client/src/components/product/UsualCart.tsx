// Carte « Refaire mon panier habituel » : remet la dernière commande dans le panier en un clic.
import { useEffect, useState } from 'react'
import { fetchMyOrders } from '../../api/auth'
import { useCart } from '../../lib/cart'
import { Button } from '../ui/Button'

// « Refaire mon panier habituel » (issue #15) : la dernière commande remise dans le panier en un clic.
// Ne dépend pas de la reco : le bouton reste là même si elle ne répond pas.
export function UsualCart({ villagerId }: { villagerId: string }) {
  const { reorder } = useCart()
  const [hasOrders, setHasOrders] = useState<{ villagerId: string; value: boolean } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetchMyOrders(1, 1)
      .then((page) => !cancelled && setHasOrders({ villagerId, value: page.total > 0 }))
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [villagerId])

  if (hasOrders?.villagerId !== villagerId || !hasOrders.value) return null

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-card bg-papier p-4 shadow-plat sm:p-6">
      <p className="m-0 flex-[1_1_16rem]">Les produits de votre dernière commande, remis dans le panier en un clic.</p>
      <Button
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          await reorder()
          setBusy(false)
        }}
      >
        Refaire mon panier habituel
      </Button>
    </div>
  )
}
