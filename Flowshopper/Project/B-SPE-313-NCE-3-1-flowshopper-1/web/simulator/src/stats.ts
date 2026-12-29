// Mesures d'un lancement : requêtes, temps de réponse, erreurs, événements acceptés ou refusés.
export class Stats {
  sessions = 0
  private durations: number[] = []
  errors = 0
  accepted = 0
  rejected = 0
  readonly byProfile = new Map<string, number>()

  request(ms: number, status: number) {
    this.durations.push(ms)
    if (status === 0 || status >= 500) this.errors++
  }

  events(accepted: number, rejected: number) {
    this.accepted += accepted
    this.rejected += rejected
  }

  session(profile: string) {
    this.sessions++
    this.byProfile.set(profile, (this.byProfile.get(profile) ?? 0) + 1)
  }

  get requests() {
    return this.durations.length
  }

  percentile(p: number) {
    if (this.durations.length === 0) return 0
    const sorted = [...this.durations].sort((a, b) => a - b)
    return Math.round(sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))])
  }

  summary() {
    return {
      sessions: this.sessions,
      sessionsParProfil: Object.fromEntries(this.byProfile),
      requetes: this.requests,
      erreurs: this.errors,
      tempsDeReponseMs: { median: this.percentile(50), p95: this.percentile(95) },
      evenements: { acceptes: this.accepted, refuses: this.rejected },
    }
  }
}
