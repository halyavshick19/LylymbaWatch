import Link from 'next/link'
import Image from 'next/image'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

interface StreamCardProps {
  id: string
  title: string
  isLive: boolean
  viewerCount: number
  thumbnailUrl?: string | null
  user: {
    username: string
    displayName: string
    avatarUrl?: string | null
  }
  category?: {
    name: string
  } | null
}

export function StreamCard({ stream }: { stream: StreamCardProps }) {
  return (
    <Link href={`/stream/${stream.user.username}`}>
      <Card className="overflow-hidden hover:shadow-lg transition-shadow group cursor-pointer">
        <div className="aspect-video relative bg-muted">
          {stream.thumbnailUrl ? (
            <Image
              src={stream.thumbnailUrl}
              alt={stream.title}
              fill
              className="object-cover group-hover:scale-105 transition-transform"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
              No Preview
            </div>
          )}
          
          {stream.isLive && (
            <div className="absolute top-2 left-2 px-2 py-1 bg-destructive text-destructive-foreground text-xs font-semibold rounded">
              LIVE
            </div>
          )}
          
          <div className="absolute bottom-2 left-2 px-2 py-1 bg-black/80 text-white text-xs rounded">
            {stream.viewerCount.toLocaleString()} viewers
          </div>
        </div>
        
        <CardContent className="p-3">
          <h3 className="font-semibold line-clamp-2 mb-2">{stream.title}</h3>
          
          <div className="flex items-center gap-2">
            <Avatar className="h-6 w-6">
              <AvatarImage src={stream.user.avatarUrl || undefined} />
              <AvatarFallback>{stream.user.username[0].toUpperCase()}</AvatarFallback>
            </Avatar>
            <span className="text-sm text-muted-foreground">{stream.user.displayName}</span>
          </div>
          
          {stream.category && (
            <div className="mt-2 text-xs text-muted-foreground">
              {stream.category.name}
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  )
}
