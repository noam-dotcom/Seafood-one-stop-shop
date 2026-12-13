'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  ShoppingCart, TrendingUp, Newspaper, BookOpen,
  Bell, Search, Globe, ChevronDown, Menu, X, User, Waves,
  BarChart3, UserPlus, Users, Timer, Wrench, LogIn, LogOut, Factory, ShieldCheck,
} from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { signOut } from '@/components/AccountSync'
import { cn } from '@/lib/utils'
import { useIsAdmin } from '@/lib/use-admin'
import { useLanguage, useT, SUPPORTED_LANGUAGES, ENGLISH_ONLY, type LangCode } from '@/lib/i18n'
import { useProfile, isBuyer, isSeller, type UserProfile } from '@/lib/profile'

/**
 * Who sees each menu item. The administrator sees everything.
 * buyer / seller: logged-in users with that role (role "both" sees both sets).
 * guest: visitors who are not logged in.
 */
type Audience = 'buyer' | 'seller' | 'guest'
const NAV_ITEMS: { tKey: string; href: string; icon: typeof ShoppingCart; color: string; activeBg: string; show: Audience[] }[] = [
  { tKey: 'nav.buy',       href: '/marketplace/buy',       icon: ShoppingCart, color: 'text-ocean-600',   activeBg: 'bg-ocean-600',   show: ['buyer'] },
  { tKey: 'nav.sell',      href: '/marketplace/sell',      icon: TrendingUp,   color: 'text-emerald-600', activeBg: 'bg-emerald-600', show: ['seller'] },
  { tKey: 'nav.groupBuy',  href: '/marketplace/group-buy', icon: Users,        color: 'text-violet-600',  activeBg: 'bg-violet-600',  show: ['buyer'] },
  { tKey: 'nav.lastMoment', href: '/marketplace/last-moment', icon: Timer,     color: 'text-rose-600',    activeBg: 'bg-rose-600',    show: ['buyer', 'seller', 'guest'] },
  { tKey: 'nav.suppliers', href: '/suppliers',             icon: Factory,      color: 'text-teal-600',    activeBg: 'bg-teal-600',    show: ['buyer'] },
  { tKey: 'nav.prices',    href: '/prices',                icon: BarChart3,    color: 'text-purple-600',  activeBg: 'bg-purple-600',  show: ['buyer', 'seller', 'guest'] },
  { tKey: 'nav.news',      href: '/news',                  icon: Newspaper,    color: 'text-amber-600',   activeBg: 'bg-amber-500',   show: ['buyer', 'seller', 'guest'] },
  { tKey: 'nav.knowledge', href: '/knowledge',             icon: BookOpen,     color: 'text-sky-600',     activeBg: 'bg-sky-600',     show: ['buyer', 'seller', 'guest'] },
  { tKey: 'nav.supportTools', href: '/support-tools',      icon: Wrench,       color: 'text-slate-600',   activeBg: 'bg-slate-600',   show: ['buyer', 'seller', 'guest'] },
  { tKey: 'nav.admin',     href: '/admin',                 icon: ShieldCheck,  color: 'text-gray-700',    activeBg: 'bg-gray-700',    show: [] },
]

function navFor(admin: boolean, loggedIn: boolean, profile: UserProfile | null) {
  if (admin) return NAV_ITEMS
  const audience: Audience[] = !loggedIn || !profile ? ['guest']
    : [...(isBuyer(profile) ? ['buyer' as const] : []), ...(isSeller(profile) ? ['seller' as const] : [])]
  return NAV_ITEMS.filter(item => item.show.some(a => audience.includes(a)))
}

