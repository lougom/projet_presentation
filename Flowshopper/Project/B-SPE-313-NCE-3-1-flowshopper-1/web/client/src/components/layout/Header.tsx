// En-tête du site : logo, recherche, Affichage, compte et panier ; menu sur téléphone.
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useAuth } from '../../lib/auth'
import { cx } from '../../lib/cx'
import { Button } from '../ui/Button'
import { AccessibilityIcon, BasketIcon, CartIcon, MenuIcon, XIcon } from '../ui/icons'
import { SearchField } from '../ui/SearchField'

type HeaderProps = {
  cartCount: number
  searchQuery?: string
  onSearch: (query: string) => void
  onOpenDisplaySettings: () => void
}

const navLinkClass =
  'inline-flex min-h-12 items-center rounded-full border-2 border-sable-500 bg-white px-4 font-bold text-cacao-900 no-underline hover:bg-sable-100 hover:text-cacao-900'

const iconButtonClass = 'size-12 shrink-0 px-0!'

// Lien du compte : « Se connecter », « Mon profil » ou « Back-office » selon qui est connecté (issue #6)
function AccountLink({ className = navLinkClass }: { className?: string }) {
  const { state } = useAuth()
  if (state.status === 'signedIn' && state.me.kind === 'staff') {
    return <Link to="/admin" className={className}>Back-office</Link>
  }
  if (state.status === 'signedIn') {
    return <Link to="/profil" className={className}>Mon profil</Link>
  }
  return <Link to="/connexion" className={className}>Se connecter</Link>
}

// Ordinateur : logo à gauche, recherche au centre, panier à droite.
// Téléphone : logo, affichage, panier et menu sur une ligne, la recherche dessous ; Catalogue et compte passent dans le menu.
export function Header({ cartCount, searchQuery = '', onSearch, onOpenDisplaySettings }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const { pathname } = useLocation()

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!menuOpen) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        menuButtonRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [menuOpen])

  return (
    <header className="vague-bas bg-papier shadow-[0_6px_0_var(--color-sable-300)]">
      <div className="flex flex-wrap items-center gap-3 px-4 pt-4 pb-7 md:gap-x-6 md:px-8">
        <Link
          to="/"
          className="mr-auto flex items-center gap-2 font-display text-[1.375rem] font-bold text-terracotta-500 no-underline md:mr-0 md:gap-2.5 md:text-[1.75rem]"
        >
          <span
            aria-hidden="true"
            className="hidden size-13 items-center justify-center rounded-full border-4 border-white bg-terracotta-50 ring-2 ring-sable-300 sm:flex"
          >
            <BasketIcon size={28} />
          </span>
          Flowshopper
        </Link>

        {/* Sur la page de recherche, le champ affiche le mot cherché ; il se remet à jour quand il change. */}
        <div className="order-last flex w-full justify-center md:order-none md:w-auto md:min-w-[18rem] md:flex-1">
          <SearchField key={searchQuery} defaultValue={searchQuery} onSearch={onSearch} className="w-full max-w-2xl" />
        </div>

        <nav aria-label="Compte" className="flex items-center gap-1.5 md:ml-auto md:gap-2">
          {/* Pictogramme de l'accessibilité, reconnu partout ; son nom est lu par le lecteur d'écran et affiché au survol */}
          <Button aria-haspopup="dialog" aria-label="Affichage" title="Affichage" onClick={onOpenDisplaySettings} className={iconButtonClass}>
            <AccessibilityIcon size={28} />
          </Button>
          <div className="hidden items-center gap-2 md:flex">
            <Link to="/catalogue" className={navLinkClass}>
              Catalogue
            </Link>
            <AccountLink />
          </div>
          <Link
            to="/panier"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-cacao-900 px-3 font-bold text-white no-underline shadow-[0_4px_0_#000] hover:bg-black hover:text-white md:min-h-12 md:px-5"
          >
            <CartIcon size={22} className="md:hidden" />
            {/* Sur téléphone, le mot est caché mais lu : « Panier, 3 articles » */}
            <span className="sr-only md:not-sr-only">Panier</span>
            <span className="rounded-full bg-white px-2.5 text-[1rem] text-cacao-900">
              <span className="sr-only">, </span>
              {cartCount}
              <span className="sr-only"> article{cartCount > 1 ? 's' : ''}</span>
            </span>
          </Link>
          <Button
            ref={menuButtonRef}
            variant="secondary"
            aria-expanded={menuOpen}
            aria-controls="menu-telephone"
            aria-label="Menu"
            onClick={() => setMenuOpen((open) => !open)}
            className={cx(iconButtonClass, 'md:hidden')}
          >
            {menuOpen ? <XIcon size={24} /> : <MenuIcon size={24} />}
          </Button>
        </nav>

        <nav id="menu-telephone" aria-label="Menu" hidden={!menuOpen} className="order-last w-full md:hidden">
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            <li>
              <Link to="/catalogue" className={cx(navLinkClass, 'w-full')}>
                Catalogue
              </Link>
            </li>
            <li>
              <AccountLink className={cx(navLinkClass, 'w-full')} />
            </li>
          </ul>
        </nav>
      </div>
    </header>
  )
}
