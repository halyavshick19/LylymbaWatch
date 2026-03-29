'use client'

import { useEffect, useState, useRef } from 'react'
import { useParams } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { getStreamByUsername, getUserProfile, subscribe, createDonation } from '@/lib/api'
import { useAuthStore } from '@/lib/store'
import { getSocket } from '@/lib/socket'
import { toast } from 'sonner'
import Hls from 'hls.js'
import { Heart, DollarSign, Users, Calendar, Info, Clapperboard } from 'lucide-react'

export default function StreamPage() {
  const params = useParams()
  const username = params.username as string
  const videoRef = useRef<HTMLVideoElement>(null)
  const [stream, setStream] = useState<any>(null)
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [chatMessages, setChatMessages] = useState<any[]>([])
  const [chatInput, setChatInput] = useState('')
  const [viewerCount, setViewerCount] = useState(0)
  const [activeTab, setActiveTab] = useState<'about' | 'schedule' | 'clips'>('about')
  const [donationAmount, setDonationAmount] = useState(5)
  const [donationMessage, setDonationMessage] = useState('')
  const [showDonationModal, setShowDonationModal] = useState(false)
  const { user: currentUser, token, isAuthenticated } = useAuthStore()
  const socketRef = useRef(getSocket())

  useEffect(() => {
    Promise.all([
      getStreamByUsername(username),
      getUserProfile(username)
    ])
      .then(([streamData, userData]) => {
        setStream(streamData)
        setUser(userData)
        if (streamData && streamData.id) {
          setViewerCount(streamData.viewerCount || 0)
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [username])

  useEffect(() => {
    if (stream && stream.id && videoRef.current) {
      const hlsUrl = `http://localhost:8888/hls/${stream.user.streamKey}/index.m3u8`
      
      if (Hls.isSupported()) {
        const hls = new Hls()
        hls.loadSource(hlsUrl)
        hls.attachMedia(videoRef.current)
      } else if (videoRef.current.canPlayType('application/vnd.apple.mpegurl')) {
        videoRef.current.src = hlsUrl
      }
    }
  }, [stream])

  useEffect(() => {
    const socket = socketRef.current
    
    if (stream && stream.id) {
      socket.emit('join:stream', stream.id)
      
      socket.on('chat:receive', (message) => {
        setChatMessages(prev => [...prev.slice(-99), message])
      })
      
      socket.on('viewers:update', (count) => {
        setViewerCount(count)
      })
      
      socket.on('chat:donation', (donation) => {
        setChatMessages(prev => [...prev.slice(-99), { ...donation, isDonation: true }])
        toast.success(`Donation of $${donation.amount} from ${donation.donorName}!`)
      })
    }
    
    return () => {
      if (stream && stream.id) {
        socket.off('chat:receive')
        socket.off('viewers:update')
        socket.off('chat:donation')
      }
    }
  }, [stream])

  const sendChatMessage = () => {
    if (!chatInput.trim() || !stream) return
    
    socketRef.current.emit('chat:message', {
      streamId: stream.id,
      content: chatInput.trim(),
      userId: currentUser?.id,
      username: currentUser?.username,
      displayName: currentUser?.displayName,
      avatarUrl: currentUser?.avatarUrl,
    })
    
    setChatInput('')
  }

  const handleSubscribe = async () => {
    if (!isAuthenticated || !token) {
      toast.error('Please login to subscribe')
      return
    }
    
    try {
      await subscribe(token, username)
      toast.success(`Successfully subscribed to ${user.displayName}!`)
    } catch (error: any) {
      toast.error(error.message || 'Failed to subscribe')
    }
  }

  const handleDonation = async () => {
    if (!isAuthenticated || !token) {
      toast.error('Please login to donate')
      return
    }
    
    try {
      await createDonation(token, {
        amount: donationAmount,
        message: donationMessage,
        streamerUsername: username,
      })
      toast.success('Donation sent successfully!')
      setShowDonationModal(false)
      setDonationAmount(5)
      setDonationMessage('')
    } catch (error: any) {
      toast.error(error.message || 'Failed to send donation')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
          <p>Loading stream...</p>
        </div>
      </div>
    )
  }

  if (!stream || !user) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
          <p>Stream not found</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <Header />
      <div className="flex h-[calc(100vh-4rem)]">
        {/* Main Content - Video Player */}
        <main className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Video Section - 70% */}
            <div className="lg:col-span-2 space-y-4">
              {/* Video Player */}
              <div className="aspect-video bg-black rounded-lg overflow-hidden">
                <video
                  ref={videoRef}
                  controls
                  autoPlay
                  muted
                  className="w-full h-full"
                />
              </div>

              {/* Stream Info */}
              <div className="flex items-start justify-between">
                <div>
                  <h1 className="text-2xl font-bold">{stream.title}</h1>
                  <div className="flex items-center gap-4 mt-2">
                    <div className="flex items-center gap-2">
                      <Avatar>
                        <AvatarImage src={user.avatarUrl || undefined} />
                        <AvatarFallback>{user.username[0].toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold">{user.displayName}</p>
                        <p className="text-sm text-muted-foreground">@{user.username}</p>
                      </div>
                    </div>
                    {stream.isLive && (
                      <div className="flex items-center gap-2 px-2 py-1 bg-destructive text-destructive-foreground text-xs font-semibold rounded">
                        <Users className="h-3 w-3" />
                        {viewerCount.toLocaleString()} viewers
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button onClick={handleSubscribe} variant="default">
                    <Heart className="h-4 w-4 mr-2" />
                    Subscribe
                  </Button>
                  <Button onClick={() => setShowDonationModal(true)} variant="secondary">
                    <DollarSign className="h-4 w-4 mr-2" />
                    Donate
                  </Button>
                </div>
              </div>

              {/* Tabs */}
              <div className="border-b">
                <div className="flex gap-4">
                  <button
                    onClick={() => setActiveTab('about')}
                    className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                      activeTab === 'about'
                        ? 'border-primary text-primary'
                        : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <Info className="h-4 w-4 inline mr-2" />
                    About
                  </button>
                  <button
                    onClick={() => setActiveTab('schedule')}
                    className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                      activeTab === 'schedule'
                        ? 'border-primary text-primary'
                        : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <Calendar className="h-4 w-4 inline mr-2" />
                    Schedule
                  </button>
                  <button
                    onClick={() => setActiveTab('clips')}
                    className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                      activeTab === 'clips'
                        ? 'border-primary text-primary'
                        : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <Clapperboard className="h-4 w-4 inline mr-2" />
                    Clips
                  </button>
                </div>
              </div>

              {/* Tab Content */}
              <div className="py-4">
                {activeTab === 'about' && (
                  <div>
                    <h3 className="font-semibold mb-2">About {user.displayName}</h3>
                    <p className="text-muted-foreground">{user.bio || 'No bio available'}</p>
                  </div>
                )}
                {activeTab === 'schedule' && (
                  <div>
                    <h3 className="font-semibold mb-2">Streaming Schedule</h3>
                    <p className="text-muted-foreground">No schedule set yet</p>
                  </div>
                )}
                {activeTab === 'clips' && (
                  <div>
                    <h3 className="font-semibold mb-2">Clips</h3>
                    <p className="text-muted-foreground">No clips available</p>
                  </div>
                )}
              </div>
            </div>

            {/* Chat Section - 30% */}
            <div className="lg:col-span-1 flex flex-col h-full border rounded-lg bg-card">
              <div className="p-3 border-b">
                <h3 className="font-semibold">Stream Chat</h3>
              </div>

              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {chatMessages.length === 0 ? (
                  <p className="text-muted-foreground text-sm text-center py-4">
                    No messages yet. Start the conversation!
                  </p>
                ) : (
                  chatMessages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`text-sm ${msg.isDonation ? 'bg-accent/20 p-2 rounded' : ''}`}
                    >
                      {msg.isDonation ? (
                        <div className="flex items-start gap-2">
                          <DollarSign className="h-4 w-4 text-secondary flex-shrink-0 mt-0.5" />
                          <div>
                            <span className="font-semibold">{msg.donorName}</span>
                            <span className="text-muted-foreground ml-1">donated ${msg.amount}</span>
                            {msg.message && <p className="mt-1">{msg.message}</p>}
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start gap-2">
                          <Avatar className="h-6 w-6">
                            <AvatarImage src={msg.avatarUrl || undefined} />
                            <AvatarFallback className="text-xs">
                              {(msg.displayName || msg.username || '?')[0].toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <span className="font-semibold">{msg.displayName || msg.username}</span>
                            <span className="text-muted-foreground">: </span>
                            <span>{msg.content}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Chat Input */}
              <div className="p-3 border-t">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && sendChatMessage()}
                    placeholder="Send a message..."
                    className="flex-1 px-3 py-2 bg-background border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    disabled={!isAuthenticated}
                  />
                  <Button onClick={sendChatMessage} size="sm" disabled={!isAuthenticated}>
                    Send
                  </Button>
                </div>
                {!isAuthenticated && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Please log in to send messages
                  </p>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Donation Modal */}
      {showDonationModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4">
            <CardContent className="p-6 space-y-4">
              <h2 className="text-xl font-bold">Support {user.displayName}</h2>
              
              <div>
                <label className="block text-sm font-medium mb-2">Amount ($)</label>
                <input
                  type="number"
                  min="1"
                  value={donationAmount}
                  onChange={(e) => setDonationAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 border rounded-md"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Message (optional)</label>
                <textarea
                  value={donationMessage}
                  onChange={(e) => setDonationMessage(e.target.value)}
                  className="w-full px-3 py-2 border rounded-md resize-none"
                  rows={3}
                  placeholder="Say something nice..."
                />
              </div>

              <div className="flex gap-2">
                <Button onClick={handleDonation} className="flex-1">
                  Send Donation
                </Button>
                <Button onClick={() => setShowDonationModal(false)} variant="outline">
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
