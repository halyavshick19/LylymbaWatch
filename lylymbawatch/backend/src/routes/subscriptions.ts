import { Router } from 'express'
import { prisma } from '../lib/prisma'
import { authMiddleware, AuthRequest } from '../middleware/auth'

const router = Router()

// Subscribe to a streamer
router.post('/subscribe', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { streamerUsername, tier = 1 } = req.body

    if (!streamerUsername) {
      return res.status(400).json({ error: 'Streamer username is required' })
    }

    // Find streamer
    const streamer = await prisma.user.findUnique({
      where: { username: streamerUsername },
    })

    if (!streamer) {
      return res.status(404).json({ error: 'Streamer not found' })
    }

    // Prevent self-subscription
    if (streamer.id === req.user!.id) {
      return res.status(400).json({ error: 'Cannot subscribe to yourself' })
    }

    // Define tier prices
    const tierPrices: Record<number, number> = {
      1: 4.99,
      2: 9.99,
      3: 24.99,
    }

    const price = tierPrices[tier] || tierPrices[1]

    // Create or update subscription
    const subscription = await prisma.subscription.upsert({
      where: {
        subscriberId_streamerId: {
          subscriberId: req.user!.id,
          streamerId: streamer.id,
        },
      },
      update: {
        tier,
        price,
      },
      create: {
        subscriberId: req.user!.id,
        streamerId: streamer.id,
        tier,
        price,
      },
      include: {
        subscriber: {
          select: {
            username: true,
            displayName: true,
            avatarUrl: true,
          },
        },
        streamer: {
          select: {
            username: true,
            displayName: true,
          },
        },
      },
    })

    res.json(subscription)
  } catch (error) {
    console.error('Subscribe error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Unsubscribe from a streamer
router.delete('/unsubscribe/:streamerUsername', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { streamerUsername } = req.params

    const streamer = await prisma.user.findUnique({
      where: { username: streamerUsername },
    })

    if (!streamer) {
      return res.status(404).json({ error: 'Streamer not found' })
    }

    await prisma.subscription.deleteMany({
      where: {
        subscriberId: req.user!.id,
        streamerId: streamer.id,
      },
    })

    res.json({ message: 'Successfully unsubscribed' })
  } catch (error) {
    console.error('Unsubscribe error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Get streamer's subscribers
router.get('/subscribers/:username', async (req, res) => {
  try {
    const { username } = req.params

    const streamer = await prisma.user.findUnique({
      where: { username },
    })

    if (!streamer) {
      return res.status(404).json({ error: 'Streamer not found' })
    }

    const subscriptions = await prisma.subscription.findMany({
      where: { streamerId: streamer.id },
      include: {
        subscriber: {
          select: {
            username: true,
            displayName: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    res.json(subscriptions)
  } catch (error) {
    console.error('Get subscribers error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Check if user is subscribed to a streamer
router.get('/check/:streamerUsername', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { streamerUsername } = req.params

    const streamer = await prisma.user.findUnique({
      where: { username: streamerUsername },
    })

    if (!streamer) {
      return res.status(404).json({ error: 'Streamer not found' })
    }

    const subscription = await prisma.subscription.findUnique({
      where: {
        subscriberId_streamerId: {
          subscriberId: req.user!.id,
          streamerId: streamer.id,
        },
      },
    })

    res.json({ isSubscribed: !!subscription, subscription })
  } catch (error) {
    console.error('Check subscription error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
