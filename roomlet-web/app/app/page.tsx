'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import { useState, useRef } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { formatCurrency } from '@/lib/utils'
import { 
  Search, 
  SlidersHorizontal, 
  Sparkles, 
  Play,
  MapPin,
  Check,
  Zap,
  Video,
  Dog
} from 'lucide-react'
import Link from 'next/link'

const fetcher = (url: string) => fetch(url).then((res) => res.json()).catch(() => null)

// Tag component for room attributes
function RoomTag({ children, variant = 'default' }: { children: React.ReactNode; variant?: 'pink' | 'green' | 'amber' | 'purple' | 'coral' | 'default' }) {
  const variants = {
    pink: 'bg-pink-500/20 text-pink-400 border-pink-500/30',
    green: 'bg-lime-500/20 text-lime-400 border-lime-500/30',
    amber: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    purple: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    coral: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    default: 'bg-muted text-muted-foreground border-border',
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium border ${variants[variant]}`}>
      {children}
    </span>
  )
}

// Filter pill component
function FilterPill({ children, active, onClick }: { children: React.ReactNode; active?: boolean; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium border transition-all whitespace-nowrap ${
        active 
          ? 'bg-primary/20 text-primary border-primary/50' 
          : 'bg-card text-foreground border-border hover:border-primary/30'
      }`}
    >
      {children}
    </button>
  )
}

// Room card component
function RoomCard({ room }: { room: any }) {
  const images = Array.isArray(room.images) ? room.images : []
  const mainImage = images[0] || '/logo.jpg'
  const amenities = Array.isArray(room.amenities) ? room.amenities : []
  
  // Generate random tags for demo (in production, these would come from the room data)
  const tags = []
  if (room.petFriendly) tags.push({ label: 'Pet Friendly', icon: Dog, variant: 'amber' as const })
  if (room.furnished) tags.push({ label: 'Furnished', variant: 'green' as const })
  if (amenities.includes('Natural Light') || Math.random() > 0.5) tags.push({ label: 'Sunny', variant: 'pink' as const })
  if (Math.random() > 0.6) tags.push({ label: 'Near Park', variant: 'green' as const })
  if (Math.random() > 0.7) tags.push({ label: 'Creative', variant: 'coral' as const })

  return (
    <Link href={`/app/room/${room.id}`}>
      <Card className="overflow-hidden border-border/50 bg-card hover:border-primary/30 transition-all">
        {/* Image */}
        <div className="relative aspect-[4/3] overflow-hidden">
          <img
            src={mainImage}
            alt={room.title}
            className="w-full h-full object-cover"
          />
          
          {/* Play button overlay for video tours */}
          {Math.random() > 0.7 && (
            <button className="absolute top-3 left-3 w-10 h-10 rounded-full bg-primary/90 flex items-center justify-center">
              <Play className="w-5 h-5 text-white ml-0.5" />
            </button>
          )}
          
          {/* Verified badge */}
          {room.owner?.rating >= 4 && (
            <div className="absolute top-3 right-3 bg-secondary text-secondary-foreground px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Verified
            </div>
          )}
          
          {/* Price tag */}
          <div className="absolute bottom-3 left-3 gradient-pink px-4 py-2 rounded-full text-white font-bold text-sm">
            {formatCurrency(room.price)}/mo
          </div>
        </div>
        
        {/* Content */}
        <CardContent className="p-4">
          <h3 className="font-semibold text-lg text-foreground mb-1 line-clamp-1">
            {room.title}
          </h3>
          
          <div className="flex items-center gap-1.5 text-muted-foreground text-sm mb-3">
            <MapPin className="w-4 h-4 text-primary" />
            <span>{room.city || room.address?.split(',')[0] || 'Location'}</span>
          </div>
          
          {/* Tags */}
          <div className="flex flex-wrap gap-2">
            {tags.slice(0, 3).map((tag, idx) => (
              <RoomTag key={idx} variant={tag.variant}>
                {tag.label}
              </RoomTag>
            ))}
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}

export default function FeedPage() {
  const { data: session } = useSession()
  const router = useRouter()
  const [activeFilter, setActiveFilter] = useState('all')
  const scrollRef = useRef<HTMLDivElement>(null)
  
  // Fetch available rooms
  const { data: rooms, isLoading } = useSWR(
    '/api/v1/rooms?status=AVAILABLE&limit=20',
    fetcher
  )
  
  const availableRooms = Array.isArray(rooms) ? rooms : []
  const newRoomsCount = Math.min(availableRooms.length, 12)

  const filters = [
    { id: 'all', label: 'Available Now', icon: Zap },
    { id: 'verified', label: 'Verified', icon: Check },
    { id: 'video', label: 'Video Tour', icon: Video },
    { id: 'pet', label: 'Pet Friendly', icon: Dog },
  ]

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-xl border-b border-border/50 safe-area-inset-top">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-foreground">
                Hey {session?.user?.name?.split(' ')[0] || 'there'}
              </h1>
              <p className="text-muted-foreground text-sm">Fresh cribs just dropped</p>
            </div>
            
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" className="rounded-xl border-border">
                <Search className="w-5 h-5" />
              </Button>
              <Button variant="outline" size="icon" className="rounded-xl border-border">
                <SlidersHorizontal className="w-5 h-5" />
              </Button>
            </div>
          </div>
          
          {/* Filter pills */}
          <div 
            ref={scrollRef}
            className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4"
          >
            {filters.map((filter) => {
              const Icon = filter.icon
              return (
                <FilterPill
                  key={filter.id}
                  active={activeFilter === filter.id}
                  onClick={() => setActiveFilter(filter.id)}
                >
                  <Icon className="w-4 h-4" />
                  {filter.label}
                </FilterPill>
              )
            })}
          </div>
        </div>
        
        {/* Progress bar */}
        <div className="h-1 w-full bg-muted">
          <div className="h-full progress-gradient" style={{ width: '60%' }} />
        </div>
      </header>
      
      {/* New spots indicator */}
      <div className="px-4 py-3 flex items-center gap-2 text-primary">
        <Sparkles className="w-4 h-4" />
        <span className="text-sm font-medium">
          {newRoomsCount} new spots in the last hour
        </span>
      </div>
      
      {/* Room listings */}
      <main className="px-4 pb-24">
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="overflow-hidden animate-pulse">
                <div className="aspect-[4/3] bg-muted" />
                <CardContent className="p-4">
                  <div className="h-5 bg-muted rounded w-3/4 mb-2" />
                  <div className="h-4 bg-muted rounded w-1/2 mb-3" />
                  <div className="flex gap-2">
                    <div className="h-7 bg-muted rounded-full w-16" />
                    <div className="h-7 bg-muted rounded-full w-20" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : availableRooms.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-2">No rooms available</h3>
            <p className="text-muted-foreground text-sm">
              Check back soon for new listings
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {availableRooms.map((room: any) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

