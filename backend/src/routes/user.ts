import bcrypt from 'bcryptjs'
import { Hono } from 'hono'
import { signinSchema, signupSchema } from 'nauronotescommon'
import { createToken } from '../auth'
import type { AppEnv } from '../types'

const UNIQUE_VIOLATION = 'P2002'

export const userRouter = new Hono<AppEnv>()

userRouter.post('/signup', async (c) => {
  const parsed = signupSchema.safeParse(await c.req.json().catch(() => null))
  if (!parsed.success) {
    return c.json({ error: 'Enter a name, a valid email and a password of 6 or more characters' }, 400)
  }

  const { email, name, password } = parsed.data
  try {
    const user = await c.var.db.user.create({
      data: { email, name, password: await bcrypt.hash(password, 10) },
    })
    return c.json({ jwt: await createToken(user.id, c.env.JWT_SECRET) }, 201)
  } catch (error) {
    if ((error as { code?: string }).code === UNIQUE_VIOLATION) {
      return c.json({ error: 'That email already has an account' }, 409)
    }
    throw error
  }
})

userRouter.post('/signin', async (c) => {
  const parsed = signinSchema.safeParse(await c.req.json().catch(() => null))
  if (!parsed.success) return c.json({ error: 'Enter your email and password' }, 400)

  const { email, password } = parsed.data
  const user = await c.var.db.user.findUnique({ where: { email } })

  // One message for both cases, so this can't be used to find registered emails.
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return c.json({ error: 'Wrong email or password' }, 401)
  }
  return c.json({ jwt: await createToken(user.id, c.env.JWT_SECRET) })
})
