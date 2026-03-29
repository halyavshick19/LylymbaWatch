import { Router } from 'express'
import { prisma } from '../lib/prisma'
import { authMiddleware, AuthRequest, optionalAuthMiddleware } from '../middleware/auth'

const router = Router()

// Get all streams (with filters)
router.get('/', async (req, res) => {
  try {
    const { category, search, liveOnly } = req.query

    const where: any = {}

    if (liveOnly === 'true') {
      where.isLive = true
    }

    if (category) {
      where.category = {
        slug: category as string,
      }
    }

    if (search) {
      where.OR = [
        { title: { contains: search as string, mode: 'insensitive' } },
        { user: { username: { contains: search as string, mode: 'insensitive' } } },
        { user: { displayName: { contains: search as string, mode: 'insensitive' } } },
      ]
    }

    const streams = await prisma.stream.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
          },
        },
        category: true,
        tags: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    res.json(streams)
  } catch (error) {
    console.error('Get streams error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Get stream by username
router.get('/user/:username', async (req, res) => {
  try {
    const { username } = req.params

    const stream = await prisma.stream.findFirst({
      where: {
        user: { username },
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
            bannerUrl: true,
            bio: true,
            isLive: true,
          },
        },
        category: true,
        tags: true,
      },
    })

    if (!stream) {
      return res.status(404).json({ error: 'Stream not found' })
    }

    res.json(stream)
  } catch (error) {
    console.error('Get stream error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Create/Update stream (for streamers)
router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { title, description, categoryId, tags } = req.body

    if (!title || !categoryId) {
      return res.status(400).json({ error: 'Title and category are required' })
    }

    // Check if user already has a stream
    const existingStream = await prisma.stream.findUnique({
      where: { userId: req.user!.id },
    })

    let stream

    if (existingStream) {
      // Update existing stream
      stream = await prisma.stream.update({
        where: { userId: req.user!.id },
        data: {
          title,
          description,
          categoryId,
          tags: tags ? {
            set: [],
            connect: tags.map((name: string) => ({ name })),
          } : undefined,
        },
        include: {
          user: true,
          category: true,
          tags: true,
        },
      })
    } else {
      // Create new stream
      stream = await prisma.stream.create({
        data: {
          title,
          description,
          userId: req.user!.id,
          categoryId,
          tags: tags ? {
            connectOrCreate: tags.map((name: string) => ({
              where: { name },
              create: { name },
            })),
          } : undefined,
        },
        include: {
          user: true,
          category: true,
          tags: true,
        },
      })
    }

    res.json(stream)
  } catch (error) {
    console.error('Create/Update stream error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Toggle live status (called by media server webhook)
router.patch('/:id/live', async (req, res) => {
  try {
    const { id } = req.params
    const { isLive, viewerCount } = req.body

    const stream = await prisma.stream.update({
      where: { id },
      data: {
        isLive,
        viewerCount,
        startedAt: isLive && !req.body.startedAt ? new Date() : undefined,
        endedAt: !isLive ? new Date() : undefined,
      },
      include: {
        user: true,
      },
    })

    // Update user's isLive status
    await prisma.user.update({
      where: { id: stream.userId },
      data: { isLive },
    })

    res.json(stream)
  } catch (error) {
    console.error('Update live status error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
