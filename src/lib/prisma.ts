import { PrismaClient } from '@prisma/client'

const prismaClientSingleton = () => {
  const client = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL || "file:./database.sqlite",
      },
    },
  });

  // Automatically migrate the database schema by adding missing columns
  // If the column already exists, the SQLite query throws an error, which we catch and ignore safely.
  client.$executeRawUnsafe(`ALTER TABLE customers ADD COLUMN nickname TEXT`).catch(() => {});

  return client;
}

declare global {
  var prismaGlobal: undefined | ReturnType<typeof prismaClientSingleton>
}

const prisma = globalThis.prismaGlobal ?? prismaClientSingleton()

export default prisma

if (process.env.NODE_ENV !== 'production') globalThis.prismaGlobal = prisma
