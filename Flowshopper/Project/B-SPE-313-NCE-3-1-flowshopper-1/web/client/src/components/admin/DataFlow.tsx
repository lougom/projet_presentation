import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import { fetchDataFlow, type DataFlow as Flow, type FlowStatus } from '../../api/backoffice'
import { REJECT_REASONS, TYPE_NAMES } from '../../lib/eventNames'
import { useChannel } from '../../lib/realtime'
import { Alert } from '../ui/Alert'

// Flux de données vers la reco (issue #33) : événements envoyés, rejetés (avec la raison), échoués.
// Gérant seulement. Mis à jour en direct à chaque résumé backoffice.events (au plus un par seconde).
const REFRESH_MS = 15_000

const TABS: { value: FlowStatus; label: string; empty: string }[] = [
  { value: 'sent', label: 'Envoyés', empty: 'Aucun événement envoyé à la reco pour l’instant.' },
  { value: 'rejected', label: 'Rejetés', empty: 'Aucun événement rejeté.' },
  { value: 'failed', label: 'Échoués', empty: 'Aucun échec : tout ce qui devait partir vers la reco est parti.' },
]

const time = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'medium' })

export function DataFlow() {
  const titleId = useId()
  const [status, setStatus] = useState<FlowStatus>('rejected')
  const [includeSimulated, setIncludeSimulated] = useState(false)
  const [flow, setFlow] = useState<Flow | null>(null)
  const [failed, setFailed] = useState(false)

  // Onglet affiché : une réponse arrivée après un changement d'onglet est ignorée
  const current = useRef({ status, includeSimulated })
  useEffect(() => {
    current.current = { status, includeSimulated }
  }, [status, includeSimulated])

  const load = useCallback(() => {
    fetchDataFlow(status, includeSimulated)
      .then((data) => {
        if (data.status !== current.current.status || data.includeSimulated !== current.current.includeSimulated) return
        setFlow(data)
        setFailed(false)
      })
      .catch(() => setFailed(true))
  }, [status, includeSimulated])

  useEffect(() => {
    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => clearInterval(timer)
  }, [load])

  useChannel('backoffice.events', load, load)

  const shown = flow?.status === status && flow.includeSimulated === includeSimulated ? flow : null
  const tab = TABS.find((t) => t.value === status)!

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-5 rounded-card bg-papier p-6 shadow-plat">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id={titleId} className="m-0 text-2xl font-bold">
          Flux de données vers la reco
        </h2>
        <label className="flex min-h-12 cursor-pointer items-center gap-3 font-bold">
          <input
            type="checkbox"
            checked={includeSimulated}
            onChange={(e) => setIncludeSimulated(e.target.checked)}
            className="size-5.5 cursor-pointer"
          />
          Inclure le trafic simulé
        </label>
      </div>
      <p className="m-0 text-cacao-500">
        Les événements que le site envoie au système de reco. Mis à jour en direct. Villageois sous pseudonyme.
      </p>
      {failed && <Alert tone="danger" title="Le flux de données n’a pas pu être chargé." />}

      <div role="group" aria-label="Statut des événements" className="flex w-fit flex-wrap overflow-hidden rounded-field border-2 border-sable-500">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            aria-pressed={status === t.value}
            onClick={() => setStatus(t.value)}
            className="min-h-11 cursor-pointer border-0 bg-white px-4 font-bold text-cacao-900 aria-pressed:bg-cacao-900 aria-pressed:text-white"
          >
            {t.label}
            {flow && ` (${flow.last24h[t.value]})`}
          </button>
        ))}
      </div>
      <p className="m-0">Entre parenthèses : sur les dernières 24 h. Ci-dessous : les 30 plus récents.</p>

      {shown &&
        (shown.events.length === 0 ? (
          <p className="m-0">{tab.empty}</p>
        ) : (
          <div tabIndex={0} role="group" aria-label={`Tableau des événements ${tab.label.toLowerCase()}`} className="max-h-[28rem] overflow-auto rounded-2xl bg-white p-4">
            <table className="w-full border-collapse text-left">
              <caption className="sr-only">Événements {tab.label.toLowerCase()}</caption>
              <thead>
                <tr className="border-b-2 border-sable-300">
                  <th scope="col" className="py-2 pr-3">Événement</th>
                  <th scope="col" className="py-2 pr-3">{status === 'sent' ? 'Envoyé le' : 'Reçu le'}</th>
                  <th scope="col" className="py-2 pr-3">Villageois</th>
                  <th scope="col" className="py-2">
                    {status === 'rejected' ? 'Raison' : status === 'failed' ? 'Dernière erreur' : 'Finalité'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.events.map((e) => (
                  <tr key={e.id} className="border-b border-sable-200 align-top last:border-0">
                    <th scope="row" className="py-1.5 pr-3 font-normal">
                      {TYPE_NAMES[e.type] ?? e.type} <code className="text-cacao-500">{e.type}</code>
                      {e.simulated && ' · simulé'}
                    </th>
                    <td className="py-1.5 pr-3">{time.format(new Date(e.sentAt ?? e.receivedAt))}</td>
                    <td className="py-1.5 pr-3">
                      {e.pseudonym ? <Link to={`/admin/villageois/${e.pseudonym}`}>{e.pseudonym}</Link> : 'Visiteur ou inconnu'}
                    </td>
                    <td className="py-1.5">
                      {status === 'rejected' && (
                        <>
                          <strong>{REJECT_REASONS[e.reason ?? ''] ?? e.reason}</strong>
                          {e.fields.length > 0 && (
                            <>
                              {' '}
                              · champs reçus : <code>{e.fields.join(', ')}</code>
                            </>
                          )}
                        </>
                      )}
                      {status === 'failed' && `${e.lastError ?? 'inconnue'} · ${e.attempts} essais`}
                      {status === 'sent' && (e.purpose === 'personalization' ? 'Personnalisation' : 'Statistiques')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
    </section>
  )
}
