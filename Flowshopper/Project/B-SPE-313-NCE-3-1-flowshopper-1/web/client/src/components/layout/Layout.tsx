// Gabarit commun à toutes les pages : lien « Aller au contenu », en-tête, contenu, pied de page.
import type { ReactNode } from 'react'
import { Footer } from './Footer'
import { Header } from './Header'

type LayoutProps = {
  children: ReactNode
  cartCount: number
  searchQuery?: string
  onSearch: (query: string) => void
  onOpenDisplaySettings: () => void
}

export function Layout({ children, cartCount, searchQuery = '', onSearch, onOpenDisplaySettings }: LayoutProps) {
  return (
    <div className="fond-ile flex min-h-screen flex-col">
      {/* Lien d'évitement : invisible, il apparaît au premier Tab pour sauter directement au contenu. */}
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-cacao-900 focus:px-5 focus:py-3 focus:font-bold focus:text-white"
      >
        Aller au contenu
      </a>
      <Header cartCount={cartCount} searchQuery={searchQuery} onSearch={onSearch} onOpenDisplaySettings={onOpenDisplaySettings} />
      <main id="contenu" tabIndex={-1} className="mx-auto w-full max-w-300 flex-1 px-4 pt-8 pb-16 md:px-6 focus:outline-none">
        {children}
      </main>
      <Footer />
    </div>
  )
}
