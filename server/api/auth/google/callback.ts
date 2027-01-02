import { defineEventHandler } from 'h3'
import prisma from '../../../utils/prisma'
import { createToken } from '..'
import { handleGoogleAuthCallback } from '../../../utils/googleOAuth'

export default defineEventHandler((event) =>
  handleGoogleAuthCallback(event, {
    users: {
      findByEmail: (email) =>
        prisma.user.findUnique({
          where: { email },
        }),
      findByUsername: (username) =>
        prisma.user.findUnique({
          where: { username },
          select: { id: true },
        }),
      create: (data) =>
        prisma.user.create({
          data,
        }),
      update: (id, data) =>
        prisma.user.update({
          where: { id },
          data,
        }),
    },
    createToken,
  }),
)
