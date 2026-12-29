import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import { fetchSales, reportOutOfStock, type ProductSales, type RecoStatus, type Sales, type SalesPeriod } from '../../api/sales'
import { announce } from '../../lib/announcer'
import { useChannel } from '../../lib/realtime'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { Bar, ChartOrTable } from './ChartOrTable'

// Ventes et stock (issue #31) : ce qui se vend, ce qui manque, ce que la reco sait des ruptures.
// Mis à jour en direct : chaque vente (backoffice.sales) et chaque changement de stock (stock, backoffice.stock) recharge la vue.
const REFRESH_MS = 30_000

const PERIODS: { value: SalesPeriod; label: string }[] = [
  { value: '7j', label: '7 derniers jours' },
  { value: '30j', label: '30 derniers jours' },
  { value: '12m', label: '12 derniers mois' },
]

const RECO: Record<RecoStatus, string> = {
  delivered: 'Oui',
  failed: 'Non : reco injoignable',
  stale: 'Non : la reco le croit encore disponible',
  never: 'Pas encore signalé',
}

const number = new Intl.NumberFormat('fr-FR')
const time = new Intl.DateTimeFormat('fr-FR', { timeStyle: 'medium' })
const dateTime = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
const bucketLabel = (bucket: string, kind: Sales['bucket']) =>
  new Intl.DateTimeFormat('fr-FR', kind === 'month' ? { month: 'short', year: 'numeric' } : { day: '2-digit', month: '2-digit' }).format(
    new Date(bucket),
  )
const plural = (n: number, word: string) => `${number.format(n)} ${word}${n > 1 ? 's' : ''}`

export function SalesStock({ canReport }: { canReport: boolean }) {
  const titleId = useId()
  const periodId = useId()
  const [period, setPeriod] = useState<SalesPeriod>('12m')
  const [sales, setSales] = useState<Sales | null>(null)
  const [failed, setFailed] = useState(false)
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)
  // Période affichée : une réponse arrivée après un changement de période est ignorée
  const current = useRef(period)
  useEffect(() => {
    current.current = period
  }, [period])

  const load = useCallback(() => {
    fetchSales(period)
      .then((data) => {
        if (data.period !== current.current) return
        setSales(data)
        setFailed(false)
        setUpdatedAt(new Date())
      })
      .catch(() => setFailed(true))
  }, [period])

  useEffect(() => {
    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => clearInterval(timer)
  }, [load])

  // En direct : une vente payée, un stock corrigé, une rupture
  useChannel<{ items: { quantity: number }[] }>(
    'backoffice.sales',
    (msg) => {
      const units = msg.data.items.reduce((n, i) => n + i.quantity, 0)
      announce(`Nouvelle vente : ${plural(units, 'article')}.`)
      load()
    },
    load,
  )
  useChannel('backoffice.stock', load, load)
  useChannel('stock', load)

  const shown = sales?.period === period ? sales : null

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-5 rounded-card bg-papier p-6 shadow-plat">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id={titleId} className="m-0 text-2xl font-bold">
          Ventes et stock
        </h2>
        <div className="flex flex-col gap-1">
          <label htmlFor={periodId} className="font-bold">
            Période
          </label>
          <select
            id={periodId}
            value={period}
            onChange={(e) => setPeriod(e.target.value as SalesPeriod)}
            className="min-h-12 rounded-field border-2 border-sable-500 bg-white px-3 text-cacao-900"
          >
            {PERIODS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p className="m-0 text-cacao-500">
        Commandes payées, historique de l’île et boutique en ligne. Mis à jour en direct
        {updatedAt && ` (dernière mise à jour à ${time.format(updatedAt)})`}.
      </p>
      {failed && <Alert tone="danger" title="Les ventes n’ont pas pu être chargées." />}

      {shown && (
        <>
          <Totals sales={shown} />
          <ChartOrTable
            title="Ventes dans le temps"
            chart={<SeriesChart sales={shown} />}
            table={<SeriesTable sales={shown} />}
          />
          <ChartOrTable
            title="Meilleures ventes"
            chart={<RankChart rows={shown.best} />}
            table={<RankTable rows={shown.best} caption="Meilleures ventes" />}
          />
          <ChartOrTable
            title="Moins bonnes ventes (produits disponibles)"
            chart={<RankChart rows={shown.worst} />}
            table={<RankTable rows={shown.worst} caption="Moins bonnes ventes" />}
          />
          <ChartOrTable
            title="Niveaux de stock"
            chart={<LevelsChart sales={shown} />}
            table={<LevelsTable sales={shown} />}
          />
          <StockAlerts sales={shown} canReport={canReport} onReported={load} />
        </>
      )}
    </section>
  )
}

