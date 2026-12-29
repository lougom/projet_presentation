// Toutes les routes du site et du back-office ; les pages hors catalogue se chargent à la demande.
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router'
import { lazy, Suspense, useState } from 'react'
import { DisplayPanel } from './components/layout/DisplayPanel'
import { Layout } from './components/layout/Layout'
import { ConsentBanner } from './components/privacy/ConsentBanner'
import { Realtime } from './components/realtime/LiveRegion'
import { AuthProvider, RequireStaff, RequireVillager } from './lib/auth'
import { CartProvider, useCart } from './lib/cart'
import { DisplayProvider } from './lib/display'
import { usePageViews } from './lib/tracking'
import { CataloguePage } from './pages/CataloguePage'
// Chargée tout de suite : on y arrive au moment où la session disparaît, sans attendre un téléchargement
import { DataErasedPage } from './pages/DataErasedPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ProductPage } from './pages/ProductPage'
import { SearchPage } from './pages/SearchPage'

// Pages chargées à la demande (issue #38) : le catalogue, la recherche et la fiche produit partent avec le premier
// chargement ; les autres pages (panier, compte, back-office…) arrivent seulement quand on y va.
const AdminHomePage = lazy(() => import('./pages/admin/AdminHomePage').then((m) => ({ default: m.AdminHomePage })))
const StaffSignInPage = lazy(() => import('./pages/admin/StaffSignInPage').then((m) => ({ default: m.StaffSignInPage })))
const VillagerViewPage = lazy(() => import('./pages/admin/VillagerViewPage').then((m) => ({ default: m.VillagerViewPage })))
const CartPage = lazy(() => import('./pages/CartPage').then((m) => ({ default: m.CartPage })))
const ComparePage = lazy(() => import('./pages/ComparePage').then((m) => ({ default: m.ComparePage })))
const ComponentsPage = lazy(() => import('./pages/ComponentsPage').then((m) => ({ default: m.ComponentsPage })))
const ConnexionPage = lazy(() => import('./pages/ConnexionPage').then((m) => ({ default: m.ConnexionPage })))
const MyDataPage = lazy(() => import('./pages/MyDataPage').then((m) => ({ default: m.MyDataPage })))
const OrderPage = lazy(() => import('./pages/OrderPage').then((m) => ({ default: m.OrderPage })))
const PreferencesPage = lazy(() => import('./pages/PreferencesPage').then((m) => ({ default: m.PreferencesPage })))
const PrivacyPage = lazy(() => import('./pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage })))
const AccessibilityPage = lazy(() => import('./pages/AccessibilityPage').then((m) => ({ default: m.AccessibilityPage })))
const WhySuggestionsPage = lazy(() => import('./pages/WhySuggestionsPage').then((m) => ({ default: m.WhySuggestionsPage })))
const ProfilPage = lazy(() => import('./pages/ProfilPage').then((m) => ({ default: m.ProfilPage })))
const SignupPage = lazy(() => import('./pages/SignupPage').then((m) => ({ default: m.SignupPage })))
const WelcomeBackPage = lazy(() => import('./pages/WelcomeBackPage').then((m) => ({ default: m.WelcomeBackPage })))
const WelcomePage = lazy(() => import('./pages/WelcomePage').then((m) => ({ default: m.WelcomePage })))

// Pendant le chargement d'une page : un message lu par le lecteur d'écran, au lieu d'une zone vide
function PageLoading() {
  return (
    <p role="status" className="m-0 py-16 text-center text-cacao-500">
      Chargement de la page…
    </p>
  )
}

// En-tête et pied de page communs : chaque page s'affiche à la place de <Outlet />.
function Shell() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const { count } = useCart()
  const [displayOpen, setDisplayOpen] = useState(false)
  usePageViews() // statistique « page vue » (issue #7), seulement avec le consentement
  return (
    <>
      <Layout
        cartCount={count}
        searchQuery={pathname === '/recherche' ? (params.get('q') ?? '') : ''}
        onSearch={(query) => navigate(`/recherche?q=${encodeURIComponent(query)}`)}
        onOpenDisplaySettings={() => setDisplayOpen(true)}
      >
        <Suspense fallback={<PageLoading />}>
          <Outlet />
        </Suspense>
      </Layout>
      {/* Réglages d'affichage (issue #28) */}
      <DisplayPanel open={displayOpen} onClose={() => setDisplayOpen(false)} />
      {/* Bandeau de reconnexion et annonces aria-live (issue #8), hors du contenu principal comme le message du panier */}
      <Realtime />
      <ConsentBanner /> {/* choix des statistiques d'un visiteur (issue #21) */}
    </>
  )
}

export default function App() {
  return (
    // Qui est connecté est connu de toutes les pages (issue #6)
    <AuthProvider>
      <DisplayProvider>
        <CartProvider>
          <Routes>
            <Route element={<Shell />}>
              <Route index element={<Navigate to="/catalogue" replace />} />
              <Route path="catalogue" element={<CataloguePage />} />
              <Route path="produits/:id" element={<ProductPage />} />
              <Route path="recherche" element={<SearchPage />} />
              <Route path="comparer" element={<ComparePage />} />
              <Route path="composants" element={<ComponentsPage />} />
              <Route path="connexion" element={<ConnexionPage />} />
              <Route path="inscription" element={<SignupPage />} />
              <Route path="confidentialite" element={<PrivacyPage />} />
              <Route path="accessibilite" element={<AccessibilityPage />} />
              <Route path="suggestions" element={<WhySuggestionsPage />} />
              <Route
                path="bon-retour"
                element={
                  <RequireVillager>
                    <WelcomeBackPage />
                  </RequireVillager>
                }
              />
              <Route
                path="panier"
                element={
                  <RequireVillager>
                    <CartPage />
                  </RequireVillager>
                }
              />
              <Route
                path="commande/:orderId"
                element={
                  <RequireVillager>
                    <OrderPage />
                  </RequireVillager>
                }
              />
              <Route
                path="bienvenue"
                element={
                  <RequireVillager>
                    <WelcomePage />
                  </RequireVillager>
                }
              />
              <Route
                path="profil/preferences"
                element={
                  <RequireVillager>
                    <PreferencesPage />
                  </RequireVillager>
                }
              />
              <Route
                path="mes-donnees"
                element={
                  <RequireVillager>
                    <MyDataPage />
                  </RequireVillager>
                }
              />
              <Route path="donnees-effacees" element={<DataErasedPage />} />
              <Route
                path="profil"
                element={
                  <RequireVillager>
                    <ProfilPage />
                  </RequireVillager>
                }
              />
              <Route path="admin/connexion" element={<StaffSignInPage />} />
              <Route
                path="admin"
                element={
                  <RequireStaff>
                    <AdminHomePage />
                  </RequireStaff>
                }
              />
              {/* Ce que la reco reçoit sur un villageois (#32) : gérant seulement */}
              <Route
                path="admin/villageois/:pseudonym?"
                element={
                  <RequireStaff roles={['manager']}>
                    <VillagerViewPage />
                  </RequireStaff>
                }
              />
              {/* Toute adresse inconnue (pages pas encore codées) tombe ici au lieu d'une page blanche. */}
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </CartProvider>
      </DisplayProvider>
    </AuthProvider>
  )
}
