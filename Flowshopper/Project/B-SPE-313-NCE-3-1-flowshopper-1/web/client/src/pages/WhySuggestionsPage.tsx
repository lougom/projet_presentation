// « Pourquoi ces suggestions ? » (lien du pied de page) : d'où viennent les suggestions et comment les maîtriser.
import { useEffect } from 'react'
import { Link } from 'react-router'

const FEATURES = [
  { name: 'Populaire sur l’île', text: 'Les produits que le plus de villageois achètent. Proposé à tout le monde, même sans compte.' },
  { name: 'Vos habituels', text: 'Ce que vous achetez le plus souvent, d’après vos commandes passées. Sur l’écran « Bon retour », après la connexion.' },
  { name: 'N’oubliez pas…', text: 'Ce que vous rachetez régulièrement et qui n’est pas encore dans votre panier. Sur l’écran « Bon retour », après la connexion.' },
  { name: 'Similaires et remplacements', text: 'Sur une fiche produit : des produits proches, ou un remplaçant quand le produit est en rupture.' },
  { name: 'Choisi pour vous', text: 'Ce qu’achètent les villageois qui ont des goûts proches des vôtres.' },
]

export function WhySuggestionsPage() {
  useEffect(() => {
    document.title = 'Pourquoi ces suggestions ? · Flowshopper'
  }, [])

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <h1 className="m-0 text-4xl font-bold">Pourquoi ces suggestions ?</h1>
      <p className="m-0 rounded-card bg-papier p-6 shadow-plat">
        Chaque suggestion affiche sa raison sous « Pourquoi ? ». Elles viennent uniquement de ce que vous achetez et déclarez sur la
        boutique, jamais de suppositions sur votre santé. Rien n’est ajouté à votre panier sans votre action.
      </p>

      <section aria-labelledby="types" className="flex flex-col gap-3">
        <h2 id="types" className="m-0 text-2xl font-bold">
          Les suggestions de la boutique
        </h2>
        <dl className="m-0 flex flex-col gap-3">
          {FEATURES.map((f) => (
            <div key={f.name} className="rounded-2xl bg-papier p-4 shadow-plat">
              <dt className="font-bold">{f.name}</dt>
              <dd className="m-0">{f.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="maitriser" className="flex flex-col gap-3 rounded-card bg-papier p-6 shadow-plat">
        <h2 id="maitriser" className="m-0 text-2xl font-bold">
          Garder la main
        </h2>
        <ul className="m-0 flex flex-col gap-2 pl-6">
          <li>« Ignorer » retire une suggestion : elle ne revient pas.</li>
          <li>
            Vos allergènes déclarés ne sont jamais proposés, et un produit dont les allergènes ne sont pas renseignés non plus.
          </li>
          <li>
            Sans le consentement « Personnaliser mes suggestions », vous ne voyez que les produits populaires de l’île. Vous le
            changez à tout moment dans <Link to="/confidentialite">Confidentialité</Link>.
          </li>
          <li>
            Pour tout effacer, y compris côté service de recommandation : <Link to="/mes-donnees">Mes données</Link>.
          </li>
        </ul>
      </section>
    </div>
  )
}
