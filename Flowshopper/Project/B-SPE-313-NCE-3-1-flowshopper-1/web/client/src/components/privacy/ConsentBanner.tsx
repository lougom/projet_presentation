// Choix des statistiques pour un visiteur non connecté (issue #21).
// Rien n'est mesuré avant sa réponse ; « Accepter » et « Refuser » ont le même poids, rien n'est pré-coché.
import { Link } from 'react-router'
import { useAuth } from '../../lib/auth'
import { Button } from '../ui/Button'

export function ConsentBanner() {
  const { state, visitorAnalytics, setVisitorAnalytics } = useAuth()
  // Un villageois connecté choisit dans son profil ; un visiteur qui a déjà répondu n'est plus dérangé
  if (state.status !== 'signedOut' || visitorAnalytics !== null) return null

  return (
    <section
      aria-labelledby="consent-title"
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-sable-300 bg-papier px-4 py-4 shadow-[0_-6px_0_var(--color-sable-300)]"
    >
      <div className="mx-auto flex max-w-300 flex-wrap items-center gap-4">
        <div className="min-w-0 flex-[1_1_28rem]">
          <h2 id="consent-title" className="m-0 font-sans text-lg font-extrabold">
            Pouvons-nous mesurer votre visite ?
          </h2>
          <p className="m-0">
            Les pages vues aident l'équipe de Nook à améliorer la boutique. Rien n'est envoyé au système de recommandation,
            et la boutique marche pareil si vous refusez. <Link to="/confidentialite" className="underline">
              En savoir plus
            </Link>
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => setVisitorAnalytics(false)}>
            Refuser
          </Button>
          <Button variant="secondary" onClick={() => setVisitorAnalytics(true)}>
            Accepter
          </Button>
        </div>
      </div>
    </section>
  )
}
