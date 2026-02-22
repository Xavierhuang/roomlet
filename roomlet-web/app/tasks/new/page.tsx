'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { TaskCreateForm } from '@/components/TaskCreateForm'

export default function NewTaskPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push(`/auth/signin?callbackUrl=${encodeURIComponent('/rooms/new')}`)
    } else if (status === 'authenticated' && session?.user?.role !== 'RENTER') {
      router.push('/dashboard')
    }
  }, [status, session, router])

  if (status === 'loading') {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">Loading...</div>
      </div>
    )
  }

  if (status === 'unauthenticated' || session?.user?.role !== 'RENTER') {
    return null
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <TaskCreateForm />
    </div>
  )
}

