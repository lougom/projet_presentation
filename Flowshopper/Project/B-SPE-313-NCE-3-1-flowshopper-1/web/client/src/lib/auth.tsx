// Qui est connecté, partagé par toute l'application (issue #6).
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import {
  fetchMe,
  signInStaff,
  signInVillager,
  signUpVillager,
  signOut as apiSignOut,
  updateConsents as apiUpdateConsents,
  type Consents,
  type Me,
  type StaffRole,
} from '../api/auth'
import { saveDisplay, savePreferences as apiSavePreferences, type DisplaySettings, type Preferences } from '../api/preferences'
import { flushNow, setTrackingContext } from './tracker'
import { readVisitorAnalytics, writeVisitorAnalytics } from './visitorConsent'

type AuthState = { status: 'loading' } | { status: 'signedOut' } | { status: 'signedIn'; me: Me }

type AuthContextValue = {
  state: AuthState
  signInAsVillager: (villagerId: string) => Promise<void>
  // Inscription (issue #20) : renvoie l'identifiant attribué, à noter pour se reconnecter
  signUp: (displayName: string) => Promise<string>
  signInAsStaff: (staffId: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  // Relit qui est connecté (après un effacement, #29 : la session n'existe plus)
  reloadMe: () => Promise<void>
  updateConsents: (consents: Consents) => Promise<void>
  // Préférences déclarées (issue #18) : enregistrées puis reportées dans le villageois connecté
  updatePreferences: (preferences: Preferences) => Promise<void>
  // Visiteur non connecté (issue #21) : statistiques acceptées (true), refusées (false), pas encore choisi (null)
  visitorAnalytics: boolean | null
  setVisitorAnalytics: (granted: boolean) => void
  // Panneau « Affichage » (issue #28)
  updateDisplay: (settings: DisplaySettings) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading' })
  const [visitorAnalytics, setVisitorAnalyticsState] = useState<boolean | null>(() => readVisitorAnalytics())

  const refresh = useCallback(async () => {
    try {
      const me = await fetchMe()
      setState(me ? { status: 'signedIn', me } : { status: 'signedOut' })
    } catch {
      // Serveur injoignable : la boutique reste utilisable sans compte
      setState({ status: 'signedOut' })
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  // Le tracker suit le villageois connecté et ses consentements (issue #7)
  useEffect(() => {
    if (state.status === 'loading') return // on ne sait pas encore : le tracker garde les événements en attente
    const villager = state.status === 'signedIn' && state.me.kind === 'villager' ? state.me.villager : null
    setTrackingContext(
      villager
        ? { villagerId: villager.id, consents: villager.consents }
        : // Visiteur : jamais de personnalisation ; les statistiques seulement s'il les a acceptées (#21)
          { villagerId: null, consents: { personalization: false, analytics: visitorAnalytics === true } },
    )
  }, [state, visitorAnalytics])

  const value = useMemo<AuthContextValue>(
    () => ({
      state,
      signInAsVillager: async (villagerId) => {
        await signInVillager(villagerId)
        await refresh()
      },
      signUp: async (displayName) => {
        const { villagerId } = await signUpVillager(displayName)
        await refresh()
        return villagerId
      },
      signInAsStaff: async (staffId, password) => {
        await signInStaff(staffId, password)
        await refresh()
      },
      reloadMe: refresh,
      signOut: async () => {
        // Les derniers événements partent tant que le cookie de session est encore là
        await flushNow()
        await apiSignOut()
        setState({ status: 'signedOut' })
      },
      updateConsents: async (consents) => {
        const saved = await apiUpdateConsents(consents)
        setState((current) =>
          current.status === 'signedIn' && current.me.kind === 'villager'
            ? { status: 'signedIn', me: { kind: 'villager', villager: { ...current.me.villager, consents: saved } } }
            : current,
        )
      },
      updatePreferences: async (preferences) => {
        const saved = await apiSavePreferences(preferences)
        setState((current) =>
          current.status === 'signedIn' && current.me.kind === 'villager'
            ? {
                status: 'signedIn',
                me: {
                  kind: 'villager',
                  villager: {
                    ...current.me.villager,
                    declaredDiets: saved.diets,
                    declaredAllergens: saved.allergens,
                    favoriteCategories: saved.favoriteCategories,
                    displayPrefs: { suggestionCount: saved.suggestionCount, ...saved.display },
                    onboardingDone: saved.onboardingDone,
                  },
                },
              }
            : current,
        )
      },
      visitorAnalytics,
      setVisitorAnalytics: (granted) => {
        writeVisitorAnalytics(granted)
        setVisitorAnalyticsState(granted)
      },
      updateDisplay: async (settings) => {
        const saved = await saveDisplay(settings)
        setState((current) =>
          current.status === 'signedIn' && current.me.kind === 'villager'
            ? {
                status: 'signedIn',
                me: {
                  kind: 'villager',
                  villager: {
                    ...current.me.villager,
                    displayPrefs: { ...current.me.villager.displayPrefs, suggestionCount: saved.suggestionCount, ...saved.display },
                  },
                },
              }
            : current,
        )
      },
    }),
    [state, refresh, visitorAnalytics],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth doit être utilisé dans <AuthProvider>')
  return value
}

// Raccourcis pour les pages
export function useVillager() {
  const { state } = useAuth()
  return state.status === 'signedIn' && state.me.kind === 'villager' ? state.me.villager : null
}

export function useStaff() {
  const { state } = useAuth()
  return state.status === 'signedIn' && state.me.kind === 'staff' ? state.me.staff : null
}

function Loading() {
  return <p role="status">Chargement…</p>
}

// Page réservée aux villageois : sinon, direction la connexion, puis retour à la page demandée.
export function RequireVillager({ children }: { children: ReactNode }) {
  const { state } = useAuth()
  const location = useLocation()
  if (state.status === 'loading') return <Loading />
  if (state.status === 'signedIn' && state.me.kind === 'villager') return children
  return <Navigate to={`/connexion?suite=${encodeURIComponent(location.pathname)}`} replace />
}

// Page réservée à l'équipe de Nook, avec les rôles autorisés.
export function RequireStaff({ roles, children }: { roles?: StaffRole[]; children: ReactNode }) {
  const { state } = useAuth()
  const location = useLocation()
  if (state.status === 'loading') return <Loading />
  if (state.status !== 'signedIn' || state.me.kind !== 'staff') {
    return <Navigate to={`/admin/connexion?suite=${encodeURIComponent(location.pathname)}`} replace />
  }
  if (roles && !roles.includes(state.me.staff.role)) {
    return (
      <div role="alert">
        <h1 className="m-0 text-3xl font-bold">Accès réservé</h1>
        <p>Votre rôle ne donne pas accès à cette page.</p>
      </div>
    )
  }
  return children
}

// Ne garde que les chemins internes (/profil…), pour qu'un lien piégé ne renvoie pas vers un autre site.
export function safeNext(value: string | null, fallback: string) {
  return value && value.startsWith('/') && !value.startsWith('//') ? value : fallback
}
