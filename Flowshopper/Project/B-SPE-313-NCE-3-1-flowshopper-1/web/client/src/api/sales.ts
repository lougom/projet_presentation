// Vue « Ventes et stock » du back-office (issue #31)
import { ApiError } from './products'

const apiUrl = import.meta.env.VITE_API_URL ?? ''

export type SalesPeriod = '7j' | '30j' | '12m'
export type ProductSales = { id: string; name: string; category: string; stock: number; units: number; bells: number }
export type RecoStatus = 'delivered' | 'failed' | 'stale' | 'never'
export type StockAlert = { id: string; name: string; category: string; stock: number; reco?: RecoStatus; reportedAt: string | null }
export type Sales = {
  period: SalesPeriod
  bucket: 'day' | 'week' | 'month'
  lowStockThreshold: number
  totals: { orders: number; units: number; bells: number; siteOrders: number }
  series: { bucket: string; units: number; orders: number }[]
  best: ProductSales[]
  worst: ProductSales[]
  stock: { levels: { out: number; low: number; ok: number }; alerts: StockAlert[] }
}

async function read<T>(res: Response): Promise<T> {
  const body = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, body?.error?.message ?? `Le serveur a répondu avec l'erreur ${res.status}.`, body?.error?.code)
  return body as T
}

export async function fetchSales(period: SalesPeriod) {
  return read<Sales>(await fetch(`${apiUrl}/api/admin/sales?period=${period}`, { credentials: 'include' }))
}

// Gérant : renvoie à la reco les ruptures qu'elle n'a pas reçues
export async function reportOutOfStock() {
  return read<{ delivered: number; total: number }>(
    await fetch(`${apiUrl}/api/admin/sales/report-out-of-stock`, { method: 'POST', credentials: 'include' }),
  )
}
