import { defineEventHandler } from 'h3'
import prisma from '../../../utils/prisma'
import { handleGoogleSessionExchange } from '../../../utils/googleOAuth'

export default defineEventHandler((event) =>
  handleGoogleSessionExchange(event, {
    users: {
      findByIdWithRoles: (id) =>
        prisma.user.findUnique({
          where: { id },
          include: { UserRoles: { select: { role: true } } },
        }),
    },
  }),
)
