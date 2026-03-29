# LylymbaWatch 🎬

A full-featured live streaming platform similar to Twitch, built with Next.js, Express, Socket.IO, and Node Media Server.

## Features

- 🎥 **Live Streaming** - RTMP/HLS streaming support via OBS
- 💬 **Real-time Chat** - WebSocket-powered chat with Socket.IO
- 💰 **Donations** - Support your favorite streamers
- 🎟️ **Subscriptions** - 3-tier subscription system
- 📂 **Categories** - Browse streams by category
- 🌓 **Dark/Light Mode** - Beautiful lofi-themed UI
- 📱 **Responsive Design** - Works on all devices

## Tech Stack

### Frontend
- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- shadcn/ui components
- Socket.io-client
- hls.js for video playback
- Zustand for state management

### Backend
- Node.js + Express
- Socket.IO for real-time features
- Node Media Server for RTMP/HLS
- Prisma ORM
- PostgreSQL database
- Redis for caching
- JWT authentication

## Quick Start

### Prerequisites
- Node.js 18+
- Docker & Docker Compose
- FFmpeg (for transcoding)

### 1. Clone and Install

```bash
cd lylymbawatch

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Start Infrastructure

```bash
# Start PostgreSQL and Redis
docker compose up -d
```

### 3. Setup Environment Variables

```bash
# Copy example env files
cp .env.example backend/.env
cp .env.example frontend/.env.local
```

### 4. Setup Database

```bash
cd backend

# Run Prisma migrations
npm run migrate

# Seed the database with test data
npm run seed
```

### 5. Start the Application

```bash
# Terminal 1: Start backend
cd backend
npm run dev

# Terminal 2: Start frontend
cd frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Test Accounts

After seeding, you can login with:

**Streamer:**
- Username: `teststreamer`
- Email: `streamer@example.com`
- Password: `password123`

**Viewer:**
- Username: `viewer`
- Email: `viewer@example.com`
- Password: `password123`

## Streaming with OBS

1. Go to `/dashboard` after logging in
2. Copy your Stream Key
3. In OBS Studio:
   - Settings → Stream
   - Service: Custom
   - Server: `rtmp://localhost:1935/live`
   - Stream Key: Your unique key from dashboard
4. Click "Start Streaming"

## Project Structure

```
lylymbawatch/
├── frontend/           # Next.js application
│   ├── app/           # App Router pages
│   ├── components/    # React components
│   └── lib/           # Utilities and API clients
├── backend/           # Express API server
│   ├── src/
│   │   ├── routes/    # API endpoints
│   │   ├── socket/    # Socket.IO handlers
│   │   └── lib/       # Database and utilities
│   └── prisma/        # Database schema
└── docker-compose.yml # Infrastructure services
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Create account
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Streams
- `GET /api/streams` - Get all streams
- `GET /api/streams/user/:username` - Get stream by username
- `POST /api/streams` - Create/update stream (auth required)

### Users
- `GET /api/users/:username` - Get user profile
- `GET /api/users/dashboard/stats` - Get dashboard stats (auth required)

### Donations
- `POST /api/donations` - Create donation (auth required)
- `GET /api/donations/streamer/:username` - Get streamer's donations

### Subscriptions
- `POST /api/subscriptions/subscribe` - Subscribe to streamer (auth required)
- `GET /api/subscriptions/check/:username` - Check subscription status

## Socket.IO Events

### Client → Server
- `stream:join` - Join a stream room
- `stream:leave` - Leave a stream room
- `chat:message` - Send chat message
- `chat:donation` - Send donation notification

### Server → Client
- `chat:receive` - Receive chat message
- `viewers:update` - Viewer count update
- `chat:donation` - Donation notification

## Development

### Database Commands
```bash
cd backend
npm run studio      # Open Prisma Studio
npm run db:push     # Push schema to database
npm run migrate     # Run migrations
npm run seed        # Seed database
```

### Build for Production
```bash
# Build backend
cd backend
npm run build

# Build frontend
cd frontend
npm run build
```

## Troubleshooting

### FFmpeg not found
Install FFmpeg for transcoding:
```bash
# Ubuntu/Debian
sudo apt-get install ffmpeg

# macOS
brew install ffmpeg

# Windows
# Download from https://ffmpeg.org/download.html
```

### Port already in use
Change ports in `.env` files:
- Backend: `PORT=4000`
- RTMP: `RTMP_PORT=1935`
- HLS: `HLS_PORT=8888`

### Database connection error
Make sure Docker containers are running:
```bash
docker compose ps
```

## License

MIT License - feel free to use this project for learning or building your own streaming platform!

---

Built with ❤️ using Next.js, Express, and Socket.IO
