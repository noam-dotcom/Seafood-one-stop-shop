'use client'
import { useEffect } from 'react'
import { authClient } from '@/lib/auth-client'
import { clearProfile, currentProfile, pushProfile, saveProfile, setProfileSync, type UserProfile } from '@/lib/profile'

// Keeps the device's profile cache in step with who is signed in:
// - signed in  → load the account's profile from the server
// - signed out → clear the cache, so the next person sees the guest view
export default function AccountSync() {
  const { data: session, isPending } = authClient.useSession()
  const userId = session?.user.id ?? null

  useEffect(() => {
    if (isPending) return
    setProfileSync(!!userId)
    if (!userId) {
      if (currentProfile()) clearProfile()
      return
    }
    let cancelled = false
    fetch('/api/profile')
      .then(res => (res.ok ? res.json() : null))
      .then((data: { profile: UserProfile | null } | null) => {
        if (cancelled || !data) return
        if (data.profile) saveProfile(data.profile, { local: true })
        else {
          // Account has no profile yet (e.g. the first save failed): upload this device's copy.
          const local = currentProfile()
          if (local) pushProfile(local).catch(err => console.error(err))
        }
      })
      .catch(err => console.error(err))
    return () => { cancelled = true }
  }, [userId, isPending])

  return null
}

/** Signs out and forgets the profile on this device. */
export async function signOut() {
  await authClient.signOut()
  setProfileSync(false)
  clearProfile()
}
