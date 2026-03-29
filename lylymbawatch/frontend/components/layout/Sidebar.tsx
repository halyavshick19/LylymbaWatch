'use client'

import Link from 'next/link'
import { Hash, Gamepad2, Music, Palette, Trophy, Tv, Sparkles, Laptop } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getCategories } from '@/lib/api'

const categoryIcons: Record<string, React.ElementType> = {
  'just-chatting': Tv,
  gaming: Gamepad2,
  music: Music,
  art: Palette,
  sports: Trophy,
  'talk-shows-podcasts': Mic,
  creative: Sparkles,
  'science-technology': Laptop,
}

function Mic({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
    </svg>
  )
}

export function Sidebar() {
  const [categories, setCategories] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  return (
    <aside className="hidden lg:block w-64 border-r h-[calc(100vh-4rem)] sticky top-16 overflow-y-auto">
      <div className="p-4">
        <h2 className="font-semibold mb-4 text-sm uppercase tracking-wider text-muted-foreground">
          Categories
        </h2>
        
        {loading ? (
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-3 p-2 rounded-md animate-pulse">
                <div className="w-8 h-8 bg-muted rounded" />
                <div className="h-4 bg-muted rounded flex-1" />
              </div>
            ))}
          </div>
        ) : (
          <nav className="space-y-1">
            {categories.map((category) => {
              const Icon = categoryIcons[category.slug] || Hash
              return (
                <Link
                  key={category.id}
                  href={`/?category=${category.slug}`}
                  className="flex items-center gap-3 p-2 rounded-md hover:bg-accent hover:text-accent-foreground transition-colors"
                >
                  <Icon className="h-5 w-5" />
                  <span className="text-sm">{category.name}</span>
                  {category._count?.streams > 0 && (
                    <span className="ml-auto text-xs text-muted-foreground">
                      {category._count.streams}
                    </span>
                  )}
                </Link>
              )
            })}
          </nav>
        )}
      </div>
    </aside>
  )
}
