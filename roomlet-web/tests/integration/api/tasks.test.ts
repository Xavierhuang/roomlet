import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { POST, GET } from '@/app/api/v1/tasks/route'
import { GET as GET_TASK } from '@/app/api/v1/tasks/[id]/route'
import { createMockRequest, cleanupTestData, createTestUser, createTestTask } from '../helpers'

// Mock authentication
vi.mock('@/lib/auth-helpers', async () => {
  const actual = await vi.importActual('@/lib/auth-helpers')
  return {
    ...actual,
    requireAuth: vi.fn(),
    getCurrentUser: vi.fn(),
  }
})

// Mock rate limiting
vi.mock('@/lib/rate-limit', async () => {
  const actual = await vi.importActual('@/lib/rate-limit')
  return {
    ...actual,
    rateLimit: vi.fn().mockResolvedValue(null), // No rate limit by default
    rateLimitConfigs: {
      task: { max: 10, window: 60000 },
    },
  }
})

describe('Tasks API Integration Tests', () => {
  let client: any
  let worker: any

  beforeEach(async () => {
    await cleanupTestData()
    client = await createTestUser({ email: 'client@test.com', role: 'CLIENT' })
    worker = await createTestUser({ email: 'worker@test.com', role: 'WORKER' })
  })

  afterEach(async () => {
    await cleanupTestData()
  })

  describe('POST /api/v1/tasks', () => {
    it('should create a task with all fields', async () => {
      const { requireAuth } = await import('@/lib/auth-helpers')
      vi.mocked(requireAuth).mockResolvedValue(client)

      const request = createMockRequest('http://localhost/api/v1/tasks', {
        method: 'POST',
        body: {
          title: 'Fix React Component Bug',
          description: 'Need help fixing a bug in my React component that causes crashes',
          category: 'Bug Fix',
          subcategory: 'Frontend',
          type: 'VIRTUAL',
          budget: 500.00,
          estimatedDurationMins: 120,
          scheduledAt: new Date(Date.now() + 86400000).toISOString(), // Tomorrow
        },
      })

      const response = await POST(request)
      expect(response.status).toBe(201)

      const data = await response.json()
      expect(data.title).toBe('Fix React Component Bug')
      expect(data.description).toBe('Need help fixing a bug in my React component that causes crashes')
      expect(data.category).toBe('Bug Fix')
      expect(data.subcategory).toBe('Frontend')
      expect(data.type).toBe('VIRTUAL')
      expect(data.price).toBe(500.00) // budget should map to price
      expect(data.estimatedDurationMins).toBe(120)
      expect(data.clientId).toBe(client.id)
      expect(data.status).toBe('OPEN')
      expect(data.scheduledAt).toBeTruthy()
    })

    it('should create a task with in-person location', async () => {
      const { requireAuth } = await import('@/lib/auth-helpers')
      vi.mocked(requireAuth).mockResolvedValue(client)

      const request = createMockRequest('http://localhost/api/v1/tasks', {
        method: 'POST',
        body: {
          title: 'On-site Setup',
          description: 'Need help setting up servers on-site',
          category: 'DevOps',
          type: 'IN_PERSON',
          address: '123 Main St, San Francisco, CA 94102',
          lat: 37.7749,
          lng: -122.4194,
          budget: 1000.00,
        },
      })

      const response = await POST(request)
      expect(response.status).toBe(201)

      const data = await response.json()
      expect(data.type).toBe('IN_PERSON')
      expect(data.address).toBe('123 Main St, San Francisco, CA 94102')
      expect(data.addressLat).toBe(37.7749)
      expect(data.addressLng).toBe(-122.4194)
      expect(data.price).toBe(1000.00)
    })

    it('should create a task with minimal required fields', async () => {
      const { requireAuth } = await import('@/lib/auth-helpers')
      vi.mocked(requireAuth).mockResolvedValue(client)

      const request = createMockRequest('http://localhost/api/v1/tasks', {
        method: 'POST',
        body: {
          title: 'Simple Task',
          description: 'Simple description',
          category: 'Web Development',
        },
      })

      const response = await POST(request)
      expect(response.status).toBe(201)

      const data = await response.json()
      expect(data.title).toBe('Simple Task')
      expect(data.type).toBe('VIRTUAL') // Default type
      expect(data.status).toBe('OPEN')
      expect(data.price).toBeNull() // No budget provided
    })

    it('should reject task creation from non-clients', async () => {
      const { requireAuth } = await import('@/lib/auth-helpers')
      vi.mocked(requireAuth).mockResolvedValue(worker)

      const request = createMockRequest('http://localhost/api/v1/tasks', {
        method: 'POST',
        body: {
          title: 'Test Task',
          description: 'Task description',
          category: 'test',
        },
      })

      const response = await POST(request)
      expect(response.status).toBe(403)
      
      const data = await response.json()
      expect(data.error).toContain('Only clients can post tasks')
    })

    it('should reject task creation from admins', async () => {
      const { requireAuth } = await import('@/lib/auth-helpers')
      const admin = await createTestUser({ email: 'admin@test.com', role: 'ADMIN' })
      vi.mocked(requireAuth).mockResolvedValue(admin)

      const request = createMockRequest('http://localhost/api/v1/tasks', {
        method: 'POST',
        body: {
          title: 'Test Task',
          description: 'Task description',
          category: 'test',
        },
      })

      const response = await POST(request)
      expect(response.status).toBe(403)
    })

    it('should validate required fields', async () => {
      const { requireAuth } = await import('@/lib/auth-helpers')
      vi.mocked(requireAuth).mockResolvedValue(client)

      const request = createMockRequest('http://localhost/api/v1/tasks', {
        method: 'POST',
        body: {
          // Missing required fields
        },
      })

      const response = await POST(request)
      expect(response.status).toBe(400)
      
      const data = await response.json()
      expect(data.error).toBeTruthy()
    })

    it('should validate title is required', async () => {
      const { requireAuth } = await import('@/lib/auth-helpers')
      vi.mocked(requireAuth).mockResolvedValue(client)

      const request = createMockRequest('http://localhost/api/v1/tasks', {
        method: 'POST',
        body: {
          description: 'Description without title',
          category: 'test',
        },
      })

      const response = await POST(request)
      expect(response.status).toBe(400)
    })

    it('should validate description is required', async () => {
      const { requireAuth } = await import('@/lib/auth-helpers')
      vi.mocked(requireAuth).mockResolvedValue(client)

      const request = createMockRequest('http://localhost/api/v1/tasks', {
        method: 'POST',
        body: {
          title: 'Title without description',
          category: 'test',
        },
      })

      const response = await POST(request)
      expect(response.status).toBe(400)
    })

    it('should validate category is required', async () => {
      const { requireAuth } = await import('@/lib/auth-helpers')
      vi.mocked(requireAuth).mockResolvedValue(client)

      const request = createMockRequest('http://localhost/api/v1/tasks', {
        method: 'POST',
        body: {
          title: 'Title',
          description: 'Description',
        },
      })

      const response = await POST(request)
      expect(response.status).toBe(400)
    })

    it('should sanitize text fields', async () => {
      const { requireAuth } = await import('@/lib/auth-helpers')
      vi.mocked(requireAuth).mockResolvedValue(client)

      const request = createMockRequest('http://localhost/api/v1/tasks', {
        method: 'POST',
        body: {
          title: '<script>alert("xss")</script>Safe Title',
          description: '<img src=x onerror=alert(1)>Safe description',
          category: 'Web Development',
        },
      })

      const response = await POST(request)
      expect(response.status).toBe(201)

      const data = await response.json()
      // Should sanitize HTML/scripts
      expect(data.title).not.toContain('<script>')
      expect(data.description).not.toContain('<img')
    })

    it('should enforce rate limiting', async () => {
      const { requireAuth } = await import('@/lib/auth-helpers')
      vi.mocked(requireAuth).mockResolvedValue(client)

      // Make multiple requests quickly
      const requests = Array.from({ length: 11 }, () =>
        createMockRequest('http://localhost/api/v1/tasks', {
          method: 'POST',
          body: {
            title: 'Test Task',
            description: 'Description',
            category: 'test',
          },
        })
      )

      const responses = await Promise.all(requests.map(req => POST(req)))
      
      // At least one should be rate limited
      const rateLimited = responses.some(res => res.status === 429)
      expect(rateLimited).toBe(true)
    })
  })

  describe('GET /api/v1/tasks', () => {
    it('should return tasks', async () => {
      const { getCurrentUser } = await import('@/lib/auth-helpers')
      vi.mocked(getCurrentUser).mockResolvedValue(client)

      // Create some tasks
      await createTestTask({
        clientId: client.id,
        title: 'Task 1',
        description: 'Desc 1',
        status: 'OPEN',
      })
      await createTestTask({
        clientId: client.id,
        title: 'Task 2',
        description: 'Desc 2',
        status: 'OPEN',
      })

      const request = createMockRequest('http://localhost/api/v1/tasks?status=OPEN')

      const response = await GET(request)
      expect(response.status).toBe(200)

      const data = await response.json()
      expect(Array.isArray(data)).toBe(true)
      expect(data.length).toBeGreaterThan(0)
    })

    it('should filter by status', async () => {
      const { getCurrentUser } = await import('@/lib/auth-helpers')
      vi.mocked(getCurrentUser).mockResolvedValue(client)

      await createTestTask({
        clientId: client.id,
        title: 'Open Task',
        description: 'Desc',
        status: 'OPEN',
      })
      await createTestTask({
        clientId: client.id,
        title: 'Completed Task',
        description: 'Desc',
        status: 'COMPLETED',
      })

      const request = createMockRequest('http://localhost/api/v1/tasks?status=OPEN')

      const response = await GET(request)
      const data = await response.json()

      expect(data.every((t: any) => t.status === 'OPEN')).toBe(true)
    })
  })

  describe('GET /api/v1/tasks/[id]', () => {
    it('should return task for authorized user', async () => {
      const { getCurrentUser } = await import('@/lib/auth-helpers')
      vi.mocked(getCurrentUser).mockResolvedValue(client)

      const task = await createTestTask({
        clientId: client.id,
        title: 'Test Task',
        description: 'Description',
      })

      const request = createMockRequest(`http://localhost/api/v1/tasks/${task.id}`)

      const response = await GET_TASK(request, { params: { id: task.id } })
      expect(response.status).toBe(200)

      const data = await response.json()
      expect(data.id).toBe(task.id)
      expect(data.title).toBe('Test Task')
    })

    it('should reject unauthorized access', async () => {
      const { getCurrentUser } = await import('@/lib/auth-helpers')
      vi.mocked(getCurrentUser).mockResolvedValue(null)

      const task = await createTestTask({
        clientId: client.id,
        title: 'Test Task',
        description: 'Description',
      })

      const request = createMockRequest(`http://localhost/api/v1/tasks/${task.id}`)

      const response = await GET_TASK(request, { params: { id: task.id } })
      expect(response.status).toBe(401)
    })

    it('should enforce rate limiting', async () => {
      const { getCurrentUser } = await import('@/lib/auth-helpers')
      vi.mocked(getCurrentUser).mockResolvedValue(client)

      const task = await createTestTask({
        clientId: client.id,
        title: 'Test Task',
        description: 'Description',
      })

      // Make many requests quickly
      const requests = Array.from({ length: 101 }, () =>
        createMockRequest(`http://localhost/api/v1/tasks/${task.id}`)
      )

      const responses = await Promise.all(
        requests.map(req => GET_TASK(req, { params: { id: task.id } }))
      )

      // At least one should be rate limited
      const rateLimited = responses.some(res => res.status === 429)
      expect(rateLimited).toBe(true)
    })
  })
})







