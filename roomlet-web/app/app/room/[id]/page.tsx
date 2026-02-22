'use client'

import { useSession } from 'next-auth/react'
import { useRouter, useParams } from 'next/navigation'
import { useState } from 'react'
import useSWR from 'swr'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { 
  ArrowLeft,
  Heart,
  Share2,
  MapPin,
  Bed,
  Bath,
  Square,
  Calendar,
  Check,
  X,
  Star,
  MessageCircle,
  Shield,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Home,
  Wifi,
  Car,
  Dumbbell,
  Wind,
  Tv,
  UtensilsCrossed,
  Waves,
  Dog,
  Cigarette
} from 'lucide-react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { formatCurrency } from '@/lib/utils'

const fetcher = (url: string) => fetch(url).then((res) => res.json()).catch(() => null)

// Amenity icon mapping
const amenityIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  'WiFi': Wifi,
  'Parking': Car,
  'Gym': Dumbbell,
  'Air Conditioning': Wind,
  'TV': Tv,
  'Kitchen': UtensilsCrossed,
  'Pool': Waves,
  'Laundry': Waves,
}

// Tag component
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
    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border ${variants[variant]}`}>
      {children}
    </span>
  )
}

// Image gallery component
function ImageGallery({ images, title }: { images: string[]; title: string }) {
  const [currentIndex, setCurrentIndex] = useState(0)
  
  const displayImages = images.length > 0 ? images : ['/logo.jpg']
  
  const goNext = () => setCurrentIndex((prev) => (prev + 1) % displayImages.length)
  const goPrev = () => setCurrentIndex((prev) => (prev - 1 + displayImages.length) % displayImages.length)

  return (
    <div className="relative aspect-[4/3] bg-muted overflow-hidden">
      <img
        src={displayImages[currentIndex]}
        alt={`${title} - Image ${currentIndex + 1}`}
        className="w-full h-full object-cover"
      />
      
      {displayImages.length > 1 && (
        <>
          <button
            onClick={goPrev}
            className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 flex items-center justify-center text-white"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            onClick={goNext}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 flex items-center justify-center text-white"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
          
          {/* Image indicators */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
            {displayImages.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                className={`w-2 h-2 rounded-full transition-all ${
                  idx === currentIndex ? 'bg-white w-4' : 'bg-white/50'
                }`}
              />
            ))}
          </div>
        </>
      )}
      
      {/* Image count badge */}
      <div className="absolute bottom-3 right-3 bg-black/50 text-white text-xs px-2 py-1 rounded-full">
        {currentIndex + 1} / {displayImages.length}
      </div>
    </div>
  )
}

export default function RoomDetailPage() {
  const { data: session } = useSession()
  const router = useRouter()
  const params = useParams()
  const roomId = params.id as string
  
  const [isSaved, setIsSaved] = useState(false)
  const [showBookingModal, setShowBookingModal] = useState(false)
  
  // Fetch room data
  const { data: room, isLoading, error } = useSWR(
    roomId ? `/api/v1/rooms/${roomId}` : null,
    fetcher
  )

  const handleSave = () => {
    setIsSaved(!isSaved)
    toast.success(isSaved ? 'Removed from saved' : 'Saved to favorites')
  }

  const handleShare = async () => {
    if (navigator.share) {
      await navigator.share({
        title: room?.title,
        text: `Check out this room: ${room?.title}`,
        url: window.location.href,
      })
    } else {
      await navigator.clipboard.writeText(window.location.href)
      toast.success('Link copied to clipboard')
    }
  }

  const handleContactOwner = () => {
    if (!session) {
      router.push('/auth/signin')
      return
    }
    router.push(`/app/chat/${roomId}?ownerId=${room?.owner?.id}`)
  }

  const handleScheduleTour = () => {
    if (!session) {
      router.push('/auth/signin')
      return
    }
    setShowBookingModal(true)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="animate-pulse">
          <div className="aspect-[4/3] bg-muted" />
          <div className="p-4 space-y-4">
            <div className="h-8 bg-muted rounded w-3/4" />
            <div className="h-4 bg-muted rounded w-1/2" />
            <div className="h-24 bg-muted rounded" />
          </div>
        </div>
      </div>
    )
  }

  if (error || !room) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="border-border/50 bg-card max-w-sm mx-4">
          <CardContent className="p-6 text-center">
            <Home className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-lg font-semibold mb-2">Room not found</h2>
            <p className="text-muted-foreground text-sm mb-4">
              This listing may have been removed or is no longer available.
            </p>
            <Link href="/app">
              <Button className="gradient-pink">Back to Feed</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  const images = Array.isArray(room.images) ? room.images : []
  const amenities = Array.isArray(room.amenities) ? room.amenities : []
  const isVerified = room.owner?.rating >= 4

  return (
    <div className="min-h-screen bg-background pb-32">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 safe-area-inset-top">
        <div className="flex items-center justify-between p-4">
          <button
            onClick={() => router.back()}
            className="w-10 h-10 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center text-white"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          
          <div className="flex items-center gap-2">
            <button
              onClick={handleShare}
              className="w-10 h-10 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center text-white"
            >
              <Share2 className="w-5 h-5" />
            </button>
            <button
              onClick={handleSave}
              className={`w-10 h-10 rounded-full backdrop-blur-sm flex items-center justify-center ${
                isSaved ? 'bg-primary text-white' : 'bg-black/50 text-white'
              }`}
            >
              <Heart className={`w-5 h-5 ${isSaved ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      {/* Image Gallery */}
      <ImageGallery images={images} title={room.title} />

      {/* Content */}
      <main className="px-4 py-4 space-y-6">
        {/* Title and Price */}
        <div>
          <div className="flex items-start justify-between mb-2">
            <h1 className="text-2xl font-bold text-foreground flex-1 pr-4">
              {room.title}
            </h1>
            {isVerified && (
              <Badge className="bg-secondary text-secondary-foreground flex-shrink-0">
                <Sparkles className="w-3 h-3 mr-1" />
                Verified
              </Badge>
            )}
          </div>
          
          <div className="flex items-center gap-2 text-muted-foreground mb-3">
            <MapPin className="w-4 h-4 text-primary" />
            <span>{room.address || `${room.city}, ${room.state}`}</span>
          </div>
          
          <div className="text-3xl font-bold text-primary">
            {formatCurrency(room.price)}
            <span className="text-lg font-normal text-muted-foreground">/mo</span>
          </div>
        </div>

        {/* Quick Info */}
        <div className="grid grid-cols-4 gap-3">
          <div className="bg-card border border-border/50 rounded-xl p-3 text-center">
            <Bed className="w-5 h-5 mx-auto mb-1 text-primary" />
            <p className="text-sm font-semibold">{room.bedrooms}</p>
            <p className="text-xs text-muted-foreground">Beds</p>
          </div>
          <div className="bg-card border border-border/50 rounded-xl p-3 text-center">
            <Bath className="w-5 h-5 mx-auto mb-1 text-primary" />
            <p className="text-sm font-semibold">{room.bathrooms}</p>
            <p className="text-xs text-muted-foreground">Baths</p>
          </div>
          <div className="bg-card border border-border/50 rounded-xl p-3 text-center">
            <Square className="w-5 h-5 mx-auto mb-1 text-primary" />
            <p className="text-sm font-semibold">{room.squareFeet || '-'}</p>
            <p className="text-xs text-muted-foreground">Sq Ft</p>
          </div>
          <div className="bg-card border border-border/50 rounded-xl p-3 text-center">
            <Calendar className="w-5 h-5 mx-auto mb-1 text-primary" />
            <p className="text-sm font-semibold">{room.leaseDuration || 'Flex'}</p>
            <p className="text-xs text-muted-foreground">Lease</p>
          </div>
        </div>

        {/* Features Tags */}
        <div className="flex flex-wrap gap-2">
          {room.furnished && (
            <RoomTag variant="green">
              <Check className="w-3.5 h-3.5" />
              Furnished
            </RoomTag>
          )}
          {room.utilitiesIncluded && (
            <RoomTag variant="amber">
              <Check className="w-3.5 h-3.5" />
              Utilities Included
            </RoomTag>
          )}
          {room.petFriendly && (
            <RoomTag variant="pink">
              <Dog className="w-3.5 h-3.5" />
              Pet Friendly
            </RoomTag>
          )}
          {room.smokingAllowed && (
            <RoomTag variant="purple">
              <Cigarette className="w-3.5 h-3.5" />
              Smoking OK
            </RoomTag>
          )}
        </div>

        {/* Description */}
        <Card className="border-border/50 bg-card">
          <CardContent className="p-4">
            <h2 className="font-semibold mb-2">About this place</h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {room.description}
            </p>
          </CardContent>
        </Card>

        {/* Amenities */}
        {amenities.length > 0 && (
          <Card className="border-border/50 bg-card">
            <CardContent className="p-4">
              <h2 className="font-semibold mb-3">Amenities</h2>
              <div className="grid grid-cols-2 gap-3">
                {amenities.map((amenity: string, idx: number) => {
                  const Icon = amenityIcons[amenity] || Check
                  return (
                    <div key={idx} className="flex items-center gap-2 text-sm">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Icon className="w-4 h-4 text-primary" />
                      </div>
                      <span className="text-muted-foreground">{amenity}</span>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Owner Info */}
        <Card className="border-border/50 bg-card">
          <CardContent className="p-4">
            <h2 className="font-semibold mb-3">Listed by</h2>
            <div className="flex items-center gap-3">
              <Avatar className="w-14 h-14">
                <AvatarImage src={room.owner?.avatarUrl} alt={room.owner?.name} />
                <AvatarFallback className="bg-gradient-to-br from-purple-500 to-pink-500 text-white">
                  {room.owner?.name?.charAt(0) || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-semibold">{room.owner?.name || 'Owner'}</p>
                  {isVerified && (
                    <Shield className="w-4 h-4 text-secondary" />
                  )}
                </div>
                {room.owner?.rating > 0 && (
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span>{room.owner.rating.toFixed(1)}</span>
                    <span>({room.owner.ratingCount} reviews)</span>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Availability */}
        {room.availableFrom && (
          <Card className="border-border/50 bg-card">
            <CardContent className="p-4">
              <h2 className="font-semibold mb-2">Availability</h2>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="w-4 h-4 text-primary" />
                <span>
                  Available from {new Date(room.availableFrom).toLocaleDateString('en-US', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </span>
              </div>
            </CardContent>
          </Card>
        )}
      </main>

      {/* Fixed Bottom Actions */}
      <div className="fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-xl border-t border-border/50 p-4 safe-area-inset-bottom">
        <div className="flex gap-3 max-w-md mx-auto">
          <Button
            variant="outline"
            className="flex-1 h-12 border-primary/50 text-primary"
            onClick={handleContactOwner}
          >
            <MessageCircle className="w-5 h-5 mr-2" />
            Message
          </Button>
          <Button
            className="flex-1 h-12 gradient-pink"
            onClick={handleScheduleTour}
          >
            <Calendar className="w-5 h-5 mr-2" />
            Schedule Tour
          </Button>
        </div>
      </div>

      {/* Booking Modal */}
      {showBookingModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-end justify-center">
          <div className="bg-card w-full max-w-md rounded-t-3xl p-6 safe-area-inset-bottom animate-card-enter">
            <div className="w-12 h-1 bg-muted rounded-full mx-auto mb-6" />
            
            <h2 className="text-xl font-bold mb-2">Schedule a Tour</h2>
            <p className="text-muted-foreground text-sm mb-6">
              Pick a time to visit {room.title}
            </p>
            
            {/* Quick date options */}
            <div className="space-y-3 mb-6">
              {['Tomorrow', 'This Weekend', 'Next Week'].map((option) => (
                <button
                  key={option}
                  className="w-full p-4 rounded-xl border border-border/50 bg-muted/30 text-left hover:border-primary/50 transition-colors"
                  onClick={() => {
                    toast.success(`Tour request sent for ${option}`)
                    setShowBookingModal(false)
                  }}
                >
                  <p className="font-medium">{option}</p>
                  <p className="text-sm text-muted-foreground">Flexible timing</p>
                </button>
              ))}
            </div>
            
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setShowBookingModal(false)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 gradient-pink"
                onClick={() => {
                  toast.success('Tour request sent!')
                  setShowBookingModal(false)
                }}
              >
                Send Request
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}








