'use client'

import { SessionProvider } from 'next-auth/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { Toaster } from 'react-hot-toast'
import { AppLayout } from '@/components/AppLayout'
import { Footer } from '@/components/Footer'
import { useSession } from 'next-auth/react'
import { usePathname } from 'next/navigation'
import { MaintenanceCheck } from '@/components/MaintenanceCheck'
import { CustomerServiceWidget } from '@/components/CustomerServiceWidget'
import { LocationRequestModal } from '@/components/LocationRequestModal'

function LayoutWrapper({ children, header }: { children: React.ReactNode; header: React.ReactNode }) {
  const { status } = useSession()
  const pathname = usePathname()
  
  // Check if we're on the mobile app routes
  const isAppRoute = pathname?.startsWith('/app')
  
  // Show footer for logged-out users (when status is 'unauthenticated') and not on app routes
  const showFooter = status === 'unauthenticated' && !isAppRoute
  
  // Don't show header/footer/customer service on /app routes
  if (isAppRoute) {
    return <>{children}</>
  }
  
  return (
    <>
      {header}
      <AppLayout>
        {children}
        {showFooter && <Footer />}
      </AppLayout>
      <CustomerServiceWidget />
      <LocationRequestModal />
    </>
  )
}

export function Providers({ children, header }: { children: React.ReactNode; header: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        refetchOnWindowFocus: false,
      },
    },
  }))

  return (
    <SessionProvider refetchInterval={0} refetchOnWindowFocus={true}>
      <QueryClientProvider client={queryClient}>
        <MaintenanceCheck />
        <LayoutWrapper header={header}>
          {children}
        </LayoutWrapper>
        <Toaster position="top-right" />
      </QueryClientProvider>
    </SessionProvider>
  )
}

