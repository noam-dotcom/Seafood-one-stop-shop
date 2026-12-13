'use client'
import { useEffect, useState } from 'react'

export const ADMIN_EVENT = 'seahub_admin_changed'

/** True while this browser holds a valid admin session (checked on the server). */
export function useIsAdmin(): boolean {
  const [admin, setAdmin] = useState(false)
  useEffect(() => {
    let alive = true
    const check = () => fetch('/api/admin/me', { cache: 'no-store' })
      .then(r => { if (alive) setAdmin(r.ok) })
      .catch(() => { if (alive) setAdmin(false) })
    check()
    window.addEventListener(ADMIN_EVENT, check)
    return () => { alive = false; window.removeEventListener(ADMIN_EVENT, check) }
  }, [])
  return admin
}
