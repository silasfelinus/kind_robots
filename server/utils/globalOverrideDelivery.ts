import { getHeader, type H3Event } from 'h3'
import {
  OVERRIDE_CLIENT_HEADER,
  OverrideDeliveryTracker,
} from '@/utils/globalOverride'

export const overrideDelivery = new OverrideDeliveryTracker()

export function recordOverrideDelivery(event: H3Event, revision: number) {
  const clientId = getHeader(event, OVERRIDE_CLIENT_HEADER)
  if (clientId) overrideDelivery.delivered(revision, clientId)
}
