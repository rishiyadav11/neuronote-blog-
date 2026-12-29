import { Hono } from 'hono'
import { z } from 'zod'
import { requireAuth } from '../auth'
import type { AppEnv } from '../types'

const postSchema = z.object({
  title: z.string().trim().min(1).max(200),
  content: z.string().trim().min(1).max(50_000),
  media: z.string().url().startsWith('https://').nullish(),
})

const publicFields = {
  id: true,
  title: true,
  content: true,
  media: true,
  createdAt: true,
  authorId: true,
  author: { select: { name: true } },
} as const

export const postRouter = new Hono<AppEnv>()

postRouter.get('/bulk', async (c) => {
  const posts = await c.var.db.post.findMany({
    where: { published: true },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: publicFields,
  })
  return c.json(posts)
})

postRouter.get('/:id', async (c) => {
  const post = await c.var.db.post.findFirst({
    where: { id: c.req.param('id'), published: true },
    select: publicFields,
  })
  return post ? c.json(post) : c.json({ error: 'Post not found' }, 404)
})

postRouter.post('/add', requireAuth, async (c) => {
  const parsed = postSchema.safeParse(await c.req.json().catch(() => null))
  if (!parsed.success) return c.json({ error: 'A post needs a title and some text' }, 400)

  const { title, content, media } = parsed.data
  const post = await c.var.db.post.create({
    data: { title, content, media: media ?? undefined, published: true, authorId: c.var.userId },
  })
  return c.json({ id: post.id }, 201)
})

// updateMany and deleteMany take the author in the filter, so ownership is
// checked by the same query that makes the change.
postRouter.put('/:id', requireAuth, async (c) => {
  const parsed = postSchema.safeParse(await c.req.json().catch(() => null))
  if (!parsed.success) return c.json({ error: 'A post needs a title and some text' }, 400)

  const { title, content, media } = parsed.data
  const { count } = await c.var.db.post.updateMany({
    where: { id: c.req.param('id'), authorId: c.var.userId },
    data: { title, content, media: media ?? undefined },
  })
  return count ? c.json({ id: c.req.param('id') }) : c.json({ error: 'Post not found' }, 404)
})

postRouter.delete('/:id', requireAuth, async (c) => {
  const { count } = await c.var.db.post.deleteMany({
    where: { id: c.req.param('id'), authorId: c.var.userId },
  })
  return count ? c.json({ id: c.req.param('id') }) : c.json({ error: 'Post not found' }, 404)
})
