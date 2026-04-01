import 'dotenv/config'
import { buildApp } from './app'
import { env } from './shared/config/env'
import { prisma } from './shared/db/prisma'

async function main() {
  const app = await buildApp()

  try {
    await prisma.$connect()
    console.log('✅ Database connected')

    await app.listen({ port: env.PORT, host: '0.0.0.0' })
    console.log(`🚀 Meu Gestor API running on http://localhost:${env.PORT}`)
  } catch (err) {
    app.log.error(err)
    await prisma.$disconnect()
    process.exit(1)
  }
}

main()
