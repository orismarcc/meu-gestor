import { FastifyInstance } from 'fastify'
import { authenticate } from '../../shared/middleware/auth'
import { AppError } from '../../shared/utils/errors'
import {
  createTransactionSchema,
  updateTransactionSchema,
  transactionFiltersSchema,
} from './financial.schema'
import {
  createTransaction,
  getTransactions,
  getTransactionById,
  updateTransaction,
  deleteTransaction,
  getSummary,
} from './financial.service'

export async function financialRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authenticate)

  app.post('/', async (request, reply) => {
    const user = request.user as { sub: string }
    const body = createTransactionSchema.safeParse(request.body)
    if (!body.success) return reply.status(422).send({ error: 'Validation error', issues: body.error.flatten() })

    try {
      const tx = await createTransaction(user.sub, body.data)
      return reply.status(201).send({ transaction: tx })
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })

  app.get('/', async (request, reply) => {
    const user = request.user as { sub: string }
    const filters = transactionFiltersSchema.safeParse(request.query)
    if (!filters.success) return reply.status(422).send({ error: 'Validation error', issues: filters.error.flatten() })

    const result = await getTransactions(user.sub, filters.data)
    return reply.send(result)
  })

  app.get('/summary', async (request, reply) => {
    const user = request.user as { sub: string }
    const query = request.query as { month?: string; year?: string }
    const summary = await getSummary(
      user.sub,
      query.month ? parseInt(query.month) : undefined,
      query.year ? parseInt(query.year) : undefined,
    )
    return reply.send({ summary })
  })

  app.get('/categories', async (_request, reply) => {
    const { CATEGORIES } = await import('./financial.schema')
    return reply.send({ categories: CATEGORIES })
  })

  app.get('/:id', async (request, reply) => {
    const user = request.user as { sub: string }
    const { id } = request.params as { id: string }
    try {
      const tx = await getTransactionById(user.sub, id)
      return reply.send({ transaction: tx })
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })

  app.put('/:id', async (request, reply) => {
    const user = request.user as { sub: string }
    const { id } = request.params as { id: string }
    const body = updateTransactionSchema.safeParse(request.body)
    if (!body.success) return reply.status(422).send({ error: 'Validation error', issues: body.error.flatten() })
    try {
      const tx = await updateTransaction(user.sub, id, body.data)
      return reply.send({ transaction: tx })
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })

  app.delete('/:id', async (request, reply) => {
    const user = request.user as { sub: string }
    const { id } = request.params as { id: string }
    try {
      await deleteTransaction(user.sub, id)
      return reply.status(204).send()
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })
}
