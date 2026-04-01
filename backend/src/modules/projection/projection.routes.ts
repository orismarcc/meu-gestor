import { FastifyInstance } from 'fastify'
import { authenticate } from '../../shared/middleware/auth'
import { generateProjection, simulateGoalProjection } from './projection.service'

export async function projectionRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authenticate)

  app.get('/', async (request, reply) => {
    const user = request.user as { sub: string }
    const query = request.query as { months?: string }
    const months = query.months ? parseInt(query.months) : 6
    const projection = await generateProjection(user.sub, Math.min(months, 24))
    return reply.send({ projection })
  })

  app.post('/simulate-goal', async (request, reply) => {
    const user = request.user as { sub: string }
    const body = request.body as { targetAmount: number; monthlyContribution: number }
    if (!body.targetAmount || !body.monthlyContribution) {
      return reply.status(422).send({ error: 'targetAmount e monthlyContribution são obrigatórios' })
    }
    const result = await simulateGoalProjection(user.sub, body.targetAmount, body.monthlyContribution)
    return reply.send({ simulation: result })
  })
}
