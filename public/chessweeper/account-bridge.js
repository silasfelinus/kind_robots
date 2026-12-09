/* The authenticated host owns network access. No token or user id enters the game. */
;(() => {
  const session = new URLSearchParams(location.search).get('accountSession')
  if (!session || window.parent === window) return
  const worlds = ['sugar', 'ashen', 'jackpot']
  const copies = Object.create(null)
  const boots = []
  let ready = false
  const clone = (value) => JSON.parse(JSON.stringify(value))
  function post(type, extra = {}) {
    window.parent.postMessage({ type, session, ...extra }, location.origin)
  }
  function record(key, save) {
    if (!ready || JSON.stringify(copies[key] ?? null) === JSON.stringify(save))
      return
    copies[key] = clone(save)
    post('chessweeper:account-save', { key, save })
  }
  window.__chessweeperAccount = {
    whenReady(boot) {
      if (ready) boot()
      else boots.push(boot)
    },
    readProfile() {
      const saves = {}
      for (const world of worlds) {
        const value = copies['chessweeper-run-' + world]
        if (value) saves[world] = clone(value)
      }
      return { ...clone(copies['chessweeper-profile'] || {}), saves }
    },
    writeProfile(profile) {
      const { records, endings, achievements, visited, runs, history } = profile
      record('chessweeper-profile', {
        v: 1,
        records,
        endings,
        achievements,
        visited,
        runs,
        history,
      })
      for (const world of worlds)
        record('chessweeper-run-' + world, profile.saves[world] ?? null)
    },
    readCampaign() {
      return clone(copies['chessweeper-campaign'] || {})
    },
    writeCampaign(campaign) {
      record('chessweeper-campaign', campaign)
    },
  }
  window.addEventListener('message', (event) => {
    if (
      ready ||
      event.source !== window.parent ||
      event.origin !== location.origin ||
      event.data?.type !== 'chessweeper:account-init' ||
      event.data.session !== session
    )
      return
    const initial = event.data.copies || {}
    for (const key of [
      'chessweeper-profile',
      'chessweeper-campaign',
      ...worlds.map((world) => 'chessweeper-run-' + world),
    ])
      if (initial[key] != null) copies[key] = clone(initial[key])
    ready = true
    for (const boot of boots.splice(0)) boot()
  })
  post('chessweeper:account-ready')
})()