// ─── Navbar ───────────────────────────────────────────────────────────────────
export default function Navbar() {
  const pathname = usePathname()
  const t = useT()
  const { lang, setLang } = useLanguage()
  const profile = useProfile()
  const { data: session, isPending: sessionPending } = authClient.useSession()
  const admin = useIsAdmin()
  const navItems = navFor(admin, !!session || sessionPending, profile)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [langOpen, setLangOpen] = useState(false)

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-xl border-b border-slate-100 shadow-sm">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">

            {/* Logo */}
            <Link href="/" className="flex items-center gap-2 group">
              <div className="w-9 h-9 rounded-xl bg-ocean-gradient flex items-center justify-center shadow-ocean">
                <Waves className="w-5 h-5 text-white" />
              </div>
              <div className="hidden sm:block">
                <span className="text-lg font-bold text-slate-900">SeaHub</span>
                <span className="text-xs text-slate-400 block -mt-1 font-medium">Global Seafood B2B Platform</span>
              </div>
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden xl:flex items-center gap-0.5">
              {navItems.map((item) => {
                const Icon = item.icon
                const isActive = pathname === item.href || pathname?.startsWith(item.href)
                return (
                  <Link key={item.href} href={item.href}
                    className={cn(
                      'flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all duration-200',
                      isActive ? 'bg-ocean-200 text-ocean-900 shadow-sm' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    )}>
                    <Icon className={cn('w-4 h-4 hidden 2xl:block', isActive ? 'text-ocean-800' : item.color)} />
                    {t(item.tKey)}
                  </Link>
                )
              })}
            </nav>

            {/* Right actions */}
            <div className="flex items-center gap-2">
              {/* Search */}
              <button className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors hidden sm:flex">
                <Search className="w-5 h-5" />
              </button>

              {/* Language selector (hidden while the app is English-only) */}
              {!ENGLISH_ONLY && (
              <div className="relative">
                <button onClick={() => setLangOpen(!langOpen)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors text-sm font-medium">
                  <Globe className="w-4 h-4" />
                  {SUPPORTED_LANGUAGES.find(l => l.code === lang)?.flag ?? '🌐'}
                  <span className="hidden sm:inline">{lang.toUpperCase()}</span>
                  <ChevronDown className="w-3 h-3" />
                </button>
                {langOpen && (
                  <div className="absolute right-0 top-full mt-1 w-36 bg-white rounded-xl shadow-glass border border-slate-100 py-1 z-50">
                    {SUPPORTED_LANGUAGES.map(language => (
                      <button
                        key={language.code}
                        onClick={() => { setLang(language.code as LangCode); setLangOpen(false) }}
                        className={cn(
                          'w-full text-left px-3 py-2 text-sm hover:bg-slate-50 transition-colors flex items-center gap-2',
                          language.code === lang ? 'text-ocean-600 font-semibold bg-ocean-50' : 'text-slate-600'
                        )}>
                        <span>{language.flag}</span>
                        <span>{language.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              )}

              {/* Notifications */}
              <button className="relative p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors hidden sm:flex">
                <Bell className="w-5 h-5" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
              </button>

              {/* Log in + Register (guests only) */}
              {!session && (
                <Link href="/login"
                  className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-lg text-slate-600 text-sm font-medium hover:bg-slate-100 transition-colors">
                  <LogIn className="w-4 h-4" />
                  <span className="hidden md:inline xl:hidden 2xl:inline">Log in</span>
                </Link>
              )}
              {!session && (
                <Link href="/register"
                  className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-lg border border-ocean-300 text-ocean-700 text-sm font-medium hover:bg-ocean-50 transition-colors">
                  <UserPlus className="w-4 h-4" />
                  <span className="hidden md:inline xl:hidden 2xl:inline">{t('nav.register')}</span>
                </Link>
              )}

              {/* My Account */}
              <Link href="/dashboard"
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-ocean-600 text-white text-sm font-medium hover:bg-ocean-700 transition-colors">
                <User className="w-4 h-4" />
                <span className="hidden sm:inline xl:hidden 2xl:inline max-w-[10rem] truncate">{profile?.companyName || t('nav.myAccount')}</span>
              </Link>

              {/* Mobile toggle */}
              <button onClick={() => setMobileOpen(!mobileOpen)}
                className="xl:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors">
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 xl:hidden">
          <div className="fixed inset-0 bg-black/30" onClick={() => setMobileOpen(false)} />
          <div className="fixed top-16 left-0 right-0 bg-white border-b border-slate-100 shadow-xl">
            <nav className="px-4 py-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon
                const isActive = pathname === item.href
                return (
                  <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)}
                    className={cn('flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium transition-all',
                      isActive ? 'bg-ocean-200 text-ocean-900 shadow-sm' : 'text-slate-700 hover:bg-slate-50')}>
                    <Icon className={cn('w-5 h-5', item.color)} />
                    {t(item.tKey)}
                  </Link>
                )
              })}
              <Link href="/register" onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium w-full text-ocean-700 hover:bg-ocean-50 transition-all">
                <UserPlus className="w-5 h-5 text-ocean-600" />
                {profile ? 'Edit my profile' : t('nav.register')}
              </Link>
              {session ? (
                <button onClick={() => { setMobileOpen(false); signOut() }}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium w-full text-slate-600 hover:bg-slate-50 transition-all">
                  <LogOut className="w-5 h-5 text-slate-500" />
                  Log out
                </button>
              ) : (
                <Link href="/login" onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium w-full text-slate-700 hover:bg-slate-50 transition-all">
                  <LogIn className="w-5 h-5 text-slate-500" />
                  Log in
                </Link>
              )}
            </nav>
          </div>
        </div>
      )}

      {/* Spacer */}
      <div className="h-16" />
    </>
  )
}
