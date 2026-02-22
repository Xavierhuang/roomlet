'use client'

import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { MapPin, X, Loader2, Search } from 'lucide-react'
import { useUserLocation } from '@/hooks/useUserLocation'
import { AddressAutocomplete, AddressData } from '@/components/maps/AddressAutocomplete'
import toast from 'react-hot-toast'

const LOCATION_STORAGE_KEY = 'roomlet_location_requested'
const LOCATION_DATA_KEY = 'roomlet_user_location'

export function LocationRequestModal() {
  const [isOpen, setIsOpen] = useState(false)
  const [hasRequested, setHasRequested] = useState(false)
  const [permissionChecked, setPermissionChecked] = useState(false)
  const [showManualEntry, setShowManualEntry] = useState(false)
  const { location, address, isLoading, error, detectLocation } = useUserLocation()

  useEffect(() => {
    const checkPermissionAndShowModal = async () => {
      // Check if we've already requested location
      const requested = localStorage.getItem(LOCATION_STORAGE_KEY)
      const locationData = localStorage.getItem(LOCATION_DATA_KEY)
      
      // If we already have location data, don't show modal
      if (locationData) {
        return
      }
      
      // Check browser permission status
      let permissionStatus: PermissionState | null = null
      if (navigator.permissions?.query) {
        try {
          const status = await navigator.permissions.query({ name: 'geolocation' })
          permissionStatus = status.state
          
          // If permission is already granted, just get location directly
          if (status.state === 'granted') {
            setPermissionChecked(true)
            setHasRequested(true)
            // Use setTimeout to ensure detectLocation is available
            setTimeout(() => {
              detectLocation()
            }, 100)
            return
          }
          
          // If permission is denied, show modal with instructions
          if (status.state === 'denied') {
            // Small delay to let page load first
            const timer = setTimeout(() => {
              setIsOpen(true)
            }, 1000)
            return () => clearTimeout(timer)
          }
        } catch (permissionError) {
          // Permissions API not supported, continue with normal flow
          console.warn('Unable to query geolocation permission:', permissionError)
        }
      }
      
      setPermissionChecked(true)
      
      // Show modal if:
      // 1. We haven't requested before, OR
      // 2. Permission status is "prompt" (not yet asked)
      if (!requested || permissionStatus === 'prompt' || permissionStatus === null) {
        // Small delay to let page load first
        const timer = setTimeout(() => {
          setIsOpen(true)
        }, 1000)
        return () => clearTimeout(timer)
      }
    }
    
    checkPermissionAndShowModal()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const saveLocation = (loc: { lat: number; lng: number }, addr?: AddressData | null) => {
    const locationData = {
      lat: loc.lat,
      lng: loc.lng,
      address: addr?.formattedAddress || addr?.address || '',
      city: addr?.city || '',
      state: addr?.state || '',
      country: addr?.country || '',
      timestamp: Date.now(),
    }
    
    localStorage.setItem(LOCATION_DATA_KEY, JSON.stringify(locationData))
    localStorage.setItem(LOCATION_STORAGE_KEY, 'true')
    
    // Close modal after a short delay to show success
    setTimeout(() => {
      setIsOpen(false)
      const displayName = locationData.city || locationData.address || 'your location'
      toast.success(`Location set to ${displayName}`)
    }, 500)
  }

  useEffect(() => {
    // When location is successfully detected, save it
    if (location) {
      saveLocation(location, address)
    }
  }, [location, address])

  const handleAllowLocation = () => {
    setHasRequested(true)
    detectLocation()
  }

  const handleManualLocation = (addressData: AddressData) => {
    saveLocation({ lat: addressData.lat, lng: addressData.lng }, addressData)
  }

  const handleSkip = () => {
    localStorage.setItem(LOCATION_STORAGE_KEY, 'skipped')
    setIsOpen(false)
    toast('You can set your location later in settings')
  }

  const handleClose = () => {
    if (!isLoading) {
      handleSkip()
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md p-6">
        <DialogHeader className="space-y-0 mb-0 pb-4">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
              <MapPin className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1 space-y-1.5">
              <DialogTitle className="text-xl leading-tight mb-0">Find Rooms Near You</DialogTitle>
              <DialogDescription className="text-sm mt-0">
                We'll show you rooms in your area
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 pt-0">
          {!hasRequested && !isLoading && !showManualEntry && (
            <>
              <p className="text-sm text-muted-foreground">
                Set your location to see rooms near you and get personalized recommendations. You can use your current location or search for a different city.
              </p>
              <div className="flex flex-col gap-3">
                <Button
                  onClick={handleAllowLocation}
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  <MapPin className="w-4 h-4 mr-2" />
                  Use Current Location
                </Button>
                <Button
                  onClick={() => setShowManualEntry(true)}
                  variant="outline"
                  className="w-full"
                >
                  <Search className="w-4 h-4 mr-2" />
                  Search for a Location
                </Button>
                <Button
                  onClick={handleSkip}
                  variant="ghost"
                  className="w-full"
                >
                  Skip for Now
                </Button>
              </div>
            </>
          )}

          {showManualEntry && !isLoading && (
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium mb-2">Search for a city or location</p>
                <p className="text-xs text-muted-foreground mb-3">
                  Enter the city or area where you're looking for rooms
                </p>
                <AddressAutocomplete
                  onSelect={handleManualLocation}
                  placeholder="Search for a city (e.g., San Francisco, New York, Los Angeles)"
                  showLocationButton={false}
                />
              </div>
              <Button
                onClick={() => setShowManualEntry(false)}
                variant="ghost"
                className="w-full"
              >
                Back
              </Button>
            </div>
          )}

          {isLoading && (
            <div className="flex flex-col items-center justify-center py-8 space-y-4">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground text-center">
                Detecting your location...
              </p>
            </div>
          )}

          {error && hasRequested && (
            <div className="space-y-4">
              <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                <p className="text-sm text-destructive font-medium mb-1">
                  Location access denied
                </p>
                <p className="text-xs text-muted-foreground">
                  {error}
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <p className="text-xs text-muted-foreground">
                  You can still browse all rooms, but we won't be able to show you nearby listings.
                </p>
                <Button
                  onClick={handleSkip}
                  variant="outline"
                  className="w-full"
                >
                  Continue Without Location
                </Button>
              </div>
            </div>
          )}

          {location && (
            <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
              <p className="text-sm font-medium text-green-900 dark:text-green-100 mb-1">
                Location detected!
              </p>
              <p className="text-xs text-green-700 dark:text-green-300">
                {address 
                  ? (address.formattedAddress || address.address || `${address.city}, ${address.state}`)
                  : `Coordinates: ${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`
                }
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

/**
 * Get stored user location from localStorage
 */
export function getStoredLocation(): {
  lat: number
  lng: number
  address: string
  city: string
  state: string
  country: string
} | null {
  if (typeof window === 'undefined') return null
  
  const stored = localStorage.getItem(LOCATION_DATA_KEY)
  if (!stored) return null

  try {
    return JSON.parse(stored)
  } catch {
    return null
  }
}

/**
 * Clear stored location
 */
export function clearStoredLocation(): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(LOCATION_DATA_KEY)
  localStorage.removeItem(LOCATION_STORAGE_KEY)
}

