// Stock d'un produit en direct (issue #8) : mis à jour par le canal « stock », relu par l'API après une coupure.
import { useState } from 'react'
import { announce } from './announcer'
import { useChannel } from './realtime'

const apiUrl = import.meta.env.VITE_API_URL ?? ''

type StockUpdate = { productId: string; stock: number; available: boolean }

function describe(name: string, stock: number) {
  if (stock <= 0) return `${name} : rupture de stock`
  return `${name} : ${stock} en stock`
}

/** Renvoie le stock à afficher : celui reçu en direct, sinon undefined (garder celui de la page). */
export function useLiveStock(productId: string | undefined, name = 'Produit') {
  // Gardé avec son produit : sur une autre fiche, on repart du stock chargé par la page
  const [live, setLive] = useState<{ productId: string; stock: number } | null>(null)

  useChannel<StockUpdate>(
    productId ? 'stock' : null,
    ({ data }) => {
      if (data.productId !== productId) return
      setLive({ productId, stock: data.stock })
      announce(describe(name, data.stock), 'stock', (n) => `${n} mises à jour du stock`)
    },
    async () => {
      // Reconnexion ou message manqué : l'état complet vient de l'API REST
      try {
        const res = await fetch(`${apiUrl}/api/products/${encodeURIComponent(productId!)}`, { credentials: 'include' })
        if (res.ok) setLive({ productId: productId!, stock: ((await res.json()) as { stock: number }).stock })
      } catch {
        // Toujours hors ligne : la prochaine reconnexion relira
      }
    },
  )

  return live && live.productId === productId ? live.stock : undefined
}
