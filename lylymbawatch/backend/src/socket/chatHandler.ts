import { Server, Socket } from 'socket.io'
import { prisma } from '../lib/prisma'
import { getRedisClient } from '../lib/redis'

interface ChatMessage {
  id: string
  content: string
  userId: string
  streamId: string
  user: {
    username: string
    displayName: string
    avatarUrl?: string | null
  }
  createdAt: Date
}

interface DonationMessage {
  type: 'donation'
  amount: number
  message: string
  donor: {
    username: string
    displayName: string
    avatarUrl?: string | null
  }
  createdAt: Date
}

export function setupSocketIO(io: Server) {
  io.on('connection', (socket: Socket) => {
    console.log('🔌 Client connected:', socket.id)

    // Join a stream room
    socket.on('stream:join', async (streamId: string) => {
      socket.join(streamId)
      console.log(`Client ${socket.id} joined stream ${streamId}`)

      // Update viewer count in Redis
      try {
        const redis = await getRedisClient()
        const key = `stream:${streamId}:viewers`
        await redis.sAdd(key, socket.id)
        const viewerCount = await redis.sCard(key)

        // Update database periodically (every 10 viewers or so)
        await prisma.stream.update({
          where: { id: streamId },
          data: { viewerCount },
        })

        // Broadcast updated viewer count
        io.to(streamId).emit('viewers:update', viewerCount)
      } catch (error) {
        console.error('Error updating viewer count:', error)
      }
    })

    // Leave a stream room
    socket.on('stream:leave', async (streamId: string) => {
      socket.leave(streamId)
      console.log(`Client ${socket.id} left stream ${streamId}`)

      try {
        const redis = await getRedisClient()
        const key = `stream:${streamId}:viewers`
        await redis.sRem(key, socket.id)
        const viewerCount = await redis.sCard(key)

        await prisma.stream.update({
          where: { id: streamId },
          data: { viewerCount },
        })

        io.to(streamId).emit('viewers:update', viewerCount)
      } catch (error) {
        console.error('Error updating viewer count:', error)
      }
    })

    // Send chat message
    socket.on('chat:message', async (data: { streamId: string; content: string; userId: string }) => {
      try {
        const { streamId, content, userId } = data

        if (!content || !content.trim()) {
          return
        }

        // Save message to database
        const message = await prisma.chatMessage.create({
          data: {
            content: content.trim(),
            streamId,
            userId,
          },
          include: {
            user: {
              select: {
                username: true,
                displayName: true,
                avatarUrl: true,
              },
            },
          },
        })

        // Broadcast message to all clients in the stream room
        io.to(streamId).emit('chat:receive', message)
      } catch (error) {
        console.error('Error saving chat message:', error)
        socket.emit('chat:error', { error: 'Failed to send message' })
      }
    })

    // Send donation notification
    socket.on('chat:donation', async (data: { 
      streamId: string
      amount: number
      message: string
      donorId: string
    }) => {
      try {
        const { streamId, amount, message, donorId } = data

        // Get donor info
        const donor = await prisma.user.findUnique({
          where: { id: donorId },
          select: {
            username: true,
            displayName: true,
            avatarUrl: true,
          },
        })

        if (!donor) {
          return
        }

        const donationMessage: DonationMessage = {
          type: 'donation',
          amount,
          message,
          donor: {
            username: donor.username,
            displayName: donor.displayName,
            avatarUrl: donor.avatarUrl,
          },
          createdAt: new Date(),
        }

        // Broadcast donation to all clients in the stream room
        io.to(streamId).emit('chat:donation', donationMessage)
      } catch (error) {
        console.error('Error sending donation:', error)
      }
    })

    // Get recent chat messages
    socket.on('chat:history', async (data: { streamId: string; limit?: number }) => {
      try {
        const { streamId, limit = 50 } = data

        const messages = await prisma.chatMessage.findMany({
          where: { streamId },
          include: {
            user: {
              select: {
                username: true,
                displayName: true,
                avatarUrl: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: limit,
        })

        // Send in reverse order (oldest first)
        socket.emit('chat:history', messages.reverse())
      } catch (error) {
        console.error('Error fetching chat history:', error)
      }
    })

    // Handle disconnect
    socket.on('disconnect', async () => {
      console.log('🔌 Client disconnected:', socket.id)

      // Remove from all stream rooms and update viewer counts
      try {
        const redis = await getRedisClient()
        const rooms = Array.from(socket.rooms)

        for (const roomId of rooms) {
          if (roomId !== socket.id) {
            const key = `stream:${roomId}:viewers`
            await redis.sRem(key, socket.id)
            const viewerCount = await redis.sCard(key)

            await prisma.stream.update({
              where: { id: roomId },
              data: { viewerCount },
            }).catch(() => {})

            io.to(roomId).emit('viewers:update', viewerCount)
          }
        }
      } catch (error) {
        console.error('Error cleaning up on disconnect:', error)
      }
    })
  })

  console.log('🎧 Socket.IO server initialized')
}
