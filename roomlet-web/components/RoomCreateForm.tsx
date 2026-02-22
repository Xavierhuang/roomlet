'use client'

import React, { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import toast from 'react-hot-toast'
import { ImageUpload } from './ImageUpload'

type FormData = {
  title: string
  description: string
  minPrice: number
  maxPrice: number
  address: string
  city?: string
  state?: string
  zipCode?: string
  bedrooms: number
  bathrooms: number
  squareFeet?: number
  propertyType?: string
  availableFrom?: string
  availableUntil?: string
  leaseDuration?: string
  utilitiesIncluded: boolean
  petFriendly: boolean
  smokingAllowed: boolean
  furnished: boolean
  amenities: string[]
}

const PROPERTY_TYPES = [
  'Apartment',
  'House',
  'Room',
  'Studio',
  'Condo',
  'Townhouse',
  'Other'
]

const LEASE_DURATIONS = [
  '1 month',
  '3 months',
  '6 months',
  '12 months',
  'Flexible'
]

const AMENITIES_OPTIONS = [
  'WiFi',
  'Parking',
  'Laundry',
  'Air Conditioning',
  'Heating',
  'Dishwasher',
  'Gym',
  'Pool',
  'Balcony',
  'Garden',
  'Furnished',
  'Pet Friendly',
  'Smoking Allowed'
]

export const RoomCreateForm: React.FC = () => {
  const router = useRouter()
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    defaultValues: {
      bedrooms: 1,
      bathrooms: 1,
      utilitiesIncluded: false,
      petFriendly: false,
      smokingAllowed: false,
      furnished: false,
      amenities: [],
    },
  })
  
  const [attachmentIds, setAttachmentIds] = useState<string[]>([])
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([])

  const descriptionValue = watch('description') || ''
  const wordCount = descriptionValue.trim().split(/\s+/).filter(word => word.length > 0).length
  const maxWords = 2000

  const toggleAmenity = (amenity: string) => {
    const newAmenities = selectedAmenities.includes(amenity)
      ? selectedAmenities.filter(a => a !== amenity)
      : [...selectedAmenities, amenity]
    setSelectedAmenities(newAmenities)
    setValue('amenities', newAmenities)
  }

  const onSubmit = async (data: FormData) => {
    try {
      if (!data.title || !data.description || !data.minPrice || !data.maxPrice) {
        toast.error('Please fill in all required fields')
        return
      }
      
      if (data.minPrice > data.maxPrice) {
        toast.error('Minimum rent cannot be greater than maximum rent')
        return
      }
      
      const apiData: any = {
        title: data.title.trim(),
        description: data.description.trim(),
        minPrice: data.minPrice,
        maxPrice: data.maxPrice,
        price: data.minPrice, // Use minPrice as the main price for backward compatibility
        bedrooms: data.bedrooms,
        bathrooms: data.bathrooms,
        utilitiesIncluded: data.utilitiesIncluded,
        petFriendly: data.petFriendly,
        smokingAllowed: data.smokingAllowed,
        furnished: data.furnished,
        amenities: selectedAmenities,
      }
      
      if (data.address && data.address.trim()) {
        apiData.address = data.address.trim()
      }
      
      if (data.city && data.city.trim()) {
        apiData.city = data.city.trim()
      }
      
      if (data.state && data.state.trim()) {
        apiData.state = data.state.trim()
      }
      
      if (data.zipCode && data.zipCode.trim()) {
        apiData.zipCode = data.zipCode.trim()
      }
      
      if (data.squareFeet && data.squareFeet > 0) {
        apiData.squareFeet = data.squareFeet
      }
      
      if (data.propertyType && data.propertyType.trim()) {
        apiData.propertyType = data.propertyType.trim()
      }
      
      if (data.leaseDuration && data.leaseDuration.trim()) {
        apiData.leaseDuration = data.leaseDuration.trim()
      }
      
      if (data.availableFrom && data.availableFrom.trim() !== '') {
        const date = new Date(data.availableFrom)
        if (!isNaN(date.getTime())) {
          apiData.availableFrom = date.toISOString()
        }
      }
      
      if (data.availableUntil && data.availableUntil.trim() !== '') {
        const date = new Date(data.availableUntil)
        if (!isNaN(date.getTime())) {
          apiData.availableUntil = date.toISOString()
        }
      }
      
      if (attachmentIds.length > 0) {
        apiData.imageIds = attachmentIds
      }

      const response = await fetch('/api/v1/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(apiData),
      })

      if (!response.ok) {
        const error = await response.json()
        if (error.details && Array.isArray(error.details)) {
          const errorMessages = error.details.map((d: any) => `${d.field}: ${d.message}`).join(', ')
          throw new Error(error.error + ': ' + errorMessages)
        }
        throw new Error(error.error || 'Failed to create room listing')
      }

      const room = await response.json()
      toast.success('Room listing created successfully!')
      router.push(`/rooms/${room.id}`)
    } catch (error: any) {
      toast.error(error.message || 'Failed to create room listing')
    }
  }

  return (
    <Card className="max-w-3xl mx-auto">
      <CardHeader>
        <CardTitle>List Your Room</CardTitle>
        <CardDescription>
          Create a listing for your available room. Renters will be able to view and contact you.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div>
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              {...register('title', { required: 'Title is required' })}
              placeholder="e.g., Cozy 1BR Apartment in Brooklyn"
              className="mt-1"
            />
            {errors.title && (
              <p className="text-sm text-destructive mt-1">{errors.title.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="description">Description *</Label>
            <div className="relative">
              <Textarea
                id="description"
                {...register('description', { required: 'Description is required' })}
                placeholder="Describe the room, neighborhood, nearby amenities, etc..."
                className="mt-1 min-h-[120px] pr-16"
              />
              <div className="absolute bottom-2 right-2 text-xs text-muted-foreground">
                {wordCount} / {maxWords} words
              </div>
            </div>
            {errors.description && (
              <p className="text-sm text-destructive mt-1">{errors.description.message}</p>
            )}
          </div>

          <div>
            <Label>Photos *</Label>
            <ImageUpload
              onImagesUploaded={setAttachmentIds}
              maxImages={10}
            />
            <p className="text-sm text-muted-foreground mt-2">
              Upload photos of your room (up to 10 images, max 5MB each)
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="minPrice">Minimum Rent ($) *</Label>
              <Input
                id="minPrice"
                type="number"
                step="0.01"
                {...register('minPrice', { required: 'Minimum rent is required', valueAsNumber: true, min: 0 })}
                placeholder="0.00"
                className="mt-1"
              />
              {errors.minPrice && (
                <p className="text-sm text-destructive mt-1">{errors.minPrice.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="maxPrice">Maximum Rent ($) *</Label>
              <Input
                id="maxPrice"
                type="number"
                step="0.01"
                {...register('maxPrice', { required: 'Maximum rent is required', valueAsNumber: true, min: 0 })}
                placeholder="0.00"
                className="mt-1"
              />
              {errors.maxPrice && (
                <p className="text-sm text-destructive mt-1">{errors.maxPrice.message}</p>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="propertyType">Property Type</Label>
            <Select
              onValueChange={(value) => setValue('propertyType', value)}
            >
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                {PROPERTY_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="address">Address</Label>
            <Input
              id="address"
              {...register('address')}
              placeholder="Street address (optional)"
              className="mt-1"
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label htmlFor="city">City</Label>
              <Input
                id="city"
                {...register('city')}
                placeholder="City"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="state">State</Label>
              <Input
                id="state"
                {...register('state')}
                placeholder="State"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="zipCode">ZIP Code</Label>
              <Input
                id="zipCode"
                {...register('zipCode')}
                placeholder="ZIP"
                className="mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label htmlFor="bedrooms">Bedrooms *</Label>
              <Input
                id="bedrooms"
                type="number"
                {...register('bedrooms', { required: true, valueAsNumber: true, min: 0 })}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="bathrooms">Bathrooms *</Label>
              <Input
                id="bathrooms"
                type="number"
                step="0.5"
                {...register('bathrooms', { required: true, valueAsNumber: true, min: 0 })}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="squareFeet">Square Feet</Label>
              <Input
                id="squareFeet"
                type="number"
                {...register('squareFeet', { valueAsNumber: true, min: 0 })}
                placeholder="Optional"
                className="mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="availableFrom">Available From</Label>
              <Input
                id="availableFrom"
                type="date"
                {...register('availableFrom')}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="leaseDuration">Lease Duration</Label>
              <Select
                onValueChange={(value) => setValue('leaseDuration', value)}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select duration" />
                </SelectTrigger>
                <SelectContent>
                  {LEASE_DURATIONS.map((duration) => (
                    <SelectItem key={duration} value={duration}>
                      {duration}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-3">
            <Label>Amenities</Label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {AMENITIES_OPTIONS.map((amenity) => (
                <div key={amenity} className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id={`amenity-${amenity}`}
                    checked={selectedAmenities.includes(amenity)}
                    onChange={() => toggleAmenity(amenity)}
                    className="w-4 h-4"
                  />
                  <Label htmlFor={`amenity-${amenity}`} className="cursor-pointer text-sm">
                    {amenity}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="utilitiesIncluded">Utilities Included</Label>
              <Switch
                id="utilitiesIncluded"
                checked={watch('utilitiesIncluded')}
                onCheckedChange={(checked) => setValue('utilitiesIncluded', checked)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="petFriendly">Pet Friendly</Label>
              <Switch
                id="petFriendly"
                checked={watch('petFriendly')}
                onCheckedChange={(checked) => setValue('petFriendly', checked)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="smokingAllowed">Smoking Allowed</Label>
              <Switch
                id="smokingAllowed"
                checked={watch('smokingAllowed')}
                onCheckedChange={(checked) => setValue('smokingAllowed', checked)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="furnished">Furnished</Label>
              <Switch
                id="furnished"
                checked={watch('furnished')}
                onCheckedChange={(checked) => setValue('furnished', checked)}
              />
            </div>
          </div>

          <Button type="submit" className="w-full">
            Create Listing
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

