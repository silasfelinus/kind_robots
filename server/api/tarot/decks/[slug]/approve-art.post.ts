// POST /api/tarot/decks/:slug/approve-art
//
// Approve every card's current default art in one step (Silas, 2026-11-29:
// "Add the 'approve all art' button"). Only cards whose default is a rendered
// variant are approved; cards without art keep their status. On a public deck
// the approved images (and the chosen back) are published so the /play/tarot
// reader can show them to everyone. Single cards can still be rejected later.
import { createError, defineEventHandler, getRouterParam } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import {
  TAROT_DECK_INCLUDE,
  publishTarotDeckArt,
} from '~/server/utils/tarotStudio'

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    const slug = String(getRouterParam(event, 'slug') ?? '')
    const deck = await prisma.tarotDeck.findUnique({
      where: { slug },
      select: {
        id: true,
        Cards: { select: { id: true, status: true, selectedArtId: true } },
      },
    })
    if (!deck)
      throw createError({ statusCode: 404, message: 'Deck not found.' })

    const selected = deck.Cards.filter(
      (card) => card.selectedArtId && card.status !== 'APPROVED',
    )
    const renderable = await prisma.tarotArt.findMany({
      where: {
        id: { in: selected.map((card) => card.selectedArtId as number) },
        status: 'RENDERED',
        artImageId: { not: null },
      },
      select: { id: true },
    })
    const ready = new Set(renderable.map((art) => art.id))
    const cardIds = selected
      .filter((card) => ready.has(card.selectedArtId as number))
      .map((card) => card.id)

    const approved = cardIds.length
      ? (
          await prisma.tarotCard.updateMany({
            where: { id: { in: cardIds }, deckId: deck.id },
            data: { status: 'APPROVED' },
          })
        ).count
      : 0
    const published = await publishTarotDeckArt(deck.id)
    const updated = await prisma.tarotDeck.findUnique({
      where: { id: deck.id },
      include: TAROT_DECK_INCLUDE,
    })
    const waiting = deck.Cards.filter((card) => !card.selectedArtId).length
    return {
      success: true,
      statusCode: 200,
      message:
        `${approved} card${approved === 1 ? '' : 's'} approved` +
        (published
          ? `, ${published} image${published === 1 ? '' : 's'} published`
          : '') +
        (waiting ? `; ${waiting} still have no art.` : '.'),
      data: updated,
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
