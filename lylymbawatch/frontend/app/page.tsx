'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { Sidebar } from '@/components/layout/Sidebar'
import { StreamCard } from '@/components/stream/StreamCard'
import { getStreams, getCategories } from '@/lib/api'
import { Card, CardContent } from '@/components/ui/card'

export default function HomePage() {
  const [streams, setStreams] = useState<any[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const searchParams = useSearchParams()
  const categoryFilter = searchParams.get('category')
  const searchQuery = searchParams.get('search')

  useEffect(() => {
    Promise.all([
      getStreams({ 
        category: categoryFilter || undefined, 
        search: searchQuery || undefined,
        liveOnly: true 
      }),
      getCategories()
    ])
      .then(([streamsData, categoriesData]) => {
        setStreams(streamsData)
        setCategories(categoriesData)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [categoryFilter, searchQuery])

  return (
    <div className="min-h-screen">
      <Header />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold mb-2">
              {categoryFilter ? `${categoryFilter.replace('-', ' ')}` : searchQuery ? `Search: ${searchQuery}` : 'Live Channels'}
            </h1>
            <p className="text-muted-foreground">
              {loading ? 'Loading streams...' : `${streams.length} streams online`}
            </p>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {[...Array(8)].map((_, i) => (
                <Card key={i}>
                  <div className="aspect-video bg-muted animate-pulse" />
                  <CardContent className="p-3 space-y-2">
                    <div className="h-4 bg-muted rounded animate-pulse" />
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-muted rounded-full animate-pulse" />
                      <div className="h-3 bg-muted rounded w-24 animate-pulse" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : streams.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground text-lg">No live streams found</p>
              <p className="text-muted-foreground text-sm mt-2">Check back later or try a different category</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {streams.map((stream) => (
                <StreamCard key={stream.id} stream={stream} />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
