const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error || 'Something went wrong')
  }

  return data
}

// Auth
export async function login(email: string, password: string) {
  return fetchApi('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export async function register(username: string, email: string, password: string, displayName: string) {
  return fetchApi('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username, email, password, displayName }),
  })
}

export async function getCurrentUser(token: string) {
  return fetchApi('/api/auth/me', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
}

// Streams
export async function getStreams(params?: { category?: string; search?: string; liveOnly?: boolean }) {
  const queryString = new URLSearchParams()
  if (params?.category) queryString.append('category', params.category)
  if (params?.search) queryString.append('search', params.search)
  if (params?.liveOnly) queryString.append('liveOnly', String(params.liveOnly))
  
  return fetchApi(`/api/streams${queryString.toString() ? `?${queryString.toString()}` : ''}`)
}

export async function getStreamByUsername(username: string) {
  return fetchApi(`/api/streams/user/${username}`)
}

export async function createStream(token: string, data: { title: string; description?: string; categoryId: string; tags?: string[] }) {
  return fetchApi('/api/streams', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })
}

// Users
export async function getUserProfile(username: string) {
  return fetchApi(`/api/users/${username}`)
}

export async function getDashboardStats(token: string) {
  return fetchApi('/api/users/dashboard/stats', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
}

// Categories
export async function getCategories() {
  return fetchApi('/api/categories')
}

export async function getCategoryBySlug(slug: string) {
  return fetchApi(`/api/categories/${slug}`)
}

// Donations
export async function createDonation(token: string, data: { amount: number; message?: string; streamerUsername: string }) {
  return fetchApi('/api/donations', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })
}

export async function getStreamerDonations(username: string, limit?: number) {
  const queryString = limit ? `?limit=${limit}` : ''
  return fetchApi(`/api/donations/streamer/${username}${queryString}`)
}

// Subscriptions
export async function subscribe(token: string, streamerUsername: string, tier?: number) {
  return fetchApi('/api/subscriptions/subscribe', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ streamerUsername, tier }),
  })
}

export async function checkSubscription(token: string, streamerUsername: string) {
  return fetchApi(`/api/subscriptions/check/${streamerUsername}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
}
