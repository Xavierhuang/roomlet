'use client'

import { useState, useEffect, useRef } from 'react'
import { useSession } from 'next-auth/react'
import useSWR, { useSWRConfig } from 'swr'
import { useRouter, useSearchParams } from 'next/navigation'
import { Save, Upload, MapPin, Edit, Linkedin, Github, Globe, Plus, Trash2, Award, GraduationCap, Languages, Image, Star, CheckCircle, Briefcase } from 'lucide-react'
import { AvatarCropper } from '@/components/AvatarCropper'
import { AvatarDisplay } from '@/components/AvatarDisplay'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import toast from 'react-hot-toast'
import { GoogleMapsLoader } from '@/components/maps/GoogleMapsLoader'
import { AddressAutocomplete } from '@/components/maps/AddressAutocomplete'
import { LocationPicker } from '@/components/maps/LocationPicker'
import { roundCoordinates } from '@/lib/location-utils'
import type { AddressData } from '@/components/maps/AddressAutocomplete'
import { TaskerBadge } from '@/components/TaskerBadge'
import { TaskerBadgeTier } from '@/lib/badge-tier'
import { formatCurrency } from '@/lib/utils'

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export default function ProfileSetupPage() {
  const { data: session } = useSession()
  const router = useRouter()
  const searchParams = useSearchParams()
  const isOnboarding = searchParams?.get('onboarding') === 'true'
  const { mutate: globalMutate } = useSWRConfig()
  const { data: user, error: userError, mutate } = useSWR(
    session ? '/api/v1/users/me' : null,
    fetcher
  )
  const { data: completionStatus } = useSWR(
    session ? '/api/v1/users/profile-completion' : null,
    fetcher
  )

  const isOwner = user?.role === 'OWNER'
  const isRenter = user?.role === 'RENTER'

  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    avatarUrl: '',
    bannerUrl: '',
    avatarCropX: '',
    avatarCropY: '',
    avatarCropScale: '',
    email: '',
    phone: '',
    website: '',
    linkedinUrl: '',
    githubUrl: '',
    gender: '',
    birthdate: '',
    schedulingUrl: '',
    twitterUrl: '',
    instagramUrl: '',
    referralSource: '',
    location: '',
    locationLat: '',
    locationLng: '',
    serviceRadiusMiles: '',
    hourlyRate: '',
    serviceType: 'VIRTUAL',
    yearsOfExperience: '',
    education: '',
    languages: '',
    certifications: '',
    slug: '',
    // Buyer-specific fields
    company: '',
    companySize: '',
    industry: '',
    projectTypes: '',
    budgetRange: '',
    preferredCommunication: '',
    typicalProjectDuration: '',
  })

  const [profileBaseUrl, setProfileBaseUrl] = useState('https://roomlet.com/profile/')
  const socialVisibilityCopy = isOwner
    ? 'Only visible to renters after you confirm an inquiry.'
    : 'Only visible to room owners you connect with.'
  const schedulingCopy = isOwner
    ? 'Share a booking link so renters can schedule viewings.'
    : 'Share a scheduling link so room owners can coordinate with you.'

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setProfileBaseUrl(`${window.location.origin}/profile/`)
    }
  }, [])

  const [skills, setSkills] = useState<{ skill: string; level: string }[]>([])
  const [newSkill, setNewSkill] = useState({ skill: '', level: 'mid' })
  const [workExperience, setWorkExperience] = useState<Array<{
    company: string
    position: string
    startDate: string
    endDate: string
    description: string
    isCurrent: boolean
  }>>([])
  const [newWorkExp, setNewWorkExp] = useState({
    company: '',
    position: '',
    startDate: '',
    endDate: '',
    description: '',
    isCurrent: false,
  })
  const [workerServices, setWorkerServices] = useState<Array<{
    id?: string
    skillName: string
    hourlyRate: string
    description: string
    isActive: boolean
  }>>([])
  const [newService, setNewService] = useState({ skillName: '', hourlyRate: '', description: '' })
  const [isSaving, setIsSaving] = useState(false)
  const [avatarPreview, setAvatarPreview] = useState('')
  const [bannerPreview, setBannerPreview] = useState('')
  const [showLocationPicker, setShowLocationPicker] = useState(false)
  const [showAvatarCropper, setShowAvatarCropper] = useState(false)
  const [avatarCropData, setAvatarCropData] = useState<{ x: number; y: number; scale: number } | null>(null)
  const [pendingAvatarUrl, setPendingAvatarUrl] = useState<string>('')
  const bannerUrlRef = useRef<string>('') // Track locally set banner URL

  useEffect(() => {
    if (user) {
      const userBannerUrl = (user as any).bannerUrl || ''
      // Initialize ref with user's banner URL if not already set
      if (!bannerUrlRef.current && userBannerUrl) {
        bannerUrlRef.current = userBannerUrl
        setBannerPreview(userBannerUrl)
      }
      // Use locally set banner URL if it exists, otherwise use user data
      const currentBannerUrl = bannerUrlRef.current || userBannerUrl
      if (currentBannerUrl && !bannerPreview) {
        setBannerPreview(currentBannerUrl)
      }
      
      setFormData((prev) => ({
        name: user.name || '',
        bio: user.bio || '',
        avatarUrl: user.avatarUrl || '',
        avatarCropX: (user.avatarCropX?.toString() || ''),
        avatarCropY: (user.avatarCropY?.toString() || ''),
        avatarCropScale: (user.avatarCropScale?.toString() || ''),
        email: user.email || '',
        phone: user.phone || '',
        website: user.website || '',
        linkedinUrl: user.linkedinUrl || '',
        githubUrl: user.githubUrl || '',
        gender: (user as any).gender || '',
        birthdate: user.birthdate ? new Date(user.birthdate).toISOString().split('T')[0] : '',
        schedulingUrl: (user as any).schedulingUrl || '',
        twitterUrl: (user as any).twitterUrl || '',
        instagramUrl: (user as any).instagramUrl || '',
        referralSource: (user as any).referralSource || '',
        location: user.location || '',
        locationLat: user.locationLat?.toString() || '',
        locationLng: user.locationLng?.toString() || '',
        serviceRadiusMiles: user.serviceRadiusMiles?.toString() || '',
        hourlyRate: user.hourlyRate?.toString() || '',
        serviceType: user.serviceType || 'VIRTUAL',
        yearsOfExperience: user.yearsOfExperience?.toString() || '',
        education: user.education || '',
        languages: user.languages || '',
        certifications: user.certifications || '',
        bannerUrl: currentBannerUrl, // Preserve locally set bannerUrl
        slug: user.slug || '',
        // Buyer-specific fields
        company: (user as any).company || '',
        companySize: (user as any).companySize || '',
        industry: (user as any).industry || '',
        projectTypes: (user as any).projectTypes || '',
        budgetRange: (user as any).budgetRange || '',
        preferredCommunication: (user as any).preferredCommunication || '',
        typicalProjectDuration: (user as any).typicalProjectDuration || '',
      }))
      setSkills(user.skills?.map((s: any) => ({ skill: s.skill, level: s.level })) || [])
      setWorkExperience((user as any).workExperience?.map((exp: any) => ({
        company: exp.company || '',
        position: exp.position || '',
        startDate: exp.startDate || '',
        endDate: exp.endDate || '',
        description: exp.description || '',
        isCurrent: exp.isCurrent || false,
      })) || [])
      setWorkerServices((user as any).workerServices?.map((s: any) => ({
        id: s.id,
        skillName: s.skillName || '',
        hourlyRate: s.hourlyRate?.toString() || '',
        description: s.description || '',
        isActive: s.isActive !== false,
      })) || [])
      setAvatarPreview(user.avatarUrl || '')
      if (user.avatarCropX !== null || user.avatarCropY !== null || user.avatarCropScale !== null) {
        setAvatarCropData({
          x: user.avatarCropX || 0,
          y: user.avatarCropY || 0,
          scale: user.avatarCropScale || 1,
        })
      }
      // Initialize ref from user data on first load if not already set
      if (!bannerUrlRef.current && userBannerUrl) {
        bannerUrlRef.current = userBannerUrl
      }
      
      // Update bannerPreview - prefer locally set banner, then user data
      if (bannerUrlRef.current) {
        setBannerPreview(bannerUrlRef.current)
      } else if (userBannerUrl) {
        setBannerPreview(userBannerUrl)
      } else {
        // Only clear if we don't have a local preview
        if (!bannerPreview || !bannerPreview.startsWith('blob:')) {
          setBannerPreview('')
        }
      }
    }
  }, [user])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleAddSkill = () => {
    const trimmedSkill = newSkill.skill.trim()
    if (trimmedSkill) {
      // Limit skill to 5-7 words maximum
      const words = trimmedSkill.split(/\s+/)
      if (words.length > 7) {
        toast.error('Skills must be 5-7 words maximum. Please use concise descriptions.')
        return
      }
      if (words.length < 1) {
        return
      }
      const limitedSkill = words.slice(0, 7).join(' ')
      setSkills([...skills, { skill: limitedSkill, level: newSkill.level }])
      setNewSkill({ skill: '', level: 'mid' })
    }
  }

  const handleRemoveSkill = (index: number) => {
    setSkills(skills.filter((_, i) => i !== index))
  }

  const handleAddService = () => {
    if (newService.skillName.trim() && newService.hourlyRate.trim()) {
      setWorkerServices([...workerServices, {
        skillName: newService.skillName.trim(),
        hourlyRate: newService.hourlyRate.trim(),
        description: newService.description.trim(),
        isActive: true,
      }])
      setNewService({ skillName: '', hourlyRate: '', description: '' })
    }
  }

  const handleRemoveService = (index: number) => {
    setWorkerServices(workerServices.filter((_, i) => i !== index))
  }

  const handleAddWorkExperience = () => {
    if (newWorkExp.company.trim() && newWorkExp.position.trim() && newWorkExp.startDate) {
      setWorkExperience([...workExperience, { ...newWorkExp }])
      setNewWorkExp({
        company: '',
        position: '',
        startDate: '',
        endDate: '',
        description: '',
        isCurrent: false,
      })
    }
  }

  const handleRemoveWorkExperience = (index: number) => {
    setWorkExperience(workExperience.filter((_, i) => i !== index))
  }

  const handleUpdateService = (index: number, field: string, value: string) => {
    const updated = [...workerServices]
    updated[index] = { ...updated[index], [field]: value }
    setWorkerServices(updated)
  }

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // Create preview
      const reader = new FileReader()
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string)
      }
      reader.readAsDataURL(file)

      // Upload to server
      try {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('type', 'avatar')

        const uploadResponse = await fetch('/api/v1/upload', {
          method: 'POST',
          body: formData,
          credentials: 'include',
        })

        if (!uploadResponse.ok) {
          const errorData = await uploadResponse.json().catch(() => ({ error: 'Unknown error' }))
          console.error('Upload error response:', errorData)
          console.error('Upload response status:', uploadResponse.status)
          console.error('Upload response headers:', Object.fromEntries(uploadResponse.headers.entries()))
          throw new Error(errorData.error || `Upload failed with status ${uploadResponse.status}`)
        }

        const uploadData = await uploadResponse.json()
        if (!uploadData.url) {
          throw new Error('No URL returned from upload')
        }
        
        // Store the uploaded URL and show cropper
        setPendingAvatarUrl(uploadData.url)
        setAvatarPreview(uploadData.url)
        setShowAvatarCropper(true)
        // Update form data immediately so it's ready to save
        setFormData((prev) => ({ ...prev, avatarUrl: uploadData.url }))
      } catch (error: any) {
        console.error('Error uploading avatar:', error)
        console.error('Error details:', {
          message: error.message,
          stack: error.stack,
          name: error.name,
        })
        const errorMessage = error.message || 'Failed to upload avatar. Please try again.'
        toast.error(errorMessage)
      }
    }
  }

  const handleBannerChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // Create preview
      const reader = new FileReader()
      reader.onloadend = () => {
        setBannerPreview(reader.result as string)
      }
      reader.readAsDataURL(file)

      // Upload to server
      try {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('type', 'banner')

        const uploadResponse = await fetch('/api/v1/upload', {
          method: 'POST',
          body: formData,
          credentials: 'include',
        })

        if (!uploadResponse.ok) {
          const errorData = await uploadResponse.json().catch(() => ({ error: 'Unknown error' }))
          console.error('Upload error response:', errorData)
          throw new Error(errorData.error || `Upload failed with status ${uploadResponse.status}`)
        }

        const uploadData = await uploadResponse.json()
        if (!uploadData.url) {
          throw new Error('No URL returned from upload')
        }
        
        // Store in ref to persist across re-renders
        bannerUrlRef.current = uploadData.url
        setFormData((prev) => ({ ...prev, bannerUrl: uploadData.url }))
        setBannerPreview(uploadData.url)
        toast.success('Banner uploaded successfully')
      } catch (error: any) {
        console.error('Error uploading banner:', error)
        const errorMessage = error.message || 'Failed to upload banner. Please try again.'
        toast.error(errorMessage)
      }
    }
  }

  const handleAddressSelect = (data: AddressData) => {
    const rounded = roundCoordinates(data.lat, data.lng)
    setFormData((prev) => ({
      ...prev,
      locationLat: rounded.lat.toString(),
      locationLng: rounded.lng.toString(),
      location: data.formattedAddress || data.address,
    }))
  }

  const handleLocationChange = (lat: number, lng: number) => {
    const rounded = roundCoordinates(lat, lng)
    setFormData((prev) => ({
      ...prev,
      locationLat: rounded.lat.toString(),
      locationLng: rounded.lng.toString(),
    }))
  }

  const handleAvatarCropSave = (cropData: { x: number; y: number; scale: number }) => {
    setAvatarCropData(cropData)
    setFormData((prev) => ({
      ...prev,
      avatarUrl: pendingAvatarUrl,
      avatarCropX: cropData.x.toString(),
      avatarCropY: cropData.y.toString(),
      avatarCropScale: cropData.scale.toString(),
    }))
    setShowAvatarCropper(false)
    toast.success('Avatar position saved')
    // Note: Avatar will be saved when user clicks "Save Profile" button
  }

  const handleAvatarCropCancel = () => {
    setShowAvatarCropper(false)
    setPendingAvatarUrl('')
    // Reset to previous avatar if available
    if (user?.avatarUrl) {
      setAvatarPreview(user.avatarUrl)
    } else {
      setAvatarPreview('')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)

    try {
      const response = await fetch('/api/v1/users/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name || undefined,
          bio: formData.bio && formData.bio.trim() ? formData.bio.trim() : null,
          avatarUrl: formData.avatarUrl && formData.avatarUrl.trim() ? formData.avatarUrl.trim() : null,
          avatarCropX: formData.avatarCropX ? parseFloat(formData.avatarCropX) : undefined,
          avatarCropY: formData.avatarCropY ? parseFloat(formData.avatarCropY) : undefined,
          avatarCropScale: formData.avatarCropScale ? parseFloat(formData.avatarCropScale) : undefined,
          phone: formData.phone && formData.phone.trim() ? formData.phone.trim() : null,
          website: formData.website && formData.website.trim() ? formData.website.trim() : null,
          linkedinUrl: formData.linkedinUrl && formData.linkedinUrl.trim() ? formData.linkedinUrl.trim() : null,
          githubUrl: formData.githubUrl && formData.githubUrl.trim() ? formData.githubUrl.trim() : null,
          gender: formData.gender && formData.gender.trim() ? formData.gender.trim() : null,
          birthdate: formData.birthdate && formData.birthdate.trim() ? formData.birthdate : null,
          schedulingUrl: formData.schedulingUrl && formData.schedulingUrl.trim() ? formData.schedulingUrl.trim() : null,
          twitterUrl: formData.twitterUrl && formData.twitterUrl.trim() ? formData.twitterUrl.trim() : null,
          instagramUrl: formData.instagramUrl && formData.instagramUrl.trim() ? formData.instagramUrl.trim() : null,
          referralSource: formData.referralSource && formData.referralSource.trim() ? formData.referralSource.trim() : null,
          locationLat: formData.locationLat && formData.locationLat.trim() ? parseFloat(formData.locationLat) : undefined,
          locationLng: formData.locationLng && formData.locationLng.trim() ? parseFloat(formData.locationLng) : undefined,
          serviceRadiusMiles: isOwner && formData.serviceRadiusMiles && formData.serviceRadiusMiles.trim() ? parseInt(formData.serviceRadiusMiles) : undefined,
          hourlyRate: isOwner && formData.hourlyRate && formData.hourlyRate.trim() ? parseFloat(formData.hourlyRate) : undefined,
          serviceType: isOwner ? formData.serviceType : undefined,
          skills: isOwner ? skills : undefined,
          workExperience: isOwner ? workExperience : undefined,
          yearsOfExperience: isOwner && formData.yearsOfExperience && formData.yearsOfExperience.trim() ? parseInt(formData.yearsOfExperience) : undefined,
          education: isOwner && formData.education && formData.education.trim() ? formData.education.trim() : null,
          languages: isOwner && formData.languages && formData.languages.trim() ? formData.languages.trim() : null,
          certifications: isOwner && formData.certifications && formData.certifications.trim() ? formData.certifications.trim() : null,
          bannerUrl: formData.bannerUrl && formData.bannerUrl.trim() ? formData.bannerUrl.trim() : null,
          slug: (isOwner || isRenter) && formData.slug && formData.slug.trim() ? formData.slug.trim() : undefined,
          workerServices: isOwner ? workerServices : undefined,
          // Buyer-specific fields
          company: isRenter && formData.company && formData.company.trim() ? formData.company.trim() : null,
          companySize: isRenter && formData.companySize && formData.companySize.trim() ? formData.companySize.trim() : null,
          industry: isRenter && formData.industry && formData.industry.trim() ? formData.industry.trim() : null,
          projectTypes: isRenter && formData.projectTypes && formData.projectTypes.trim() ? formData.projectTypes.trim() : null,
          budgetRange: isRenter && formData.budgetRange && formData.budgetRange.trim() ? formData.budgetRange.trim() : null,
          preferredCommunication: isRenter && formData.preferredCommunication && formData.preferredCommunication.trim() ? formData.preferredCommunication.trim() : null,
          typicalProjectDuration: isRenter && formData.typicalProjectDuration && formData.typicalProjectDuration.trim() ? formData.typicalProjectDuration.trim() : null,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to update profile' }))
        const errorMessage = errorData.details || errorData.error || 'Failed to update profile'
        console.error('API Error:', errorData)
        toast.error(errorMessage)
        throw new Error(errorMessage)
      }

      const updatedUser = await response.json()
      
      // Show success message
      toast.success('Profile updated successfully!')
      
      // Update form data with saved values to keep them in the form
      const userBannerUrl = updatedUser?.bannerUrl || ''
      setFormData({
        name: updatedUser?.name || '',
        bio: updatedUser?.bio || '',
        avatarUrl: updatedUser?.avatarUrl || '',
        avatarCropX: (updatedUser?.avatarCropX?.toString() || ''),
        avatarCropY: (updatedUser?.avatarCropY?.toString() || ''),
        avatarCropScale: (updatedUser?.avatarCropScale?.toString() || ''),
        email: updatedUser?.email || '',
        phone: updatedUser?.phone || '',
        website: updatedUser?.website || '',
        linkedinUrl: updatedUser?.linkedinUrl || '',
        githubUrl: updatedUser?.githubUrl || '',
        gender: updatedUser?.gender || '',
        birthdate: updatedUser?.birthdate ? new Date(updatedUser.birthdate).toISOString().split('T')[0] : '',
        schedulingUrl: updatedUser?.schedulingUrl || '',
        twitterUrl: updatedUser?.twitterUrl || '',
        instagramUrl: updatedUser?.instagramUrl || '',
        referralSource: updatedUser?.referralSource || '',
        location: updatedUser?.location || '',
        locationLat: updatedUser?.locationLat?.toString() || '',
        locationLng: updatedUser?.locationLng?.toString() || '',
        serviceRadiusMiles: updatedUser?.serviceRadiusMiles?.toString() || '',
        hourlyRate: updatedUser?.hourlyRate?.toString() || '',
        serviceType: updatedUser?.serviceType || 'VIRTUAL',
        yearsOfExperience: updatedUser?.yearsOfExperience?.toString() || '',
        education: updatedUser?.education || '',
        languages: updatedUser?.languages || '',
        certifications: updatedUser?.certifications || '',
        slug: updatedUser?.slug || '',
        bannerUrl: userBannerUrl || '',
        // Buyer-specific fields
        company: updatedUser?.company || '',
        companySize: updatedUser?.companySize || '',
        industry: updatedUser?.industry || '',
        projectTypes: updatedUser?.projectTypes || '',
        budgetRange: updatedUser?.budgetRange || '',
        preferredCommunication: updatedUser?.preferredCommunication || '',
        typicalProjectDuration: updatedUser?.typicalProjectDuration || '',
      })
      
      // Update skills from saved data
      if (updatedUser?.skills) {
        setSkills(updatedUser.skills.map((s: any) => ({ skill: s.skill, level: s.level })))
      }
      
      // Update work experience from saved data
      if (updatedUser?.workExperience) {
        setWorkExperience(updatedUser.workExperience.map((exp: any) => ({
          company: exp.company || '',
          position: exp.position || '',
          startDate: exp.startDate || '',
          endDate: exp.endDate || '',
          description: exp.description || '',
          isCurrent: exp.isCurrent || false,
        })))
      }
      
      // Update workerServices from saved data
      if (updatedUser?.workerServices) {
        setWorkerServices(updatedUser.workerServices.map((s: any) => ({
          id: s.id,
          skillName: s.skillName || '',
          hourlyRate: s.hourlyRate?.toString() || '',
          description: s.description || '',
          isActive: s.isActive !== false,
        })))
      }
      
      // Update avatar preview and crop data if avatar was saved
      if (updatedUser?.avatarUrl) {
        // Add cache-busting parameter to force image refresh
        const avatarUrlWithCache = updatedUser.avatarUrl + (updatedUser.avatarUrl.includes('?') ? '&' : '?') + `t=${Date.now()}`
        setAvatarPreview(avatarUrlWithCache)
        setFormData((prev) => ({ ...prev, avatarUrl: updatedUser.avatarUrl }))
        if (updatedUser.avatarCropX !== null || updatedUser.avatarCropY !== null || updatedUser.avatarCropScale !== null) {
          setAvatarCropData({
            x: updatedUser.avatarCropX || 0,
            y: updatedUser.avatarCropY || 0,
            scale: updatedUser.avatarCropScale || 1,
          })
        }
      }
      
      // Update bannerPreview and ref if bannerUrl was saved
      if (updatedUser?.bannerUrl) {
        bannerUrlRef.current = updatedUser.bannerUrl
        setBannerPreview(updatedUser.bannerUrl)
        setFormData((prev) => ({ ...prev, bannerUrl: updatedUser.bannerUrl }))
      } else if (formData.bannerUrl) {
        // If API doesn't return bannerUrl but we have it in formData, use that
        bannerUrlRef.current = formData.bannerUrl
        setBannerPreview(formData.bannerUrl)
      } else {
        // Clear banner if it was removed
        bannerUrlRef.current = ''
        setBannerPreview('')
        setFormData((prev) => ({ ...prev, bannerUrl: '' }))
      }
      
      // Refresh user data to ensure everything is in sync
      // Update both local and global cache to refresh UI immediately everywhere
      mutate(updatedUser, { revalidate: true })
      globalMutate('/api/v1/users/me', updatedUser, { revalidate: true })
      
      // Check if profile is now complete (for onboarding flow)
      if (isOnboarding) {
        const completionCheck = await fetch('/api/v1/users/profile-completion')
        if (completionCheck.ok) {
          const completion = await completionCheck.json()
          if (completion.isComplete) {
            toast.success('Profile completed! Welcome to Roomlet!')
            setTimeout(() => {
              router.push('/dashboard')
            }, 1500)
            return
          }
        }
      }
      
      toast.success('Profile updated successfully!')
      // Stay on the profile edit page - no redirect
    } catch (error: any) {
      console.error('Profile update error:', error)
      const errorMessage = error.message || 'Failed to update profile'
      toast.error(errorMessage, { duration: 5000 })
      console.error('Full error:', error)
    } finally {
      setIsSaving(false)
    }
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-[#F3F2EF]" suppressHydrationWarning>
        <div className="max-w-[1128px] mx-auto px-4 py-8">
          <div className="bg-white rounded-lg p-12 text-center text-gray-600">
            Please sign in to access this page
          </div>
        </div>
      </div>
    )
  }

  // Allow both owners and renters to edit their profiles
  if ((session.user as any).role !== 'OWNER' && (session.user as any).role !== 'RENTER') {
    return (
      <div className="min-h-screen bg-[#F3F2EF]" suppressHydrationWarning>
        <div className="max-w-[1128px] mx-auto px-4 py-8">
          <div className="bg-white rounded-lg p-12 text-center text-gray-600">
            This page is only available for room owners and renters
          </div>
        </div>
      </div>
    )
  }

  if (userError) {
    return (
      <div className="min-h-screen bg-[#F3F2EF]" suppressHydrationWarning>
        <div className="max-w-[1128px] mx-auto px-4 py-8">
          <div className="bg-white rounded-lg p-12 text-center">
            <p className="text-gray-600 mb-4">Error loading profile data</p>
            <p className="text-sm text-red-500">{userError.message || 'Unknown error'}</p>
          </div>
        </div>
      </div>
    )
  }

  // Show onboarding banner if in onboarding mode
  const showOnboardingBanner = isOnboarding && completionStatus && !completionStatus.isComplete

  return (
    <div className="min-h-screen bg-[#F3F2EF] pb-8" suppressHydrationWarning>
      {showOnboardingBanner && (
        <div className="bg-blue-600 text-white py-4 px-4 md:px-8">
          <div className="max-w-[1128px] mx-auto">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <h2 className="text-lg font-semibold mb-1">Complete Your Profile</h2>
                <p className="text-sm text-blue-100">
                  {completionStatus.completionPercentage}% complete. Please complete your profile to continue using Roomlet.
                  {completionStatus.missingFields.length > 0 && (
                    <span className="ml-2">
                      Missing: {completionStatus.missingFields.join(', ')}
                    </span>
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* LinkedIn-Style Banner Image */}
      <div className="relative w-full h-[200px] md:h-[300px] bg-gradient-to-r from-[#FF6B35] via-[#E55A2B] to-[#FF6B35] z-0">
        {(bannerPreview || formData.bannerUrl) ? (
          <img
            src={bannerPreview || formData.bannerUrl}
            alt="Profile banner"
            className="w-full h-full object-cover"
          />
        ) : null}
        <label
          htmlFor="banner-upload"
          className="absolute top-4 right-4 px-4 py-2 bg-white rounded-lg shadow-lg hover:bg-gray-50 transition-all cursor-pointer flex items-center gap-2 text-sm font-semibold text-gray-900 z-10"
        >
          <Image className="w-4 h-4" />
          {(bannerPreview || formData.bannerUrl) ? 'Change Banner' : 'Upload Banner'}
        </label>
        <input
          id="banner-upload"
          type="file"
          accept="image/*"
          onChange={handleBannerChange}
          className="hidden"
        />
      </div>

      {/* Main Content Container */}
      <div className="max-w-[1128px] mx-auto px-4 -mt-20 relative z-10">
        <form onSubmit={handleSubmit}>
          {/* Profile Card - Overlapping Banner */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-4">
            {/* Profile Header */}
            <div className="px-6 pt-4 pb-6">
              <div className="flex flex-col md:flex-row md:items-start gap-4">
                {/* Avatar */}
                <div className="relative -mt-20 md:-mt-24 group">
                  <div className="w-32 h-32 md:w-40 md:h-40 rounded-full border-4 border-white shadow-lg overflow-hidden">
                    <AvatarDisplay
                      src={avatarPreview || formData.avatarUrl || undefined}
                      alt="Profile"
                      fallback={formData.name?.[0]?.toUpperCase() || 'U'}
                      className="w-full h-full"
                      cropX={formData.avatarCropX ? parseFloat(formData.avatarCropX) : undefined}
                      cropY={formData.avatarCropY ? parseFloat(formData.avatarCropY) : undefined}
                      cropScale={formData.avatarCropScale ? parseFloat(formData.avatarCropScale) : undefined}
                      size={160}
                    />
                  </div>
                  {/* Upload button - always visible */}
                  <label
                    htmlFor="avatar-upload"
                    className="absolute bottom-0 right-0 w-10 h-10 bg-white rounded-full border-2 border-gray-200 flex items-center justify-center cursor-pointer shadow-md hover:bg-gray-50 transition-all z-10"
                  >
                    <Upload className="w-4 h-4 text-gray-700" />
                    <input
                      id="avatar-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarChange}
                      className="hidden"
                    />
                  </label>
                  {/* Crop button - appears on hover when avatar exists */}
                  {avatarPreview || formData.avatarUrl ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (avatarPreview || formData.avatarUrl) {
                          setPendingAvatarUrl(avatarPreview || formData.avatarUrl)
                          setShowAvatarCropper(true)
                        }
                      }}
                      className="absolute top-0 right-0 w-10 h-10 bg-white rounded-full border-2 border-gray-200 flex items-center justify-center cursor-pointer shadow-md hover:bg-gray-50 transition-all opacity-0 group-hover:opacity-100 z-10"
                      title="Crop avatar"
                    >
                      <Image className="w-4 h-4 text-gray-700" />
                    </button>
                  ) : null}
                </div>

                {/* Profile Info */}
                <div className="flex-1 mt-4 md:mt-0">
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Input
                          name="name"
                          value={formData.name}
                          onChange={handleInputChange}
                          required
                          className="text-2xl md:text-3xl font-bold border-0 p-0 focus-visible:ring-0 focus-visible:ring-offset-0 h-auto"
                          placeholder="Your name"
                        />
                        {user?.badgeTier && user.badgeTier !== 'STARTER' && (
                          <TaskerBadge 
                            tier={user.badgeTier as TaskerBadgeTier} 
                            size="md"
                          />
                        )}
                        {user?.verificationStatus === 'VERIFIED' && (
                          <div className="flex items-center gap-1 px-2 py-1 bg-[#FF6B35]/20 rounded text-xs font-semibold text-gray-900">
                            <CheckCircle className="w-3 h-3" />
                            Verified
                          </div>
                        )}
                      </div>

                      {/* Location & Contact */}
                      <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-3">
                        {isOwner && formData.locationLat && formData.locationLng && (
                          <div className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            <span>Available for in-person</span>
                            {formData.serviceRadiusMiles && (
                              <span className="text-gray-500">• {formData.serviceRadiusMiles} mi radius</span>
                            )}
                          </div>
                        )}
                        {isRenter && formData.locationLat && formData.locationLng && (
                          <div className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            <span>{formData.location || 'Location set'}</span>
                          </div>
                        )}
                        {isOwner && formData.hourlyRate && (
                          <div className="flex items-center gap-1">
                            <span className="font-semibold text-gray-900">{formatCurrency(parseFloat(formData.hourlyRate))}/hr</span>
                          </div>
                        )}
                        {isRenter && formData.company && (
                          <div className="flex items-center gap-1">
                            <span className="font-semibold text-gray-900">{formData.company}</span>
                            {formData.industry && (
                              <span className="text-gray-500">• {formData.industry}</span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Stats */}
                      {user && (
                        <div className="flex items-center gap-4 text-sm">
                          <div className="flex items-center gap-1">
                            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                            <span className="font-semibold text-gray-900">{(user.rating || 0).toFixed(1)}</span>
                            <span className="text-gray-600">({(user as any)._count?.reviewsReceived || 0})</span>
                          </div>
                          <span className="text-gray-400">•</span>
                          {isOwner && (
                            <span className="text-gray-600">{(user as any)._count?.roomsPosted || 0} rooms listed</span>
                          )}
                          {isRenter && (
                            <span className="text-gray-600">{(user as any)._count?.inquiries || 0} inquiries made</span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Save Button */}
                    <div className="flex items-center gap-2">
                      <Button
                        type="submit"
                        disabled={isSaving}
                        className="px-4 py-2 bg-[#FF6B35] text-gray-900 rounded-lg hover:bg-[#E55A2B] transition-all font-semibold text-sm"
                      >
                        <Save className="w-4 h-4 mr-2" />
                        {isSaving ? 'Saving...' : 'Save Changes'}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Content Grid - LinkedIn Style */}
          <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-4 pb-8">
            {/* Left Sidebar */}
            <div className="space-y-4">
              {/* About Section */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-lg font-bold text-gray-900 mb-4">About</h2>
                <Textarea
                  name="bio"
                  value={formData.bio}
                  onChange={handleInputChange}
                  rows={6}
                  className="w-full text-sm border-gray-200"
                  placeholder="Tell us about yourself, your experience, and what makes you unique..."
                />
              </div>

              {/* Contact & Links */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-lg font-bold text-gray-900 mb-4">Contact & Links</h2>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="linkedinUrl" className="text-xs text-gray-500 mb-1 block">LinkedIn</Label>
                    <Input
                      id="linkedinUrl"
                      name="linkedinUrl"
                      type="url"
                      value={formData.linkedinUrl}
                      onChange={handleInputChange}
                      className="w-full text-sm h-9"
                      placeholder="https://linkedin.com/in/yourprofile"
                    />
                  </div>
                  <div>
                    <Label htmlFor="githubUrl" className="text-xs text-gray-500 mb-1 block">GitHub</Label>
                    <Input
                      id="githubUrl"
                      name="githubUrl"
                      type="url"
                      value={formData.githubUrl}
                      onChange={handleInputChange}
                      className="w-full text-sm h-9"
                      placeholder="https://github.com/yourusername"
                    />
                  </div>
                  <div>
                    <Label htmlFor="website" className="text-xs text-gray-500 mb-1 block">Website</Label>
                    <Input
                      id="website"
                      name="website"
                      type="url"
                      value={formData.website}
                      onChange={handleInputChange}
                      className="w-full text-sm h-9"
                      placeholder="https://yourwebsite.com"
                    />
                  </div>
                  <div>
                    <Label htmlFor="phone" className="text-xs text-gray-500 mb-1 block">Phone (Private)</Label>
                    <Input
                      id="phone"
                      name="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className="w-full text-sm h-9"
                      placeholder="+1 (555) 123-4567"
                    />
                    <p className="text-xs text-gray-400 mt-1">Not shown on public profile</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="gender" className="text-xs text-gray-500 mb-1 block">Gender</Label>
                      <select
                        id="gender"
                        name="gender"
                        value={formData.gender}
                        onChange={handleInputChange}
                        className="w-full text-sm h-9 border border-input rounded-md bg-background px-3"
                      >
                        <option value="">Prefer not to say</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Non-binary">Non-binary</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <Label htmlFor="birthdate" className="text-xs text-gray-500 mb-1 block">Birthdate</Label>
                      <Input
                        id="birthdate"
                        name="birthdate"
                        type="date"
                        value={formData.birthdate}
                        onChange={handleInputChange}
                        className="w-full text-sm h-9"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="schedulingUrl" className="text-xs text-gray-500 mb-1 block">Scheduling URL (Optional)</Label>
                    <Input
                      id="schedulingUrl"
                      name="schedulingUrl"
                      type="url"
                      value={formData.schedulingUrl}
                      onChange={handleInputChange}
                      className="w-full text-sm h-9"
                      placeholder="https://calendly.com/yourlink"
                    />
                    <p className="text-xs text-gray-400 mt-1">{schedulingCopy}</p>
                  </div>
                  <div>
                    <Label htmlFor="twitterUrl" className="text-xs text-gray-500 mb-1 block">Twitter (Optional)</Label>
                    <Input
                      id="twitterUrl"
                      name="twitterUrl"
                      type="url"
                      value={formData.twitterUrl}
                      onChange={handleInputChange}
                      className="w-full text-sm h-9"
                      placeholder="https://twitter.com/yourhandle"
                    />
                    <p className="text-xs text-gray-400 mt-1">{socialVisibilityCopy}</p>
                  </div>
                  <div>
                    <Label htmlFor="instagramUrl" className="text-xs text-gray-500 mb-1 block">Instagram (Optional)</Label>
                    <Input
                      id="instagramUrl"
                      name="instagramUrl"
                      type="url"
                      value={formData.instagramUrl}
                      onChange={handleInputChange}
                      className="w-full text-sm h-9"
                      placeholder="https://instagram.com/yourprofile"
                    />
                    <p className="text-xs text-gray-400 mt-1">{socialVisibilityCopy}</p>
                  </div>
                  <div>
                    <Label htmlFor="referralSource" className="text-xs text-gray-500 mb-1 block">How did you hear about Roomlet?</Label>
                    <Input
                      id="referralSource"
                      name="referralSource"
                      type="text"
                      value={formData.referralSource}
                      onChange={handleInputChange}
                      className="w-full text-sm h-9"
                      placeholder="Friend, Email, Social, etc."
                    />
                  </div>
                  {(isOwner || isRenter) && (
                    <div>
                      <Label htmlFor="slug" className="text-xs text-gray-500 mb-1 block">Profile URL</Label>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-500">{profileBaseUrl}</span>
                        <Input
                          id="slug"
                          name="slug"
                          value={formData.slug}
                          onChange={handleInputChange}
                          className="flex-1 text-sm h-9"
                          placeholder={isOwner ? 'your-name' : 'your-company'}
                        />
                      </div>
                      <p className="text-xs text-gray-400 mt-1">
                        {isOwner 
                          ? 'Your public profile URL: /profile/your-name'
                          : 'Your public profile URL: /buyers/your-company'}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Languages - Both Owners and Renters */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-lg font-bold text-gray-900 mb-4">Languages</h2>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="languages" className="text-xs text-gray-500 mb-1 block">Languages Spoken</Label>
                    <Input
                      id="languages"
                      name="languages"
                      value={formData.languages}
                      onChange={handleInputChange}
                      className="w-full text-sm h-9"
                      placeholder="e.g., English (Native), Spanish (Fluent)"
                    />
                    <p className="text-xs text-gray-400 mt-1">Helps with communication between roommates</p>
                  </div>
                </div>
              </div>


              {/* Location Map */}
              {formData.locationLat && formData.locationLng && (
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                  <h2 className="text-lg font-bold text-gray-900 mb-4">Location</h2>
                  <GoogleMapsLoader>
                    <LocationPicker
                      lat={parseFloat(formData.locationLat)}
                      lng={parseFloat(formData.locationLng)}
                      onLocationChange={handleLocationChange}
                      height="192px"
                      zoom={12}
                      readOnly={false}
                      showControls={true}
                    />
                  </GoogleMapsLoader>
                </div>
              )}
            </div>

            {/* Main Content */}
            <div className="space-y-4">
              {/* Renter Preferences Section - Renters Only */}
              {isRenter && (
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                  <h2 className="text-lg font-bold text-gray-900 mb-4">Room Preferences</h2>
                  <p className="text-xs text-gray-500 mb-4">Help us find the perfect room for you</p>
                  
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="budgetRange" className="text-xs text-gray-500 mb-1 block">Budget Range (per month)</Label>
                        <select
                          id="budgetRange"
                          name="budgetRange"
                          value={formData.budgetRange}
                          onChange={handleInputChange}
                          className="w-full text-sm h-9 border-gray-200 rounded-md"
                        >
                          <option value="">Select budget</option>
                          <option value="$500-$1,000">$500-$1,000</option>
                          <option value="$1,000-$1,500">$1,000-$1,500</option>
                          <option value="$1,500-$2,000">$1,500-$2,000</option>
                          <option value="$2,000-$2,500">$2,000-$2,500</option>
                          <option value="$2,500+">$2,500+</option>
                        </select>
                      </div>
                      <div>
                        <Label htmlFor="typicalProjectDuration" className="text-xs text-gray-500 mb-1 block">Preferred Lease Length</Label>
                        <select
                          id="typicalProjectDuration"
                          name="typicalProjectDuration"
                          value={formData.typicalProjectDuration}
                          onChange={handleInputChange}
                          className="w-full text-sm h-9 border-gray-200 rounded-md"
                        >
                          <option value="">Select length</option>
                          <option value="Month-to-month">Month-to-month</option>
                          <option value="3-6 months">3-6 months</option>
                          <option value="6-12 months">6-12 months</option>
                          <option value="12+ months">12+ months</option>
                        </select>
                      </div>
                    </div>
                    
                    <div>
                      <Label htmlFor="projectTypes" className="text-xs text-gray-500 mb-1 block">Preferred Neighborhoods/Areas</Label>
                      <Input
                        id="projectTypes"
                        name="projectTypes"
                        value={formData.projectTypes}
                        onChange={handleInputChange}
                        className="w-full text-sm h-9"
                        placeholder="e.g., Downtown, Midtown, Brooklyn Heights"
                      />
                      <p className="text-xs text-gray-400 mt-1">Areas you are interested in (comma-separated)</p>
                    </div>
                    
                    <div>
                      <Label htmlFor="preferredCommunication" className="text-xs text-gray-500 mb-1 block">Preferred Contact Method</Label>
                      <select
                        id="preferredCommunication"
                        name="preferredCommunication"
                        value={formData.preferredCommunication}
                        onChange={handleInputChange}
                        className="w-full text-sm h-9 border-gray-200 rounded-md"
                      >
                        <option value="">Select preference</option>
                        <option value="Email">Email</option>
                        <option value="Phone">Phone</option>
                        <option value="In-App Message">In-App Message</option>
                        <option value="Flexible">Flexible</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Lifestyle Section - Renters Only */}
              {isRenter && (
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                  <h2 className="text-lg font-bold text-gray-900 mb-4">Lifestyle & Roommate Preferences</h2>
                  <p className="text-xs text-gray-500 mb-4">Help potential roommates get to know you</p>
                  
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="industry" className="text-xs text-gray-500 mb-1 block">Occupation</Label>
                        <Input
                          id="industry"
                          name="industry"
                          value={formData.industry}
                          onChange={handleInputChange}
                          className="w-full text-sm h-9"
                          placeholder="e.g., Software Engineer, Student, Teacher"
                        />
                      </div>
                      <div>
                        <Label htmlFor="company" className="text-xs text-gray-500 mb-1 block">Work/School</Label>
                        <Input
                          id="company"
                          name="company"
                          value={formData.company}
                          onChange={handleInputChange}
                          className="w-full text-sm h-9"
                          placeholder="e.g., Google, NYU, Freelance"
                        />
                      </div>
                    </div>
                    
                    <div>
                      <Label className="text-xs text-gray-500 mb-2 block">Your Lifestyle</Label>
                      <p className="text-xs text-gray-400 mb-2">Describe your daily routine, habits, and what you are looking for in a living situation in your bio above.</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Owner Information Section - Owners Only */}
              {isOwner && (
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                  <h2 className="text-lg font-bold text-gray-900 mb-4">Room Owner Information</h2>
                  <p className="text-xs text-gray-500 mb-4">Help renters get to know you as a landlord</p>
                  
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="company" className="text-xs text-gray-500 mb-1 block">Property Type</Label>
                        <select
                          id="company"
                          name="company"
                          value={formData.company}
                          onChange={handleInputChange}
                          className="w-full text-sm h-9 border-gray-200 rounded-md"
                        >
                          <option value="">Select type</option>
                          <option value="Apartment">Apartment</option>
                          <option value="House">House</option>
                          <option value="Condo">Condo</option>
                          <option value="Townhouse">Townhouse</option>
                          <option value="Studio">Studio</option>
                        </select>
                      </div>
                      <div>
                        <Label htmlFor="companySize" className="text-xs text-gray-500 mb-1 block">Number of Units</Label>
                        <select
                          id="companySize"
                          name="companySize"
                          value={formData.companySize}
                          onChange={handleInputChange}
                          className="w-full text-sm h-9 border-gray-200 rounded-md"
                        >
                          <option value="">Select</option>
                          <option value="1">Single unit (I live there)</option>
                          <option value="2-4">2-4 units</option>
                          <option value="5-10">5-10 units</option>
                          <option value="10+">10+ units (Property manager)</option>
                        </select>
                      </div>
                    </div>
                    
                    <div>
                      <Label htmlFor="industry" className="text-xs text-gray-500 mb-1 block">Response Time</Label>
                      <select
                        id="industry"
                        name="industry"
                        value={formData.industry}
                        onChange={handleInputChange}
                        className="w-full text-sm h-9 border-gray-200 rounded-md"
                      >
                        <option value="">Select typical response time</option>
                        <option value="Within an hour">Within an hour</option>
                        <option value="Within a few hours">Within a few hours</option>
                        <option value="Within 24 hours">Within 24 hours</option>
                        <option value="Within 2-3 days">Within 2-3 days</option>
                      </select>
                    </div>
                    
                    <div>
                      <Label htmlFor="preferredCommunication" className="text-xs text-gray-500 mb-1 block">Preferred Contact Method</Label>
                      <select
                        id="preferredCommunication"
                        name="preferredCommunication"
                        value={formData.preferredCommunication}
                        onChange={handleInputChange}
                        className="w-full text-sm h-9 border-gray-200 rounded-md"
                      >
                        <option value="">Select preference</option>
                        <option value="Email">Email</option>
                        <option value="Phone">Phone</option>
                        <option value="In-App Message">In-App Message</option>
                        <option value="Flexible">Flexible</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </form>
      </div>

      {/* Avatar Cropper Dialog */}
      {pendingAvatarUrl && (
        <AvatarCropper
          image={pendingAvatarUrl}
          open={showAvatarCropper}
          onClose={handleAvatarCropCancel}
          onSave={handleAvatarCropSave}
          initialCrop={avatarCropData || (formData.avatarCropX && formData.avatarCropY && formData.avatarCropScale ? {
            x: parseFloat(formData.avatarCropX),
            y: parseFloat(formData.avatarCropY),
            scale: parseFloat(formData.avatarCropScale),
          } : null)}
        />
      )}
    </div>
  )
}
