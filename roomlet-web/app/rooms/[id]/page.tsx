'use client'

import { useParams, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import useSWR from 'swr'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/lib/utils'
import { format } from 'date-fns'
import { MapPin, Bed, Bath, Square, Calendar, CheckCircle } from 'lucide-react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { Chat } from '@/components/Chat'

const fetcher = async (url: string) => {
  const res = await fetch(url)
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Failed to fetch room' }))
    throw new Error(error.error || `HTTP ${res.status}`)
  }
  return res.json()
}

export default function RoomPage() {
  const params = useParams()
  const router = useRouter()
  const id = params?.id as string
  const { data: session, status, update } = useSession()
  const isAuthenticated = status === 'authenticated' && session
  
  // Force refresh when session becomes authenticated (after sign-in redirect)
  useEffect(() => {
    if (status === 'authenticated') {
      // Refresh the page data when user becomes authenticated
      router.refresh()
    }
  }, [status, router])
  
  const { data, error, isLoading } = useSWR(
    id ? `/api/v1/rooms/${id}` : null,
    fetcher
  )

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">Loading...</div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <div className="text-destructive text-lg font-semibold mb-2">
            {error ? 'Error loading room' : 'Room not found'}
          </div>
        </div>
      </div>
    )
  }

  const room = data
  const images = Array.isArray(room.images) ? room.images : []
  const amenities = Array.isArray(room.amenities) ? room.amenities : []

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl" suppressHydrationWarning>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Images */}
          {images.length > 0 ? (
            <div className="space-y-2">
              <div className="relative h-96 w-full rounded-lg overflow-hidden">
                <img
                  src={images[0]}
                  alt={room.title}
                  className="w-full h-full object-cover"
                />
              </div>
              {images.length > 1 && (
                <div className="grid grid-cols-4 gap-2">
                  {images.slice(1, 5).map((img: string, idx: number) => (
                    <div key={idx} className="relative h-24 rounded overflow-hidden">
                      <img
                        src={img}
                        alt={`${room.title} ${idx + 2}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="relative h-96 w-full rounded-lg overflow-hidden bg-muted flex items-center justify-center">
              <span className="text-muted-foreground">No images available</span>
            </div>
          )}

          {/* Details */}
          <Card>
            <CardContent className="p-6">
              <h1 className="text-3xl font-bold mb-4">{room.title}</h1>
              <div className="flex items-center gap-2 text-muted-foreground mb-6">
                <MapPin className="w-4 h-4" />
                <span>{room.address}</span>
                {room.city && <span>, {room.city}</span>}
                {room.state && <span>, {room.state}</span>}
                {room.zipCode && <span> {room.zipCode}</span>}
              </div>

              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="flex items-center gap-2">
                  <Bed className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <div className="text-sm text-muted-foreground">Bedrooms</div>
                    <div className="font-semibold">{room.bedrooms}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Bath className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <div className="text-sm text-muted-foreground">Bathrooms</div>
                    <div className="font-semibold">{room.bathrooms}</div>
                  </div>
                </div>
                {room.squareFeet && (
                  <div className="flex items-center gap-2">
                    <Square className="w-5 h-5 text-muted-foreground" />
                    <div>
                      <div className="text-sm text-muted-foreground">Square Feet</div>
                      <div className="font-semibold">{room.squareFeet}</div>
                    </div>
                  </div>
                )}
              </div>

              <div className="mb-6">
                <h2 className="text-xl font-semibold mb-3">Description</h2>
                <p className="text-muted-foreground whitespace-pre-wrap">{room.description}</p>
              </div>

              {amenities.length > 0 && (
                <div className="mb-6">
                  <h2 className="text-xl font-semibold mb-3">Amenities</h2>
                  <div className="flex flex-wrap gap-2">
                    {amenities.map((amenity: string, idx: number) => (
                      <Badge key={idx} variant="outline">
                        {amenity}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                {room.utilitiesIncluded && (
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span>Utilities Included</span>
                  </div>
                )}
                {room.petFriendly && (
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span>Pet Friendly</span>
                  </div>
                )}
                {room.smokingAllowed && (
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span>Smoking Allowed</span>
                  </div>
                )}
                {room.furnished && (
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span>Furnished</span>
                  </div>
                )}
              </div>

              {room.availableFrom && (
                <div className="mt-6 flex items-center gap-2 text-muted-foreground">
                  <Calendar className="w-4 h-4" />
                  <span>Available from {format(new Date(room.availableFrom), 'MMM d, yyyy')}</span>
                </div>
              )}

              {room.leaseDuration && (
                <div className="mt-2 text-muted-foreground">
                  Lease Duration: {room.leaseDuration}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Owner Info */}
          {room.owner && (
            <Card>
              <CardContent className="p-6">
                <h2 className="text-xl font-semibold mb-4">About the Owner</h2>
                <div className="flex items-center gap-4">
                  {room.owner.avatarUrl ? (
                    <img
                      src={room.owner.avatarUrl}
                      alt={room.owner.name || 'Owner'}
                      className="w-16 h-16 rounded-full"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                      <span className="text-xl font-semibold">
                        {room.owner.name?.charAt(0).toUpperCase() || 'O'}
                      </span>
                    </div>
                  )}
                  <div>
                    <h3 className="font-semibold">{room.owner.name || 'Owner'}</h3>
                    {room.owner.rating && (
                      <div className="text-sm text-muted-foreground">
                        ⭐ {room.owner.rating.toFixed(1)} ({room.owner.ratingCount || 0} reviews)
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Chat Section */}
          {isAuthenticated && session?.user?.id !== room.ownerId && (
            <Card id="contact">
              <CardContent className="p-6">
                <h2 className="text-xl font-semibold mb-4">Contact Owner</h2>
                <Chat roomId={room.id} otherUser={room.owner ? {
                  id: room.owner.id,
                  name: room.owner.name,
                  avatarUrl: room.owner.avatarUrl,
                } : undefined} />
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-1">
          <Card className="sticky top-4">
            <CardContent className="p-6">
              <div className="text-4xl font-bold text-primary mb-2">
                {formatCurrency(room.price)}
                <span className="text-lg font-normal text-muted-foreground">/mo</span>
              </div>
              
              {status === 'loading' ? (
                <div className="space-y-2 mt-4">
                  <Button className="w-full" disabled>
                    Loading...
                  </Button>
                </div>
              ) : isAuthenticated ? (
                session?.user?.id === room.ownerId ? (
                  <div className="space-y-2 mt-4">
                    <p className="text-sm text-muted-foreground">This is your listing</p>
                    <Link href={`/rooms/${room.id}/edit`}>
                      <Button variant="outline" className="w-full">
                        Edit Listing
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-2 mt-4">
                    <Link href={`/rooms/${room.id}#contact`}>
                      <Button className="w-full bg-[#FF6B35] hover:bg-[#E55A2B] text-gray-900">
                        Contact Owner
                      </Button>
                    </Link>
                    <p className="text-xs text-muted-foreground text-center">
                      Message the owner to ask questions or schedule a viewing
                    </p>
                  </div>
                )
              ) : (
                <div className="space-y-2 mt-4">
                  <Link href={`/auth/signin?callbackUrl=/rooms/${room.id}`}>
                    <Button className="w-full">
                      Sign In to Contact Owner
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

