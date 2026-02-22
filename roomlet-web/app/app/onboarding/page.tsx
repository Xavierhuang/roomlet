'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Slider } from '@/components/ui/slider'
import { 
  ArrowLeft,
  ArrowRight,
  Check,
  Camera,
  Sparkles,
  MapPin,
  DollarSign,
  Calendar,
  Moon,
  Sun,
  Music,
  Dog,
  Cat,
  Cigarette,
  Wine,
  Dumbbell,
  Book,
  Gamepad2,
  Utensils,
  Plane,
  Heart,
  Home,
  Users,
  Clock,
  Volume2,
  VolumeX,
  Brush,
  Leaf
} from 'lucide-react'
import toast from 'react-hot-toast'

// Step indicator component
function StepIndicator({ currentStep, totalSteps }: { currentStep: number; totalSteps: number }) {
  return (
    <div className="flex items-center gap-2 justify-center mb-8">
      {Array.from({ length: totalSteps }).map((_, idx) => (
        <div
          key={idx}
          className={`h-1.5 rounded-full transition-all duration-300 ${
            idx < currentStep
              ? 'w-8 bg-primary'
              : idx === currentStep
              ? 'w-8 bg-primary/50'
              : 'w-2 bg-muted'
          }`}
        />
      ))}
    </div>
  )
}

// Selectable tag component
function SelectableTag({ 
  children, 
  selected, 
  onClick,
  icon: Icon
}: { 
  children: React.ReactNode
  selected: boolean
  onClick: () => void
  icon?: React.ComponentType<{ className?: string }>
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium border transition-all ${
        selected
          ? 'bg-primary/20 text-primary border-primary/50'
          : 'bg-card text-foreground border-border hover:border-primary/30'
      }`}
    >
      {Icon && <Icon className="w-4 h-4" />}
      {children}
      {selected && <Check className="w-4 h-4" />}
    </button>
  )
}

// Option card component for larger selections
function OptionCard({
  title,
  description,
  icon: Icon,
  selected,
  onClick
}: {
  title: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  selected: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
        selected
          ? 'border-primary bg-primary/10'
          : 'border-border/50 bg-card hover:border-primary/30'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
          selected ? 'bg-primary/20' : 'bg-muted'
        }`}>
          <Icon className={`w-5 h-5 ${selected ? 'text-primary' : 'text-muted-foreground'}`} />
        </div>
        <div className="flex-1">
          <p className={`font-medium ${selected ? 'text-primary' : 'text-foreground'}`}>{title}</p>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        {selected && (
          <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
            <Check className="w-4 h-4 text-white" />
          </div>
        )}
      </div>
    </button>
  )
}

const TOTAL_STEPS = 6

