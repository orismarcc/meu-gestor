import { FastifyInstance } from 'fastify'
import { registerSchema, loginSchema } from './auth.schema'
import { registerUser, loginUser, getProfile } from './auth.service'
import { authenticate } from '../../shared/middleware/auth'
import { AppError } from '../../shared/utils/errors'

export async function authRoutes(app: FastifyInstance) {
  app.post('/register', async (request, reply) => {
    const body = registerSchema.safeParse(request.body)
    if (!body.success) {
      return reply.status(422).send({ error: 'Validation error', issues: body.error.flatten() })
    }
    try {
      const user = await registerUser(body.data)
      const token = app.jwt.sign({ sub: user.id, name: user.name, email: user.email })
      return reply.status(201).send({ user, token })
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })

  app.post('/login', async (request, reply) => {
    const body = loginSchema.safeParse(request.body)
    if (!body.success) {
      return reply.status(422).send({ error: 'Validation error', issues: body.error.flatten() })
    }
    try {
      const user = await loginUser(body.data)
      const token = app.jwt.sign({ sub: user.id, name: user.name, email: user.email })
      return reply.status(200).send({ user, token })
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })

  app.get('/me', { preHandler: [authenticate] }, async (request, reply) => {
    const user = request.user as { sub: string }
    try {
      const profile = await getProfile(user.sub)
      return reply.send({ user: profile })
    } catch (err) {
      if (err instanceof AppError) return reply.status(err.statusCode).send({ error: err.message })
      throw err
    }
  })
}