function Totals({ sales }: { sales: Sales }) {
  const items = [
    { label: 'Commandes payées', value: number.format(sales.totals.orders) },
    { label: 'Articles vendus', value: number.format(sales.totals.units) },
    { label: 'Clochettes (estimation)', value: number.format(sales.totals.bells) },
    { label: 'Commandes en ligne', value: number.format(sales.totals.siteOrders) },
  ]
  return (
    <dl aria-label="Totaux de la période" className="m-0 grid grid-cols-[repeat(auto-fit,minmax(min(11rem,100%),1fr))] gap-3">
      {items.map((i) => (
        <div key={i.label} className="flex flex-col-reverse gap-1 rounded-2xl bg-white p-4">
          <dt className="text-cacao-500">{i.label}</dt>
          <dd className="m-0 text-3xl font-extrabold">{i.value}</dd>
        </div>
      ))}
    </dl>
  )
}

function SeriesChart({ sales }: { sales: Sales }) {
  const max = Math.max(1, ...sales.series.map((s) => s.units))
  return (
    <div role="img" aria-label={`Articles vendus par ${sales.bucket === 'month' ? 'mois' : 'jour'} ; détail dans le tableau`}>
      <div className="flex h-48 items-end gap-1 border-b-2 border-sable-300">
        {sales.series.map((s) => (
          <div key={s.bucket} className="flex h-full min-w-1 flex-1 flex-col justify-end" title={`${bucketLabel(s.bucket, sales.bucket)} : ${s.units}`}>
            <div className="rounded-t bg-olive-500" style={{ height: `${(s.units / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[0.9375rem] text-cacao-500">
        <span>{sales.series[0] && bucketLabel(sales.series[0].bucket, sales.bucket)}</span>
        <span>max : {number.format(max)} articles</span>
        <span>{sales.series.at(-1) && bucketLabel(sales.series.at(-1)!.bucket, sales.bucket)}</span>
      </div>
    </div>
  )
}

function SeriesTable({ sales }: { sales: Sales }) {
  return (
    <div tabIndex={0} role="group" aria-label="Tableau des ventes dans le temps" className="max-h-80 overflow-auto">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">Ventes dans le temps</caption>
        <thead>
          <tr className="border-b-2 border-sable-300">
            <th scope="col" className="py-2 pr-3">{sales.bucket === 'month' ? 'Mois' : 'Jour'}</th>
            <th scope="col" className="py-2 pr-3 text-right">Commandes</th>
            <th scope="col" className="py-2 text-right">Articles</th>
          </tr>
        </thead>
        <tbody>
          {sales.series.map((s) => (
            <tr key={s.bucket} className="border-b border-sable-200 last:border-0">
              <th scope="row" className="py-1.5 pr-3 font-semibold">{bucketLabel(s.bucket, sales.bucket)}</th>
              <td className="py-1.5 pr-3 text-right">{number.format(s.orders)}</td>
              <td className="py-1.5 text-right">{number.format(s.units)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function RankChart({ rows }: { rows: ProductSales[] }) {
  const max = Math.max(1, ...rows.map((r) => r.units))
  return (
    <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
      {rows.map((r) => (
        <li key={r.id}>
          <Bar value={r.units} max={max} className={r.units === 0 ? 'bg-transparent' : 'bg-cacao-500'} label={r.name} />
        </li>
      ))}
    </ol>
  )
}

function RankTable({ rows, caption }: { rows: ProductSales[]; caption: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b-2 border-sable-300">
            <th scope="col" className="py-2 pr-3">Produit</th>
            <th scope="col" className="py-2 pr-3">Rayon</th>
            <th scope="col" className="py-2 pr-3 text-right">Articles</th>
            <th scope="col" className="py-2 pr-3 text-right">Clochettes</th>
            <th scope="col" className="py-2 text-right">Stock</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b border-sable-200 last:border-0">
              <th scope="row" className="py-1.5 pr-3 font-semibold">
                <Link to={`/produits/${r.id}`}>{r.name}</Link>
              </th>
              <td className="py-1.5 pr-3">{r.category}</td>
              <td className="py-1.5 pr-3 text-right">{number.format(r.units)}</td>
              <td className="py-1.5 pr-3 text-right">{number.format(r.bells)}</td>
              <td className="py-1.5 text-right">{number.format(r.stock)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const levels = (sales: Sales) => [
  { label: 'En rupture', value: sales.stock.levels.out, bar: 'bg-terracotta-500' },
  { label: `Stock bas (${sales.lowStockThreshold} ou moins)`, value: sales.stock.levels.low, bar: 'bg-moutarde-300' },
  { label: 'Stock suffisant', value: sales.stock.levels.ok, bar: 'bg-olive-500' },
]

function LevelsChart({ sales }: { sales: Sales }) {
  const rows = levels(sales)
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
      {rows.map((r) => (
        <li key={r.label}>
          <Bar value={r.value} max={max} className={r.bar} label={r.label} />
        </li>
      ))}
    </ul>
  )
}

function LevelsTable({ sales }: { sales: Sales }) {
  return (
    <table className="w-full border-collapse text-left">
      <caption className="sr-only">Niveaux de stock</caption>
      <thead>
        <tr className="border-b-2 border-sable-300">
          <th scope="col" className="py-2 pr-3">Niveau</th>
          <th scope="col" className="py-2 text-right">Produits</th>
        </tr>
      </thead>
      <tbody>
        {levels(sales).map((r) => (
          <tr key={r.label} className="border-b border-sable-200 last:border-0">
            <th scope="row" className="py-1.5 pr-3 font-semibold">{r.label}</th>
            <td className="py-1.5 text-right">{number.format(r.value)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function StockAlerts({ sales, canReport, onReported }: { sales: Sales; canReport: boolean; onReported: () => void }) {
  const titleId = useId()
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null)
  const [sending, setSending] = useState(false)
  const alerts = sales.stock.alerts
  const notReported = alerts.filter((a) => a.stock === 0 && a.reco !== 'delivered').length

  async function report() {
    setSending(true)
    try {
      const { delivered, total } = await reportOutOfStock()
      const text =
        delivered === total
          ? `${plural(delivered, 'rupture')} signalée${delivered > 1 ? 's' : ''} à la reco.`
          : `${delivered} sur ${total} signalées : la reco ne répond plus, réessayez plus tard.`
      setMessage({ tone: delivered === total ? 'success' : 'danger', text })
      announce(text)
      onReported()
    } catch (error) {
      setMessage({ tone: 'danger', text: error instanceof Error ? error.message : 'Erreur inconnue.' })
    } finally {
      setSending(false)
    }
  }

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3 rounded-2xl bg-white p-4">
      <h3 id={titleId} className="m-0 text-xl font-bold">
        Alertes de stock
      </h3>
      <p className="m-0">
        {plural(sales.stock.levels.out, 'produit')} en rupture, {plural(sales.stock.levels.low, 'produit')} en stock bas.{' '}
        {notReported > 0
          ? `${plural(notReported, 'rupture')} pas encore reçue${notReported > 1 ? 's' : ''} par la reco.`
          : 'La reco connaît toutes les ruptures.'}
      </p>
      {alerts.length > 0 && (
        <div tabIndex={0} role="group" aria-label="Tableau des alertes de stock" className="max-h-96 overflow-auto">
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">Alertes de stock</caption>
            <thead>
              <tr className="border-b-2 border-sable-300">
                <th scope="col" className="py-2 pr-3">Produit</th>
                <th scope="col" className="py-2 pr-3 text-right">Stock</th>
                <th scope="col" className="py-2">Rupture signalée à la reco</th>
              </tr>
            </thead>
            <tbody>
              {alerts.map((a) => (
                <tr key={a.id} className="border-b border-sable-200 last:border-0">
                  <th scope="row" className="py-1.5 pr-3 font-semibold">
                    {a.name} <code className="font-normal text-cacao-500">{a.id}</code>
                  </th>
                  <td className="py-1.5 pr-3 text-right">{a.stock === 0 ? <strong>Rupture</strong> : a.stock}</td>
                  <td className="py-1.5">
                    {a.reco ? (
                      <>
                        {a.reco === 'delivered' ? RECO.delivered : <strong>{RECO[a.reco]}</strong>}
                        {a.reportedAt && ` · ${dateTime.format(new Date(a.reportedAt))}`}
                      </>
                    ) : (
                      '–'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {canReport && notReported > 0 && (
        <div>
          <Button variant="secondary" onClick={() => void report()} disabled={sending}>
            {sending ? 'Envoi…' : 'Signaler les ruptures à la reco'}
          </Button>
        </div>
      )}
      {message && (
        <Alert tone={message.tone} title={message.tone === 'success' ? 'C’est fait' : 'Signalement incomplet'}>
          {message.text}
        </Alert>
      )}
    </section>
  )
}
