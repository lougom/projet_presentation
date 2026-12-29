import { ApiError } from './products'

// Vide par défaut : le proxy Vite envoie /api vers Express (même origine, le cookie de session suit).
const apiUrl = import.meta.env.VITE_API_URL ?? ''

export type StaffRole = 'manager' | 'analyst'

export type Consents = { personalization: boolean; analytics: boolean }

export type Villager = {
  id: string
  displayName: string | null
  source: 'history' | 'signup'
  declaredDiets: string[]
  declaredAllergens: string[]
  favoriteCategories: string[]
  // Réglages d'affichage (contrat, section 6) ; suggestionCount = nombre de suggestions par liste,
  // largeText / largeTargets = besoins déclarés au premier passage (#18)
  displayPrefs: { suggestionCount?: number; largeText?: boolean; largeTargets?: boolean; highContrast?: boolean; reducedMotion?: boolean; textSize?: number } & Record<string, unknown>
  onboardingDone: boolean
  orderCount: number
  lastOrderAt: string | null
  consents: Consents
}

export type Staff = { id: string; displayName: string; role: StaffRole }

export type Me = { kind: 'villager'; villager: Villager } | { kind: 'staff'; staff: Staff }

export type OrderSummary = {
  id: string
  number: number | null
  source: 'history' | 'site'
  status: string
  totalBells: number | null
  createdAt: string
  productCount: number
  itemCount: number
}

export type OrderPage = { items: OrderSummary[]; total: number; page: number; pageSize: number }

export type OrderDetail = Omit<OrderSummary, 'productCount' | 'itemCount'> & {
  items: { productId: string; name: string; quantity: number; unitPriceBells: number | null; currentPriceBells: number }[]
}

type ApiErrorBody = { error?: { code: string; message: string } }

// credentials: 'include' : le cookie de session part aussi si l'API est sur une autre origine (VITE_API_URL)
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiUrl}/api${path}`, {
    credentials: 'include',
    ...init,
    headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
  })
  if (!response.ok) {
    const body: ApiErrorBody = await response.json().catch(() => ({}))
    throw new ApiError(response.status, body.error?.message ?? `Le serveur a répondu avec l'erreur ${response.status}.`, body.error?.code)
  }
  return response.status === 204 ? (undefined as T) : response.json()
}

// null quand personne n'est connecté (401), au lieu d'une erreur
export async function fetchMe(): Promise<Me | null> {
  try {
    return await request<Me>('/me')
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null
    throw error
  }
}

export const signInVillager = (villagerId: string) =>
  request<{ kind: 'villager'; villagerId: string }>('/auth/villager', { method: 'POST', body: JSON.stringify({ villagerId }) })

// Inscription (issue #20) : crée un villageois sans historique (V-1001, V-1002…) et le connecte
export const signUpVillager = (displayName: string) =>
  request<{ kind: 'villager'; villagerId: string }>('/auth/signup', { method: 'POST', body: JSON.stringify({ displayName }) })

export const signInStaff = (staffId: string, password: string) =>
  request<{ kind: 'staff'; staffId: string; role: StaffRole }>('/auth/staff', {
    method: 'POST',
    body: JSON.stringify({ staffId, password }),
  })

export const signOut = () => request<void>('/auth/logout', { method: 'POST' })

export const fetchMyOrders = (page: number, pageSize = 10) =>
  request<OrderPage>(`/me/orders?page=${page}&pageSize=${pageSize}`)

export const fetchMyOrder = (orderId: string) => request<OrderDetail>(`/me/orders/${encodeURIComponent(orderId)}`)

// Deux choix séparés (RGPD) : personnalisation des suggestions et statistiques d'usage
export const updateConsents = (consents: Consents) =>
  request<Consents>('/me/consents', { method: 'PUT', body: JSON.stringify(consents) })
