// /server/api/auth/validate/token.ts
import { defineEventHandler, getHeader, readBody } from 'h3'
import { setKindSessionCookie } from '../../../utils/kindSessionCookie'
import { errorHandler } from '../../../utils/error'
import prisma from '../../../utils/prisma'
import { verifyJwtToken } from '..'

type TokenValidationBody = {
  token?: string
}

function cleanBearerToken(value?: string | null): string {
  const token = value?.trim() || ''

  return token.replace(/^Bearer\s+/i, '').trim()
}

function getAuthorizationToken(event: Parameters<typeof getHeader>[0]): string {
  const authorization = getHeader(event, 'authorization')

  return cleanBearerToken(authorization)
}

async function readTokenBody(event: Parameters<typeof readBody>[0]) {
  try {
    const body = await readBody<TokenValidationBody | undefined>(event)

    return body && typeof body === 'object' ? body : {}
  } catch {
    return {}
  }
}

export default defineEventHandler(async (event) => {
  try {
    const body = await readTokenBody(event)

    const token = cleanBearerToken(body.token) || getAuthorizationToken(event)

    if (!token) {
      return {
        success: false,
        message: 'Token is required for token validation.',
        statusCode: 400,
      }
    }

    if (token.split('.').length !== 3) {
      return {
        success: false,
        message:
          'Token format is invalid. Expected a JWT with three dot-separated parts.',
        statusCode: 400,
      }
    }

    const verificationResult = await verifyJwtToken(token)

    if (!verificationResult.success || !verificationResult.userId) {
      return {
        success: false,
        message: verificationResult.message || 'Invalid token.',
        statusCode: verificationResult.statusCode ?? 403,
      }
    }

    const row = await prisma.user.findUnique({
      where: {
        id: verificationResult.userId,
      },
      include: { UserRoles: { select: { role: true } } },
    })

    if (!row) {
      return {
        success: false,
        message: 'Token is valid, but the user was not found.',
        statusCode: 404,
      }
    }

    // A restored session must carry the complete role set (as /api/users/me
    // does); without it a FAMILY grant on a USER account read as no access.
    // Like login, never return the password hash.
    const { UserRoles, password: _password, ...user } = row
    const data = {
      ...user,
      roles: [...new Set([user.Role, ...UserRoles.map((grant) => grant.role)])],
    }

    // Restored sessions (token from localStorage, Google sign-in) never went
    // through login.post, so they had no kind-session cookie and their own
    // private images would not load in an <img> once /images is gated.
    setKindSessionCookie(event, token)

    return {
      success: true,
      message: 'Token is valid.',
      data,
      statusCode: 200,
    }
  } catch (error) {
    const { message, statusCode } = errorHandler(error)
    event.node.res.statusCode = statusCode || 500

    return {
      success: false,
      message: `Validation error: ${message}`,
      statusCode: statusCode || 500,
    }
  }
})
