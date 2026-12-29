import type { Db } from './db'

export type AppEnv = {
  Bindings: { DATABASE_URL: string; JWT_SECRET: string }
  Variables: { db: Db; userId: string }
}
