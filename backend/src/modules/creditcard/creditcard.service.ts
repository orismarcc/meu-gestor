import { prisma } from '../../shared/db/prisma'
import { NotFoundError } from '../../shared/utils/errors'
import type { CreateCreditCardInput, CreateInvoiceInput } from './creditcard.schema'

export async function createCreditCard(userId: string, data: CreateCreditCardInput) {
  return prisma.creditCard.create({ data: { userId, ...data } })
}

export async function getCreditCards(userId: string) {
  return prisma.creditCard.findMany({
    where: { userId },
    include: {
      invoices: { orderBy: [{ year: 'desc' }, { month: 'desc' }], take: 3 },
    },
    orderBy: { createdAt: 'desc' },
  })
}

export async function getCreditCardById(userId: string, id: string) {
  const card = await prisma.creditCard.findFirst({
    where: { id, userId },
    include: { invoices: { orderBy: [{ year: 'desc' }, { month: 'desc' }] } },
  })
  if (!card) throw new NotFoundError('Cartão')
  return card
}

export async function deleteCreditCard(userId: string, id: string) {
  const card = await prisma.creditCard.findFirst({ where: { id, userId } })
  if (!card) throw new NotFoundError('Cartão')
  await prisma.creditCard.delete({ where: { id } })
}

export async function createInvoice(userId: string, cardId: string, data: CreateInvoiceInput) {
  const card = await prisma.creditCard.findFirst({ where: { id: cardId, userId } })
  if (!card) throw new NotFoundError('Cartão')
  return prisma.invoice.upsert({
    where: { creditCardId_month_year: { creditCardId: cardId, month: data.month, year: data.year } },
    create: { creditCardId: cardId, ...data, dueDate: new Date(data.dueDate) },
    update: { totalAmount: data.totalAmount, isPaid: data.isPaid, dueDate: new Date(data.dueDate) },
  })
}

export async function markInvoicePaid(userId: string, invoiceId: string) {
  const invoice = await prisma.invoice.findFirst({
    where: { id: invoiceId, creditCard: { userId } },
  })
  if (!invoice) throw new NotFoundError('Fatura')
  return prisma.invoice.update({ where: { id: invoiceId }, data: { isPaid: true } })
}
