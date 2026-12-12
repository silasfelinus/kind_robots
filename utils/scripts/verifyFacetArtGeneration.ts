// /utils/scripts/verifyFacetArtGeneration.ts
import { strictEqual } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import {
  buildArtFacetPromptAddon,
  artReferenceVisibility,
} from '../artFacetPrompt'

const root = process.cwd()

async function source(path: string): Promise<string> {
  return readFile(resolve(root, path), 'utf8')
}

function requireText(path: string, text: string, value: string): void {
  if (!text.includes(value)) {
    throw new Error(
      `${path} is missing required Facet art contract text: ${value}`,
    )
  }
}

async function main(): Promise<void> {
  const files = {
    selector: 'components/art/art-facet-selector.vue',
    generateButton: 'components/art/generate-button.vue',
    generator: 'components/art/art-generator.vue',
    editor: 'components/art/artjob-editor.vue',
    draftStore: 'stores/artFacetDraftStore.ts',
    requestStore: 'stores/facetArtRequestStore.ts',
    enqueue: 'server/api/art/enqueue.post.ts',
    edit: 'server/api/art/queue/[id]/edit.post.ts',
    reenqueue: 'server/api/art/queue/[id]/reenqueue.post.ts',
    complete: 'server/api/art/queue/[id]/complete.post.ts',
    selection: 'server/utils/artFacetSelection.ts',
    completion: 'server/utils/artFacetCompletion.ts',
  } as const

  const entries = await Promise.all(
    Object.entries(files).map(
      async ([key, path]) => [key, await source(path)] as const,
    ),
  )
  const text = Object.fromEntries(entries) as Record<keyof typeof files, string>

  requireText(files.selector, text.selector, 'requestPrimaryArtwork')
  requireText(files.selector, text.selector, 'update:modelValue')
  requireText(files.generateButton, text.generateButton, 'art-facet-selector')
  requireText(
    files.generateButton,
    text.generateButton,
    'decorateGenerationData',
  )
  // The rebuilt generator dispatches its own generation rather than delegating
  // to generate-button, so it needs its own Facet picker and its own call to
  // decorateGenerationData -- without the second one, Facets chosen on the
  // generator would never reach the ArtJob.
  requireText(files.generator, text.generator, 'art-facet-selector')
  requireText(files.generator, text.generator, 'decorateGenerationData')
  // Exactly one Facet surface on the generator. The old art-maker mounted
  // generate-button twice, so the picker (and the server dropdown inside it)
  // appeared twice on one screen.
  const facetPickers = text.generator.match(/<art-facet-selector/g) ?? []
  if (facetPickers.length !== 1) {
    throw new Error(
      `${files.generator} must mount exactly one art-facet-selector, found ${facetPickers.length}`,
    )
  }
  requireText(files.editor, text.editor, 'ArtJob Facets')
  requireText(files.editor, text.editor, 'basePromptString')
  requireText(files.editor, text.editor, 'facetIds')
  requireText(files.draftStore, text.draftStore, '__kindRobotsFacetSelection')
  requireText(
    files.requestStore,
    text.requestStore,
    '/api/conductor/art-request',
  )
  requireText(files.enqueue, text.enqueue, 'resolveArtFacetSelection')
  requireText(files.enqueue, text.enqueue, 'applyArtFacetsToPayload')
  requireText(files.edit, text.edit, 'readArtFacetIds')
  requireText(files.reenqueue, text.reenqueue, 'readArtFacetIds')
  requireText(files.selection, text.selection, 'readArtFacetSnapshots')
  /*
   * `copyArtImageFacets` is deliberately NOT required here any more.
   *
   * It existed to copy the live image's Facet links onto the archive row an
   * OVERWRITE completion created, so the archived snapshot kept its Facet
   * associations. As of 2026-09-17 an overwrite replaces in place and creates
   * no archive row -- every one it made was empty by construction, because
   * snapshotData copied a NULL `imageData` while renders live on disk, and the
   * entity's file path is reused so the previous bytes were already gone.
   *
   * There is nothing left to copy Facet links TO. The live image's links are
   * still set, by syncCompletedArtImageFacets below, which is what actually
   * protects against Facet loss and stays required.
   */
  requireText(files.complete, text.complete, 'syncCompletedArtImageFacets')
  requireText(files.complete, text.complete, 'completedFacetIds')
  requireText(files.completion, text.completion, 'facetArtImage.deleteMany')
  requireText(files.completion, text.completion, 'facetArtImage.createMany')
  strictEqual(
    buildArtFacetPromptAddon([{ id: 1, title: 'Moonlight', taxonomy: 'MOOD' }]),
    'Facet direction: Moonlight',
  )

  requireText(files.selection, text.selection, 'viewerShowsMature(owner)')
  requireText(files.selection, text.selection, 'userIsAdmin(owner)')
  requireText(
    files.enqueue,
    text.enqueue,
    'enforceArtReferenceVisibility(visibilityPayload, facets)',
  )
  for (const file of [files.edit, files.reenqueue]) {
    const content = await source(file)
    requireText(file, content, 'userId: source.userId')
    requireText(file, content, 'storedArtFacetBudget(')
    requireText(file, content, 'enforceArtReferenceVisibility(')
  }
  strictEqual(
    artReferenceVisibility({ isPublic: true }, [{ isPublic: false }]).isPublic,
    false,
  )
  strictEqual(
    artReferenceVisibility({ isPublic: true }, [{ isMature: true }]).isMature,
    true,
  )
  strictEqual(
    artReferenceVisibility({ isPublic: true }, [{ isMature: true }]).isPublic,
    false,
  )
  strictEqual(
    artReferenceVisibility({ isPublic: true, isMature: true }, [
      { isPublic: true, isMature: true },
    ]).isPublic,
    true,
  )
  strictEqual(
    artReferenceVisibility({ isPublic: true, isMature: true }, [
      { isPublic: false, isMature: true },
    ]).isPublic,
    false,
  )
  strictEqual(artReferenceVisibility({ isPublic: false }, []).isPublic, false)
  process.stdout.write('Facet art generation contract verified.\n')
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
