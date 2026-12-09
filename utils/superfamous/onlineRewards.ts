import type { SfCityCommand, SfCityView } from './cityGame'
import { SF_DRAFT_STATS, SF_DRAFT_STAT_CAP } from './draftMatch'
import { SF_GADGET_DECK, sfEncounterCard } from './draftContent'
import { sfLastCallCard } from './lastCall'
import { sfNpc } from './deck'
import { sfRelationshipText } from './cityRelationships'

type Option = { label: string; command: SfCityCommand }
type Pending = {
  title: string
  text: string
  art?: string | null
  options: Option[]
}
export function sfOnlineReward(view: SfCityView, viewer: number): Pending | null {
  const seat = view.seats[viewer]
  if (!view || !seat) return null
  const visit = view.lastCall[0]
  if (visit) {
    const card = sfLastCallCard(visit.card)
    return {
      title: card.title,
      text: card.text + ' ' + card.result,
            options: [
        {
          label: 'Accept',
          command: { type: 'last-call', card: card.id, accepted: true },
        },
        {
          label: 'Decline',
          command: { type: 'last-call', card: card.id, accepted: false },
        },
      ],
    }
  }
  if (view.training)
    return {
      title: 'Training Montage',
            text: 'Choose an attribute to improve at the end of the round.',
      options: SF_DRAFT_STATS.filter(
        (stat) =>
          seat.stats[stat] + (view.upgrades[stat] ?? 0) < SF_DRAFT_STAT_CAP,
      ).map((stat) => ({ label: stat, command: { type: 'training', stat } })),
    }
  const reward = view.rewards[0]
  if (!reward) {
    if (!view.powerOptions.length && view.relationships.options.length)
      return {
        title: 'Your relationships',
                text: 'Use an eligible relationship ability or continue to the next round.',
        options: [
          ...view.relationships.options.map((option) => ({
            label: option.label + ' · ' + option.title + ': ' + option.text,
            command: option.command,
          })),
          {
            label: 'Continue without using a relationship',
            command: { type: 'relationship-pass' },
          },
        ],
      }
    if (!view.powerOptions.length) {
      if (!view.gadgetOptions.length) return null
      return {
        title: 'Gadgets',
                text: 'Use a gadget once, or retain it for a future round or Armor redemption.',
        options: [
          ...view.gadgetOptions.map((option) => ({
            label: option.title + ' · ' + option.ability,
            command: option.command,
          })),
          { label: 'Keep gadgets for later', command: { type: 'gadget-pass' } },
        ],
      }
    }
    return {
      title: 'Signature power',
            text: 'Use an eligible power from this round, or keep it for later.',
      options: [
        ...view.powerOptions.map((option) => ({
          label: option.title + ' · ' + option.label,
          command: option.command,
        })),
        { label: 'Keep power for later', command: { type: 'power-pass' } },
      ],
    }
  }
  if (reward.kind === 'villain')
    return {
      title: 'Fight the Villain',
      text: 'Foil their scheme or take it over for yourself.',
      art: view.villain.art,
      options: [
        {
          label: 'Foil · heroic',
          command: { type: 'villain', rewardId: reward.id, choice: 'foil' },
        },
        {
          label: 'Hijack · villainous',
          command: { type: 'villain', rewardId: reward.id, choice: 'hijack' },
        },
      ],
    }
  if (reward.kind === 'signature') {
    const choices =
      view.discoveries.find((entry) => entry.rewardId === reward.id)?.choices ??
      []
    return {
      title: 'Signature discovery',
            text: 'Borrow an uncast character’s signature at an unlocked tier. It replaces your native power of that tier after this round. Each tier can be replaced once.',
      options: [
        ...choices.map((choice) => ({
          label:
            'Tier ' +
            choice.tier +
            ' · ' +
            choice.title +
            ' (' +
            choice.source +
            ') · ' +
            choice.text,
          command: {
            type: 'signature-borrow' as const,
            rewardId: reward.id,
            identity: choice.identity,
            tier: choice.tier,
          },
        })),
        {
          label: 'Take the printed fallback instead',
          command: { type: 'signature-fallback', rewardId: reward.id },
        },
      ],
    }
  }
  if (reward.kind === 'npc' || reward.kind === 'recruit') {
    const offer = view.recruitment.find((item) => item.rewardId === reward.id)
    const options: Option[] = (offer?.cards ?? []).flatMap(
      ({ npc, roles, romance }) =>
        roles.map((role) => ({
          label:
            sfNpc(npc).alias +
            ' · ' +
            role +
            ' · ' +
            (sfRelationshipText(
              npc,
              role,
              1,
              undefined,
            ) ?? 'Ability pending implementation') +
            (role === 'love' && romance
              ? ' Both are open to this: ' + romance
              : ''),
          command: { type: 'recruit', rewardId: reward.id, npc, role },
        })),
    )
    options.push({
      label: 'Decline',
      command: { type: 'recruit', rewardId: reward.id, npc: null, role: null },
    })
    return {
      title: 'Meet the cast',
            text: 'Recruit one available character into an open compatible role.',
      options,
    }
  }
  const offer = view.offers.find((item) => item.rewardId === reward.id)
  if (offer?.family === 'gear') {
    const card = SF_GADGET_DECK.find((entry) => entry.id === offer.card)
    return {
      title: card?.title ?? 'Gadget',
            text:
        (card?.text ?? '') +
        ' ' +
        (card?.ability ?? '') +
        ' Alternatively, redeem for ' +
        (card?.redemption ?? 1) +
        ' Plot Armor before a future bid.',
      options: [
        {
          label: 'Keep gadget',
          command: { type: 'gear', rewardId: reward.id },
        },
      ],
    }
  }
  if (offer) {
    const card = sfEncounterCard(offer.family, offer.card, view.edition)
    if (card)
      return {
        title: card.title,
        text: card.text,
        art: card.art,
        options: card.choices.map((choice, i) => ({
          label:
            (view.edition >= 7 ? (i === 0 ? 'Heroic · ' : 'Ruthless · ') : '') +
            choice.text,
          command: {
            type: 'encounter',
            rewardId: reward.id,
            option: i as 0 | 1,
          },
        })),
      }
  }
  return null
}
