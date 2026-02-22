'use client'

import { useSession } from 'next-auth/react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import useSWR from 'swr'
import { Home, Heart, MessageCircle, Sparkles } from 'lucide-react'

const fetcher = (url: string) => fetch(url).then((res) => res.json())

interface NavItem {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  activeIcon?: React.ComponentType<{ className?: string }>
}

const navItems: NavItem[] = [
  {
    href: '/app',
    label: 'Feed',
    icon: Home,
  },
  {
    href: '/app/match',
    label: 'Match',
    icon: Heart,
  },
  {
    href: '/app/chat',
    label: 'Chat',
    icon: MessageCircle,
  },
  {
    href: '/app/profile',
    label: 'Profile',
    icon: Sparkles,
  },
]

export function AppBottomNav() {
  const { data: session, status } = useSession()
  const pathname = usePathname()
  
  // Get unread message count
  const { data: conversationsData } = useSWR(
    status === 'authenticated' ? '/api/v1/messages/conversations' : null,
    fetcher,
    { refreshInterval: 30000 }
  )
  
  const unreadCount = conversationsData?.conversations?.reduce(
    (sum: number, conv: any) => sum + (conv.unreadCount || 0), 
    0
  ) || 0

  // Only show on /app routes
  if (!pathname?.startsWith('/app')) return null

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden">
      {/* Background with blur */}
      <div className="absolute inset-0 bg-background/95 backdrop-blur-xl border-t border-border/50" />
      
      <div className="relative grid grid-cols-4 h-[72px] safe-area-inset-bottom max-w-md mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = item.href === '/app' 
            ? pathname === '/app' 
            : pathname?.startsWith(item.href)
          
          const showBadge = item.href === '/app/chat' && unreadCount > 0
          
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'relative flex flex-col items-center justify-center gap-1 touch-manipulation',
                'transition-all duration-200 ease-out',
                'active:scale-95'
              )}
            >
              {/* Active background pill */}
              {isActive && (
                <div className="absolute inset-x-3 top-2 bottom-2 bg-accent rounded-xl transition-all duration-200" />
              )}
              
              {/* Icon container */}
              <div className="relative z-10 flex items-center justify-center">
                <Icon className={cn(
                  'h-6 w-6 transition-all duration-200',
                  isActive 
                    ? 'text-primary' 
                    : 'text-muted-foreground'
                )} />
                
                {/* Notification badge */}
                {showBadge && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-primary text-primary-foreground text-[10px] font-bold rounded-full flex items-center justify-center px-1">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </div>
              
              {/* Label */}
              <span className={cn(
                'relative z-10 text-[11px] font-medium transition-all duration-200',
                isActive 
                  ? 'text-primary' 
                  : 'text-muted-foreground'
              )}>
                {item.label}
              </span>
              
              {/* Active dot */}
              {isActive && (
                <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-primary" />
              )}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}








