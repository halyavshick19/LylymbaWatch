import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // Create categories
  const categories = [
    { name: 'Just Chatting', slug: 'just-chatting' },
    { name: 'Gaming', slug: 'gaming' },
    { name: 'Music', slug: 'music' },
    { name: 'Art', slug: 'art' },
    { name: 'Sports', slug: 'sports' },
    { name: 'Talk Shows & Podcasts', slug: 'talk-shows-podcasts' },
    { name: 'Creative', slug: 'creative' },
    { name: 'Science & Technology', slug: 'science-technology' },
  ]

  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: {},
      create: category,
    })
  }

  console.log('✅ Categories created')

  // Create test user (streamer)
  const hashedPassword = await bcrypt.hash('password123', 10)
  
  const streamer = await prisma.user.upsert({
    where: { username: 'teststreamer' },
    update: {},
    create: {
      username: 'teststreamer',
      email: 'streamer@example.com',
      password: hashedPassword,
      displayName: 'Test Streamer',
      bio: 'Welcome to my channel! I stream gaming and just chatting content.',
      avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=teststreamer',
      bannerUrl: 'https://picsum.photos/seed/banner/1200/400',
      streamKey: 'test-stream-key',
      isLive: false,
    },
  })

  console.log('✅ Test streamer created:', streamer.username)

  // Create test user (viewer)
  const viewer = await prisma.user.upsert({
    where: { username: 'viewer' },
    update: {},
    create: {
      username: 'viewer',
      email: 'viewer@example.com',
      password: hashedPassword,
      displayName: 'Regular Viewer',
      avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=viewer',
    },
  })

  console.log('✅ Test viewer created:', viewer.username)

  // Create a test stream
  const justChattingCategory = await prisma.category.findUnique({
    where: { slug: 'just-chatting' },
  })

  if (justChattingCategory) {
    await prisma.stream.upsert({
      where: { userId: streamer.id },
      update: {
        title: 'Chill Stream - Come Hang Out!',
        description: 'Just chatting with viewers and playing some games.',
        categoryId: justChattingCategory.id,
      },
      create: {
        title: 'Chill Stream - Come Hang Out!',
        description: 'Just chatting with viewers and playing some games.',
        userId: streamer.id,
        categoryId: justChattingCategory.id,
        isLive: false,
        viewerCount: 0,
      },
    })

    console.log('✅ Test stream created')
  }

  // Create tags
  const tagNames = ['English', 'Chill', 'Interactive', 'Newbie Friendly', 'Late Night']
  
  for (const tagName of tagNames) {
    await prisma.tag.upsert({
      where: { name: tagName },
      update: {},
      create: { name: tagName },
    })
  }

  console.log('✅ Tags created')

  console.log('🎉 Seeding completed!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
