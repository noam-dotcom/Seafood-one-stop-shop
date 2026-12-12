'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AlertCircle, Eye, EyeOff, Loader2, LogIn, LogOut } from 'lucide-react'
import { cn } from '@/lib/utils'
import { authClient } from '@/lib/auth-client'
import { saveProfile, setProfileSync, type UserProfile } from '@/lib/profile'
import { signOut } from '@/components/AccountSync'

const inputCls = 'w-full px-3 py-2.5 border border-slate-200 rounded-xl text-base sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-ocean-300'

export default function LoginPage() {
  const router = useRouter()
  const { data: session, isPending } = authClient.useSession()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!username.trim() || !password) { setError('Enter your username and password'); return }
    setBusy(true); setError('')
    const { error } = await authClient.signIn.username({ username: username.trim(), password })
    if (error) {
      setBusy(false)
      setError(error.status === 429 ? 'Too many attempts. Wait a minute and try again.' : 'Wrong username or password')
      return
    }
    // Load this account's profile before showing the app, so the first page is already personalized.
    try {
      const res = await fetch('/api/profile')
      const data = res.ok ? (await res.json() as { profile: UserProfile | null }) : null
      setProfileSync(true)
      if (data?.profile) saveProfile(data.profile, { local: true })
      else { router.push('/register'); return }
    } catch { /* AccountSync will retry */ }
    const next = new URLSearchParams(window.location.search).get('next')
    router.push(next && next.startsWith('/') && !next.startsWith('//') ? next : '/')
  }

  if (!isPending && session) {
    const name = (session.user as { displayUsername?: string; username?: string }).displayUsername
      ?? (session.user as { username?: string }).username ?? session.user.name
    return (
      <div className="max-w-sm mx-auto py-10">
        <div className="rounded-3xl bg-white border border-slate-200 shadow-sm p-6 text-center">
          <h1 className="text-xl font-bold text-slate-900">You&apos;re logged in</h1>
          <p className="mt-1 text-sm text-slate-600">as <span className="font-semibold">{name}</span></p>
          <Link href="/" className="mt-5 block w-full rounded-xl bg-ocean-600 py-3 font-semibold text-white hover:bg-ocean-700">Go to my SeaHub</Link>
          <button onClick={() => signOut()} className="mt-2 w-full flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50">
            <LogOut className="w-4 h-4" />Log out
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-sm mx-auto py-10">
      <form onSubmit={submit} className="rounded-3xl bg-white border border-slate-200 shadow-sm p-6 sm:p-8 space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Log in</h1>
          <p className="mt-1 text-sm text-slate-500">Open your own SeaHub.</p>
        </div>
        <div>
          <label htmlFor="login-username" className="block text-sm font-semibold text-slate-800 mb-1.5">Username</label>
          <input id="login-username" value={username} onChange={e => { setUsername(e.target.value); setError('') }}
            autoComplete="username" autoCapitalize="none" spellCheck={false} autoFocus className={inputCls} />
        </div>
        <div>
          <label htmlFor="login-password" className="block text-sm font-semibold text-slate-800 mb-1.5">Password</label>
          <div className="relative">
            <input id="login-password" type={showPw ? 'text' : 'password'} value={password}
              onChange={e => { setPassword(e.target.value); setError('') }} autoComplete="current-password" className={cn(inputCls, 'pr-11')} />
            <button type="button" onClick={() => setShowPw(v => !v)} aria-label={showPw ? 'Hide password' : 'Show password'}
              className="absolute inset-y-0 right-0 px-3 text-slate-400 hover:text-slate-600">
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-600 flex items-center gap-1.5"><AlertCircle className="w-4 h-4" />{error}</p>
        )}
        <button type="submit" disabled={busy}
          className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-ocean-600 py-3 font-semibold text-white hover:bg-ocean-700 disabled:opacity-60">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}Log in
        </button>
        <p className="text-center text-sm text-slate-500">
          New to SeaHub? <Link href="/register" className="font-semibold text-ocean-700 hover:underline">Create an account</Link>
        </p>
      </form>
    </div>
  )
}
