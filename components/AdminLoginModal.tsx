'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ADMIN_EVENT } from '@/lib/use-admin'
import { Database, Eye, EyeOff, Lock, AlertCircle, X } from 'lucide-react'

export default function AdminLoginModal({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const [adminUser, setAdminUser] = useState('')
  const [adminPass, setAdminPass] = useState('')
  const [adminError, setAdminError] = useState('')
  const [adminShowPass, setAdminShowPass] = useState(false)
  const [adminLoading, setAdminLoading] = useState(false)

  const submitAdminLogin = async () => {
    if (adminLoading) return
    setAdminLoading(true)
    setAdminError('')
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: adminUser, password: adminPass }),
      })
      if (res.ok) {
        setAdminPass('')
        window.dispatchEvent(new Event(ADMIN_EVENT))
        onClose()
        router.push('/admin')
        return
      }
      const data = await res.json().catch(() => ({}))
      setAdminError(data.error ?? 'Invalid username or password')
    } catch {
      setAdminError('Network error. Please try again.')
    } finally {
      setAdminLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
        <button onClick={onClose} aria-label="Close" className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100">
          <X className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center">
            <Database className="w-5 h-5 text-gray-700" />
          </div>
          <div>
            <p className="font-bold text-slate-900">Admin Access</p>
            <p className="text-xs text-slate-500">Enter your credentials to continue</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Username</label>
            <input
              type="text"
              value={adminUser}
              onChange={e => { setAdminUser(e.target.value); setAdminError('') }}
              placeholder="Enter username"
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-gray-300"
              autoComplete="off"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
            <div className="relative">
              <input
                type={adminShowPass ? 'text' : 'password'}
                value={adminPass}
                onChange={e => { setAdminPass(e.target.value); setAdminError('') }}
                onKeyDown={e => { if (e.key === 'Enter') submitAdminLogin() }}
                placeholder="Enter password"
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-gray-300 pr-10"
                autoComplete="off"
              />
              <button
                type="button"
                onClick={() => setAdminShowPass(p => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {adminShowPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {adminError && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <p className="text-xs text-red-600">{adminError}</p>
            </div>
          )}

          <button
            onClick={submitAdminLogin}
            disabled={adminLoading}
            className="w-full py-2.5 disabled:opacity-60 bg-gray-800 hover:bg-gray-900 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" />{adminLoading ? 'Signing in…' : 'Enter Admin Panel'}
          </button>
        </div>
      </div>
    </div>
  )
}
