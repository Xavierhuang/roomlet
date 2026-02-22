'use client'

import { useSession } from 'next-auth/react'
import { useState, useEffect, useCallback } from 'react'
import useSWR from 'swr'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { 
  Heart, 
  X, 
  Sparkles, 
  RefreshCw,
  MapPin,
  DollarSign,
  Calendar,
  Instagram,
  Music,
  Coffee,
  Moon,
  Film,
  Briefcase
} from 'lucide-react'
import Link from 'next/link'

const fetcher = (url: string) => fetch(url).then((res) => res.json()).catch(() => null)

// Tag component for profile attributes
function ProfileTag({ children, variant = 'default' }: { children: React.ReactNode; variant?: 'pink' | 'green' | 'amber' | 'purple' | 'coral' | 'default' }) {
  const variants = {
    pink: 'bg-pink-500/20 text-pink-400 border-pink-500/30',
    green: 'bg-lime-500/20 text-lime-400 border-lime-500/30',
    amber: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    purple: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    coral: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    default: 'bg-muted text-muted-foreground border-border',
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border ${variants[variant]}`}>
      {children}
    </span>
  )
}

// Sample roommate profiles (in production, this would come from the matching API)
const sampleProfiles = [
  {
    id: '1',
    name: 'Maya',
    age: 24,
    photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400',
    bio: "Film student @ NYU. Looking for someone chill who doesn't mind my weird movie posters and late-night editing sessions.",
    occupation: 'Film Student',
    budget: { min: 1200, max: 1600 },
    moveIn: 'ASAP',
    verified: true,
    tags: [
      { label: 'Film Nerd', icon: Film, variant: 'pink' as const },
      { label: 'Night Owl', icon: Moon, variant: 'green' as const },
      { label: 'Music', icon: Music, variant: 'amber' as const },
      { label: 'Coffee Addict', icon: Coffee, variant: 'pink' as const },
    ],
    social: { instagram: true, spotify: true },
  },
  {
    id: '2',
    name: 'Jordan',
    age: 26,
    photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400',
    bio: 'Software engineer working remotely. Clean, quiet, and always down for a coffee run or weekend hike.',
    occupation: 'Software Engineer',
    budget: { min: 1400, max: 1800 },
    moveIn: 'Feb 1',
    verified: true,
    tags: [
      { label: 'Remote Work', icon: Briefcase, variant: 'green' as const },
      { label: 'Early Bird', icon: Coffee, variant: 'amber' as const },
      { label: 'Music', icon: Music, variant: 'purple' as const },
    ],
    social: { instagram: true, spotify: false },
  },
  {
    id: '3',
    name: 'Aria',
    age: 23,
    photo: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400',
    bio: 'Graphic designer with a plant obsession. Looking for a creative roommate who appreciates good aesthetics.',
    occupation: 'Graphic Designer',
    budget: { min: 1300, max: 1700 },
    moveIn: 'Flexible',
    verified: false,
    tags: [
      { label: 'Creative', icon: Sparkles, variant: 'coral' as const },
      { label: 'Plant Parent', icon: Coffee, variant: 'green' as const },
      { label: 'Night Owl', icon: Moon, variant: 'purple' as const },
    ],
    social: { instagram: true, spotify: true },
  },
]

// Swipeable card component
function SwipeCard({ 
  profile, 
  onSwipe, 
  isTop 
}: { 
  profile: typeof sampleProfiles[0]
  onSwipe: (direction: 'left' | 'right') => void
  isTop: boolean 
}) {
  const [swipeDirection, setSwipeDirection] = useState<'left' | 'right' | null>(null)
  const [startX, setStartX] = useState(0)
  const [currentX, setCurrentX] = useState(0)
  const [isDragging, setIsDragging] = useState(false)

  const handleTouchStart = (e: React.TouchEvent) => {
    setStartX(e.touches[0].clientX)
    setIsDragging(true)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return
    setCurrentX(e.touches[0].clientX - startX)
  }

  const handleTouchEnd = () => {
    setIsDragging(false)
    if (Math.abs(currentX) > 100) {
      const direction = currentX > 0 ? 'right' : 'left'
      setSwipeDirection(direction)
      setTimeout(() => onSwipe(direction), 300)
    } else {
      setCurrentX(0)
    }
  }

  const handleSwipeButton = (direction: 'left' | 'right') => {
    setSwipeDirection(direction)
    setTimeout(() => onSwipe(direction), 300)
  }

  const rotation = isDragging ? currentX * 0.05 : 0
  const opacity = isDragging ? 1 - Math.abs(currentX) / 500 : 1

  return (
    <div
      className={`absolute inset-0 transition-all duration-300 ${
        swipeDirection === 'right' ? 'animate-swipe-right' : 
        swipeDirection === 'left' ? 'animate-swipe-left' : ''
      } ${isTop ? 'z-10' : 'z-0'}`}
      style={{
        transform: isDragging ? `translateX(${currentX}px) rotate(${rotation}deg)` : undefined,
        opacity: isDragging ? opacity : 1,
      }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <Card className="h-full overflow-hidden border-border/50 bg-card">
        {/* Profile image - placeholder with gradient */}
        <div className="relative h-48 bg-gradient-to-br from-purple-500/30 to-pink-500/30 flex items-center justify-center">
          {profile.photo ? (
            <img 
              src={profile.photo} 
              alt={profile.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-24 h-24 rounded-full bg-muted flex items-center justify-center">
              <span className="text-4xl font-bold text-muted-foreground">
                {profile.name.charAt(0)}
              </span>
            </div>
          )}
          
          {/* Verified badge */}
          {profile.verified && (
            <div className="absolute top-3 right-3 bg-secondary text-secondary-foreground px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Verified
            </div>
          )}
        </div>
        
        {/* Content */}
        <CardContent className="p-5">
          {/* Name and age */}
          <h2 className="text-2xl font-bold text-foreground mb-1">
            {profile.name}, {profile.age}
          </h2>
          
          {/* Bio */}
          <p className="text-muted-foreground text-sm mb-4 line-clamp-2">
            {profile.bio}
          </p>
          
          {/* Tags */}
          <div className="flex flex-wrap gap-2 mb-4">
            {profile.tags.map((tag, idx) => {
              const Icon = tag.icon
              return (
                <ProfileTag key={idx} variant={tag.variant}>
                  <Icon className="w-3.5 h-3.5" />
                  {tag.label}
                </ProfileTag>
              )
            })}
          </div>
          
          {/* Budget and move-in */}
          <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
            <div className="flex items-center gap-1">
              <DollarSign className="w-4 h-4" />
              <span>${profile.budget.min.toLocaleString()}-{profile.budget.max.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              <span>{profile.moveIn}</span>
            </div>
          </div>
          
          {/* Social links */}
          <div className="flex items-center gap-3">
            {profile.social.instagram && (
              <Instagram className="w-5 h-5 text-muted-foreground" />
            )}
            {profile.social.spotify && (
              <Music className="w-5 h-5 text-muted-foreground" />
            )}
          </div>
        </CardContent>
      </Card>
      
      {/* Swipe buttons */}
      {isTop && (
        <div className="absolute bottom-6 left-0 right-0 flex items-center justify-center gap-6">
          <Button
            variant="outline"
            size="lg"
            className="w-16 h-16 rounded-full border-2 border-destructive/50 hover:bg-destructive/10"
            onClick={() => handleSwipeButton('left')}
          >
            <X className="w-7 h-7 text-destructive" />
          </Button>
          <Button
            size="lg"
            className="w-16 h-16 rounded-full gradient-pink"
            onClick={() => handleSwipeButton('right')}
          >
            <Heart className="w-7 h-7 text-white" />
          </Button>
        </div>
      )}
    </div>
  )
}

export default function MatchPage() {
  const { data: session } = useSession()
  const [profiles, setProfiles] = useState(sampleProfiles)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [matchCount, setMatchCount] = useState(3)
  
  // Fetch real matches from API
  const { data: matchesData, mutate: refreshMatches } = useSWR(
    session ? '/api/v1/matching/matches' : null,
    fetcher
  )

  const handleSwipe = useCallback((direction: 'left' | 'right') => {
    if (direction === 'right') {
      // Like - could trigger API call here
      console.log('Liked:', profiles[currentIndex]?.name)
    } else {
      // Pass
      console.log('Passed:', profiles[currentIndex]?.name)
    }
    
    setTimeout(() => {
      setCurrentIndex((prev) => prev + 1)
    }, 100)
  }, [currentIndex, profiles])

  const handleReset = () => {
    setCurrentIndex(0)
  }

  const remainingProfiles = profiles.slice(currentIndex)

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-xl border-b border-border/50 safe-area-inset-top">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Heart className="w-6 h-6 text-primary" />
              <h1 className="text-xl font-bold text-foreground">Roommate Match</h1>
            </div>
            
            <Button 
              variant="outline" 
              size="sm" 
              className="rounded-full"
              onClick={handleReset}
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Reset
            </Button>
          </div>
          <p className="text-muted-foreground text-sm mt-1">Swipe right on your vibe</p>
        </div>
      </header>
      
      {/* Match count indicator */}
      <div className="px-4 py-3 flex items-center justify-center gap-2 text-primary">
        <Sparkles className="w-4 h-4" />
        <span className="text-sm font-medium">
          <span className="font-bold">{matchCount}</span> new matches today
        </span>
      </div>
      
      {/* Card stack */}
      <main className="px-4 pb-24">
        <div className="relative h-[520px] max-w-md mx-auto">
          {remainingProfiles.length > 0 ? (
            remainingProfiles.slice(0, 2).map((profile, idx) => (
              <SwipeCard
                key={profile.id}
                profile={profile}
                onSwipe={handleSwipe}
                isTop={idx === 0}
              />
            ))
          ) : (
            <Card className="h-full flex items-center justify-center border-border/50 bg-card">
              <CardContent className="text-center">
                <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                  <Heart className="w-10 h-10 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-semibold mb-2">No more profiles</h3>
                <p className="text-muted-foreground text-sm mb-4">
                  Check back later for new potential roommates
                </p>
                <Button onClick={handleReset} className="gradient-pink">
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Start Over
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  )
}


