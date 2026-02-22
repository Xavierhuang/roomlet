'use client'

import { Badge } from '@/components/ui/badge'
import { 
  Circle, 
  Clock, 
  UserCheck, 
  Play, 
  CheckCircle, 
  X, 
  AlertTriangle 
} from 'lucide-react'
import { RoomStatus } from '@prisma/client'

interface StatusBadgeProps {
  status: RoomStatus | string
  className?: string
  showIcon?: boolean
}

const statusConfig: Record<string, { label: string; color: string; icon: React.ComponentType<{ className?: string }> }> = {
  AVAILABLE: {
    label: 'Available',
    color: 'bg-green-500/20 text-green-400 border-green-500/30',
    icon: CheckCircle,
  },
  BOOKED: {
    label: 'Booked',
    color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    icon: Clock,
  },
  RENTED: {
    label: 'Rented',
    color: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    icon: UserCheck,
  },
  UNAVAILABLE: {
    label: 'Unavailable',
    color: 'bg-red-500/20 text-red-400 border-red-500/30',
    icon: X,
  },
}

export function StatusBadge({ status, className = '', showIcon = true }: StatusBadgeProps) {
  const config = statusConfig[status] || {
    label: status,
    color: 'bg-muted text-muted-foreground border-border',
    icon: Circle,
  }

  const Icon = config.icon

  return (
    <Badge 
      variant="outline" 
      className={`${config.color} ${className} flex items-center gap-1.5 font-medium`}
    >
      {showIcon && <Icon className="w-3 h-3" />}
      <span>{config.label}</span>
    </Badge>
  )
}




