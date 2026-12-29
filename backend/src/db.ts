import { PrismaClient } from '@prisma/client/edge'
import { withAccelerate } from '@prisma/extension-accelerate'

// Workers can't share a connection between requests, so each one gets a client.
export const createDb = (datasourceUrl: string) =>
  new PrismaClient({ datasourceUrl }).$extends(withAccelerate())

export type Db = ReturnType<typeof createDb>
