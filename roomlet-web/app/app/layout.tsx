'use client'

import { AppBottomNav } from '@/components/AppBottomNav'
import { useEffect } from 'react'

export default function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Force dark mode for the app
  useEffect(() => {
    document.documentElement.classList.add('dark')
  }, [])

  return (
    <div className="min-h-screen bg-background pb-20">
      {children}
      <AppBottomNav />
    </div>
  )
}








