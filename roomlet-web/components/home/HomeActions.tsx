'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'

export function HomeActions() {
  const router = useRouter()

  const handleBecomeRenter = () => {
    window.location.href = '/auth/signup?role=RENTER'
  }

  const handleBecomeOwner = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault()
      e.stopPropagation()
    }
    window.location.href = '/auth/signup?role=OWNER'
  }

  return (
    <div className="flex flex-col sm:flex-row gap-4 justify-center">
      <Button 
        onClick={(e) => {
          e.preventDefault()
          handleBecomeRenter()
        }}
        size="lg" 
        className="px-8 touch-manipulation"
        type="button"
      >
        I&apos;m Looking for a Room
      </Button>
      <Button 
        onClick={handleBecomeOwner}
        size="lg" 
        variant="outline" 
        className="px-8 touch-manipulation"
        type="button"
      >
        List Your Room
      </Button>
    </div>
  )
}





