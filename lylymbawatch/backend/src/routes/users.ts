import { Router } from 'express'
import { prisma } from '../lib/prisma'
import { authMiddleware, AuthRequest } from '../middleware/auth'

const router = Router()

// Get user profile by username
router.get('/:username', async (req, res) => {
  try {
    const { username } = req.params

    const user = await prisma.user.findUnique({
      where: { username },
      include: {
        stream: {
          include: {
            category: true,
            tags: true,
          },
        },
        _count: {
          select: {
            subscribers: true,
            receivedDonations: true,
          },
        },
      },
    })

    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    // Don't expose sensitive data
    const { password, ...safeUser } = user

    res.json(safeUser)
  } catch (error) {
    console.error('Get user error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Update user profile
router.patch('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { displayName, bio, bannerUrl } = req.body

    const user = await prisma.user.update({
      where: { id: req.user!.id },
      data: {
        displayName: displayName || undefined,
        bio: bio || undefined,
        bannerUrl: bannerUrl || undefined,
      },
    })

    const { password, ...safeUser } = user

    res.json(safeUser)
  } catch (error) {
    console.error('Update user error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Update stream settings (for authenticated streamer)
router.patch('/stream', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { title, description, categoryId, isLive } = req.body

    // Find user's stream
    const stream = await prisma.stream.findUnique({
      where: { userId: req.user!.id },
    })

    if (!stream) {
      return res.status(404).json({ error: 'Stream not found. Create a stream first.' })
    }

    const updatedStream = await prisma.stream.update({
      where: { id: stream.id },
      data: {
        title: title || undefined,
        description: description || undefined,
        categoryId: categoryId || undefined,
        isLive: typeof isLive === 'boolean' ? isLive : undefined,
      },
      include: {
        user: true,
        category: true,
        tags: true,
      },
    })

    res.json(updatedStream)
  } catch (error) {
    console.error('Update stream error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Get streamer dashboard data
router.get('/dashboard/stats', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: {
        stream: {
          include: {
            category: true,
          },
        },
        subscribers: {
          select: {
            tier: true,
            price: true,
            createdAt: true,
            subscriber: {
              select: {
                username: true,
                displayName: true,
              },
            },
          },
        },
        receivedDonations: {
          select: {
            amount: true,
            message: true,
            createdAt: true,
            donor: {
              select: {
                username: true,
                displayName: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        _count: {
          select: {
            subscribers: true,
            receivedDonations: true,
          },
        },
      },
    })

    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    // Calculate total revenue
    const totalDonations = user.receivedDonations.reduce((sum, d) => sum + d.amount, 0)
    const totalSubscriptions = user.subscribers.reduce((sum, s) => sum + s.price, 0)

    res.json({
      user: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        streamKey: user.streamKey,
        isLive: user.isLive,
      },
      stream: user.stream,
      stats: {
        subscriberCount: user._count.subscribers,
        donationCount: user._count.receivedDonations,
        totalRevenue: totalDonations + totalSubscriptions,
        totalDonations,
        totalSubscriptions,
      },
      recentSubscribers: user.subscribers.slice(0, 5),
      recentDonations: user.receivedDonations,
    })
  } catch (error) {
    console.error('Get dashboard stats error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
