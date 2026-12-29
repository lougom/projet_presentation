// Vue back-office « Recommandations et usage » (#26) : affichées, cliquées, ajoutées, ignorées par feature.
import { useCallback, useEffect, useId, useState } from 'react'
import { fetchUsage, type Period, type RecommendationUsage, type ShopFeatureUsage, type Usage } from '../../api/usage'
import { useChannel } from '../../lib/realtime'
import { Alert } from '../ui/Alert'
import { Bar, ChartOrTable } from './ChartOrTable'

// Recommandations et usage (issue #26) : quelles suggestions servent, quelles fonctions personne n'utilise.
// Chaque graphique a son tableau équivalent ; tout se met à jour en direct. Indicateurs : INSTRUMENTATION.md.
const REFRESH_MS = 15_000

const FEATURE_NAMES: Record<string, string> = {
  trending: 'Populaires et habituels',
  dont_forget: 'N’oubliez pas…',
  similar: 'Similaires et remplacements',
  for_you: 'Choisi pour vous',
  cold_start: 'Suggestions de démarrage',
}

const SHOP_FEATURE_NAMES: Record<string, string> = {
  usual_cart_reorder: 'Refaire mon panier habituel',
  compare: 'Comparer',
  filters: 'Filtres de recherche',
  display_settings: 'Réglages d’affichage',
  suggestion_count: 'Nombre de suggestions',
  preferences_edit: 'Préférences',
}

const PERIODS: { value: Period; label: string }[] = [
  { value: '24h', label: '24 dernières heures' },
  { value: '7j', label: '7 derniers jours' },
  { value: '30j', label: '30 derniers jours' },
]

// Mesures d'une liste de suggestions : couleur et motif différents, et toujours le nom écrit à côté
const MEASURES: { key: keyof RecommendationUsage; label: string; bar: string }[] = [
  { key: 'shown', label: 'Affichées', bar: 'bg-sable-500' },
  { key: 'clicked', label: 'Cliquées', bar: 'bg-moutarde-300' },
  { key: 'added', label: 'Ajoutées au panier', bar: 'bg-olive-500' },
  { key: 'dismissed', label: 'Ignorées', bar: 'bg-terracotta-500' },
]

const percent = (part: number, total: number) => (total > 0 ? `${Math.round((part / total) * 100)} %` : '–')

export function UsageDashboard({ live }: { live: boolean }) {
  const titleId = useId()
  const periodId = useId()
  const [period, setPeriod] = useState<Period>('7j')
  const [includeSimulated, setIncludeSimulated] = useState(false)
  const [usage, setUsage] = useState<Usage | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(() => {
    fetchUsage(period, includeSimulated)
      .then((data) => {
        setUsage(data)
        setFailed(false)
      })
      .catch(() => setFailed(true))
  }, [period, includeSimulated])

  useEffect(() => {
    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => clearInterval(timer)
  }, [load])

  // Gérant : chaque lot d'événements reçu relance le calcul (au plus une fois par seconde, côté serveur)
  useChannel(live ? 'backoffice.events' : null, load, load)

  const shown = usage?.period === period && usage.includeSimulated === includeSimulated ? usage : null

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-5 rounded-card bg-papier p-6 shadow-plat">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id={titleId} className="m-0 text-2xl font-bold">
          Recommandations et usage
        </h2>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex flex-col gap-1">
            <label htmlFor={periodId} className="font-bold">
              Période
            </label>
            <select
              id={periodId}
              value={period}
              onChange={(e) => setPeriod(e.target.value as Period)}
              className="min-h-12 rounded-field border-2 border-sable-500 bg-white px-3 text-cacao-900"
            >
              {PERIODS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <label className="flex min-h-12 cursor-pointer items-center gap-3 self-end font-bold">
            <input type="checkbox" checked={includeSimulated} onChange={(e) => setIncludeSimulated(e.target.checked)} className="size-5.5 cursor-pointer" />
            Inclure le trafic simulé
          </label>
        </div>
      </div>
      <p className="m-0 text-cacao-500">
        Seulement les villageois qui ont accepté les statistiques. Mis à jour en direct.
        {!includeSimulated && ' Trafic simulé exclu.'}
      </p>
      {failed && <Alert tone="danger" title="Les indicateurs n'ont pas pu être chargés." />}
      {shown && (
        <>
          <ChartOrTable
            title="Suggestions par feature"
            chart={<RecommendationChart rows={shown.recommendations} />}
            table={<RecommendationTable rows={shown.recommendations} />}
          />
          <ChartOrTable
            title="Fonctions de la boutique"
            chart={<FeatureChart rows={shown.features} />}
            table={<FeatureTable rows={shown.features} />}
          />
        </>
      )}
    </section>
  )
}

