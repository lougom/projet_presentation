import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { fetchInstrumentation, retryFailedEvents, type Instrumentation } from '../../api/instrumentation'
import type { Period } from '../../api/usage'
import { announce } from '../../lib/announcer'
import { REJECT_REASONS, TYPE_NAMES } from '../../lib/eventNames'
import { useChannel } from '../../lib/realtime'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'

// Santé de l'instrumentation (issue #30) : chaque événement du contrat arrive-t-il, et part-il bien vers la reco ?
// Un type à 0 signale un branchement manquant ; les échecs restent listés jusqu'à ce que le gérant les renvoie.
const REFRESH_MS = 15_000

const PERIODS: { value: Period; label: string }[] = [
  { value: '24h', label: '24 dernières heures' },
  { value: '7j', label: '7 derniers jours' },
  { value: '30j', label: '30 derniers jours' },
]

const time = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`

export function InstrumentationHealth({ live, canRetry }: { live: boolean; canRetry: boolean }) {
  const titleId = useId()
  const periodId = useId()
  const [period, setPeriod] = useState<Period>('7j')
  const [includeSimulated, setIncludeSimulated] = useState(false)
  const [data, setData] = useState<Instrumentation | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null)
  const [retrying, setRetrying] = useState(false)

  // Filtres affichés : une réponse arrivée après un changement de filtre est ignorée
  const current = useRef({ period, includeSimulated })
  useEffect(() => {
    current.current = { period, includeSimulated }
  }, [period, includeSimulated])

  const load = useCallback(() => {
    fetchInstrumentation(period, includeSimulated)
      .then((next) => {
        if (next.period !== current.current.period || next.includeSimulated !== current.current.includeSimulated) return
        setData(next)
        setLoadFailed(false)
      })
      .catch(() => setLoadFailed(true))
  }, [period, includeSimulated])

  useEffect(() => {
    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => clearInterval(timer)
  }, [load])

  useChannel(live ? 'backoffice.events' : null, load, load)

  async function retry() {
    setRetrying(true)
    try {
      const { requeued } = await retryFailedEvents()
      const text = `${plural(requeued, 'événement')} remis en file : ${requeued > 1 ? 'ils partent' : 'il part'} vers la reco au prochain passage.`
      setMessage({ tone: 'success', text })
      announce(text)
      load()
    } catch (error) {
      setMessage({ tone: 'danger', text: error instanceof Error ? error.message : 'Erreur inconnue.' })
    } finally {
      setRetrying(false)
    }
  }

  const shown = data?.period === period && data.includeSimulated === includeSimulated ? data : null
  const missing = shown?.eventTypes.filter((t) => t.kept === 0) ?? []

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-5 rounded-card bg-papier p-6 shadow-plat">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id={titleId} className="m-0 text-2xl font-bold">
          Santé de l’instrumentation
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
            <input
              type="checkbox"
              checked={includeSimulated}
              onChange={(e) => setIncludeSimulated(e.target.checked)}
              className="size-5.5 cursor-pointer"
            />
            Inclure le trafic simulé
          </label>
        </div>
      </div>
      {loadFailed && <Alert tone="danger" title="L’état de l’instrumentation n’a pas pu être chargé." />}

      {shown && (
        <>
          <section aria-label="Événements reçus" className="flex flex-col gap-2 rounded-2xl bg-white p-4">
            <h3 className="m-0 text-xl font-bold">Événements reçus</h3>
            <p className="m-0">
              Les {shown.eventTypes.length} événements du contrat.{' '}
              {missing.length
                ? `${plural(missing.length, 'type')} jamais reçu${missing.length > 1 ? 's' : ''} sur la période : à vérifier.`
                : 'Tous ont été reçus sur la période.'}
            </p>
            <div tabIndex={0} role="group" aria-label="Tableau des événements reçus" className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b-2 border-sable-300">
                    <th scope="col" className="py-2 pr-4">Événement</th>
                    <th scope="col" className="py-2 pr-4">Gardés</th>
                    <th scope="col" className="py-2 pr-4">Refusés</th>
                    <th scope="col" className="py-2">Dernier reçu</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.eventTypes.map((t) => (
                    <tr key={t.type} className="border-b border-sable-200">
                      <th scope="row" className="py-1.5 pr-4 font-normal">
                        {TYPE_NAMES[t.type] ?? t.type} <code className="text-cacao-500">{t.type}</code>
                      </th>
                      <td className="py-1.5 pr-4">{t.kept === 0 ? <strong>0 · jamais reçu</strong> : t.kept}</td>
                      <td className="py-1.5 pr-4">{t.rejected}</td>
                      <td className="py-1.5">{t.lastAt ? time.format(new Date(t.lastAt)) : '–'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-label="Acheminement vers la reco" className="flex flex-col gap-2 rounded-2xl bg-white p-4">
            <h3 className="m-0 text-xl font-bold">Acheminement vers la reco</h3>
            <ul className="m-0 flex flex-col gap-1 pl-6">
              <li>
                <strong>{shown.pipeline.sent}</strong> envoyés à la reco
              </li>
              <li>
                <strong>{shown.pipeline.accepted}</strong> gardés sur le site (statistiques) ou en attente d’envoi
              </li>
              <li>
                <strong>{shown.pipeline.rejected}</strong> refusés
                {shown.pipeline.rejectReasons.length > 0 &&
                  ` : ${shown.pipeline.rejectReasons.map((r) => `${r.count} ${REJECT_REASONS[r.reason] ?? r.reason}`).join(', ')}`}
              </li>
              <li>
                <strong>{shown.pipeline.failed}</strong> en échec (reco injoignable après 5 essais)
              </li>
            </ul>
          </section>

          <section aria-label="Événements en échec" className="flex flex-col gap-2 rounded-2xl bg-white p-4">
            <h3 className="m-0 text-xl font-bold">Événements en échec</h3>
            {shown.failed.total === 0 ? (
              <p className="m-0">Aucun : tout ce qui devait partir vers la reco est parti.</p>
            ) : (
              <>
                <p className="m-0">
                  {plural(shown.failed.total, 'événement')} gardé{shown.failed.total > 1 ? 's' : ''}, pas encore reçu
                  {shown.failed.total > 1 ? 's' : ''} par la reco
                  {shown.failed.total > shown.failed.events.length && ` (les ${shown.failed.events.length} plus récents ci-dessous)`}.
                </p>
                <ul className="m-0 flex flex-col gap-1 pl-6">
                  {shown.failed.events.map((e) => (
                    <li key={e.id}>
                      <code>{e.type}</code> · reçu le {time.format(new Date(e.receivedAt))} · {e.attempts} essais
                      {e.lastError ? ` (${e.lastError})` : ''}
                      {e.simulated ? ' · simulé' : ''}
                    </li>
                  ))}
                </ul>
                {canRetry ? (
                  <div>
                    <Button variant="secondary" onClick={() => void retry()} disabled={retrying}>
                      {retrying ? 'Envoi…' : 'Renvoyer à la reco'}
                    </Button>
                  </div>
                ) : (
                  <p className="m-0 text-cacao-500">Seul le gérant peut les renvoyer.</p>
                )}
              </>
            )}
            {message && (
              <Alert tone={message.tone} title={message.tone === 'success' ? 'C’est reparti' : 'Échec du renvoi'}>
                {message.text}
              </Alert>
            )}
          </section>
        </>
      )}
    </section>
  )
}
