'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import Link from 'next/link'
import { 
  ShieldCheck, 
  CreditCard, 
  Star, 
  DollarSign,
  Briefcase,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  Wallet,
  ArrowUpRight,
} from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { format } from 'date-fns'

interface DashboardContentProps {
  user: {
    id: string
    name: string | null
    email: string
    role: 'RENTER' | 'OWNER' | 'ADMIN'
    verificationStatus: string | null
    stripeAccountId: string | null
  }
  ownerStats?: {
    stats: {
      walletBalance: number
      totalRooms: number
      rentedRooms: number
      availableRooms: number
      bookedRooms: number
      pendingInquiries: number
      averageRating: number
      ratingCount: number
      thisMonthRented: number
    }
    recentRentals: Array<{
      id: string
      title: string
      price: number
      rentedAt: Date | null
    }>
  } | null
  rooms?: Array<any>
}

export function DashboardContent({ user, ownerStats, rooms = [] }: DashboardContentProps) {
  const isOwner = user.role === 'OWNER'
  const isRenter = user.role === 'RENTER'

  const stats = ownerStats?.stats || {
    walletBalance: 0,
    totalRooms: 0,
    rentedRooms: 0,
    availableRooms: 0,
    bookedRooms: 0,
    pendingInquiries: 0,
    averageRating: 0,
    ratingCount: 0,
    thisMonthRented: 0,
  }

  return (
    <div className="p-4 md:p-8" suppressHydrationWarning>
      <div className="mb-6 md:mb-8">
        <h1 className="text-2xl md:text-4xl font-bold mb-2">
          Welcome back{user.name ? `, ${user.name}` : ''}!
        </h1>
        <p className="text-muted-foreground text-sm md:text-lg">
          {user.email}
        </p>
      </div>

      <div className="space-y-6">
        {/* Owner Dashboard Stats */}
        {isOwner && ownerStats && (
          <>
            {/* Verification Required - Show First */}
            {user.verificationStatus !== 'VERIFIED' && (
              <Card className="border-2 border-yellow-200 bg-gradient-to-br from-yellow-50 to-yellow-100/50 dark:from-yellow-950/20 dark:to-yellow-900/10 hover:shadow-lg transition-all duration-300">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center">
                      <ShieldCheck className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-lg">Verification Required</CardTitle>
                      <CardDescription>
                        Complete your verification to start receiving bookings.
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <Link href="/dashboard/verify">
                    <Button className="w-full">Start Verification</Button>
                  </Link>
                </CardContent>
              </Card>
            )}

            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Wallet Balance Card */}
              <Card className="relative overflow-hidden border-2 hover:shadow-lg transition-all duration-300 bg-gradient-to-br from-primary/5 to-primary/10">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Wallet Balance</CardTitle>
                    <Wallet className="h-5 w-5 text-primary" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-primary mb-1">
                    {formatCurrency(stats.walletBalance || 0)}
                  </div>
                </CardContent>
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16" />
              </Card>

              {/* Total Rooms Card */}
              <Card className="relative overflow-hidden border-2 hover:shadow-lg transition-all duration-300 bg-gradient-to-br from-green-50 to-green-100/50 dark:from-green-950/20 dark:to-green-900/10">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Total Rooms</CardTitle>
                    <Briefcase className="h-5 w-5 text-green-600 dark:text-green-400" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-green-600 dark:text-green-400 mb-1">
                    {stats.totalRooms || 0}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{stats.availableRooms || 0} available</span>
                    <span>•</span>
                    <span>{stats.rentedRooms || 0} rented</span>
                  </div>
                </CardContent>
                <div className="absolute top-0 right-0 w-32 h-32 bg-green-500/10 rounded-full -mr-16 -mt-16" />
              </Card>

              {/* Rooms Rented Card */}
              <Card className="relative overflow-hidden border-2 hover:shadow-lg transition-all duration-300 bg-gradient-to-br from-blue-50 to-blue-100/50 dark:from-blue-950/20 dark:to-blue-900/10">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Rooms Rented</CardTitle>
                    <CheckCircle2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-blue-600 dark:text-blue-400 mb-1">
                    {stats.rentedRooms || 0}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{stats.rentedRooms || 0} total</span>
                    {stats.thisMonthRented > 0 && (
                      <>
                        <span>•</span>
                        <span className="text-blue-600 dark:text-blue-400">{stats.thisMonthRented} this month</span>
                      </>
                    )}
                  </div>
                </CardContent>
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full -mr-16 -mt-16" />
              </Card>

              {/* Rating Card */}
              <Card className="relative overflow-hidden border-2 hover:shadow-lg transition-all duration-300 bg-gradient-to-br from-yellow-50 to-yellow-100/50 dark:from-yellow-950/20 dark:to-yellow-900/10">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Average Rating</CardTitle>
                    <Star className="h-5 w-5 text-yellow-600 dark:text-yellow-400 fill-yellow-400 dark:fill-yellow-500" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="text-3xl font-bold text-yellow-600 dark:text-yellow-400">
                      {stats.averageRating ? stats.averageRating.toFixed(1) : '0.0'}
                    </span>
                    <Star className="h-4 w-4 text-yellow-600 dark:text-yellow-400 fill-yellow-400 dark:fill-yellow-500" />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {stats.ratingCount || 0} review{stats.ratingCount !== 1 ? 's' : ''}
                  </p>
                </CardContent>
                <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/10 rounded-full -mr-16 -mt-16" />
              </Card>
            </div>

            {/* Recent Completed Tasks */}
            {ownerStats.recentRentals && ownerStats.recentRentals.length > 0 && (
              <Card className="border-2 hover:shadow-lg transition-all duration-300">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Recent Rentals</CardTitle>
                      <CardDescription>Your latest room rentals</CardDescription>
                    </div>
                    <Link href="/rooms">
                      <Button variant="outline" size="sm">
                        View All
                        <ArrowUpRight className="h-4 w-4 ml-2" />
                      </Button>
                    </Link>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {ownerStats.recentRentals.map((rental: any) => (
                      <div
                        key={rental.id}
                        className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{rental.title}</p>
                          {rental.rentedAt && (
                            <p className="text-xs text-muted-foreground mt-0.5">
                              Rented {format(new Date(rental.rentedAt), 'MMM d, yyyy')}
                            </p>
                          )}
                        </div>
                        {rental.price && (
                          <div className="ml-4 text-right">
                            <p className="font-semibold text-primary">
                              {formatCurrency(rental.price)}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Quick Actions */}
          </>
        )}

        {/* Renter Dashboard */}
        {isRenter && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Find Your Perfect Room</CardTitle>
                <CardDescription>Browse available rooms and find your ideal roommate match</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row gap-4">
                  <Link href="/rooms" className="flex-1">
                    <Button className="w-full">Browse Rooms</Button>
                  </Link>
                  <Link href="/app/match" className="flex-1">
                    <Button variant="outline" className="w-full">Find Matches</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}



