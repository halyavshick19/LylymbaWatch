import express from 'express'
import cors from 'cors'
import http from 'http'
import { Server } from 'socket.io'
import dotenv from 'dotenv'

// Load environment variables
dotenv.config()

// Import routes
import authRoutes from './routes/auth'
import streamRoutes from './routes/streams'
import userRoutes from './routes/users'
import categoryRoutes from './routes/categories'
import donationRoutes from './routes/donations'
import subscriptionRoutes from './routes/subscriptions'

// Import socket handler
import { setupSocketIO } from './socket/chatHandler'

// Import media server
import { startMediaServer } from './mediaServer'

// Import database cleanup
import { disconnectRedis } from './lib/redis'
import { prisma } from './lib/prisma'

const app = express()
const PORT = process.env.PORT || 4000

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true,
}))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// API Routes
app.use('/api/auth', authRoutes)
app.use('/api/streams', streamRoutes)
app.use('/api/users', userRoutes)
app.use('/api/categories', categoryRoutes)
app.use('/api/donations', donationRoutes)
app.use('/api/subscriptions', subscriptionRoutes)

// Create HTTP server
const server = http.createServer(app)

// Setup Socket.IO
const io = new Server(server, {
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:3001'],
    methods: ['GET', 'POST'],
    credentials: true,
  },
})

setupSocketIO(io)

// Start Media Server (RTMP/HLS)
startMediaServer()

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down gracefully...')
  
  try {
    await disconnectRedis()
    await prisma.$disconnect()
    server.close(() => {
      console.log('✅ Server closed')
      process.exit(0)
    })
  } catch (error) {
    console.error('Error during shutdown:', error)
    process.exit(1)
  }
})

// Start server
server.listen(PORT, () => {
  console.log(`🚀 LylymbaWatch API server running on http://localhost:${PORT}`)
  console.log(`📡 Socket.IO server ready`)
  console.log(`🎥 HLS streams available at http://localhost:${process.env.HLS_PORT || 8888}`)
})

export default app