function RecommendationChart({ rows }: { rows: RecommendationUsage[] }) {
  const max = Math.max(1, ...rows.map((r) => r.shown))
  return (
    <ul aria-label="Suggestions par feature" className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(20rem,100%),1fr))] gap-5 p-0">
      {rows.map((row) => (
        <li key={row.feature} className="flex flex-col gap-1.5">
          <p className="m-0 font-extrabold">
            {FEATURE_NAMES[row.feature]} <span className="font-normal text-cacao-500">· ajout {percent(row.added, row.shown)}</span>
          </p>
          {MEASURES.map((m) => (
            <Bar key={m.key} value={row[m.key] as number} max={max} className={m.bar} label={m.label} />
          ))}
        </li>
      ))}
    </ul>
  )
}

function RecommendationTable({ rows }: { rows: RecommendationUsage[] }) {
  return (
    <div tabIndex={0} role="region" aria-label="Tableau défilant, par feature" className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">Suggestions par feature</caption>
        <thead>
          <tr className="border-b-2 border-sable-300">
            <th scope="col" className="py-2 pr-3">Feature</th>
            {MEASURES.map((m) => (
              <th key={m.key} scope="col" className="py-2 pr-3 text-right">{m.label}</th>
            ))}
            <th scope="col" className="py-2 pr-3 text-right">Taux de clic</th>
            <th scope="col" className="py-2 text-right">Taux d’ajout</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.feature} className="border-b border-sable-200 last:border-0">
              <th scope="row" className="py-1.5 pr-3 font-semibold">{FEATURE_NAMES[row.feature]}</th>
              {MEASURES.map((m) => (
                <td key={m.key} className="py-1.5 pr-3 text-right">{row[m.key]}</td>
              ))}
              <td className="py-1.5 pr-3 text-right">{percent(row.clicked, row.shown)}</td>
              <td className="py-1.5 text-right">{percent(row.added, row.shown)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const status = (row: ShopFeatureUsage) => (row.uses === 0 ? 'Jamais utilisée' : row.discovered > 0 ? `${row.discovered} découverte${row.discovered > 1 ? 's' : ''}` : 'Utilisée')

function FeatureChart({ rows }: { rows: ShopFeatureUsage[] }) {
  const max = Math.max(1, ...rows.map((r) => r.uses))
  return (
    <ul aria-label="Fonctions de la boutique" className="m-0 flex list-none flex-col gap-2.5 p-0">
      {rows.map((row) => (
        <li key={row.name} className="flex flex-col gap-1">
          <Bar value={row.uses} max={max} className={row.uses === 0 ? 'bg-transparent' : 'bg-cacao-500'} label={SHOP_FEATURE_NAMES[row.name]} />
          <span className={`text-[0.9375rem] ${row.uses === 0 ? 'font-extrabold text-terracotta-500' : 'text-cacao-500'}`}>
            {status(row)}
            {row.uses > 0 && ` · ${row.villagers} villageois`}
          </span>
        </li>
      ))}
    </ul>
  )
}

function FeatureTable({ rows }: { rows: ShopFeatureUsage[] }) {
  return (
    <div tabIndex={0} role="region" aria-label="Tableau défilant, par fonction" className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">Fonctions de la boutique</caption>
        <thead>
          <tr className="border-b-2 border-sable-300">
            <th scope="col" className="py-2 pr-3">Fonction</th>
            <th scope="col" className="py-2 pr-3 text-right">Utilisations</th>
            <th scope="col" className="py-2 pr-3 text-right">Villageois</th>
            <th scope="col" className="py-2 pr-3 text-right">Découvertes</th>
            <th scope="col" className="py-2">État</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name} className="border-b border-sable-200 last:border-0">
              <th scope="row" className="py-1.5 pr-3 font-semibold">{SHOP_FEATURE_NAMES[row.name]}</th>
              <td className="py-1.5 pr-3 text-right">{row.uses}</td>
              <td className="py-1.5 pr-3 text-right">{row.villagers}</td>
              <td className="py-1.5 pr-3 text-right">{row.discovered}</td>
              <td className="py-1.5">{row.uses === 0 ? 'Jamais utilisée' : 'Utilisée'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
