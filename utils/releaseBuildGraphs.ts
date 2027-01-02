import tailwindcss from '@tailwindcss/vite'
import type { Plugin } from 'vite'

type TransformHandler = (
  this: unknown,
  code: string,
  id: string,
  ...rest: unknown[]
) => unknown

type BuildContext = {
  environment: unknown
  addWatchFile: (file: string) => void
}

/*
 * Nuxt runs the client build, the SSR build and then Nitro in one process, and
 * finished builds stay referenced from its hooks. Two plugins lead from there
 * to Rollup's whole module graph: @tailwindcss/vite keeps one compiler per
 * stylesheet whose dependency callback closes over the transform's `this`, and
 * Vite's import-glob keeps matchers that do the same. Over 7 GB sat in memory
 * while Nitro bundled the server, so image builds swapped until they timed out.
 */

function releasingTransform(handler: TransformHandler) {
  return async function (
    this: BuildContext,
    code: string,
    id: string,
    ...rest: unknown[]
  ) {
    let watch: BuildContext['addWatchFile'] | undefined =
      this.addWatchFile.bind(this)
    const standIn: BuildContext = {
      environment: this.environment,
      addWatchFile: (file) => watch?.(file),
    }
    try {
      return await handler.call(standIn, code, id, ...rest)
    } finally {
      watch = undefined
    }
  }
}

function releasingTailwind(): Plugin[] {
  return (tailwindcss() as Plugin[]).map((plugin) => {
    const transform = plugin.transform
    if (plugin.apply !== 'build' || typeof transform !== 'object') return plugin
    return {
      ...plugin,
      transform: {
        ...transform,
        handler: releasingTransform(
          transform.handler as unknown as TransformHandler,
        ) as unknown as typeof transform.handler,
      },
    }
  })
}

function releaseImportGlobMatchers(): Plugin {
  return {
    name: 'kind-robots:release-import-glob-matchers',
    apply: 'build',
    closeBundle() {
      const importGlob = this.environment.plugins.find(
        (plugin) => plugin.name === 'vite:import-glob',
      )
      const reset = importGlob?.buildStart as (() => void) | undefined
      reset?.()
    },
  }
}

export function graphReleasingTailwind(): Plugin[] {
  return [...releasingTailwind(), releaseImportGlobMatchers()]
}
