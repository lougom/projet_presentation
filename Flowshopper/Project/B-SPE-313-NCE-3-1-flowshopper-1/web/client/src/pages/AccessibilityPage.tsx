// Accessibilité (issue #37) : ce que la boutique fait pour être utilisable par tous, et ses limites (détail : ACCESSIBILITY.md).
import { useEffect } from 'react'

const IN_PLACE = [
  'Tout se fait au clavier : Tab pour avancer, Entrée pour valider, Échap pour fermer un panneau. Le lien « Aller au contenu » apparaît au premier Tab.',
  'Le focus est toujours visible : un contour foncé entoure l’élément actif.',
  'Les pages sont lisibles au lecteur d’écran (testées avec VoiceOver) : titres, nombre de résultats, ajout au panier et alertes sont annoncés.',
  'Le Nutri-Score, le stock et les allergènes sont toujours écrits, jamais indiqués seulement par une couleur.',
  'Le site fonctionne sur ordinateur et sur téléphone, en portrait comme en paysage, et jusqu’à 400 % de zoom sans défilement horizontal.',
]

const LIMITS = [
  'Les raisons des suggestions peuvent contenir des noms de produits en anglais : le lecteur d’écran les prononce avec l’accent français.',
  'Sur téléphone, les rayons de l’accueil défilent horizontalement.',
  'Le site a été testé avec VoiceOver sur Mac, pas encore avec NVDA, VoiceOver sur iPhone ni TalkBack.',
]

export function AccessibilityPage() {
  useEffect(() => {
    document.title = 'Accessibilité · Flowshopper'
  }, [])

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <h1 className="m-0 text-4xl font-bold">Accessibilité</h1>
      <p className="m-0 rounded-card bg-papier p-6 shadow-plat">
        Flowshopper vise le niveau AA des règles d’accessibilité du web (WCAG 2.2), pour que chacun puisse faire ses courses seul, de
        bout en bout.
      </p>

      <section aria-labelledby="reglages" className="flex flex-col gap-3 rounded-card bg-papier p-6 shadow-plat">
        <h2 id="reglages" className="m-0 text-2xl font-bold">
          Adapter l’affichage
        </h2>
        <p className="m-0">
          Le bouton « Affichage », avec le pictogramme d’accessibilité en haut de chaque page, permet d’agrandir le texte jusqu’à
          200 %, de renforcer les contrastes, de réduire les animations et d’agrandir les boutons. Connecté, vos réglages sont gardés
          dans votre compte ; sinon, sur cet appareil.
        </p>
      </section>

      <section aria-labelledby="en-place" className="flex flex-col gap-3 rounded-card bg-papier p-6 shadow-plat">
        <h2 id="en-place" className="m-0 text-2xl font-bold">
          Ce qui est en place
        </h2>
        <ul className="m-0 flex flex-col gap-2 pl-6">
          {IN_PLACE.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="limites" className="flex flex-col gap-3 rounded-card bg-papier p-6 shadow-plat">
        <h2 id="limites" className="m-0 text-2xl font-bold">
          Ce qui n’est pas encore parfait
        </h2>
        <ul className="m-0 flex flex-col gap-2 pl-6">
          {LIMITS.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
    </div>
  )
}
