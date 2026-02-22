'use client'

import { useState, useEffect } from 'react'
import useSWR from 'swr'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatCurrency } from '@/lib/utils'
import { format } from 'date-fns'
import { Search, MapPin, Bed, Bath, Square, Filter, Grid, List, Sparkles } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { getStoredLocation } from '@/components/LocationRequestModal'
import { AISearchInput } from '@/components/AISearchInput'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'

const fetcher = async (url: string) => {
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error('Failed to fetch rooms')
  }
  const data = await res.json()
  // Ensure we always return an array
  return Array.isArray(data) ? data : []
}

export default function RoomsPage() {
  const { data: session } = useSession()
  const [filters, setFilters] = useState({
    location: '',
    city: '',
    minPrice: '',
    maxPrice: '',
    bedrooms: 'all',
    search: '',
  })
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [useAI, setUseAI] = useState(true) // Enable AI by default
  const [aiRecommendations, setAiRecommendations] = useState<any[]>([])
  const [showRecommendations, setShowRecommendations] = useState(false)

  // Load stored location on mount
  useEffect(() => {
    const storedLocation = getStoredLocation()
    if (storedLocation && storedLocation.city) {
      setFilters(prev => {
        // Only set if city filter is empty
        if (!prev.city) {
          return { ...prev, city: storedLocation.city }
        }
        return prev
      })
    }
  }, [])

  const queryParams = new URLSearchParams()
  queryParams.set('status', 'AVAILABLE')
  if (filters.city) queryParams.set('city', filters.city)
  if (filters.location) queryParams.set('location', filters.location)
  if (filters.minPrice) queryParams.set('minPrice', filters.minPrice)
  if (filters.maxPrice) queryParams.set('maxPrice', filters.maxPrice)
  if (filters.bedrooms && filters.bedrooms !== 'all') queryParams.set('bedrooms', filters.bedrooms)
  if (filters.search) queryParams.set('search', filters.search)

  const { data: rooms, isLoading, error } = useSWR(
    `/api/v1/rooms?${queryParams.toString()}`,
    fetcher
  )

  // Ensure rooms is always an array
  const roomsArray = Array.isArray(rooms) ? rooms : []

  // Fetch AI recommendations if enabled and user has preferences
  const shouldFetchRecommendations = useAI && session && roomsArray.length > 0
  const { data: recommendationsData } = useSWR(
    shouldFetchRecommendations
      ? `/api/v1/ai/recommendations`
      : null,
    async (url) => {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          preferences: {
            maxPrice: filters.maxPrice ? parseInt(filters.maxPrice) : undefined,
            minPrice: filters.minPrice ? parseInt(filters.minPrice) : undefined,
            location: filters.city || filters.location,
            bedrooms: filters.bedrooms !== 'all' ? parseInt(filters.bedrooms) : undefined,
          },
        }),
      })
      if (!res.ok) return null
      const data = await res.json()
      return data.recommendations || []
    }
  )

  useEffect(() => {
    if (recommendationsData && recommendationsData.length > 0) {
      setAiRecommendations(recommendationsData)
      setShowRecommendations(true)
    }
  }, [recommendationsData])

  // Handle AI search
  const handleAISearch = (enhancedFilters: {
    keywords: string[]
    filters: {
      priceRange?: { min?: number; max?: number }
      location?: string
      city?: string
      bedrooms?: number
      amenities?: string[]
    }
  }) => {
    const newFilters = { ...filters }
    
    // Use keywords for text search in title/description
    if (enhancedFilters.keywords && enhancedFilters.keywords.length > 0) {
      newFilters.search = enhancedFilters.keywords.join(' ')
    }
    
    if (enhancedFilters.filters.priceRange) {
      if (enhancedFilters.filters.priceRange.min) {
        newFilters.minPrice = enhancedFilters.filters.priceRange.min.toString()
      }
      if (enhancedFilters.filters.priceRange.max) {
        newFilters.maxPrice = enhancedFilters.filters.priceRange.max.toString()
      }
    }
    
    if (enhancedFilters.filters.city) {
      newFilters.city = enhancedFilters.filters.city
    }
    
    if (enhancedFilters.filters.location) {
      newFilters.location = enhancedFilters.filters.location
    }
    
    if (enhancedFilters.filters.bedrooms) {
      newFilters.bedrooms = enhancedFilters.filters.bedrooms.toString()
    }
    
    setFilters(newFilters)
  }

  // Determine which rooms to show
  const roomsToShow = showRecommendations && aiRecommendations.length > 0
    ? aiRecommendations.map((rec: any) => rec.room).filter((room: any) => room) // Filter out any null/undefined
    : roomsArray

  // Filter rooms (only if not using AI recommendations)
  // Note: API already handles search, but we do client-side filtering for instant feedback
  const filteredRooms = showRecommendations && aiRecommendations.length > 0
    ? roomsToShow
    : roomsToShow.filter((room: any) => {
        if (!filters.search) return true
        // Split search into words and match ANY word (OR logic)
        const searchTerms = filters.search.toLowerCase().split(' ').filter(term => term.length > 2)
        if (searchTerms.length === 0) return true
        
        const roomText = [
          room.title,
          room.description,
          room.address,
          room.city
        ].filter(Boolean).join(' ').toLowerCase()
        
        // Return true if ANY search term matches
        return searchTerms.some(term => roomText.includes(term))
      })

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl" suppressHydrationWarning>
      {/* Header */}
      <div className="mb-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-4xl font-bold mb-2">Browse Rooms</h1>
            <p className="text-muted-foreground text-lg">
              Find your perfect room in your area
            </p>
          </div>
        </div>

        {/* Search and Filters */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="space-y-4">
              {/* AI Search Toggle */}
              <div className="flex items-center justify-between pb-2 border-b">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <Label htmlFor="ai-toggle" className="text-sm font-medium cursor-pointer">
                    AI-Powered Search & Recommendations
                  </Label>
                </div>
                <Switch
                  id="ai-toggle"
                  checked={useAI}
                  onCheckedChange={setUseAI}
                />
              </div>

              {/* Search Bar */}
              {useAI ? (
                <AISearchInput
                  value={filters.search}
                  onChange={(value) => setFilters({ ...filters, search: value })}
                  onSearch={handleAISearch}
                  placeholder='Try: "affordable room near campus with parking under $1000"'
                />
              ) : (
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-5 h-5" />
                  <Input
                    placeholder="Search by location, address, or description..."
                    value={filters.search}
                    onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                    className="pl-10 h-12 text-base"
                  />
                </div>
              )}

              {/* AI Recommendations Badge */}
              {showRecommendations && aiRecommendations.length > 0 && (
                <div className="flex items-center gap-2 text-sm">
                  <Badge variant="default" className="bg-primary/10 text-primary border-primary/20">
                    <Sparkles className="w-3 h-3 mr-1" />
                    {aiRecommendations.length} AI-matched rooms
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setShowRecommendations(false)
                      setAiRecommendations([])
                    }}
                    className="h-6 text-xs"
                  >
                    Show all rooms
                  </Button>
                </div>
              )}

              {/* Filter Row */}
              <div className="flex flex-wrap gap-3 items-center">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Filter className="w-4 h-4" />
                  <span>Filters:</span>
                </div>
                
                <Input
                  placeholder="City"
                  value={filters.city}
                  onChange={(e) => setFilters({ ...filters, city: e.target.value })}
                  className="w-[150px]"
                />

                <Input
                  placeholder="Min Price"
                  type="number"
                  value={filters.minPrice}
                  onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
                  className="w-[120px]"
                />

                <Input
                  placeholder="Max Price"
                  type="number"
                  value={filters.maxPrice}
                  onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
                  className="w-[120px]"
                />

                <Select
                  value={filters.bedrooms}
                  onValueChange={(value) => setFilters({ ...filters, bedrooms: value })}
                >
                  <SelectTrigger className="w-[150px]">
                    <SelectValue placeholder="Bedrooms" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="1">1 Bedroom</SelectItem>
                    <SelectItem value="2">2 Bedrooms</SelectItem>
                    <SelectItem value="3">3 Bedrooms</SelectItem>
                    <SelectItem value="4">4+ Bedrooms</SelectItem>
                  </SelectContent>
                </Select>

                <div className="ml-auto flex items-center gap-2">
                  <Button
                    variant={viewMode === 'grid' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setViewMode('grid')}
                  >
                    <Grid className="w-4 h-4" />
                  </Button>
                  <Button
                    variant={viewMode === 'list' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setViewMode('list')}
                  >
                    <List className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Results */}
      {error ? (
        <Card>
          <CardContent className="py-16 text-center">
            <div className="max-w-md mx-auto">
              <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
                <Search className="w-8 h-8 text-destructive" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Error loading rooms</h3>
              <p className="text-muted-foreground mb-6">
                {error.message || 'Failed to load rooms. Please try again later.'}
              </p>
              <Button onClick={() => window.location.reload()}>Retry</Button>
            </div>
          </CardContent>
        </Card>
      ) : isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="animate-pulse">
              <div className="h-48 bg-muted"></div>
              <CardContent className="p-4">
                <div className="h-6 bg-muted rounded w-3/4 mb-2"></div>
                <div className="h-4 bg-muted rounded w-1/2"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredRooms.length > 0 ? (
        <div className={viewMode === 'grid' 
          ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6' 
          : 'space-y-4'
        }>
          {filteredRooms.map((room: any, index: number) => {
            // Get match score if this is an AI recommendation
            const recommendation = showRecommendations 
              ? aiRecommendations.find((rec: any) => rec.room.id === room.id)
              : null
            const matchScore = recommendation?.matchScore
            const matchReasons = recommendation?.matchReasons || []
            const images = Array.isArray(room.images) ? room.images : []
            const mainImage = images[0] || '/logo.jpg'
            const amenities = Array.isArray(room.amenities) ? room.amenities : []

            return viewMode === 'list' ? (
              <Card key={room.id} className="hover:shadow-lg transition-all">
                <Link href={`/rooms/${room.id}`}>
                  <CardContent className="p-4">
                    <div className="flex gap-4">
                      <div className="w-32 h-32 rounded-lg overflow-hidden flex-shrink-0">
                        <img src={mainImage} alt={room.title} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-1">
                          <h3 className="font-semibold text-lg">{room.title}</h3>
                          {matchScore !== undefined && (
                            <Badge variant="secondary" className="ml-2">
                              <Sparkles className="w-3 h-3 mr-1" />
                              {matchScore}% match
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{room.address}</p>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-2">
                          <span className="flex items-center gap-1">
                            <Bed className="w-4 h-4" />
                            {room.bedrooms}
                          </span>
                          <span className="flex items-center gap-1">
                            <Bath className="w-4 h-4" />
                            {room.bathrooms}
                          </span>
                          {room.squareFeet && (
                            <span className="flex items-center gap-1">
                              <Square className="w-4 h-4" />
                              {room.squareFeet} sq ft
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="text-xl font-bold text-primary">
                            {formatCurrency(room.price)}<span className="text-sm font-normal text-muted-foreground">/mo</span>
                          </div>
                          {amenities.length > 0 && (
                            <div className="flex gap-2">
                              {amenities.slice(0, 3).map((amenity: string, idx: number) => (
                                <Badge key={idx} variant="outline" className="text-xs">
                                  {amenity}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Link>
              </Card>
            ) : (
              <Card key={room.id} className="hover:shadow-xl transition-all overflow-hidden h-full flex flex-col">
                <Link href={`/rooms/${room.id}`} className="flex flex-col h-full">
                  <div className="relative h-48 w-full overflow-hidden">
                    <img
                      src={mainImage}
                      alt={room.title}
                      className="w-full h-full object-cover"
                    />
                    {matchScore !== undefined && (
                      <div className="absolute top-2 right-2">
                        <Badge variant="default" className="bg-primary/90 text-white">
                          <Sparkles className="w-3 h-3 mr-1" />
                          {matchScore}% match
                        </Badge>
                      </div>
                    )}
                  </div>
                  <CardContent className="p-6 flex flex-col flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-semibold text-xl line-clamp-1">{room.title}</h3>
                    </div>
                    {matchReasons.length > 0 && (
                      <div className="mb-2">
                        <p className="text-xs text-muted-foreground mb-1">Why it matches:</p>
                        <p className="text-xs text-primary line-clamp-2">
                          {matchReasons.slice(0, 2).join(', ')}
                        </p>
                      </div>
                    )}
                    <p className="text-sm text-muted-foreground mb-3 line-clamp-1">
                      <MapPin className="w-3 h-3 inline mr-1" />
                      {room.address}
                    </p>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                      <span className="flex items-center gap-1">
                        <Bed className="w-4 h-4" />
                        {room.bedrooms} bed{room.bedrooms !== 1 ? 's' : ''}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Bath className="w-4 h-4" />
                        {room.bathrooms} bath{room.bathrooms !== 1 ? 's' : ''}
                      </span>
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
                    <div className="mt-auto pt-4 border-t">
                      <div className="text-2xl font-bold text-primary mb-2">
                        {formatCurrency(room.price)}<span className="text-sm font-normal text-muted-foreground">/mo</span>
                      </div>
                      <Button variant="outline" className="w-full">
                        View Details
                      </Button>
                    </div>
                  </CardContent>
                </Link>
              </Card>
            )
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="py-16 text-center">
            <div className="max-w-md mx-auto">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                <Search className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-xl font-semibold mb-2">No rooms found</h3>
              <p className="text-muted-foreground mb-6">
                {filters.search || filters.city || filters.minPrice || filters.maxPrice
                  ? 'Try adjusting your filters to see more results.'
                  : 'No rooms available at the moment.'}
              </p>
              {session?.user?.role === 'OWNER' && (
                <Link href="/rooms/new">
                  <Button>List Your Room</Button>
                </Link>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

