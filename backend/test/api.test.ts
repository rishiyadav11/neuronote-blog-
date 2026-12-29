import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { sign } from 'hono/jwt'
import { createApp } from '../src/app'

const env = { DATABASE_URL: 'test', JWT_SECRET: 'test-secret' }
type Row = Record<string, any>
let users: Row[] = []
let posts: Row[] = []

const matches = (where: Row) => (row: Row) =>
  Object.entries(where).every(([key, value]) => row[key] === value)

// Covers only the Prisma calls the routes make.
const db = {
  user: {
    create: async ({ data }: Row) => {
      if (users.some((u) => u.email === data.email)) throw Object.assign(new Error(), { code: 'P2002' })
      const user = { id: `u${users.length + 1}`, ...data }
      users.push(user)
      return user
    },
    findUnique: async ({ where }: Row) => users.find(matches(where)) ?? null,
  },
  post: {
    create: async ({ data }: Row) => {
      const post = { id: `p${posts.length + 1}`, ...data }
      posts.push(post)
      return post
    },
    findMany: async ({ where }: Row) => posts.filter(matches(where)),
    findFirst: async ({ where }: Row) => posts.find(matches(where)) ?? null,
    updateMany: async ({ where, data }: Row) => {
      const found = posts.filter(matches(where))
      found.forEach((p) => Object.assign(p, data))
      return { count: found.length }
    },
    deleteMany: async ({ where }: Row) => {
      const before = posts.length
      posts = posts.filter((p) => !matches(where)(p))
      return { count: before - posts.length }
    },
  },
}

const app = createApp(() => db as any)
const call = async (method: string, path: string, body?: unknown, token?: string) => {
  const res = await app.request(`/api/v1${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  }, env)
  return { status: res.status, body: (await res.json()) as Row }
}
const signup = async (name: string) =>
  (await call('POST', '/user/signup', { name, email: `${name}@example.com`, password: 'secret1' })).body.jwt as string

beforeEach(() => { users = []; posts = [] })

test('signs up, signs in, and never stores the plain password', async () => {
  assert.ok(await signup('asha'))
  assert.notEqual(users[0].password, 'secret1')
  assert.equal((await call('POST', '/user/signin', { email: 'asha@example.com', password: 'secret1' })).status, 200)
})

test('a taken email gets 409, and bad sign-ins look the same', async () => {
  await signup('asha')
  const again = await call('POST', '/user/signup', { name: 'x', email: 'asha@example.com', password: 'secret1' })
  assert.equal(again.status, 409)
  const wrongPassword = await call('POST', '/user/signin', { email: 'asha@example.com', password: 'nope' })
  const unknownEmail = await call('POST', '/user/signin', { email: 'no@example.com', password: 'nope' })
  assert.equal(wrongPassword.status, 401)
  assert.deepEqual(wrongPassword, unknownEmail)
})

test('writing needs a valid, unexpired token', async () => {
  const post = { title: 'Hi', content: 'Text' }
  const forged = await sign({ id: 'u1' }, 'other-secret')
  const expired = await sign({ id: 'u1', exp: 1 }, env.JWT_SECRET)
  for (const token of [undefined, 'junk', forged, expired]) {
    assert.equal((await call('POST', '/book/add', post, token)).status, 401)
  }
})

test('only the author can edit or delete a post', async () => {
  const [asha, ravi] = [await signup('asha'), await signup('ravi')]
  const { body } = await call('POST', '/book/add', { title: 'Mine', content: 'Text' }, asha)
  const edit = { title: 'Edited', content: 'Text' }

  assert.equal((await call('PUT', `/book/${body.id}`, edit, ravi)).status, 404)
  assert.equal((await call('DELETE', `/book/${body.id}`, undefined, ravi)).status, 404)
  assert.equal(posts[0].title, 'Mine')

  assert.equal((await call('PUT', `/book/${body.id}`, edit, asha)).status, 200)
  assert.equal(posts[0].title, 'Edited')
  assert.equal((await call('DELETE', `/book/${body.id}`, undefined, asha)).status, 200)
  assert.equal(posts.length, 0)
})

test('drafts stay private and invalid posts are rejected', async () => {
  const token = await signup('asha')
  posts.push({ id: 'draft', title: 'Secret', published: false })
  assert.deepEqual((await call('GET', '/book/bulk')).body, [])
  assert.equal((await call('GET', '/book/draft')).status, 404)
  assert.equal((await call('POST', '/book/add', { title: ' ', content: 'x' }, token)).status, 400)
  assert.equal((await call('POST', '/book/add', { title: 'a', content: 'x', media: 'javascript:alert(1)' }, token)).status, 400)
})
