import { createError } from 'h3'

// Issues on the Kind Robots repository are how the owner's feedback reaches
// Conductor: one issue, labelled with its Conductor project.
const KIND_ROBOTS_REPO = 'silasfelinus/kind_robots'

export async function kindRobotsGithub(
  path: string,
  token: string,
  method: string = 'GET',
  body?: unknown,
): Promise<Response> {
  return fetch('https://api.github.com/repos/' + KIND_ROBOTS_REPO + path, {
    method,
    headers: {
      Authorization: 'Bearer ' + token,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
}

export async function ensureProjectLabel(
  token: string,
  project: string,
): Promise<string[]> {
  if (project === 'kind-robots') return []
  const name = 'project:' + project
  const found = await kindRobotsGithub(
    '/labels/' + encodeURIComponent(name),
    token,
  )
  if (found.status === 404) {
    const created = await kindRobotsGithub('/labels', token, 'POST', {
      name,
      color: '277da1',
      description: 'Route GitHub issue to the Conductor project roadmap.',
    })
    if (!created.ok) {
      const existing =
        created.status === 422
          ? await kindRobotsGithub('/labels/' + encodeURIComponent(name), token)
          : null
      if (!existing?.ok) {
        throw createError({
          statusCode: 502,
          message:
            'Could not create the Conductor project label (' +
            created.status +
            ').',
        })
      }
    }
  } else if (!found.ok) {
    throw createError({
      statusCode: 502,
      message:
        'Could not validate the Conductor project label (' +
        found.status +
        ').',
    })
  }
  return [name]
}
