import { useId, useState } from 'react'
import { announce } from '../../lib/announcer'
import { useChannel } from '../../lib/realtime'
import { Button } from '../ui/Button'

// Alertes en direct du back-office (issues #8 et #41) : rupture, stock bas, événements en échec vers la reco.
// Annonce aux lecteurs d'écran regroupée (une toutes les 10 s au plus, CONTRACT.md section 7) pour ne pas les inonder.
type StockAlertMessage = { productId: string; name?: string; stock: number; level?: 'out' | 'low'; reportedToReco?: boolean }
type EventsSummary = { failed: number }

type LiveAlert = { key: string; kind: 'out' | 'low' | 'failed'; text: string; at: Date }

const MAX_ALERTS = 20
const time = new Intl.DateTimeFormat('fr-FR', { timeStyle: 'medium' })

const KIND: Record<LiveAlert['kind'], { label: string; className: string }> = {
  out: { label: 'Rupture', className: 'border-terracotta-500' },
  low: { label: 'Stock bas', className: 'border-moutarde-300' },
  failed: { label: 'Flux de données', className: 'border-cacao-900' },
}

export function LiveAlerts({ manager }: { manager: boolean }) {
  const titleId = useId()
  const [alerts, setAlerts] = useState<LiveAlert[]>([])

  // Une alerte par produit : la plus récente remplace la précédente
  const push = (alert: LiveAlert) => setAlerts((list) => [alert, ...list.filter((a) => a.key !== alert.key)].slice(0, MAX_ALERTS))

  useChannel<StockAlertMessage>('backoffice.stock', ({ data }) => {
    const name = data.name ?? data.productId
    if (data.level === 'low') {
      const text = `${name} (${data.productId}) : plus que ${data.stock} en stock`
      push({ key: data.productId, kind: 'low', text, at: new Date() })
      announce(`Stock bas : ${text}`, 'stock-low', (n) => `${n} produits en stock bas`)
    } else {
      const text = `${name} (${data.productId}) en rupture${data.reportedToReco ? ', signalé à la reco' : ', pas encore signalé à la reco'}`
      push({ key: data.productId, kind: 'out', text, at: new Date() })
      announce(`Rupture de stock : ${name}`, 'stock-out', (n) => `${n} nouvelles ruptures de stock`)
    }
  })

  // Gérant : des événements qui ne partiront plus vers la reco sans lui (5 essais ratés)
  useChannel<EventsSummary>(manager ? 'backoffice.events' : null, ({ data }) => {
    if (!data.failed) return
    const text = `${data.failed} événement${data.failed > 1 ? 's' : ''} n’${data.failed > 1 ? 'ont' : 'a'} pas pu partir vers la reco après 5 essais`
    push({ key: `failed-${Date.now()}`, kind: 'failed', text, at: new Date() })
    announce('Des événements n’ont pas pu partir vers la reco', 'events-failed')
  })

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3 rounded-card bg-papier p-6 shadow-plat">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={titleId} className="m-0 text-2xl font-bold">
          Alertes en direct
        </h2>
        {alerts.length > 0 && (
          <Button variant="neutral" onClick={() => setAlerts([])}>
            Effacer les alertes
          </Button>
        )}
      </div>
      {alerts.length === 0 ? (
        <p className="m-0 text-cacao-500">
          Aucune alerte depuis l’ouverture de cette page. Vous serez prévenu ici d’une rupture, d’un stock bas (5 ou moins)
          {manager && ' ou d’événements qui ne partent plus vers la reco'}.
        </p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {alerts.map((a) => (
            <li key={a.key} className={`rounded-2xl border-l-8 bg-white px-4 py-2 ${KIND[a.kind].className}`}>
              <strong>{KIND[a.kind].label}</strong> · {a.text} <span className="text-cacao-500">· {time.format(a.at)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
