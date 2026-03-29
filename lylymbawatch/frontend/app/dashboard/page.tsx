'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useAuthStore } from '@/lib/store'
import { createStream, getDashboardStats } from '@/lib/api'
import { toast } from 'sonner'
import { Copy, Eye, DollarSign, Users, Video } from 'lucide-react'

export default function DashboardPage() {
  const router = useRouter()
  const { user, token, isAuthenticated } = useAuthStore()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<any>(null)
  const [showStreamKey, setShowStreamKey] = useState(false)
  const [streamForm, setStreamForm] = useState({
    title: '',
    description: '',
    categoryId: '',
    tags: '',
  })
  const [categories, setCategories] = useState<any[]>([])

  useEffect(() => {
    if (!isAuthenticated || !token) {
      router.push('/auth')
      return
    }

    Promise.all([
      getDashboardStats(token),
      fetch('http://localhost:4000/api/categories').then(r => r.json())
    ])
      .then(([statsData, categoriesData]) => {
        setStats(statsData)
        setCategories(categoriesData)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [isAuthenticated, token, router])

  const copyStreamKey = () => {
    if (user?.streamKey) {
      navigator.clipboard.writeText(user.streamKey)
      toast.success('Stream key copied to clipboard!')
    }
  }

  const handleCreateStream = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!token || !streamForm.title || !streamForm.categoryId) {
      toast.error('Please fill in required fields')
      return
    }

    try {
      await createStream(token, {
        title: streamForm.title,
        description: streamForm.description || undefined,
        categoryId: streamForm.categoryId,
        tags: streamForm.tags.split(',').map(t => t.trim()).filter(Boolean),
      })
      toast.success('Stream created! Start streaming with OBS using your RTMP key.')
    } catch (error: any) {
      toast.error(error.message || 'Failed to create stream')
    }
  }

  if (!isAuthenticated || loading) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
          <p>Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="container py-6">
        <h1 className="text-3xl font-bold mb-6">Streamer Dashboard</h1>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="p-6 flex items-center gap-4">
              <Users className="h-8 w-8 text-primary" />
              <div>
                <p className="text-2xl font-bold">{stats?.currentViewers || 0}</p>
                <p className="text-muted-foreground">Current Viewers</p>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6 flex items-center gap-4">
              <DollarSign className="h-8 w-8 text-secondary" />
              <div>
                <p className="text-2xl font-bold">${stats?.totalDonations || 0}</p>
                <p className="text-muted-foreground">Total Donations</p>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6 flex items-center gap-4">
              <Video className="h-8 w-8 text-accent" />
              <div>
                <p className="text-2xl font-bold">{stats?.totalStreams || 0}</p>
                <p className="text-muted-foreground">Total Streams</p>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6 flex items-center gap-4">
              <Eye className="h-8 w-8 text-muted-foreground" />
              <div>
                <p className="text-2xl font-bold">{stats?.totalViews || 0}</p>
                <p className="text-muted-foreground">Total Views</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Stream Key */}
          <Card>
            <CardContent className="p-6 space-y-4">
              <h2 className="text-xl font-bold">Stream Settings</h2>
              
              <div>
                <label className="block text-sm font-medium mb-2">RTMP Server URL</label>
                <div className="flex gap-2">
                  <Input value="rtmp://localhost:1935/live" readOnly className="flex-1" />
                  <Button variant="outline" onClick={() => {
                    navigator.clipboard.writeText('rtmp://localhost:1935/live')
                    toast.success('RTMP URL copied!')
                  }}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Use this URL in OBS Studio settings
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Stream Key</label>
                <div className="flex gap-2">
                  <Input
                    type={showStreamKey ? 'text' : 'password'}
                    value={user?.streamKey || ''}
                    readOnly
                    className="flex-1"
                  />
                  <Button variant="outline" onClick={() => setShowStreamKey(!showStreamKey)}>
                    {showStreamKey ? 'Hide' : 'Show'}
                  </Button>
                  <Button variant="outline" onClick={copyStreamKey}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Keep your stream key secret! Anyone with this key can stream on your channel.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Create Stream */}
          <Card>
            <CardContent className="p-6 space-y-4">
              <h2 className="text-xl font-bold">Create New Stream</h2>
              
              <form onSubmit={handleCreateStream} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Stream Title *</label>
                  <Input
                    value={streamForm.title}
                    onChange={(e) => setStreamForm({ ...streamForm, title: e.target.value })}
                    placeholder="Epic Gaming Session!"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Category *</label>
                  <select
                    value={streamForm.categoryId}
                    onChange={(e) => setStreamForm({ ...streamForm, categoryId: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md bg-background"
                    required
                  >
                    <option value="">Select a category</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Description</label>
                  <textarea
                    value={streamForm.description}
                    onChange={(e) => setStreamForm({ ...streamForm, description: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md resize-none"
                    rows={3}
                    placeholder="Tell viewers what to expect..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Tags (comma separated)</label>
                  <Input
                    value={streamForm.tags}
                    onChange={(e) => setStreamForm({ ...streamForm, tags: e.target.value })}
                    placeholder="gaming, fps, multiplayer"
                  />
                </div>

                <Button type="submit" className="w-full">
                  Create Stream & Go Live
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Recent Donations */}
        {stats?.recentDonations && stats.recentDonations.length > 0 && (
          <Card className="mt-6">
            <CardContent className="p-6">
              <h2 className="text-xl font-bold mb-4">Recent Donations</h2>
              <div className="space-y-2">
                {stats.recentDonations.map((donation: any) => (
                  <div key={donation.id} className="flex items-center justify-between p-3 bg-muted/50 rounded">
                    <div>
                      <p className="font-semibold">{donation.donorName}</p>
                      {donation.message && <p className="text-sm text-muted-foreground">{donation.message}</p>}
                    </div>
                    <p className="text-lg font-bold text-secondary">${donation.amount}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}
