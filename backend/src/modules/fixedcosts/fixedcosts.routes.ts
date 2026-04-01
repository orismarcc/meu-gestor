import { FastifyInstance } from 'fastify'
import { authenticate } from '../../shared/middleware/auth'
import { AppError } from '../../shared/utils/errors'
import { createFixedCostSchema } from './fixedcosts.schema'
import { createFixedCost, getFixedCosts, updateFixedCost, deleteFixedCost } from './fixedcosts.service'

export async function fixedCostsRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authenticate)

  app.get('/', async (request, reply) => {
    const user = request.user as { sub: string }
    const query = request.query as { all?: string }
    const costs = await getFixedCosts(user.sub, query.all !== 'true')
    return reply.send({ costs })
  })

  app.post('/', async (request, reply) => {
    const user = request.user as { sub: string }
    const body = createFixedCostSchema.safeParse(request.body)
    if (!body.success) return reply.status(422).send({ error: 'Validation error', issues: body.error.flatten() })
    try {
      const cost = await createFixedCost(user.sub, body.data)
      return reply.status(201).send({ cost })
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })

  app.put('/:id', async (request, reply) => {
    const user = request.user as { sub: string }
    const { id } = request.params as { id: string }
    const body = createFixedCostSchema.partial().safeParse(request.body)
    if (!body.success) return reply.status(422).send({ error: 'Validation error', issues: body.error.flatten() })
    try {
      const cost = await updateFixedCost(user.sub, id, body.data)
      return reply.send({ cost })
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })

  app.delete('/:id', async (request, reply) => {
    const user = request.user as { sub: string }
    const { id } = request.params as { id: string }
    try {
      await deleteFixedCost(user.sub, id)
      return reply.status(204).send()
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })
}
