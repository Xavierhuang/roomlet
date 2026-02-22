'use client'

import { useSession } from 'next-auth/react'
import { useRouter, useParams, useSearchParams } from 'next/navigation'
import { useState, useEffect, useRef } from 'react'
import useSWR from 'swr'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { format, isToday, isYesterday } from 'date-fns'
import { 
  ArrowLeft,
  Send,
  Phone,
  Video,
  MoreVertical,
  Image,
  Paperclip,
  Smile,
  Check,
  CheckCheck,
  Circle,
  MapPin,
  Calendar,
  Home
} from 'lucide-react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { getPusherClient } from '@/lib/pusher-client'
import { formatCurrency } from '@/lib/utils'

const fetcher = (url: string) => fetch(url).then((res) => res.json()).catch(() => null)

// Format message time
function formatMessageTime(date: Date) {
  if (isToday(date)) {
    return format(date, 'h:mm a')
  } else if (isYesterday(date)) {
    return `Yesterday ${format(date, 'h:mm a')}`
  } else {
    return format(date, 'MMM d, h:mm a')
  }
}

// Message bubble component
function MessageBubble({ 
  message, 
  isOwn, 
  showAvatar,
  otherUser 
}: { 
  message: any
  isOwn: boolean
  showAvatar: boolean
  otherUser: any
}) {
  return (
    <div className={`flex gap-2 ${isOwn ? 'justify-end' : 'justify-start'} mb-1`}>
      {/* Avatar for received messages */}
      {!isOwn && (
        <div className="flex-shrink-0 w-8">
          {showAvatar ? (
            <Avatar className="h-8 w-8">
              <AvatarImage src={otherUser?.avatarUrl} alt={otherUser?.name} />
              <AvatarFallback className="text-xs bg-gradient-to-br from-purple-500 to-pink-500 text-white">
                {otherUser?.name?.charAt(0) || 'U'}
              </AvatarFallback>
            </Avatar>
          ) : (
            <div className="w-8" />
          )}
        </div>
      )}

      {/* Message content */}
      <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} max-w-[75%]`}>
        <div
          className={`relative px-4 py-2.5 rounded-2xl shadow-sm ${
            isOwn
              ? 'bg-primary text-primary-foreground rounded-tr-sm'
              : 'bg-card border border-border/50 text-foreground rounded-tl-sm'
          }`}
        >
          <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">
            {message.content}
          </p>
        </div>
        
        {/* Time and read status */}
        <div className={`flex items-center gap-1 mt-1 px-1 ${isOwn ? 'justify-end' : 'justify-start'}`}>
          <span className="text-[10px] text-muted-foreground">
            {formatMessageTime(new Date(message.createdAt))}
          </span>
          {isOwn && (
            message.readAt ? (
              <CheckCheck className="w-3 h-3 text-primary" />
            ) : (
              <Check className="w-3 h-3 text-muted-foreground" />
            )
          )}
        </div>
      </div>

      {/* Spacer for sent messages */}
      {isOwn && <div className="flex-shrink-0 w-8" />}
    </div>
  )
}

// Room info card for chat context
function RoomInfoCard({ room }: { room: any }) {
  if (!room) return null
  
  const images = Array.isArray(room.images) ? room.images : []
  const mainImage = images[0] || '/logo.jpg'
  
  return (
    <Link href={`/app/room/${room.id}`}>
      <div className="mx-4 mb-4 p-3 bg-card border border-border/50 rounded-xl flex gap-3">
        <img
          src={mainImage}
          alt={room.title}
          className="w-16 h-16 rounded-lg object-cover"
        />
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm truncate">{room.title}</p>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="w-3 h-3" />
            <span>{room.city || 'Location'}</span>
          </div>
          <p className="text-primary font-semibold text-sm mt-1">
            {formatCurrency(room.price)}/mo
          </p>
        </div>
      </div>
    </Link>
  )
}

export default function ChatConversationPage() {
  const { data: session } = useSession()
  const router = useRouter()
  const params = useParams()
  const searchParams = useSearchParams()
  
  const roomId = params.id as string
  const ownerId = searchParams.get('ownerId')
  
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [isOnline, setIsOnline] = useState(false)
  
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const pusherRef = useRef<any>(null)
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Fetch messages for this room
  const { data: messagesData, mutate: refreshMessages } = useSWR(
    roomId ? `/api/v1/rooms/${roomId}/messages` : null,
    fetcher,
    { refreshInterval: 3000 }
  )

  // Fetch room info
  const { data: room } = useSWR(
    roomId ? `/api/v1/rooms/${roomId}` : null,
    fetcher
  )

  const messages = Array.isArray(messagesData) ? messagesData : []
  
  // Determine the other user
  const otherUser = room?.owner?.id === session?.user?.id 
    ? messages.find((m: any) => m.senderId !== session?.user?.id)?.sender
    : room?.owner

  // Set up Pusher for real-time messaging
  useEffect(() => {
    const pusher = getPusherClient()
    if (!pusher || !roomId || !session?.user?.id) return

    pusherRef.current = pusher
    
    const channelName = `private-room-${roomId}`
    const channel = pusher.subscribe(channelName)

    channel.bind('new-message', () => {
      refreshMessages()
    })

    channel.bind('client-typing', (data: { userId: string; isTyping: boolean }) => {
      if (data.userId !== session.user?.id) {
        setIsTyping(data.isTyping)
      }
    })

    // Presence channel for online status
    const presenceChannel = pusher.subscribe(`presence-room-${roomId}`)
    presenceChannel.bind('pusher:subscription_succeeded', (members: any) => {
      members.each((member: any) => {
        if (member.id !== session.user?.id) {
          setIsOnline(true)
        }
      })
    })
    presenceChannel.bind('pusher:member_added', () => setIsOnline(true))
    presenceChannel.bind('pusher:member_removed', () => setIsOnline(false))

    return () => {
      channel.unbind_all()
      channel.unsubscribe()
      presenceChannel.unbind_all()
      presenceChannel.unsubscribe()
    }
  }, [roomId, session?.user?.id, refreshMessages])

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Mark messages as read
  useEffect(() => {
    if (!roomId || !session?.user?.id || messages.length === 0) return

    const unreadMessages = messages.filter(
      (msg: any) => msg.receiverId === session.user?.id && !msg.readAt
    )

    if (unreadMessages.length > 0) {
      fetch(`/api/v1/messages/room/${roomId}/read`, { method: 'PATCH' })
        .then(() => refreshMessages())
        .catch(console.error)
    }
  }, [roomId, session?.user?.id, messages, refreshMessages])

  const handleTyping = () => {
    if (!pusherRef.current || !session?.user?.id) return

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }

    const channel = pusherRef.current.channel(`private-room-${roomId}`)
    if (channel) {
      channel.trigger('client-typing', { userId: session.user.id, isTyping: true })
    }

    typingTimeoutRef.current = setTimeout(() => {
      if (channel) {
        channel.trigger('client-typing', { userId: session.user?.id, isTyping: false })
      }
    }, 3000)
  }

  const handleSend = async () => {
    if (!message.trim() || isSubmitting) return

    // Stop typing indicator
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }

    setIsSubmitting(true)
    try {
      const response = await fetch(`/api/v1/rooms/${roomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: message.trim() }),
      })

      if (!response.ok) {
        throw new Error('Failed to send message')
      }

      setMessage('')
      refreshMessages()
      inputRef.current?.focus()
    } catch (error) {
      toast.error('Failed to send message')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Group messages by sender for avatar display
  const groupedMessages = messages.reduce((groups: any[], msg: any, idx: number) => {
    const prevMsg = messages[idx - 1]
    const showAvatar = !prevMsg || prevMsg.senderId !== msg.senderId
    groups.push({ ...msg, showAvatar })
    return groups
  }, [])

  if (!session) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="border-border/50 bg-card max-w-sm mx-4">
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground mb-4">Please sign in to view messages</p>
            <Link href="/auth/signin">
              <Button className="gradient-pink">Sign In</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="flex-shrink-0 bg-background/95 backdrop-blur-xl border-b border-border/50 safe-area-inset-top">
        <div className="flex items-center gap-3 p-4">
          <button
            onClick={() => router.push('/app/chat')}
            className="w-10 h-10 rounded-full bg-muted flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="relative">
              <Avatar className="h-10 w-10">
                <AvatarImage src={otherUser?.avatarUrl} alt={otherUser?.name} />
                <AvatarFallback className="bg-gradient-to-br from-purple-500 to-pink-500 text-white">
                  {otherUser?.name?.charAt(0) || 'U'}
                </AvatarFallback>
              </Avatar>
              {isOnline && (
                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
              )}
            </div>
            
            <div className="flex-1 min-w-0">
              <p className="font-semibold truncate">{otherUser?.name || 'User'}</p>
              <p className="text-xs text-muted-foreground">
                {isTyping ? (
                  <span className="text-primary">typing...</span>
                ) : isOnline ? (
                  <span className="text-green-500">Online</span>
                ) : (
                  'Offline'
                )}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="rounded-full">
              <Phone className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="icon" className="rounded-full">
              <Video className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="icon" className="rounded-full">
              <MoreVertical className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Room Info Card */}
      <RoomInfoCard room={room} />

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-2">
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                <Send className="w-8 h-8 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground text-sm">No messages yet</p>
              <p className="text-muted-foreground text-xs mt-1">Start the conversation!</p>
            </div>
          </div>
        ) : (
          <div className="space-y-1">
            {groupedMessages.map((msg: any) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                isOwn={msg.senderId === session.user?.id}
                showAvatar={msg.showAvatar}
                otherUser={otherUser}
              />
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="flex-shrink-0 border-t border-border/50 p-4 bg-background safe-area-inset-bottom">
        <div className="flex items-end gap-2 max-w-md mx-auto">
          <Button variant="ghost" size="icon" className="flex-shrink-0 rounded-full">
            <Paperclip className="w-5 h-5" />
          </Button>
          
          <div className="flex-1 relative">
            <Textarea
              ref={inputRef}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value)
                handleTyping()
              }}
              placeholder="Type a message..."
              className="min-h-[44px] max-h-[120px] resize-none rounded-2xl border-2 border-border/50 focus:border-primary pr-10"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  handleSend()
                }
              }}
              rows={1}
            />
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-1 bottom-1 rounded-full"
            >
              <Smile className="w-5 h-5 text-muted-foreground" />
            </Button>
          </div>
          
          <Button
            size="icon"
            className={`flex-shrink-0 rounded-full h-11 w-11 ${
              message.trim() ? 'gradient-pink' : 'bg-muted'
            }`}
            onClick={handleSend}
            disabled={!message.trim() || isSubmitting}
          >
            <Send className={`w-5 h-5 ${message.trim() ? 'text-white' : 'text-muted-foreground'}`} />
          </Button>
        </div>
      </div>
    </div>
  )
}








