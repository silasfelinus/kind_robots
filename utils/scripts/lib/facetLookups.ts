// /utils/scripts/lib/facetLookups.ts
// Read helpers shared by the facet curation scripts, bound to the script's
// own Prisma client.
import type { PrismaClient } from '../../../prisma/generated/prisma/client'
import { normalizeFacetLookupKey } from '../../facetAliases'
import { slugify } from './facetScriptTools'

type ArtworkFields = {
  id: number
  imagePath: string | null
  icon: string | null
  artImageId: number | null
  artCollectionId: number | null
}

export function facetLookups(prisma: PrismaClient) {
  return {
    async findFacet(lookups: readonly string[]) {
      for (const lookup of lookups) {
        const direct = await prisma.facet.findUnique({
          where: { slug: slugify(lookup) },
        })
        if (direct) return direct

        const lookupKey = normalizeFacetLookupKey(lookup)
        if (!lookupKey) continue
        const alias = await prisma.facetAlias.findUnique({
          where: { lookupKey },
          select: { facetId: true },
        })
        if (!alias) continue

        const aliased = await prisma.facet.findUnique({
          where: { id: alias.facetId },
        })
        if (aliased) return aliased
      }
      return null
    },

    profileFor(facetId: number) {
      return prisma.facetProfile.findUnique({ where: { facetId } })
    },

    async hasArtwork(facet: ArtworkFields): Promise<boolean> {
      if (
        facet.imagePath ||
        facet.icon ||
        facet.artImageId !== null ||
        facet.artCollectionId !== null
      ) {
        return true
      }

      const [imageLinks, collectionLinks] = await Promise.all([
        prisma.facetArtImage.count({ where: { facetId: facet.id } }),
        prisma.facetArtCollection.count({ where: { facetId: facet.id } }),
      ])
      return imageLinks > 0 || collectionLinks > 0
    },
  }
}
