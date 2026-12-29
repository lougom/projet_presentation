// Pied de page : liens vers Pourquoi ces suggestions, Mes données, Confidentialité et Accessibilité.
import { Link } from 'react-router'

export function Footer() {
  return (
    <footer className="vague-haut bg-papier shadow-[0_-6px_0_var(--color-sable-300)]">
      <nav aria-label="Pied de page" className="mx-auto flex max-w-300 flex-wrap justify-center gap-6 px-6 pt-9 pb-6 text-[1rem] font-bold">
        <Link to="/suggestions">Pourquoi ces suggestions ?</Link>
        <Link to="/mes-donnees">Mes données</Link>
        <Link to="/confidentialite">Confidentialité</Link>
        <Link to="/accessibilite">Accessibilité</Link>
      </nav>
    </footer>
  )
}
