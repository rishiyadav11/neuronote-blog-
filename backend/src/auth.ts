import { createMiddleware } from 'hono/factory'
import { sign, verify } from 'hono/jwt'
import type { AppEnv } from './types'

const WEEK = 60 * 60 * 24 * 7

export const createToken = (userId: string, secret: string) =>
  sign({ id: userId, exp: Math.floor(Date.now() / 1000) + WEEK }, secret, 'HS256')

export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
  const [scheme, token] = (c.req.header('Authorization') ?? '').split(' ')
  if (scheme !== 'Bearer' || !token) {
    return c.json({ error: 'Sign in to continue' }, 401)
  }
  try {
    const payload = await verify(token, c.env.JWT_SECRET, 'HS256')
    c.set('userId', String(payload.id))
  } catch {
    return c.json({ error: 'Your session has expired. Sign in again.' }, 401)
  }
  await next()
})
