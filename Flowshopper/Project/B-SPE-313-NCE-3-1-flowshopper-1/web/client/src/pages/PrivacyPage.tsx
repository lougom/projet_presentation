// Confidentialité (issue #21) : ce que la boutique fait des données, sur quelle base, et le choix des statistiques.
import { useEffect } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../lib/auth'

const BASES: { what: string; data: string; basis: string; kept: string }[] = [
  { what: 'Compte', data: 'Identifiant de villageois, prénom (facultatif), préférences déclarées', basis: 'Contrat : sans compte, pas de commande', kept: 'Tant que le compte existe' },
  { what: 'Panier', data: 'Produits et quantités', basis: 'Contrat : préparer la commande', kept: 'Jusqu’au paiement ou à la suppression' },
  { what: 'Commande', data: 'Produits, prix payés, date, statut', basis: 'Contrat, puis obligation légale de garder les preuves de vente', kept: '10 ans (comptabilité)' },
  { what: 'Paiement', data: 'Géré par Stripe : la boutique ne voit jamais la carte', basis: 'Contrat ; Stripe est sous-traitant', kept: 'Chez Stripe, selon ses obligations' },
  { what: 'Suggestions personnalisées', data: 'Produits vus, ajoutés, achetés', basis: 'Consentement « Personnaliser mes suggestions »', kept: 'Jusqu’au retrait ou à l’effacement' },
  { what: 'Statistiques', data: 'Pages vues, suggestions utilisées', basis: 'Consentement « Mesurer l’usage du site »', kept: '13 mois au plus' },
]

export function PrivacyPage() {
  const { state, visitorAnalytics, setVisitorAnalytics } = useAuth()
  const visitor = state.status === 'signedOut'

  useEffect(() => {
    document.title = 'Confidentialité · Flowshopper'
  }, [])

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <h1 className="m-0 text-4xl font-bold">Confidentialité</h1>
      <p className="m-0 rounded-card bg-papier p-6 shadow-plat">
        La boutique n'utilise que ce que vous déclarez ou faites sur le site, jamais rien de deviné à votre sujet. Les deux usages
        facultatifs, la personnalisation et les statistiques, se choisissent séparément et se retirent à tout moment, avec effet
        immédiat.
      </p>

      <section aria-labelledby="choix" className="flex flex-col gap-3 rounded-card bg-papier p-6 shadow-plat">
        <h2 id="choix" className="m-0 text-2xl font-bold">
          Vos choix
        </h2>
        {visitor ? (
          <>
            <p className="m-0" aria-live="polite">
              Statistiques de visite :{' '}
              <strong>{visitorAnalytics === true ? 'acceptées' : visitorAnalytics === false ? 'refusées' : 'pas encore choisi'}</strong>.
            </p>
            <div className="flex flex-wrap gap-3">
              <button type="button" className="min-h-12 rounded-full border-2 border-cacao-500 px-5 font-bold" onClick={() => setVisitorAnalytics(true)}>
                Accepter les statistiques
              </button>
              <button type="button" className="min-h-12 rounded-full border-2 border-cacao-500 px-5 font-bold" onClick={() => setVisitorAnalytics(false)}>
                Refuser les statistiques
              </button>
            </div>
            <p className="m-0 text-cacao-500">Sans compte, il n'y a jamais de personnalisation.</p>
          </>
        ) : (
          <p className="m-0">
            Vos deux consentements se changent dans <Link to="/profil">votre profil</Link>, section « Mes choix de confidentialité ».
          </p>
        )}
      </section>

      <section aria-labelledby="bases" className="flex flex-col gap-3 rounded-card bg-papier p-6 shadow-plat">
        <h2 id="bases" className="m-0 text-2xl font-bold">
          Ce que nous gardons, et pourquoi
        </h2>
        <div tabIndex={0} role="region" aria-label="Tableau des données gardées" className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">Données gardées par la boutique, base légale et durée</caption>
            <thead>
              <tr className="border-b-2 border-sable-300">
                <th scope="col" className="py-2 pr-4">Usage</th>
                <th scope="col" className="py-2 pr-4">Données</th>
                <th scope="col" className="py-2 pr-4">Base légale</th>
                <th scope="col" className="py-2">Durée</th>
              </tr>
            </thead>
            <tbody>
              {BASES.map((row) => (
                <tr key={row.what} className="border-b border-sable-200 align-top">
                  <th scope="row" className="py-2 pr-4">{row.what}</th>
                  <td className="py-2 pr-4">{row.data}</td>
                  <td className="py-2 pr-4">{row.basis}</td>
                  <td className="py-2">{row.kept}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
