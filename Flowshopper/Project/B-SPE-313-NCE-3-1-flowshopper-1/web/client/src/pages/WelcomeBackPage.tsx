// « Bon retour » : l'écran qui suit chaque reconnexion. Ce qui sert tout de suite (n'oubliez pas, habituels,
// dernière commande) est ici, pour que le catalogue reste court. La première visite, elle, passe par « Bienvenue ».
import { useEffect } from 'react'
import { Link } from 'react-router'
import { Suggestions } from '../components/product/Suggestions'
import { UsualCart } from '../components/product/UsualCart'
import { Alert } from '../components/ui/Alert'
import { useVillager } from '../lib/auth'
import { useDisplay } from '../lib/display'
import { useDistinctLists } from '../lib/distinctLists'
import { suggestionPlan } from '../lib/suggestionPlan'

export function WelcomeBackPage() {
  const villager = useVillager()
  const { suggestionCount: count } = useDisplay()
  const distinct = useDistinctLists(['dont_forget', 'usual'])

  useEffect(() => {
    document.title = 'Bon retour · Flowshopper'
  }, [])

  if (!villager) return null // RequireVillager s'en occupe

  const plan = suggestionPlan(villager.orderCount, villager.consents.personalization)
  const name = villager.displayName ?? villager.id

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex-[1_1_20rem] rounded-card bg-papier p-6 shadow-plat">
          <h1 className="m-0 text-4xl font-bold">Bon retour, {name} !</h1>
          <p className="mt-2 mb-0 text-lg">Avant de faire vos courses, voici ce qui vous attend.</p>
        </div>
        <Link
          to="/catalogue"
          className="inline-flex min-h-14 items-center rounded-full bg-terracotta-500 px-8 text-xl font-extrabold text-white no-underline shadow-bouton hover:bg-terracotta-700 hover:text-white"
        >
          Aller au catalogue
        </Link>
      </div>

      {!villager.onboardingDone && (
        <Alert tone="warning" title="Dites-nous ce que vous mangez.">
          Régimes, allergies, rayons préférés : deux minutes, et vos suggestions vous ressemblent.{' '}
          <Link to="/bienvenue?suite=%2Fbon-retour">Commencer</Link>
        </Alert>
      )}

      <UsualCart villagerId={villager.id} />
      {plan.dontForget && <Suggestions feature="dont_forget" k={count} title="N'oubliez pas…" addAll {...distinct('dont_forget')} />}
      {plan.usual && <Suggestions feature="usual" k={count} title="Vos produits habituels" {...distinct('usual')} />}

      {!villager.consents.personalization && (
        <p className="m-0 rounded-card bg-papier p-6 shadow-plat">
          Vos suggestions personnalisées sont désactivées. Vous pouvez les activer dans{' '}
          <Link to="/profil">votre profil</Link>, section « Mes choix de confidentialité ».
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-card bg-papier p-4 shadow-plat sm:p-6">
        <p className="m-0 flex-[1_1_16rem]">Tout le reste de la boutique, rayon par rayon.</p>
        <Link
          to="/catalogue"
          className="inline-flex min-h-12 items-center rounded-full border-2 border-terracotta-500 bg-white px-6 font-bold text-terracotta-500 no-underline hover:bg-terracotta-50"
        >
          Aller au catalogue
        </Link>
      </div>
    </div>
  )
}
