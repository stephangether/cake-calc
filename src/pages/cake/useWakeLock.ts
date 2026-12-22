import { useEffect } from 'react'

/** Verhindert, dass sich der Bildschirm beim Backen abschaltet (wo der Browser das kann). */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let stopped = false
    const request = () => {
      if (document.visibilityState !== 'visible') return
      navigator.wakeLock.request('screen').then(
        (l) => {
          if (stopped) void l.release()
          else lock = l
        },
        () => {}, // z. B. im Stromsparmodus abgelehnt
      )
    }
    request()
    // der Browser gibt die Sperre beim App-Wechsel frei
    document.addEventListener('visibilitychange', request)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', request)
      void lock?.release()
    }
  }, [active])
}
