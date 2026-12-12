'use client'

import { LanguageProvider } from '@/lib/i18n'
import AccountSync from '@/components/AccountSync'

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LanguageProvider>
      <AccountSync />
      {children}
    </LanguageProvider>
  )
}
