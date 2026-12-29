// Back-office · ce que le système de reco reçoit sur un villageois (issue #32). Gérant seulement.
// Le villageois n'apparaît que sous son pseudonyme (PRIVACY.md section 4) : ni identifiant, ni nom.
import { useEffect, useId, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { fetchVillagers, fetchVillagerView, type VillagerSummary, type VillagerView } from '../../api/backoffice'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { TYPE_NAMES } from '../../lib/eventNames'

const fieldClass =
  'min-h-12 rounded-2xl border-2 border-sable-500 bg-white px-4 text-lg text-cacao-900 focus:border-terracotta-500 focus:outline-none'
const dateTime = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' })

const STATUS: Record<string, string> = {
  sent: 'Envoyé à la reco',
  accepted: 'Gardé sur le site',
  rejected: 'Rejeté',
  failed: 'En échec',
}
const SOURCE: Record<string, string> = { history: 'Historique de l’île', signup: 'Inscrit sur le site', site: 'Boutique en ligne' }
const list = (values: string[]) => (values.length ? values.join(', ') : 'aucun')
const yesNo = (value: boolean) => (value ? 'Oui' : 'Non')

export function VillagerViewPage() {
  const { pseudonym } = useParams()
  useEffect(() => {
    document.title = `${pseudonym ?? 'Villageois'} · Back-office · Flowshopper`
  }, [pseudonym])

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link to="/admin">← Back-office</Link>
        <h1 className="mt-2 mb-0 text-4xl font-bold">Ce que la reco reçoit</h1>
        <p className="mt-2 mb-0">
          Achats, événements, préférences déclarées et consentements d’un villageois, sous pseudonyme. Réservé au gérant.
        </p>
      </div>
      <Search />
      {pseudonym ? <Detail key={pseudonym} pseudonym={pseudonym} /> : <Recent />}
    </div>
  )
}

function Search() {
  const id = useId()
  const navigate = useNavigate()
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const wanted = value.trim().toUpperCase()
    if (!/^P-[0-9A-F]{10}$/.test(wanted)) {
      setError('Un pseudonyme a la forme P-1A2B3C4D5E.')
      return
    }
    const { items } = await fetchVillagers(wanted).catch(() => ({ items: [] }))
    if (!items.length) {
      setError(`Aucun villageois sous le pseudonyme ${wanted}.`)
      return
    }
    setError(null)
    navigate(`/admin/villageois/${wanted}`)
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-3" noValidate>
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="font-bold">
          Pseudonyme
        </label>
        <input
          id={id}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="P-1A2B3C4D5E"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={fieldClass}
        />
      </div>
      <Button type="submit">Voir</Button>
      {error && (
        <p id={`${id}-error`} role="alert" className="m-0 w-full font-bold text-terracotta-700">
          {error}
        </p>
      )}
    </form>
  )
}

