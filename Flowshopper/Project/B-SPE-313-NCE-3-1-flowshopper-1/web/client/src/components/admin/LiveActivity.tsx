// Vue back-office « Activité en direct » : ce qui se passe sur le site en ce moment.
import { useCallback, useEffect, useId, useState } from 'react'
import { type Activity, fetchActivity } from '../../api/activity'
import { useChannel } from '../../lib/realtime'
import { TYPE_NAMES } from '../../lib/eventNames'
import { Alert } from '../ui/Alert'

// Activité de la boutique en direct (issue #27). Le trafic du simulateur est exclu par défaut :
// les chiffres sont ceux des vrais villageois, et une case l'ajoute pour tester la charge.
const REFRESH_MS = 10_000

export function LiveActivity({ live }: { live: boolean }) {
  const titleId = useId()
  const [includeSimulated, setIncludeSimulated] = useState(false)
  const [activity, setActivity] = useState<Activity | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(() => {
    fetchActivity(includeSimulated)
      .then((data) => {
        setActivity(data)
        setFailed(false)
      })
      .catch(() => setFailed(true))
  }, [includeSimulated])

  useEffect(() => {
    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => clearInterval(timer)
  }, [load])

  // Gérant : chaque lot d'événements reçu relance le calcul (au plus une fois par seconde, côté serveur)
  useChannel(live ? 'backoffice.events' : null, load, load)

  const shown = activity?.includeSimulated === includeSimulated ? activity : null

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-4 rounded-card bg-papier p-6 shadow-plat">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={titleId} className="m-0 text-2xl font-bold">
          Activité en direct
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
        {shown?.windowMinutes ?? 15} dernières minutes, mises à jour en direct.
        {shown && !includeSimulated && shown.simulated.sessions > 0 && (
          <> {shown.simulated.sessions} visite{shown.simulated.sessions > 1 ? 's' : ''} simulée{shown.simulated.sessions > 1 ? 's' : ''} masquée{shown.simulated.sessions > 1 ? 's' : ''}.</>
        )}
      </p>
      {failed && <Alert tone="danger" title="L'activité n'a pas pu être chargée." />}
      {shown && (
        <>
          <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(min(10rem,100%),1fr))] gap-3">
            {[
              ['Visites', shown.sessions],
              ['Villageois', shown.villagers],
              ['Événements', shown.events],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-white p-4">
                <dt className="font-bold text-cacao-500">{label}</dt>
                <dd className="m-0 text-3xl font-extrabold">{value}</dd>
              </div>
            ))}
          </dl>
          {shown.byType.length > 0 ? (
            <table className="w-full max-w-xl border-collapse">
              <caption className="sr-only">Événements par type</caption>
              <thead>
                <tr className="border-b-2 border-sable-300 text-left">
                  <th scope="col" className="py-2">Type</th>
                  <th scope="col" className="py-2 text-right">Nombre</th>
                </tr>
              </thead>
              <tbody>
                {shown.byType.map(({ type, count }) => (
                  <tr key={type} className="border-b border-sable-200 last:border-0">
                    <th scope="row" className="py-1.5 text-left font-semibold">{TYPE_NAMES[type] ?? type}</th>
                    <td className="py-1.5 text-right">{count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="m-0">Aucune activité pour le moment.</p>
          )}
        </>
      )}
    </section>
  )
}
