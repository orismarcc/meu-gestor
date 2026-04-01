import { FastifyInstance } from 'fastify'
import { authenticate } from '../../shared/middleware/auth'
import { generateInsights } from './insights.service'

export async function insightsRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authenticate)

  app.get('/', async (request, reply) => {
    const user = request.user as { sub: string }
    const insights = await generateInsights(user.sub)
    return reply.send({ insights })
  })
}