function Recent() {
  const [items, setItems] = useState<VillagerSummary[] | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    fetchVillagers()
      .then(({ items }) => setItems(items))
      .catch(() => setFailed(true))
  }, [])
  if (failed) return <Alert tone="danger" title="La liste n’a pas pu être chargée." />
  if (!items) return <p className="m-0 text-cacao-500">Chargement…</p>
  return (
    <section aria-labelledby="recent-title" className="flex flex-col gap-3">
      <h2 id="recent-title" className="m-0 text-2xl font-bold">
        Villageois actifs récemment
      </h2>
      <div tabIndex={0} role="group" aria-label="Tableau des villageois actifs" className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">Villageois actifs récemment</caption>
          <thead>
            <tr className="border-b-2 border-sable-300">
              <th scope="col" className="py-2 pr-3">Pseudonyme</th>
              <th scope="col" className="py-2 pr-3">Origine</th>
              <th scope="col" className="py-2 pr-3">Dernière activité</th>
              <th scope="col" className="py-2 pr-3 text-right">Événements</th>
              <th scope="col" className="py-2 text-right">Achats</th>
            </tr>
          </thead>
          <tbody>
            {items.map((v) => (
              <tr key={v.pseudonym} className="border-b border-sable-200 last:border-0">
                <th scope="row" className="py-1.5 pr-3 font-semibold">
                  <Link to={`/admin/villageois/${v.pseudonym}`}>{v.pseudonym}</Link>
                  {v.simulated && ' · simulé'}
                </th>
                <td className="py-1.5 pr-3">{SOURCE[v.source]}</td>
                <td className="py-1.5 pr-3">{v.lastActivityAt ? dateTime.format(new Date(v.lastActivityAt)) : '–'}</td>
                <td className="py-1.5 pr-3 text-right">{v.events}</td>
                <td className="py-1.5 text-right">{v.orders}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function Detail({ pseudonym }: { pseudonym: string }) {
  const [view, setView] = useState<VillagerView | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    fetchVillagerView(pseudonym)
      .then(setView)
      .catch((e: Error) => setError(e.message))
  }, [pseudonym])

  if (error) return <Alert tone="danger" title="Villageois introuvable">{error}</Alert>
  if (!view) return <p className="m-0 text-cacao-500">Chargement…</p>

  return (
    <div className="flex flex-col gap-6">
      <h2 className="m-0 text-3xl font-bold">
        {view.pseudonym}
        {view.simulated && ' · compte du simulateur'}
      </h2>

      <Card title="Ce qui part vers la reco">
        <ul className="m-0 flex flex-col gap-1 pl-6">
          <li>
            Profil déclaré (régimes, allergènes, rayons favoris) : <strong>{view.reco.profileShared ? 'partagé' : 'pas partagé'}</strong>
            {!view.reco.profileShared && ' (pas de consentement « personnalisation »)'}
          </li>
          <li>
            Historique d’achats de l’île : <strong>{view.reco.historyKnown ? 'connu de la reco' : 'aucun'}</strong>
          </li>
          <li>
            Événements de personnalisation : <strong>{view.reco.eventsSent}</strong> envoyés, {view.reco.eventsPending} en attente,{' '}
            {view.reco.eventsFailed} en échec
          </li>
        </ul>
      </Card>

      <Card title="Consentements">
        <p className="m-0">
          Personnalisation : <strong>{yesNo(view.consents.personalization)}</strong> · Statistiques :{' '}
          <strong>{yesNo(view.consents.analytics)}</strong>
        </p>
        {view.consents.history.length > 0 && (
          <table className="w-full border-collapse text-left">
            <caption className="text-left font-bold">Historique des choix</caption>
            <thead>
              <tr className="border-b-2 border-sable-300">
                <th scope="col" className="py-2 pr-3">Date</th>
                <th scope="col" className="py-2 pr-3">Finalité</th>
                <th scope="col" className="py-2 pr-3">Choix</th>
                <th scope="col" className="py-2">Version du texte</th>
              </tr>
            </thead>
            <tbody>
              {view.consents.history.map((c, i) => (
                <tr key={i} className="border-b border-sable-200 last:border-0">
                  <td className="py-1.5 pr-3">{dateTime.format(new Date(c.at))}</td>
                  <td className="py-1.5 pr-3">{c.purpose === 'personalization' ? 'Personnalisation' : 'Statistiques'}</td>
                  <td className="py-1.5 pr-3">{c.granted ? 'Accepté' : 'Refusé'}</td>
                  <td className="py-1.5">{c.policyVersion}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Card title="Préférences déclarées">
        <ul className="m-0 flex flex-col gap-1 pl-6">
          <li>Régimes : {list(view.preferences.diets)}</li>
          <li>Allergènes : {list(view.preferences.allergens)}</li>
          <li>Rayons favoris : {list(view.preferences.favoriteCategories)}</li>
        </ul>
      </Card>

      <Card title={`Achats (${view.purchases.count})`}>
        {view.purchases.latest.length === 0 ? (
          <p className="m-0">Aucun achat payé.</p>
        ) : (
          <ul className="m-0 flex flex-col gap-2 pl-6">
            {view.purchases.latest.map((o, i) => (
              <li key={i}>
                <strong>{date.format(new Date(o.paidAt))}</strong> · {SOURCE[o.source] ?? o.source} ·{' '}
                {o.items.map((it) => `${it.quantity} × ${it.name}`).join(', ')}
              </li>
            ))}
          </ul>
        )}
        {view.purchases.count > view.purchases.latest.length && (
          <p className="m-0 text-cacao-500">Les {view.purchases.latest.length} plus récents sur {view.purchases.count}.</p>
        )}
      </Card>

      <Card title="Événements (100 plus récents)">
        {view.events.latest.length === 0 ? (
          <p className="m-0">Aucun événement.</p>
        ) : (
          <div tabIndex={0} role="group" aria-label="Tableau des événements du villageois" className="max-h-[28rem] overflow-auto">
            <table className="w-full border-collapse text-left">
              <caption className="sr-only">Événements du villageois</caption>
              <thead>
                <tr className="border-b-2 border-sable-300">
                  <th scope="col" className="py-2 pr-3">Événement</th>
                  <th scope="col" className="py-2 pr-3">Reçu le</th>
                  <th scope="col" className="py-2 pr-3">Destination</th>
                  <th scope="col" className="py-2">Détail</th>
                </tr>
              </thead>
              <tbody>
                {view.events.latest.map((e, i) => (
                  <tr key={i} className="border-b border-sable-200 align-top last:border-0">
                    <th scope="row" className="py-1.5 pr-3 font-normal">
                      {TYPE_NAMES[e.type] ?? e.type}
                      {e.simulated && ' · simulé'}
                    </th>
                    <td className="py-1.5 pr-3">{dateTime.format(new Date(e.receivedAt))}</td>
                    <td className="py-1.5 pr-3">{e.toReco ? STATUS[e.status] : 'Statistiques du site (jamais envoyé à la reco)'}</td>
                    <td className="py-1.5">
                      <code className="text-[0.9375rem]">
                        {Object.entries(e.payload)
                          .map(([k, v]) => `${k}: ${String(v)}`)
                          .join(' · ')}
                      </code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3 rounded-card bg-papier p-6 shadow-plat">
      <h3 id={id} className="m-0 text-2xl font-bold">
        {title}
      </h3>
      {children}
    </section>
  )
}
