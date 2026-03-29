import { Router } from 'express'
import { prisma } from '../lib/prisma'
import { authMiddleware, AuthRequest } from '../middleware/auth'

const router = Router()

// Create donation
router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { amount, message, streamerUsername } = req.body

    if (!amount || !streamerUsername || amount <= 0) {
      return res.status(400).json({ error: 'Valid amount and streamer username are required' })
    }

    // Find streamer
    const streamer = await prisma.user.findUnique({
      where: { username: streamerUsername },
    })

    if (!streamer) {
      return res.status(404).json({ error: 'Streamer not found' })
    }

    // Create donation
    const donation = await prisma.donation.create({
      data: {
        amount: parseFloat(amount),
        message: message || null,
        donorId: req.user!.id,
        streamerId: streamer.id,
      },
      include: {
        donor: {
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

    res.status(201).json(donation)
  } catch (error) {
    console.error('Create donation error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Get donations for a streamer
router.get('/streamer/:username', async (req, res) => {
  try {
    const { username } = req.params
    const { limit = 10 } = req.query

    const streamer = await prisma.user.findUnique({
      where: { username },
    })

    if (!streamer) {
      return res.status(404).json({ error: 'Streamer not found' })
    }

    const donations = await prisma.donation.findMany({
      where: { streamerId: streamer.id },
      include: {
        donor: {
          select: {
            username: true,
            displayName: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: parseInt(limit as string),
    })

    res.json(donations)
  } catch (error) {
    console.error('Get donations error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Get user's donations
router.get('/my-donations', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const donations = await prisma.donation.findMany({
      where: { donorId: req.user!.id },
      include: {
        streamer: {
          select: {
            username: true,
            displayName: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    res.json(donations)
  } catch (error) {
    console.error('Get my donations error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
