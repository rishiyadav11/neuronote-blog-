import { Hono } from 'hono'
import { cors } from 'hono/cors'
import type { Db } from './db'
import { postRouter } from './routes/posts'
import { userRouter } from './routes/user'
import type { AppEnv } from './types'

export const createApp = (getDb: (url: string) => Db) => {
  const app = new Hono<AppEnv>()

  // Tokens travel in the Authorization header, not a cookie, so any origin is safe.
  app.use('*', cors())
  app.get('/', (c) => c.json({ status: 'ok' }))

  app.use('/api/*', async (c, next) => {
    c.set('db', getDb(c.env.DATABASE_URL))
    await next()
  })
  app.route('/api/v1/user', userRouter)
  app.route('/api/v1/book', postRouter)

  app.onError((error, c) => {
    console.error(error)
    return c.json({ error: 'Something went wrong' }, 500)
  })
  return app
}
