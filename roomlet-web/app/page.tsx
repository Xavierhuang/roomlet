'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Search, Star, CheckCircle, ChevronRight, Plus } from 'lucide-react'
import useSWR from 'swr'
import { formatCurrency } from '@/lib/utils'
import { useMemo, useState } from 'react'
// Force dynamic rendering to prevent static caching
export const dynamic = 'force-dynamic'

const fetcher = async (url: string) => {
  try {
    const res = await fetch(url)
    if (!res.ok) {
      console.error('API error:', res.status, res.statusText)
      return null
    }
    const data = await res.json()
    // If the response has an error, return null
    if (data?.error) {
      console.warn('API returned error:', data.error)
      return null
    }
    // Return the data as-is (could be array or object)
    return data
  } catch (error) {
    console.error('Fetcher error:', error)
    return null
  }
}

export default function Home() {
  const { data: session } = useSession()
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState('')
  
  // Fetch recommended rooms
  const { data: recommendedRooms } = useSWR(
    '/api/v1/rooms?limit=6&status=AVAILABLE',
    fetcher
  )

  const availableRooms = useMemo(
    () => {
      // Ensure recommendedRooms is an array before filtering
      if (!Array.isArray(recommendedRooms)) {
        return []
      }
      return recommendedRooms.filter((room: any) => room.status === 'AVAILABLE')
    },
    [recommendedRooms]
  )

  const handleGetStarted = () => {
    if (session) {
      router.push('/dashboard')
    } else {
      router.push('/auth/signup')
    }
  }


  return (
    <div className="min-h-screen bg-background" suppressHydrationWarning>
      {/* Header is handled by UnifiedHeader in root layout */}

      {/* Hero Section */}
      <main className="container mx-auto px-4" suppressHydrationWarning>
        <div className="max-w-4xl mx-auto py-12 md:py-20" suppressHydrationWarning>
          {/* Main Headline */}
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-center mb-4 md:mb-6 leading-tight px-2">
            <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">AI-powered room and roommate matching, made simple.</span>
          </h1>

          {/* Subheadline */}
          <p className="text-base md:text-xl text-center text-muted-foreground mb-8 md:mb-12 max-w-2xl mx-auto px-4">
            Browse available rooms in your area. Chat with owners, view photos, and book your next home.
          </p>

          {/* Post Room & Browse Rooms CTA */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
            {session?.user?.role === 'OWNER' ? (
              <Link href="/rooms/new">
                <Button size="lg" className="bg-[#FF6B35] hover:bg-[#E55A2B] text-gray-900 font-semibold px-8 py-6 text-lg w-full sm:w-auto">
                  List Your Room
                  <Plus className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            ) : (
              <Link href="/auth/signup?role=OWNER">
                <Button size="lg" className="bg-[#FF6B35] hover:bg-[#E55A2B] text-gray-900 font-semibold px-8 py-6 text-lg w-full sm:w-auto">
                  List Your Room
                  <Plus className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            )}
            <Link href="/rooms">
              <Button size="lg" variant="outline" className="border-2 border-primary text-primary hover:bg-primary hover:text-primary-foreground font-semibold px-8 py-6 text-lg w-full sm:w-auto">
                Browse Rooms
                <Search className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          </div>

          {/* Find Your Room Section */}
          <div className="max-w-4xl mx-auto mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-center mb-6">
              AI-powered room and roommate matching, made simple.
            </h2>
            
            {/* Large Search Bar */}
            <div className="relative mb-6">
              <Search className="absolute left-6 top-1/2 transform -translate-y-1/2 text-muted-foreground w-6 h-6" />
              <Input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by location, e.g. Brooklyn, Manhattan, Queens"
                className="w-full pl-14 pr-4 py-6 text-lg rounded-lg border-2 focus:border-primary h-16"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchQuery.trim()) {
                    router.push(`/rooms?search=${encodeURIComponent(searchQuery.trim())}`)
                  }
                }}
              />
            </div>
            
            {/* Popular Locations */}
            <div className="flex flex-wrap gap-3 justify-center mb-8">
              {['Manhattan', 'Brooklyn', 'Queens', 'Bronx', 'Staten Island', 'Jersey City', 'Hoboken'].map((location) => (
                <Link 
                  key={location} 
                  href={`/rooms?location=${encodeURIComponent(location)}`}
                  className="px-5 py-2.5 text-sm font-medium border-2 border-primary/30 hover:border-primary hover:bg-primary hover:text-primary-foreground rounded-lg transition-all"
                >
                  {location}
                </Link>
              ))}
              <Link 
                href="/rooms"
                className="px-5 py-2.5 text-sm font-medium border-2 border-primary/30 hover:border-primary hover:bg-primary hover:text-primary-foreground rounded-lg transition-all"
              >
                See More
              </Link>
            </div>
          </div>

          {/* Featured Rooms */}
          {availableRooms.length > 0 && (
            <section className="max-w-7xl mx-auto mb-16" suppressHydrationWarning>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl md:text-3xl font-bold">
                  Featured Rooms
                </h2>
                <Link 
                  href="/rooms"
                  className="text-primary hover:underline flex items-center gap-1 text-sm md:text-base"
                >
                  See all <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {availableRooms.slice(0, 6).map((room: any) => {
                  const images = Array.isArray(room.images) ? room.images : []
                  const mainImage = images[0] || '/logo.jpg'
                  const amenities = Array.isArray(room.amenities) ? room.amenities : []
                  
                  return (
                    <Card key={room.id} className="transition-shadow hover:shadow-lg h-full overflow-hidden">
                      <div className="relative h-48 w-full overflow-hidden">
                        <img
                          src={mainImage}
                          alt={room.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <CardContent className="p-6 flex flex-col h-full">
                        <div className="flex items-start justify-between mb-2">
                          <h3 className="font-semibold text-lg truncate flex-1">
                            {room.title}
                          </h3>
                          <div className="text-xl font-bold text-primary ml-2">
                            {formatCurrency(room.price)}<span className="text-sm font-normal text-muted-foreground">/mo</span>
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                          {room.address}
                        </p>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
                          <span>{room.bedrooms} bed{room.bedrooms !== 1 ? 's' : ''}</span>
                          <span>•</span>
                          <span>{room.bathrooms} bath{room.bathrooms !== 1 ? 's' : ''}</span>
                          {room.squareFeet && (
                            <>
                              <span>•</span>
                              <span>{room.squareFeet} sq ft</span>
                            </>
                          )}
                        </div>
                        {amenities.length > 0 && (
                          <div className="flex flex-wrap gap-2 mb-4">
                            {amenities.slice(0, 3).map((amenity: string, idx: number) => (
                              <Badge key={idx} variant="outline" className="text-xs">
                                {amenity}
                              </Badge>
                            ))}
                          </div>
                        )}
                        <Link href={`/rooms/${room.id}`}>
                          <Button variant="outline" className="w-full mt-auto">
                            View Details
                          </Button>
                        </Link>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </section>
          )}

        </div>

        {/* How It Works */}
        <section className="bg-muted/30 py-20" suppressHydrationWarning>
          <div className="container mx-auto px-4" suppressHydrationWarning>
            <h2 className="text-4xl font-bold text-center mb-12">
              How it works
            </h2>
            <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                  1
                </div>
                <h3 className="text-xl font-semibold mb-2">Search & Browse</h3>
                <p className="text-muted-foreground">
                  Search for available rooms by location, price, and amenities. Browse photos and details of each listing.
                </p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                  2
                </div>
                <h3 className="text-xl font-semibold mb-2">Contact Owner</h3>
                <p className="text-muted-foreground">
                  Send a message to the room owner to ask questions, schedule a viewing, or discuss details.
                </p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                  3
                </div>
                <h3 className="text-xl font-semibold mb-2">Book Your Room</h3>
                <p className="text-muted-foreground">
                  Once you've found the perfect room, book it securely and move in with confidence.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 text-center" suppressHydrationWarning>
          <h2 className="text-4xl font-bold mb-4">Ready to get started?</h2>
          <p className="text-xl text-muted-foreground mb-8">
            Join Roomlet as a renter or room owner
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center" suppressHydrationWarning>
            <Button 
              onClick={(e) => {
                e.preventDefault()
                router.push('/auth/signup?role=RENTER')
              }}
              size="lg" 
              className="px-8 touch-manipulation"
              type="button"
            >
              I'm Looking for a Room
            </Button>
            <Button 
              onClick={(e) => {
                e.preventDefault()
                router.push('/auth/signup?role=OWNER')
              }}
              size="lg" 
              variant="outline" 
              className="px-8 touch-manipulation"
              type="button"
            >
              List Your Room
            </Button>
          </div>
        </section>
      </main>
    </div>
  )
}

