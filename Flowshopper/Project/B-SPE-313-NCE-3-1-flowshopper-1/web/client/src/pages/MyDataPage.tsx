// « Mes données » (issue #29) : tout ce que la boutique sait du villageois, téléchargeable, et effaçable.
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { downloadUrl, eraseMyData, fetchMyData, type MyData } from '../api/myData'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { TrashIcon, WarningIcon } from '../components/ui/icons'
import { useAuth } from '../lib/auth'
import { ALLERGENS, DIETS } from '../lib/preferences'
import { rayonByKey } from '../lib/rayons'

const PURPOSES: Record<string, string> = { personalization: 'Personnalisation', analytics: 'Statistiques' }
const STATUSES: Record<string, string> = {
  accepted: 'en attente d’envoi',
  sent: 'envoyé à la reco',
  rejected: 'refusé',
  failed: 'envoi abandonné',
}
const dateTime = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })
const fmt = (iso: string | null) => (iso ? dateTime.format(new Date(iso)) : '—')

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3 rounded-card bg-papier p-6 shadow-plat">
      <h2 id={id} className="m-0 text-2xl font-bold">
        {title}
      </h2>
      {children}
    </section>
  )
}

export function MyDataPage() {
  const { reloadMe } = useAuth()
  const navigate = useNavigate()
  const [data, setData] = useState<MyData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [understood, setUnderstood] = useState(false)
  const [erasing, setErasing] = useState(false)
  const confirmRef = useRef<HTMLHeadingElement>(null)
  const dangerRef = useRef<HTMLHeadingElement>(null)
  const { hash } = useLocation()

  useEffect(() => {
    document.title = 'Mes données · Flowshopper'
    fetchMyData().then(setData).catch((err: Error) => setError(err.message))
  }, [])

  useEffect(() => {
    if (confirming) confirmRef.current?.focus()
  }, [confirming])

  // Arrivée depuis « Effacer mon compte » du profil (/mes-donnees#effacer) : on descend à la zone et le focus s'y pose
  const loaded = data !== null
  useEffect(() => {
    if (!loaded || hash !== '#effacer') return
    dangerRef.current?.scrollIntoView({ block: 'center' })
    dangerRef.current?.focus({ preventScroll: true })
  }, [loaded, hash])

  async function erase() {
    setErasing(true)
    setError(null)
    try {
      const result = await eraseMyData()
      // Page de confirmation publique d'abord : la session n'existe plus, les pages réservées renverraient à la connexion
      navigate('/donnees-effacees', { replace: true, state: result })
      await reloadMe()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue')
      setErasing(false)
    }
  }

  if (error && !data) {
    return (
      <Alert tone="danger" title="Vos données n'ont pas pu être chargées.">
        {error}
      </Alert>
    )
  }
  if (!data) return <p role="status">Chargement de vos données…</p>

  const current = (purpose: string) => data.consents.find((c) => c.purpose === purpose)?.granted ?? false

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <h1 className="m-0 text-4xl font-bold">Mes données</h1>
      <div className="flex flex-col gap-3 rounded-card bg-papier p-6 shadow-plat">
        <p className="m-0">
          Tout ce que la boutique sait de vous, sans rien de caché. Vous pouvez tout télécharger ou tout effacer.
        </p>
        <a href={downloadUrl} download className="self-start font-bold">
          Télécharger mes données (fichier JSON)
        </a>
      </div>

      <Section id="profil" title="Profil">
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
          <dt className="font-bold">Identifiant</dt>
          <dd className="m-0">{data.profile.id}</dd>
          <dt className="font-bold">Prénom</dt>
          <dd className="m-0">{data.profile.displayName ?? 'Non renseigné'}</dd>
          <dt className="font-bold">Compte</dt>
          <dd className="m-0">{data.profile.source === 'signup' ? `Créé sur le site le ${fmt(data.profile.createdAt)}` : 'Villageois de l’île (historique)'}</dd>
        </dl>
      </Section>

      <Section id="prefs" title="Préférences déclarées">
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
          <dt className="font-bold">Régimes</dt>
          <dd className="m-0">{data.preferences.diets.map((d) => DIETS[d]?.label ?? d).join(', ') || 'Aucun'}</dd>
          <dt className="font-bold">Allergies</dt>
          <dd className="m-0">{data.preferences.allergens.map((a) => ALLERGENS[a] ?? a).join(', ') || 'Aucune'}</dd>
          <dt className="font-bold">Rayons favoris</dt>
          <dd className="m-0">{data.preferences.favoriteCategories.map((c) => rayonByKey(c)?.name ?? c).join(', ') || 'Aucun'}</dd>
        </dl>
        <Link to="/profil/preferences">Modifier mes préférences</Link>
      </Section>

      <Section id="consents" title="Consentements">
        <p className="m-0">
          Personnalisation : <strong>{current('personalization') ? 'acceptée' : 'refusée'}</strong> · Statistiques :{' '}
          <strong>{current('analytics') ? 'acceptées' : 'refusées'}</strong> · <Link to="/profil" className="underline">
            Changer
          </Link>
        </p>
        {data.consents.length > 0 && (
          <details>
            <summary className="cursor-pointer font-bold">Historique de vos choix ({data.consents.length})</summary>
            <ul className="mt-2 mb-0">
              {data.consents.map((c, i) => (
                <li key={i}>
                  {fmt(c.at)} : {PURPOSES[c.purpose]} {c.granted ? 'acceptée' : 'refusée'}
                </li>
              ))}
            </ul>
          </details>
        )}
      </Section>

      <Section id="achats" title="Panier et commandes">
        <p className="m-0">
          {data.cart.length} produit{data.cart.length > 1 ? 's' : ''} dans le panier · {data.orders.count} commande
          {data.orders.count > 1 ? 's' : ''}
        </p>
        <p className="m-0 text-cacao-500">
          Après un effacement, les commandes sont gardées 10 ans pour la comptabilité (obligation légale), sans aucun lien avec
          vous.
        </p>
      </Section>

      <Section id="events" title="Ce que vous avez fait sur le site">
        <p className="m-0">
          {data.events.total} événement{data.events.total > 1 ? 's' : ''} enregistré{data.events.total > 1 ? 's' : ''}
          {data.events.total > data.events.shown ? ` (les ${data.events.shown} plus récents ci-dessous, tous dans le fichier)` : ''}.
        </p>
        {data.events.items.length > 0 && (
          // Zone qui défile : atteignable au clavier pour la faire défiler avec les flèches
          <div tabIndex={0} role="group" aria-label="Liste des événements" className="max-h-96 overflow-auto">
            <table className="w-full border-collapse text-left">
              <caption className="sr-only">Événements enregistrés, du plus récent au plus ancien</caption>
              <thead>
                <tr className="border-b-2 border-sable-300">
                  <th scope="col" className="py-2 pr-4">Quand</th>
                  <th scope="col" className="py-2 pr-4">Quoi</th>
                  <th scope="col" className="py-2 pr-4">Pour</th>
                  <th scope="col" className="py-2">Statut</th>
                </tr>
              </thead>
              <tbody>
                {data.events.items.map((e, i) => (
                  <tr key={i} className="border-b border-sable-200">
                    <td className="py-1.5 pr-4">{fmt(e.occurredAt)}</td>
                    <td className="py-1.5 pr-4">
                      {e.type}
                      {typeof e.payload.productId === 'string' ? ` · ${e.payload.productId}` : ''}
                    </td>
                    <td className="py-1.5 pr-4">{PURPOSES[e.purpose] ?? e.purpose}</td>
                    <td className="py-1.5">
                      {/* Les statistiques ne partent jamais vers la reco : « accepté » veut dire gardé sur le site */}
                      {e.purpose === 'analytics' && e.status === 'accepted' ? 'gardé sur le site' : (STATUSES[e.status] ?? e.status)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      {/* Zone sensible : fond et bordure rouges, pour qu'on ne la confonde jamais avec le reste de la page */}
      <section aria-labelledby="effacer" className="flex flex-col gap-3 rounded-card border-[3px] border-framboise-700 bg-framboise-50 p-6">
        <p className="m-0 flex items-center gap-2 text-sm font-extrabold tracking-wide text-framboise-700 uppercase">
          <WarningIcon size={20} aria-hidden="true" /> Zone sensible
        </p>
        <h2 id="effacer" ref={dangerRef} tabIndex={-1} className="m-0 text-2xl font-bold text-framboise-700 focus:outline-none">
          Effacer toutes mes données
        </h2>
        <p className="m-0">
          Action définitive : votre compte, vos préférences et tout ce que vous avez fait sur le site sont supprimés, ici et du côté
          des recommandations.
        </p>
        {error && (
          <Alert tone="danger" title="L'effacement a échoué.">
            {error}
          </Alert>
        )}
        {!confirming ? (
          <Button variant="danger" className="self-start" onClick={() => setConfirming(true)}>
            <TrashIcon size={20} aria-hidden="true" />
            Effacer toutes mes données…
          </Button>
        ) : (
          <div className="flex flex-col gap-3">
            <h3 ref={confirmRef} tabIndex={-1} className="m-0 text-xl font-bold focus:outline-none">
              Êtes-vous sûr ? C'est définitif.
            </h3>
            <ul className="m-0">
              <li>Effacés tout de suite : votre profil, vos préférences, vos consentements, votre panier et vos {data.events.total} événements.</li>
              <li>Le système de recommandation reçoit la demande d'oublier tout ce qu'il sait de vous.</li>
              <li>Gardées sans lien avec vous : vos {data.orders.count} commandes, pour la comptabilité.</li>
              <li>Vous serez déconnecté, et l'identifiant {data.profile.id} ne vous connectera plus.</li>
            </ul>
            <label className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} className="mt-1 size-5.5" />
              <span>J'ai compris, je veux tout effacer</span>
            </label>
            <div className="flex flex-wrap gap-3">
              <Button variant="danger" disabled={!understood || erasing} onClick={() => void erase()}>
                {erasing ? 'Effacement…' : 'Oui, tout effacer'}
              </Button>
              <Button variant="neutral" disabled={erasing} onClick={() => { setConfirming(false); setUnderstood(false) }}>
                Annuler
              </Button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
