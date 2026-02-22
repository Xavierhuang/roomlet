'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export default function CreateSampleRoomsPage() {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  const createSampleRooms = async () => {
    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const response = await fetch('/api/v1/admin/create-sample-rooms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create sample rooms')
      }

      setResult(data)
    } catch (err: any) {
      setError(err.message || 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto p-8 max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>Create Sample Rooms</CardTitle>
          <CardDescription>
            Generate 10 sample room listings for testing purposes. You must be signed in as an ADMIN or OWNER.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            onClick={createSampleRooms}
            disabled={loading}
            className="w-full"
          >
            {loading ? 'Creating rooms...' : 'Create 10 Sample Rooms'}
          </Button>

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-md">
              <p className="text-red-800 font-medium">Error</p>
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          )}

          {result && (
            <div className="space-y-4">
              <div className="p-4 bg-green-50 border border-green-200 rounded-md">
                <p className="text-green-800 font-medium">Success!</p>
                <p className="text-green-600 text-sm">
                  Created {result.count} sample rooms
                </p>
              </div>

              {result.rooms && (
                <div>
                  <h3 className="font-semibold mb-2">Created Rooms:</h3>
                  <ul className="space-y-1 text-sm">
                    {result.rooms.map((room: any) => (
                      <li key={room.id} className="flex justify-between">
                        <span>{room.title}</span>
                        <span className="text-gray-600">
                          ${room.price}/mo - {room.city} ({room.status})
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pt-4 border-t">
                <a
                  href="/rooms"
                  className="text-blue-600 hover:underline"
                >
                  View all rooms →
                </a>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