export default function OnboardingPage() {
  const { data: session } = useSession()
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  // Form state
  const [formData, setFormData] = useState({
    // Step 1: Basic Info
    name: session?.user?.name || '',
    age: '',
    occupation: '',
    bio: '',
    photo: null as string | null,
    
    // Step 2: Looking For
    lookingFor: '' as 'room' | 'roommate' | 'both' | '',
    
    // Step 3: Budget & Location
    budgetMin: 1000,
    budgetMax: 2000,
    neighborhoods: [] as string[],
    moveInDate: '',
    moveInFlexibility: 'flexible',
    
    // Step 4: Lifestyle
    sleepSchedule: '' as 'early' | 'night' | 'flexible' | '',
    cleanlinessLevel: 3,
    noiseLevel: 3,
    guestsFrequency: '' as 'never' | 'rarely' | 'sometimes' | 'often' | '',
    workFromHome: false,
    
    // Step 5: Interests & Dealbreakers
    interests: [] as string[],
    petsOk: true,
    smokingOk: false,
    drinkingOk: true,
    
    // Step 6: Verification
    verifyPhone: false,
    verifyLinkedIn: false,
  })

  const updateFormData = (updates: Partial<typeof formData>) => {
    setFormData(prev => ({ ...prev, ...updates }))
  }

  const handleNext = () => {
    if (currentStep < TOTAL_STEPS - 1) {
      setCurrentStep(prev => prev + 1)
    }
  }

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1)
    }
  }

  const handleComplete = async () => {
    setIsSubmitting(true)
    try {
      // Save profile to API
      const response = await fetch('/api/v1/matching/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          age: parseInt(formData.age) || null,
          occupation: formData.occupation,
          bio: formData.bio,
          lifestyleVector: {
            sleepSchedule: formData.sleepSchedule,
            cleanlinessLevel: formData.cleanlinessLevel,
            noiseLevel: formData.noiseLevel,
            guestsFrequency: formData.guestsFrequency,
            workFromHome: formData.workFromHome,
          },
          housingNeeds: {
            budgetMin: formData.budgetMin,
            budgetMax: formData.budgetMax,
            neighborhoods: formData.neighborhoods,
            moveInDate: formData.moveInDate,
            moveInFlexibility: formData.moveInFlexibility,
          },
          preferences: {
            lookingFor: formData.lookingFor,
            interests: formData.interests,
            petsOk: formData.petsOk,
            smokingOk: formData.smokingOk,
            drinkingOk: formData.drinkingOk,
          },
          onboardingCompleted: true,
        }),
      })

      if (!response.ok) throw new Error('Failed to save profile')

      toast.success('Profile created successfully!')
      router.push('/app')
    } catch (error) {
      toast.error('Failed to save profile')
    } finally {
      setIsSubmitting(false)
    }
  }

  const neighborhoods = [
    'Manhattan', 'Brooklyn', 'Queens', 'Bronx', 
    'Williamsburg', 'Bushwick', 'LES', 'East Village',
    'Harlem', 'Astoria', 'Long Island City', 'Jersey City'
  ]

  const interests = [
    { id: 'music', label: 'Music', icon: Music },
    { id: 'fitness', label: 'Fitness', icon: Dumbbell },
    { id: 'reading', label: 'Reading', icon: Book },
    { id: 'gaming', label: 'Gaming', icon: Gamepad2 },
    { id: 'cooking', label: 'Cooking', icon: Utensils },
    { id: 'travel', label: 'Travel', icon: Plane },
    { id: 'art', label: 'Art', icon: Brush },
    { id: 'nature', label: 'Nature', icon: Leaf },
  ]

  const renderStep = () => {
    switch (currentStep) {
      case 0:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold mb-2">Let's get started</h1>
              <p className="text-muted-foreground">Tell us a bit about yourself</p>
            </div>
            
            {/* Photo upload */}
            <div className="flex justify-center mb-6">
              <button className="relative w-28 h-28 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                {formData.photo ? (
                  <img src={formData.photo} alt="Profile" className="w-full h-full rounded-full object-cover" />
                ) : (
                  <Camera className="w-8 h-8 text-white" />
                )}
                <div className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                  <Camera className="w-4 h-4 text-white" />
                </div>
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Your name</label>
                <Input
                  value={formData.name}
                  onChange={(e) => updateFormData({ name: e.target.value })}
                  placeholder="Enter your name"
                  className="h-12"
                />
              </div>
              
              <div>
                <label className="text-sm font-medium mb-2 block">Age</label>
                <Input
                  type="number"
                  value={formData.age}
                  onChange={(e) => updateFormData({ age: e.target.value })}
                  placeholder="Your age"
                  className="h-12"
                />
              </div>
              
              <div>
                <label className="text-sm font-medium mb-2 block">Occupation</label>
                <Input
                  value={formData.occupation}
                  onChange={(e) => updateFormData({ occupation: e.target.value })}
                  placeholder="What do you do?"
                  className="h-12"
                />
              </div>
              
              <div>
                <label className="text-sm font-medium mb-2 block">Bio</label>
                <Textarea
                  value={formData.bio}
                  onChange={(e) => updateFormData({ bio: e.target.value })}
                  placeholder="Tell potential roommates about yourself..."
                  className="min-h-[100px]"
                />
              </div>
            </div>
          </div>
        )

      case 1:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold mb-2">What are you looking for?</h1>
              <p className="text-muted-foreground">Help us find the right matches</p>
            </div>
            
            <div className="space-y-3">
              <OptionCard
                title="I need a room"
                description="Looking for a place to rent"
                icon={Home}
                selected={formData.lookingFor === 'room'}
                onClick={() => updateFormData({ lookingFor: 'room' })}
              />
              <OptionCard
                title="I need a roommate"
                description="I have a room and need someone to share"
                icon={Users}
                selected={formData.lookingFor === 'roommate'}
                onClick={() => updateFormData({ lookingFor: 'roommate' })}
              />
              <OptionCard
                title="Both"
                description="Open to either option"
                icon={Heart}
                selected={formData.lookingFor === 'both'}
                onClick={() => updateFormData({ lookingFor: 'both' })}
              />
            </div>
          </div>
        )

      case 2:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold mb-2">Budget & Location</h1>
              <p className="text-muted-foreground">Set your preferences</p>
            </div>
            
            {/* Budget slider */}
            <div>
              <label className="text-sm font-medium mb-4 block">
                Monthly Budget: ${formData.budgetMin.toLocaleString()} - ${formData.budgetMax.toLocaleString()}
              </label>
              <div className="px-2">
                <Slider
                  value={[formData.budgetMin, formData.budgetMax]}
                  onValueChange={([min, max]) => updateFormData({ budgetMin: min, budgetMax: max })}
                  min={500}
                  max={5000}
                  step={100}
                  className="w-full"
                />
              </div>
              <div className="flex justify-between text-xs text-muted-foreground mt-2">
                <span>$500</span>
                <span>$5,000+</span>
              </div>
            </div>
            
            {/* Neighborhoods */}
            <div>
              <label className="text-sm font-medium mb-3 block">Preferred Neighborhoods</label>
              <div className="flex flex-wrap gap-2">
                {neighborhoods.map((hood) => (
                  <SelectableTag
                    key={hood}
                    selected={formData.neighborhoods.includes(hood)}
                    onClick={() => {
                      const updated = formData.neighborhoods.includes(hood)
                        ? formData.neighborhoods.filter(n => n !== hood)
                        : [...formData.neighborhoods, hood]
                      updateFormData({ neighborhoods: updated })
                    }}
                  >
                    {hood}
                  </SelectableTag>
                ))}
              </div>
            </div>
            
            {/* Move-in date */}
            <div>
              <label className="text-sm font-medium mb-2 block">Move-in Date</label>
              <Input
                type="date"
                value={formData.moveInDate}
                onChange={(e) => updateFormData({ moveInDate: e.target.value })}
                className="h-12"
              />
            </div>
            
            <div>
              <label className="text-sm font-medium mb-3 block">Flexibility</label>
              <div className="flex gap-2">
                {['asap', 'flexible', 'specific'].map((opt) => (
                  <SelectableTag
                    key={opt}
                    selected={formData.moveInFlexibility === opt}
                    onClick={() => updateFormData({ moveInFlexibility: opt })}
                  >
                    {opt === 'asap' ? 'ASAP' : opt.charAt(0).toUpperCase() + opt.slice(1)}
                  </SelectableTag>
                ))}
              </div>
            </div>
          </div>
        )

      case 3:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold mb-2">Your Lifestyle</h1>
              <p className="text-muted-foreground">Help us match you with compatible roommates</p>
            </div>
            
            {/* Sleep schedule */}
            <div>
              <label className="text-sm font-medium mb-3 block">Sleep Schedule</label>
              <div className="grid grid-cols-3 gap-2">
                <OptionCard
                  title="Early Bird"
                  description="Up by 7am"
                  icon={Sun}
                  selected={formData.sleepSchedule === 'early'}
                  onClick={() => updateFormData({ sleepSchedule: 'early' })}
                />
                <OptionCard
                  title="Night Owl"
                  description="Late nights"
                  icon={Moon}
                  selected={formData.sleepSchedule === 'night'}
                  onClick={() => updateFormData({ sleepSchedule: 'night' })}
                />
                <OptionCard
                  title="Flexible"
                  description="Varies"
                  icon={Clock}
                  selected={formData.sleepSchedule === 'flexible'}
                  onClick={() => updateFormData({ sleepSchedule: 'flexible' })}
                />
              </div>
            </div>
            
            {/* Cleanliness */}
            <div>
              <label className="text-sm font-medium mb-2 block">
                Cleanliness Level: {formData.cleanlinessLevel}/5
              </label>
              <Slider
                value={[formData.cleanlinessLevel]}
                onValueChange={([val]) => updateFormData({ cleanlinessLevel: val })}
                min={1}
                max={5}
                step={1}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-2">
                <span>Relaxed</span>
                <span>Very Tidy</span>
              </div>
            </div>
            
            {/* Noise level */}
            <div>
              <label className="text-sm font-medium mb-2 block">
                Noise Tolerance: {formData.noiseLevel}/5
              </label>
              <Slider
                value={[formData.noiseLevel]}
                onValueChange={([val]) => updateFormData({ noiseLevel: val })}
                min={1}
                max={5}
                step={1}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-2">
                <span>Quiet</span>
                <span>Lively</span>
              </div>
            </div>
            
            {/* Guests */}
            <div>
              <label className="text-sm font-medium mb-3 block">How often do you have guests?</label>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'never', label: 'Never' },
                  { id: 'rarely', label: 'Rarely' },
                  { id: 'sometimes', label: 'Sometimes' },
                  { id: 'often', label: 'Often' },
                ].map((opt) => (
                  <SelectableTag
                    key={opt.id}
                    selected={formData.guestsFrequency === opt.id}
                    onClick={() => updateFormData({ guestsFrequency: opt.id as any })}
                  >
                    {opt.label}
                  </SelectableTag>
                ))}
              </div>
            </div>
            
            {/* Work from home */}
            <div>
              <label className="text-sm font-medium mb-3 block">Do you work from home?</label>
              <div className="flex gap-2">
                <SelectableTag
                  selected={formData.workFromHome}
                  onClick={() => updateFormData({ workFromHome: true })}
                >
                  Yes
                </SelectableTag>
                <SelectableTag
                  selected={!formData.workFromHome}
                  onClick={() => updateFormData({ workFromHome: false })}
                >
                  No
                </SelectableTag>
              </div>
            </div>
          </div>
        )

      case 4:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold mb-2">Interests & Preferences</h1>
              <p className="text-muted-foreground">What makes you, you?</p>
            </div>
            
            {/* Interests */}
            <div>
              <label className="text-sm font-medium mb-3 block">Your Interests</label>
              <div className="flex flex-wrap gap-2">
                {interests.map((interest) => (
                  <SelectableTag
                    key={interest.id}
                    icon={interest.icon}
                    selected={formData.interests.includes(interest.id)}
                    onClick={() => {
                      const updated = formData.interests.includes(interest.id)
                        ? formData.interests.filter(i => i !== interest.id)
                        : [...formData.interests, interest.id]
                      updateFormData({ interests: updated })
                    }}
                  >
                    {interest.label}
                  </SelectableTag>
                ))}
              </div>
            </div>
            
            {/* Dealbreakers */}
            <div>
              <label className="text-sm font-medium mb-3 block">Dealbreakers</label>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-4 bg-card border border-border/50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <Dog className="w-5 h-5 text-muted-foreground" />
                    <span>Pets OK</span>
                  </div>
                  <button
                    onClick={() => updateFormData({ petsOk: !formData.petsOk })}
                    className={`w-12 h-7 rounded-full transition-colors ${
                      formData.petsOk ? 'bg-primary' : 'bg-muted'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      formData.petsOk ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                  </button>
                </div>
                
                <div className="flex items-center justify-between p-4 bg-card border border-border/50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <Cigarette className="w-5 h-5 text-muted-foreground" />
                    <span>Smoking OK</span>
                  </div>
                  <button
                    onClick={() => updateFormData({ smokingOk: !formData.smokingOk })}
                    className={`w-12 h-7 rounded-full transition-colors ${
                      formData.smokingOk ? 'bg-primary' : 'bg-muted'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      formData.smokingOk ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                  </button>
                </div>
                
                <div className="flex items-center justify-between p-4 bg-card border border-border/50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <Wine className="w-5 h-5 text-muted-foreground" />
                    <span>Drinking OK</span>
                  </div>
                  <button
                    onClick={() => updateFormData({ drinkingOk: !formData.drinkingOk })}
                    className={`w-12 h-7 rounded-full transition-colors ${
                      formData.drinkingOk ? 'bg-primary' : 'bg-muted'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      formData.drinkingOk ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )

      case 5:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-4">
                <Sparkles className="w-10 h-10 text-primary" />
              </div>
              <h1 className="text-2xl font-bold mb-2">You're all set!</h1>
              <p className="text-muted-foreground">
                Your profile is ready. Get verified to boost your visibility.
              </p>
            </div>
            
            {/* Verification options */}
            <div className="space-y-3">
              <button
                onClick={() => updateFormData({ verifyPhone: !formData.verifyPhone })}
                className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
                  formData.verifyPhone
                    ? 'border-primary bg-primary/10'
                    : 'border-border/50 bg-card'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-green-500/20 flex items-center justify-center">
                    <Check className="w-5 h-5 text-green-500" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">Phone Verification</p>
                    <p className="text-sm text-muted-foreground">Verify your phone number</p>
                  </div>
                  {formData.verifyPhone && (
                    <Check className="w-5 h-5 text-primary" />
                  )}
                </div>
              </button>
              
              <button
                onClick={() => updateFormData({ verifyLinkedIn: !formData.verifyLinkedIn })}
                className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
                  formData.verifyLinkedIn
                    ? 'border-primary bg-primary/10'
                    : 'border-border/50 bg-card'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
                    <Check className="w-5 h-5 text-blue-500" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">LinkedIn Verification</p>
                    <p className="text-sm text-muted-foreground">Connect your professional profile</p>
                  </div>
                  {formData.verifyLinkedIn && (
                    <Check className="w-5 h-5 text-primary" />
                  )}
                </div>
              </button>
            </div>
            
            <p className="text-center text-sm text-muted-foreground">
              You can skip this and verify later from your profile
            </p>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-xl border-b border-border/50 safe-area-inset-top">
        <div className="flex items-center justify-between p-4">
          {currentStep > 0 ? (
            <button
              onClick={handleBack}
              className="w-10 h-10 rounded-full bg-muted flex items-center justify-center"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : (
            <div className="w-10" />
          )}
          
          <span className="text-sm text-muted-foreground">
            Step {currentStep + 1} of {TOTAL_STEPS}
          </span>
          
          <button
            onClick={() => router.push('/app')}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            Skip
          </button>
        </div>
      </header>

      {/* Progress indicator */}
      <div className="px-4 pt-4">
        <StepIndicator currentStep={currentStep} totalSteps={TOTAL_STEPS} />
      </div>

      {/* Content */}
      <main className="px-4 pb-32">
        {renderStep()}
      </main>

      {/* Bottom action */}
      <div className="fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-xl border-t border-border/50 p-4 safe-area-inset-bottom">
        <div className="max-w-md mx-auto">
          {currentStep < TOTAL_STEPS - 1 ? (
            <Button
              className="w-full h-12 gradient-pink"
              onClick={handleNext}
            >
              Continue
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          ) : (
            <Button
              className="w-full h-12 gradient-pink"
              onClick={handleComplete}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Creating Profile...' : 'Complete Profile'}
              <Sparkles className="w-5 h-5 ml-2" />
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}








