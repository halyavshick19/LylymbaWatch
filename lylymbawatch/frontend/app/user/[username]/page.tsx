'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { getUserProfile } from '@/lib/api'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Card, CardContent } from '@/components/ui/card'
import { Users, DollarSign, Video } from 'lucide-react'

export default function UserProfilePage() {
  const params = useParams()
  const username = params.username as string
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getUserProfile(username)
      .then(setUser)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [username])

  if (loading) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
          <p>Loading profile...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
          <p>User not found</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="container py-6">
        {/* Banner */}
        {user.bannerUrl && (
          <div className="h-48 w-full rounded-lg overflow-hidden mb-6">
            <img
              src={user.bannerUrl}
              alt={`${user.displayName}'s banner`}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Profile Info */}
        <div className="flex items-start gap-6 mb-8">
          <Avatar className="h-24 w-24 -mt-12 border-4 border-background">
            <AvatarImage src={user.avatarUrl || undefined} />
            <AvatarFallback className="text-2xl">{user.username[0].toUpperCase()}</AvatarFallback>
          </Avatar>
          
          <div className="flex-1">
            <h1 className="text-3xl font-bold">{user.displayName}</h1>
            <p className="text-muted-foreground">@{user.username}</p>
            {user.bio && <p className="mt-2 text-muted-foreground max-w-2xl">{user.bio}</p>}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardContent className="p-6 flex items-center gap-4">
              <Users className="h-8 w-8 text-primary" />
              <div>
                <p className="text-2xl font-bold">{user._count?.subscribers || 0}</p>
                <p className="text-muted-foreground">Subscribers</p>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6 flex items-center gap-4">
              <DollarSign className="h-8 w-8 text-secondary" />
              <div>
                <p className="text-2xl font-bold">${user.totalDonations || 0}</p>
                <p className="text-muted-foreground">Total Donations</p>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6 flex items-center gap-4">
              <Video className="h-8 w-8 text-accent" />
              <div>
                <p className="text-2xl font-bold">{user._count?.streams || 0}</p>
                <p className="text-muted-foreground">Streams</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Past Streams (VoD) */}
        <div>
          <h2 className="text-xl font-bold mb-4">Past Streams</h2>
          {user.streams && user.streams.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {user.streams.map((stream: any) => (
                <Card key={stream.id}>
                  <div className="aspect-video bg-muted rounded-t-lg" />
                  <CardContent className="p-4">
                    <h3 className="font-semibold line-clamp-1">{stream.title}</h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      {new Date(stream.createdAt).toLocaleDateString()}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground">No past streams available</p>
          )}
        </div>
      </main>
    </div>
  )
}
