import { FastifyInstance } from 'fastify'
import { authenticate } from '../../shared/middleware/auth'
import { AppError } from '../../shared/utils/errors'
import { createGoalSchema, updateGoalSchema } from './goals.schema'
import { createGoal, getGoals, getGoalById, updateGoal, contributeToGoal, deleteGoal } from './goals.service'

export async function goalsRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authenticate)

  app.get('/', async (request, reply) => {
    const user = request.user as { sub: string }
    const goals = await getGoals(user.sub)
    return reply.send({ goals })
  })

  app.post('/', async (request, reply) => {
    const user = request.user as { sub: string }
    const body = createGoalSchema.safeParse(request.body)
    if (!body.success) return reply.status(422).send({ error: 'Validation error', issues: body.error.flatten() })
    try {
      const goal = await createGoal(user.sub, body.data)
      return reply.status(201).send({ goal })
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })

  app.get('/:id', async (request, reply) => {
    const user = request.user as { sub: string }
    const { id } = request.params as { id: string }
    try {
      const goal = await getGoalById(user.sub, id)
      return reply.send({ goal })
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })

  app.put('/:id', async (request, reply) => {
    const user = request.user as { sub: string }
    const { id } = request.params as { id: string }
    const body = updateGoalSchema.safeParse(request.body)
    if (!body.success) return reply.status(422).send({ error: 'Validation error', issues: body.error.flatten() })
    try {
      const goal = await updateGoal(user.sub, id, body.data)
      return reply.send({ goal })
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })

  app.patch('/:id/contribute', async (request, reply) => {
    const user = request.user as { sub: string }
    const { id } = request.params as { id: string }
    const body = request.body as { amount: number }
    if (!body.amount || body.amount <= 0) return reply.status(422).send({ error: 'Valor inválido' })
    try {
      const goal = await contributeToGoal(user.sub, id, body.amount)
      return reply.send({ goal })
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })

  app.delete('/:id', async (request, reply) => {
    const user = request.user as { sub: string }
    const { id } = request.params as { id: string }
    try {
      await deleteGoal(user.sub, id)
      return reply.status(204).send()
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })
}
