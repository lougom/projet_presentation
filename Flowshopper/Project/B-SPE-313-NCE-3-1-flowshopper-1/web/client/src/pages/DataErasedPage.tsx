// Confirmation après effacement (issue #29). Page publique : le villageois n'est plus connecté.
import { useEffect, useRef } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { Alert } from '../components/ui/Alert'

export function DataErasedPage() {
  const result = useLocation().state as { villagerId: string; recoConfirmed: boolean } | null
  const titleRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    document.title = 'Données effacées · Flowshopper'
    titleRef.current?.focus()
  }, [])

  // Arrivée directe sans effacement : rien à confirmer
  if (!result) return <Navigate to="/catalogue" replace />

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <h1 ref={titleRef} tabIndex={-1} className="m-0 text-4xl font-bold focus:outline-none">
        Vos données ont été effacées
      </h1>
      <Alert tone="success" title="C'est fait côté boutique.">
        Profil, préférences, consentements, panier et événements de {result.villagerId} sont effacés, et vous êtes déconnecté.
      </Alert>
      {result.recoConfirmed ? (
        <Alert tone="success" title="C'est fait côté recommandations.">
          Le système de recommandation a confirmé qu'il a tout oublié.
        </Alert>
      ) : (
        <Alert tone="warning" title="Demande en cours côté recommandations.">
          Le système de recommandation ne répond pas pour l'instant. Nous lui renvoyons la demande automatiquement jusqu'à ce qu'il
          confirme ; vous n'avez rien à faire.
        </Alert>
      )}
      <Link to="/catalogue">Retour au catalogue</Link>
    </div>
  )
}
