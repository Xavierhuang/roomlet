'use client'

import { RoomCreateForm } from '@/components/RoomCreateForm'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export default function NewRoomPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === 'loading') return
    
    if (!session) {
      router.push('/auth/signin?callbackUrl=/rooms/new')
      return
    }

    // If user is not an OWNER, show a message and offer to switch role
    if (session.user?.role !== 'OWNER') {
      // Don't redirect immediately - let the component show a message
      return
    }
  }, [session, status, router])

  if (status === 'loading') {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">Loading...</div>
      </div>
    )
  }

  if (!session) {
    return null
  }

  // If user is not an OWNER, show a message to switch role
  if (session.user?.role !== 'OWNER') {
    return (
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>List Your Room</CardTitle>
            <CardDescription>
              You need to be a Room Owner to list rooms.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Your current account is set up as a <strong>Renter</strong>. To list rooms, you need to create a <strong>Room Owner</strong> account.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button 
                onClick={() => router.push('/auth/signup?role=OWNER')}
                className="w-full sm:w-auto"
              >
                Create Owner Account
              </Button>
              <Button 
                variant="outline"
                onClick={() => router.push('/dashboard')}
                className="w-full sm:w-auto"
              >
                Go to Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <RoomCreateForm />
    </div>
  )
}

