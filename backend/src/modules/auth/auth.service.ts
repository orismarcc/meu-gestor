import bcrypt from 'bcryptjs'
import { prisma } from '../../shared/db/prisma'
import { AppError } from '../../shared/utils/errors'
import type { RegisterInput, LoginInput } from './auth.schema'

export async function registerUser(data: RegisterInput) {
  const existing = await prisma.user.findUnique({ where: { email: data.email } })
  if (existing) throw new AppError('Email já cadastrado.', 409)

  const hashedPassword = await bcrypt.hash(data.password, 12)

  const user = await prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      password: hashedPassword,
    },
    select: { id: true, name: true, email: true, createdAt: true },
  })

  return user
}

export async function loginUser(data: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email: data.email } })
  if (!user) throw new AppError('Credenciais inválidas.', 401)

  const valid = await bcrypt.compare(data.password, user.password)
  if (!valid) throw new AppError('Credenciais inválidas.', 401)

  return { id: user.id, name: user.name, email: user.email }
}

export async function getProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, createdAt: true },
  })
  if (!user) throw new AppError('Usuário não encontrado.', 404)
  return user
}
