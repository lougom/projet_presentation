// Zone d'annonces et bandeau de reconnexion (issue #8), affichés une fois pour toute l'application.
import { useEffect, useRef, useState } from 'react'
import { useAnnouncement } from '../../lib/announcer'
import { useAuth } from '../../lib/auth'
import { realtime, useRealtimeStatus } from '../../lib/realtime'

const BANNER_DELAY_MS = 5000

/** À placer une fois dans la mise en page commune */
export function Realtime() {
  useReconnectOnIdentityChange()
  return (
    <>
      <RealtimeBanner />
      <LiveAnnouncer />
    </>
  )
}

// Connexion ou déconnexion : la connexion WebSocket est rouverte avec le nouveau cookie (nouveaux droits)
function useReconnectOnIdentityChange() {
  const { state } = useAuth()
  const identity =
    state.status === 'loading'
      ? null
      : state.status === 'signedOut'
        ? 'visitor'
        : state.me.kind === 'villager'
          ? `villager:${state.me.villager.id}`
          : `staff:${state.me.staff.id}`
  const previous = useRef<string | null>(null)
  useEffect(() => {
    if (identity === null) return
    if (previous.current !== null && previous.current !== identity) realtime.reconnect()
    previous.current = identity
  }, [identity])
}

/** Lue par les lecteurs d'écran sans déplacer le focus ; invisible à l'écran */
export function LiveAnnouncer() {
  const text = useAnnouncement()
  return (
    <div id="annonces-temps-reel" aria-live="polite" aria-atomic="true" className="sr-only">
      {text}
    </div>
  )
}

/** Bandeau discret après 5 s de coupure ; la page reste utilisable pendant ce temps */
export function RealtimeBanner() {
  const status = useRealtimeStatus()
  // Une page qui écoute un canal sans connexion (coupure, ou serveur absent au chargement)
  const down = status === 'reconnecting' || status === 'connecting'
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
      {down && <DelayedNotice />}
    </div>
  )
}

// Monté à chaque coupure, démonté au retour : le délai de 5 s repart de zéro à chaque fois
function DelayedNotice() {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), BANNER_DELAY_MS)
    return () => clearTimeout(timer)
  }, [])
  if (!visible) return null
  return (
    <p className="m-0 rounded-full border border-moutarde-300 bg-moutarde-50 px-4 py-2 text-moutarde-900 shadow-sm">
      Mises à jour en direct interrompues, reconnexion…
    </p>
  )
}
