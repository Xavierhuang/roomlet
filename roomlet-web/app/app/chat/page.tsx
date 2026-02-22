'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import { format, formatDistanceToNow } from 'date-fns'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { MessageCircle, User, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { useState, useEffect, useRef } from 'react'
import { getPusherClient } from '@/lib/pusher-client'
import Link from 'next/link'

const fetcher = (url: string) => fetch(url).then((res) => res.json()).catch(() => ({ conversations: [] }))

// Sample conversations for demo
const sampleConversations = [
  {
    id: '1',
    otherUser: {
      id: 'u1',
      name: 'Maya',
      avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100',
    },
    lastMessage: {
      content: 'That place looks sick!! When can we tour?',
      createdAt: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
      senderId: 'u1',
    },
    unreadCount: 2,
    online: true,
  },
  {
    id: '2',
    otherUser: {
      id: 'u2',
      name: 'Jordan',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100',
    },
    lastMessage: {
      content: 'Down to split the williamsburg spot?',
      createdAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
      senderId: 'u2',
    },
    unreadCount: 0,
    online: true,
  },
  {
    id: '3',
    otherUser: {
      id: 'u3',
      name: 'Aria',
      avatarUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100',
    },
    lastMessage: {
      content: 'omg yes the rooftop is everything',
      createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
      senderId: 'u3',
    },
    unreadCount: 0,
    online: false,
  },
]

function formatTimeAgo(date: string) {
  const d = new Date(date)
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  
  if (diffMins < 1) return 'now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  return format(d, 'MMM d')
}

function ConversationItem({ conversation, onClick }: { conversation: typeof sampleConversations[0]; onClick: () => void }) {
  const { otherUser, lastMessage, unreadCount, online } = conversation
  const hasUnread = unreadCount > 0
  
  return (
    <Card 
      className={`overflow-hidden border-border/50 bg-card hover:bg-muted/30 transition-all cursor-pointer ${
        hasUnread ? 'border-primary/30' : ''
      }`}
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          {/* Avatar with online indicator */}
          <div className="relative flex-shrink-0">
            {otherUser.avatarUrl ? (
              <img
                src={otherUser.avatarUrl}
                alt={otherUser.name || 'User'}
                className="h-14 w-14 rounded-full object-cover"
              />
            ) : (
              <div className="h-14 w-14 rounded-full bg-muted flex items-center justify-center">
                <User className="h-7 w-7 text-muted-foreground" />
              </div>
            )}
            {online && (
              <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 rounded-full border-2 border-card" />
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <h3 className={`font-semibold truncate ${hasUnread ? 'text-foreground' : 'text-foreground'}`}>
                {otherUser.name || 'Unknown User'}
              </h3>
              <span className="text-xs text-muted-foreground flex-shrink-0 ml-2">
                {formatTimeAgo(lastMessage.createdAt)}
              </span>
            </div>

            {/* Last Message Preview */}
            <div className="flex items-center gap-2">
              <p className={`text-sm truncate flex-1 ${hasUnread ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                {lastMessage.content}
              </p>
              {hasUnread && (
                <Badge className="bg-primary text-primary-foreground text-xs px-2 min-w-[20px] h-5 flex items-center justify-center rounded-full flex-shrink-0">
                  {unreadCount}
                </Badge>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default function ChatPage() {
  const { data: session } = useSession()
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState('')
  const pusherRef = useRef<any>(null)
  
  // Fetch real conversations from API
  const { data: conversationsData, isLoading, mutate } = useSWR(
    session ? '/api/v1/messages/conversations' : null,
    fetcher
  )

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

  // Use sample data if no real conversations
  const apiConversations = conversationsData?.conversations || []
  const conversations = apiConversations.length > 0 ? apiConversations : sampleConversations

  // Filter conversations by search
  const filteredConversations = conversations.filter((conv: any) => 
    conv.otherUser?.name?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const totalUnread = conversations.reduce((sum: number, conv: any) => sum + (conv.unreadCount || 0), 0)

  const handleConversationClick = (conversation: any) => {
    if (conversation.roomId) {
      router.push(`/rooms/${conversation.roomId}`)
    } else {
      // For demo, just show a toast or navigate to a detail view
      console.log('Open conversation:', conversation.id)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-xl border-b border-border/50 safe-area-inset-top">
        <div className="px-4 py-4">
          <div className="flex items-center gap-2 mb-1">
            <MessageCircle className="w-6 h-6 text-primary" />
            <h1 className="text-xl font-bold text-foreground">Messages</h1>
          </div>
          <p className="text-muted-foreground text-sm">Chat with your matches</p>
        </div>
      </header>

      {/* Search */}
      <div className="px-4 py-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-muted/50 border-border/50 rounded-xl"
          />
        </div>
      </div>

      {/* Conversations list */}
      <main className="px-4 pb-24">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="overflow-hidden animate-pulse border-border/50">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-full bg-muted" />
                    <div className="flex-1">
                      <div className="h-4 bg-muted rounded w-24 mb-2" />
                      <div className="h-3 bg-muted rounded w-48" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredConversations.length === 0 ? (
          <Card className="border-border/50 bg-card">
            <CardContent className="py-12">
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                  <MessageCircle className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold mb-2">No messages yet</h3>
                <p className="text-muted-foreground text-sm mb-4">
                  Start matching with roommates to begin chatting
                </p>
                <Link href="/app/match">
                  <Button className="gradient-pink">
                    Find Roommates
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredConversations.map((conversation: any) => (
              <ConversationItem
                key={conversation.id || conversation.roomId}
                conversation={conversation}
                onClick={() => handleConversationClick(conversation)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}








