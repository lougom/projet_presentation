// Branchements du tracker sur les pages (issue #7).
import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { track } from './tracker'

// Nom de page du contrat (section 4, page_viewed) pour chaque adresse
function pageOf(pathname: string) {
  if (pathname === '/' || pathname.startsWith('/catalogue')) return 'home'
  if (pathname.startsWith('/recherche')) return 'search'
  if (pathname.startsWith('/produits/')) return 'product'
  if (pathname.startsWith('/panier')) return 'cart'
  if (pathname.startsWith('/commande')) return 'checkout'
  if (pathname.startsWith('/bienvenue')) return 'welcome'
  if (pathname.startsWith('/profil')) return 'profile'
  if (pathname.startsWith('/mes-donnees')) return 'my_data'
  return null
}

// page_viewed (statistiques) à chaque changement de page de la boutique
export function usePageViews() {
  const { pathname } = useLocation()
  useEffect(() => {
    const page = pageOf(pathname)
    if (page) track('page_viewed', { page })
  }, [pathname])
}

type ViewSource = 'catalog' | 'search' | 'recommendation' | 'cart' | 'direct'

// product_viewed (personnalisation) une fois par fiche ouverte, dès que le produit est chargé.
// Source : celle passée par le lien (state), sinon « direct » si la fiche est la 1re page ouverte, sinon « catalog ».
export function useTrackProductView(productId: string | undefined) {
  const location = useLocation()
  const state = location.state as { source?: ViewSource; feature?: string } | null
  const source: ViewSource = state?.source ?? (location.key === 'default' ? 'direct' : 'catalog')
  const feature = state?.feature
  useEffect(() => {
    if (productId) track('product_viewed', { productId, source, ...(feature && { feature }) })
    // Une seule fois par produit, même si la page se rafraîchit
  }, [productId])
}
