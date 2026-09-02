const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const result = await prisma.$queryRaw`SELECT name, sql FROM sqlite_master WHERE type='table' OR type='index';`;
  console.log(JSON.stringify(result, null, 2));
}
main();
