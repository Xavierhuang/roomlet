'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import { format } from 'date-fns'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { MessageSquare, User, Mail } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { getPusherClient } from '@/lib/pusher-client'

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export default function MessagesPage() {
  const { data: session } = useSession()
  const router = useRouter()
  const { data: conversationsData, isLoading, mutate, error } = useSWR(
    session ? '/api/v1/messages/conversations' : null,
    fetcher
  )
  const pusherRef = useRef<any>(null)

  // Set up Pusher for real-time message updates
  useEffect(() => {
    if (!session?.user?.id) return

    const pusher = getPusherClient()
    if (!pusher) return

    pusherRef.current = pusher
    const channel = pusher.subscribe(`private-user-${session.user.id}`)

    channel.bind('message', () => {
      mutate() // Refresh conversations when new message arrives
    })

    return () => {
      channel.unbind_all()
      channel.unsubscribe()
    }
  }, [session?.user?.id, mutate])

  const conversations = conversationsData?.conversations || []
  const sortedConversations = conversations.sort(
    (a: any, b: any) => 
      new Date(b.lastMessage.createdAt).getTime() - new Date(a.lastMessage.createdAt).getTime()
  )

  const totalUnread = conversations.reduce((sum: number, conv: any) => sum + (conv.unreadCount || 0), 0)

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">Messages</h1>
          <p className="text-muted-foreground mt-1">Your conversations and messages</p>
        </div>
        <Card>
          <CardContent className="py-12">
            <div className="text-center">Loading messages...</div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">Messages</h1>
          <p className="text-muted-foreground mt-1">Your conversations and messages</p>
        </div>
        <Card>
          <CardContent className="py-8">
            <div className="text-center">
              <p className="text-destructive">Failed to load messages</p>
              <Button onClick={() => mutate()} className="mt-4">
                Retry
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (conversations.length === 0) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">Messages</h1>
          <p className="text-muted-foreground mt-1">Your conversations and messages</p>
        </div>
        <Card>
          <CardContent className="py-12">
            <div className="text-center">
              <Mail className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-semibold mb-2">No messages yet</h3>
              <p className="text-muted-foreground">
                You'll see your conversations here when you start messaging with other users about tasks.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Messages</h1>
          <p className="text-muted-foreground mt-1">
            {totalUnread > 0 
              ? `${totalUnread} unread ${totalUnread === 1 ? 'message' : 'messages'}`
              : 'Your conversations and messages'}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {sortedConversations.map((conversation: any) => {
          const otherUser = conversation.otherUser
          const lastMessage = conversation.lastMessage
          const isUnread = conversation.unreadCount > 0
          const isFromMe = lastMessage.senderId === session?.user?.id

          return (
            <Card
              key={conversation.taskId}
              className={`transition-colors hover:bg-muted/50 cursor-pointer ${
                isUnread ? 'border-primary/50 bg-primary/5' : ''
              }`}
              onClick={() => router.push(`/tasks/${conversation.taskId}`)}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  {/* Avatar */}
                  <div className="flex-shrink-0">
                    {otherUser?.avatarUrl ? (
                      <img
                        src={otherUser.avatarUrl}
                        alt={otherUser.name || 'User'}
                        className="h-12 w-12 rounded-full"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center">
                        <User className="h-6 w-6 text-muted-foreground" />
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <h3 className={`font-semibold truncate ${isUnread ? 'text-primary' : ''}`}>
                          {otherUser?.name || 'Unknown User'}
                        </h3>
                        {isUnread && (
                          <Badge className="bg-primary text-primary-foreground text-xs">
                            {conversation.unreadCount}
                          </Badge>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground flex-shrink-0">
                        {format(new Date(lastMessage.createdAt), 'MMM d, h:mm a')}
                      </span>
                    </div>

                    {/* Task Title */}
                    {conversation.task && (
                      <p className="text-sm text-muted-foreground mb-2 truncate">
                        Task: {conversation.task.title}
                      </p>
                    )}

                    {/* Last Message Preview */}
                    <div className="flex items-start gap-2">
                      {isUnread && (
                        <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0 mt-1.5" />
                      )}
                      <p className={`text-sm truncate ${isUnread ? 'font-medium' : 'text-muted-foreground'}`}>
                        {isFromMe ? 'You: ' : ''}
                        {lastMessage.content.length > 100
                          ? lastMessage.content.substring(0, 100) + '...'
                          : lastMessage.content}
                      </p>
                    </div>
                  </div>

                  {/* Action Button */}
                  <div className="flex-shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        router.push(`/tasks/${conversation.taskId}`)
                      }}
                    >
                      <MessageSquare className="w-4 h-4 mr-2" />
                      Open
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

