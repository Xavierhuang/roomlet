'use client'

import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Users, Target, Shield, Zap } from 'lucide-react'

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header is handled by UnifiedHeader in root layout */}
      <main className="container mx-auto px-4 py-8 md:py-16 max-w-4xl">
        <div className="mb-6">
          <Link href="/" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
            ← Back to Home
          </Link>
        </div>

        <div className="space-y-8 md:space-y-12">
          {/* Hero Section */}
          <div className="text-center space-y-4">
            <h1 className="text-4xl md:text-5xl font-bold">About Roomlet</h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Connecting renters with room owners for safe, easy room rentals
            </p>
          </div>

          {/* Mission */}
          <Card>
            <CardContent className="pt-6">
              <h2 className="text-2xl md:text-3xl font-bold mb-4">Our Mission</h2>
              <p className="text-muted-foreground leading-relaxed">
                Roomlet is revolutionizing how people find and rent rooms. We&apos;ve built a platform that makes it easy to find available rooms, connect with room owners, and secure your next home. Whether you&apos;re looking for a short-term rental, a room in a shared apartment, or a long-term lease, Roomlet connects you with verified room owners and helps you find the perfect place to call home.
              </p>
            </CardContent>
          </Card>

          {/* Values */}
          <Card>
            <CardContent className="pt-6">
              <h2 className="text-2xl md:text-3xl font-bold mb-6">Our Values</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex gap-4">
                  <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Users className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg mb-2">Trust & Safety</h3>
                    <p className="text-sm text-muted-foreground">
                      We verify room owners and provide secure messaging to ensure safe connections between renters and owners.
                    </p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Zap className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg mb-2">Easy Search</h3>
                    <p className="text-sm text-muted-foreground">
                      Find available rooms quickly with our location-based search and detailed filters for price, amenities, and more.
                    </p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Target className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg mb-2">Quality Listings</h3>
                    <p className="text-sm text-muted-foreground">
                      We maintain high standards through verified listings, detailed descriptions, photos, and honest reviews.
                    </p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Shield className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg mb-2">Transparency</h3>
                    <p className="text-sm text-muted-foreground">
                      Clear pricing, detailed room information, photos, and open communication between renters and room owners.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* How It Works */}
          <Card>
            <CardContent className="pt-6">
              <h2 className="text-2xl md:text-3xl font-bold mb-6">How Roomlet Works</h2>
              <div className="space-y-6">
                <div className="flex gap-4">
                  <div className="h-10 w-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center flex-shrink-0 font-bold">
                    1
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg mb-2">Search & Browse</h3>
                    <p className="text-muted-foreground">
                      Browse available room listings, filter by location, price, bedrooms, amenities, and more. View photos and detailed descriptions to find your perfect room.
                    </p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="h-10 w-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center flex-shrink-0 font-bold">
                    2
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg mb-2">Contact Owner</h3>
                    <p className="text-muted-foreground">
                      Send a message to the room owner directly through our platform. Ask questions, schedule a viewing, or discuss details about the room.
                    </p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="h-10 w-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center flex-shrink-0 font-bold">
                    3
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg mb-2">Book Your Room</h3>
                    <p className="text-muted-foreground">
                      Once you&apos;ve found the perfect room and connected with the owner, complete your booking and move in with confidence.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* CTA */}
          <div className="text-center space-y-4 py-8">
            <h2 className="text-2xl md:text-3xl font-bold">Ready to Get Started?</h2>
            <p className="text-muted-foreground">
              Join thousands of renters and room owners using Roomlet
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/auth/signup?role=RENTER">
                <Button size="lg">I&apos;m Looking for a Room</Button>
              </Link>
              <Link href="/auth/signup?role=OWNER">
                <Button size="lg" variant="outline">List Your Room</Button>
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}




