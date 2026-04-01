import Fastify from 'fastify'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import jwt from '@fastify/jwt'
import rateLimit from '@fastify/rate-limit'
import { env } from './shared/config/env'

// Routes
import { authRoutes } from './modules/auth/auth.routes'
import { financialRoutes } from './modules/financial/financial.routes'
import { creditCardRoutes } from './modules/creditcard/creditcard.routes'
import { fixedCostsRoutes } from './modules/fixedcosts/fixedcosts.routes'
import { projectionRoutes } from './modules/projection/projection.routes'
import { agendaRoutes } from './modules/agenda/agenda.routes'
import { goalsRoutes } from './modules/goals/goals.routes'
import { chatRoutes } from './modules/chat/chat.routes'
import { insightsRoutes } from './modules/insights/insights.routes'

export async function buildApp() {
  const app = Fastify({
    logger: env.NODE_ENV === 'development',
  })

  // Security
  await app.register(helmet, { contentSecurityPolicy: false })

  // CORS
  await app.register(cors, {
    origin: env.FRONTEND_URL,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })

  // JWT
  await app.register(jwt, {
    secret: env.JWT_SECRET,
    sign: { expiresIn: env.JWT_EXPIRES_IN },
  })

  // Rate limit for chat endpoint
  await app.register(rateLimit, {
    global: false,
    max: 100,
    timeWindow: '1 minute',
  })

  // Health check
  app.get('/health', async () => ({ status: 'ok', version: '1.0.0', app: 'Meu Gestor' }))

  // Register routes
  await app.register(authRoutes, { prefix: '/api/auth' })
  await app.register(financialRoutes, { prefix: '/api/transactions' })
  await app.register(creditCardRoutes, { prefix: '/api/credit-cards' })
  await app.register(fixedCostsRoutes, { prefix: '/api/fixed-costs' })
  await app.register(projectionRoutes, { prefix: '/api/projection' })
  await app.register(agendaRoutes, { prefix: '/api/events' })
  await app.register(goalsRoutes, { prefix: '/api/goals' })
  await app.register(chatRoutes, { prefix: '/api/chat' })
  await app.register(insightsRoutes, { prefix: '/api/insights' })

  // Global error handler
  app.setErrorHandler((error, request, reply) => {
    app.log.error(error)
    reply.status(error.statusCode ?? 500).send({
      error: error.message ?? 'Internal Server Error',
    })
  })

  return app
}
