import type { CardDefinition } from './cards'

export const EXPANSION_CARDS: readonly CardDefinition[] = [
  {
    id: 'crown-exchange',
    title: 'Crown Exchange',
    points: 4,
    timing: 'instant',
    rules: 'Swap your queen with a friendly pawn.',
    artPrompt:
      'A crowned monarch trades pedestals with a small lacquered foot soldier through a royal doorway.',
    effect: {
      kind: 'swap',
      pieces: ['q', 'p'],
    },
    artPath: '/images/checkmate-chaos/cards/crown-exchange.webp',
  },
  {
    id: 'royal-riding-lesson',
    title: 'Royal Riding Lesson',
    points: 4,
    timing: 'instant',
    rules: 'Swap your queen with a friendly knight.',
    artPrompt:
      'A crowned monarch trades pedestals with a horse-headed courtier through a royal doorway.',
    effect: {
      kind: 'swap',
      pieces: ['q', 'n'],
    },
    artPath: '/images/checkmate-chaos/cards/royal-riding-lesson.webp',
  },
  {
    id: 'palace-pulpit',
    title: 'Palace Pulpit',
    points: 4,
    timing: 'instant',
    rules: 'Swap your queen with a friendly bishop.',
    artPrompt:
      'A crowned monarch trades pedestals with a stained-glass cleric through a royal doorway.',
    effect: {
      kind: 'swap',
      pieces: ['q', 'b'],
    },
    artPath: '/images/checkmate-chaos/cards/palace-pulpit.webp',
  },
  {
    id: 'throne-on-wheels',
    title: 'Throne on Wheels',
    points: 4,
    timing: 'instant',
    rules: 'Swap your queen with a friendly rook.',
    artPrompt:
      'A crowned monarch trades pedestals with a walking castle tower through a royal doorway.',
    effect: {
      kind: 'swap',
      pieces: ['q', 'r'],
    },
    artPath: '/images/checkmate-chaos/cards/throne-on-wheels.webp',
  },
  {
    id: 'pawn-sidecar',
    title: 'Pawn Sidecar',
    points: 2,
    timing: 'instant',
    rules: 'Slide a friendly pawn two squares sideways along a clear path.',
    artPrompt:
      'A small lacquered foot soldier rides a horizontal two-tile rail carriage; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'p',
      pattern: 'sideways-two',
    },
    artPath: '/images/checkmate-chaos/cards/pawn-sidecar.webp',
  },
  {
    id: 'pawn-retreat',
    title: 'Pawn Retreat',
    points: 2,
    timing: 'instant',
    rules: 'Slide a friendly pawn two squares backward along a clear path.',
    artPrompt:
      'A small lacquered foot soldier retreats down a two-tile illuminated escape ramp; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'p',
      pattern: 'backward-two',
    },
    artPath: '/images/checkmate-chaos/cards/pawn-retreat.webp',
  },
  {
    id: 'pawn-slant',
    title: 'Pawn Slant',
    points: 2,
    timing: 'instant',
    rules:
      'Slide a friendly pawn one square diagonally forward onto an empty square.',
    artPrompt:
      'A small lacquered foot soldier steps through a bright diagonal portal toward enemy territory; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'p',
      pattern: 'forward-diagonal',
    },
    artPath: '/images/checkmate-chaos/cards/pawn-slant.webp',
  },
  {
    id: 'pawn-back-alley',
    title: 'Pawn Back Alley',
    points: 2,
    timing: 'instant',
    rules:
      'Slide a friendly pawn one square diagonally backward onto an empty square.',
    artPrompt:
      'A small lacquered foot soldier slips into a diagonal alley marked by backwards footprints; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'p',
      pattern: 'backward-diagonal',
    },
    artPath: '/images/checkmate-chaos/cards/pawn-back-alley.webp',
  },
  {
    id: 'pawn-skyhook',
    title: 'Pawn Skyhook',
    points: 3,
    timing: 'instant',
    rules: "Leap a friendly pawn to an empty square a knight's move away.",
    artPrompt:
      'A small lacquered foot soldier swings on a skyhook over chess tiles in an L-shaped arc; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'p',
      pattern: 'knight-leap',
    },
    artPath: '/images/checkmate-chaos/cards/pawn-skyhook.webp',
  },
  {
    id: 'knight-sidecar',
    title: 'Knight Sidecar',
    points: 3,
    timing: 'instant',
    rules: 'Slide a friendly knight two squares sideways along a clear path.',
    artPrompt:
      'A horse-headed courtier rides a horizontal two-tile rail carriage; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'n',
      pattern: 'sideways-two',
    },
    artPath: '/images/checkmate-chaos/cards/knight-sidecar.webp',
  },
  {
    id: 'knight-retreat',
    title: 'Knight Retreat',
    points: 3,
    timing: 'instant',
    rules: 'Slide a friendly knight two squares backward along a clear path.',
    artPrompt:
      'A horse-headed courtier retreats down a two-tile illuminated escape ramp; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'n',
      pattern: 'backward-two',
    },
    artPath: '/images/checkmate-chaos/cards/knight-retreat.webp',
  },
  {
    id: 'knight-slant',
    title: 'Knight Slant',
    points: 3,
    timing: 'instant',
    rules:
      'Slide a friendly knight one square diagonally forward onto an empty square.',
    artPrompt:
      'A horse-headed courtier steps through a bright diagonal portal toward enemy territory; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'n',
      pattern: 'forward-diagonal',
    },
    artPath: '/images/checkmate-chaos/cards/knight-slant.webp',
  },
  {
    id: 'knight-back-alley',
    title: 'Knight Back Alley',
    points: 3,
    timing: 'instant',
    rules:
      'Slide a friendly knight one square diagonally backward onto an empty square.',
    artPrompt:
      'A horse-headed courtier slips into a diagonal alley marked by backwards footprints; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'n',
      pattern: 'backward-diagonal',
    },
    artPath: '/images/checkmate-chaos/cards/knight-back-alley.webp',
  },
  {
    id: 'knight-skyhook',
    title: 'Knight Skyhook',
    points: 3,
    timing: 'instant',
    rules: "Leap a friendly knight to an empty square a knight's move away.",
    artPrompt:
      'A horse-headed courtier swings on a skyhook over chess tiles in an L-shaped arc; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'n',
      pattern: 'knight-leap',
    },
    artPath: '/images/checkmate-chaos/cards/knight-skyhook.webp',
  },
  {
    id: 'bishop-sidecar',
    title: 'Bishop Sidecar',
    points: 3,
    timing: 'instant',
    rules: 'Slide a friendly bishop two squares sideways along a clear path.',
    artPrompt:
      'A stained-glass cleric rides a horizontal two-tile rail carriage; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'b',
      pattern: 'sideways-two',
    },
    artPath: '/images/checkmate-chaos/cards/bishop-sidecar.webp',
  },
  {
    id: 'bishop-retreat',
    title: 'Bishop Retreat',
    points: 3,
    timing: 'instant',
    rules: 'Slide a friendly bishop two squares backward along a clear path.',
    artPrompt:
      'A stained-glass cleric retreats down a two-tile illuminated escape ramp; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'b',
      pattern: 'backward-two',
    },
    artPath: '/images/checkmate-chaos/cards/bishop-retreat.webp',
  },
  {
    id: 'bishop-slant',
    title: 'Bishop Slant',
    points: 3,
    timing: 'instant',
    rules:
      'Slide a friendly bishop one square diagonally forward onto an empty square.',
    artPrompt:
      'A stained-glass cleric steps through a bright diagonal portal toward enemy territory; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'b',
      pattern: 'forward-diagonal',
    },
    artPath: '/images/checkmate-chaos/cards/bishop-slant.webp',
  },
  {
    id: 'bishop-back-alley',
    title: 'Bishop Back Alley',
    points: 3,
    timing: 'instant',
    rules:
      'Slide a friendly bishop one square diagonally backward onto an empty square.',
    artPrompt:
      'A stained-glass cleric slips into a diagonal alley marked by backwards footprints; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'b',
      pattern: 'backward-diagonal',
    },
    artPath: '/images/checkmate-chaos/cards/bishop-back-alley.webp',
  },
  {
    id: 'bishop-skyhook',
    title: 'Bishop Skyhook',
    points: 4,
    timing: 'instant',
    rules: "Leap a friendly bishop to an empty square a knight's move away.",
    artPrompt:
      'A stained-glass cleric swings on a skyhook over chess tiles in an L-shaped arc; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'b',
      pattern: 'knight-leap',
    },
    artPath: '/images/checkmate-chaos/cards/bishop-skyhook.webp',
  },
  {
    id: 'rook-sidecar',
    title: 'Rook Sidecar',
    points: 3,
    timing: 'instant',
    rules: 'Slide a friendly rook two squares sideways along a clear path.',
    artPrompt:
      'A walking castle tower rides a horizontal two-tile rail carriage; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'r',
      pattern: 'sideways-two',
    },
    artPath: '/images/checkmate-chaos/cards/rook-sidecar.webp',
  },
  {
    id: 'rook-retreat',
    title: 'Rook Retreat',
    points: 3,
    timing: 'instant',
    rules: 'Slide a friendly rook two squares backward along a clear path.',
    artPrompt:
      'A walking castle tower retreats down a two-tile illuminated escape ramp; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'r',
      pattern: 'backward-two',
    },
    artPath: '/images/checkmate-chaos/cards/rook-retreat.webp',
  },
  {
    id: 'rook-slant',
    title: 'Rook Slant',
    points: 3,
    timing: 'instant',
    rules:
      'Slide a friendly rook one square diagonally forward onto an empty square.',
    artPrompt:
      'A walking castle tower steps through a bright diagonal portal toward enemy territory; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'r',
      pattern: 'forward-diagonal',
    },
    artPath: '/images/checkmate-chaos/cards/rook-slant.webp',
  },
  {
    id: 'rook-back-alley',
    title: 'Rook Back Alley',
    points: 3,
    timing: 'instant',
    rules:
      'Slide a friendly rook one square diagonally backward onto an empty square.',
    artPrompt:
      'A walking castle tower slips into a diagonal alley marked by backwards footprints; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'r',
      pattern: 'backward-diagonal',
    },
    artPath: '/images/checkmate-chaos/cards/rook-back-alley.webp',
  },
  {
    id: 'rook-skyhook',
    title: 'Rook Skyhook',
    points: 4,
    timing: 'instant',
    rules: "Leap a friendly rook to an empty square a knight's move away.",
    artPrompt:
      'A walking castle tower swings on a skyhook over chess tiles in an L-shaped arc; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'r',
      pattern: 'knight-leap',
    },
    artPath: '/images/checkmate-chaos/cards/rook-skyhook.webp',
  },
  {
    id: 'queen-sidecar',
    title: 'Queen Sidecar',
    points: 4,
    timing: 'instant',
    rules: 'Slide a friendly queen two squares sideways along a clear path.',
    artPrompt:
      'A radiant crowned monarch rides a horizontal two-tile rail carriage; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'q',
      pattern: 'sideways-two',
    },
    artPath: '/images/checkmate-chaos/cards/queen-sidecar.webp',
  },
  {
    id: 'queen-retreat',
    title: 'Queen Retreat',
    points: 4,
    timing: 'instant',
    rules: 'Slide a friendly queen two squares backward along a clear path.',
    artPrompt:
      'A radiant crowned monarch retreats down a two-tile illuminated escape ramp; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'q',
      pattern: 'backward-two',
    },
    artPath: '/images/checkmate-chaos/cards/queen-retreat.webp',
  },
  {
    id: 'queen-slant',
    title: 'Queen Slant',
    points: 4,
    timing: 'instant',
    rules:
      'Slide a friendly queen one square diagonally forward onto an empty square.',
    artPrompt:
      'A radiant crowned monarch steps through a bright diagonal portal toward enemy territory; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'q',
      pattern: 'forward-diagonal',
    },
    artPath: '/images/checkmate-chaos/cards/queen-slant.webp',
  },
  {
    id: 'queen-back-alley',
    title: 'Queen Back Alley',
    points: 4,
    timing: 'instant',
    rules:
      'Slide a friendly queen one square diagonally backward onto an empty square.',
    artPrompt:
      'A radiant crowned monarch slips into a diagonal alley marked by backwards footprints; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'q',
      pattern: 'backward-diagonal',
    },
    artPath: '/images/checkmate-chaos/cards/queen-back-alley.webp',
  },
  {
    id: 'queen-skyhook',
    title: 'Queen Skyhook',
    points: 4,
    timing: 'instant',
    rules: "Leap a friendly queen to an empty square a knight's move away.",
    artPrompt:
      'A radiant crowned monarch swings on a skyhook over chess tiles in an L-shaped arc; playful painted chess fantasy.',
    effect: {
      kind: 'relocate',
      piece: 'q',
      pattern: 'knight-leap',
    },
    artPath: '/images/checkmate-chaos/cards/queen-skyhook.webp',
  },
  {
    id: 'pawn-home-call',
    title: 'Pawn Home Call',
    points: 3,
    timing: 'instant',
    rules:
      'Move a friendly pawn to an empty square on its own file in your second rank.',
    artPrompt:
      'A small lacquered foot soldier returns to a luminous second-rank barracks; whimsical board-game painting.',
    effect: {
      kind: 'redeploy',
      piece: 'p',
      pattern: 'second-rank',
    },
    artPath: '/images/checkmate-chaos/cards/pawn-home-call.webp',
  },
  {
    id: 'pawn-rally-point',
    title: 'Pawn Rally Point',
    points: 3,
    timing: 'instant',
    rules:
      'Move a friendly pawn to an empty square on its own file in your third rank.',
    artPrompt:
      'A small lacquered foot soldier arrives at a third-rank rally tent; whimsical board-game painting.',
    effect: {
      kind: 'redeploy',
      piece: 'p',
      pattern: 'third-rank',
    },
    artPath: '/images/checkmate-chaos/cards/pawn-rally-point.webp',
  },
  {
    id: 'pawn-looking-glass',
    title: 'Pawn Looking Glass',
    points: 3,
    timing: 'instant',
    rules:
      "Move a friendly pawn to its empty mirror square across the board's vertical centerline.",
    artPrompt:
      'A small lacquered foot soldier steps into a tall mirror that reflects the opposite chess file; whimsical board-game painting.',
    effect: {
      kind: 'redeploy',
      piece: 'p',
      pattern: 'mirror-file',
    },
    artPath: '/images/checkmate-chaos/cards/pawn-looking-glass.webp',
  },
  {
    id: 'pawn-center-stage',
    title: 'Pawn Center Stage',
    points: 4,
    timing: 'instant',
    rules:
      'Move a friendly pawn from your half to an empty central-four square.',
    artPrompt:
      'A small lacquered foot soldier arrives beneath a spotlight on four central chess tiles; whimsical board-game painting.',
    effect: {
      kind: 'redeploy',
      piece: 'p',
      pattern: 'central-four',
    },
    artPath: '/images/checkmate-chaos/cards/pawn-center-stage.webp',
  },
  {
    id: 'knight-home-call',
    title: 'Knight Home Call',
    points: 4,
    timing: 'instant',
    rules:
      'Move a friendly knight to an empty square on its own file in your second rank.',
    artPrompt:
      'A horse-headed courtier returns to a luminous second-rank barracks; whimsical board-game painting.',
    effect: {
      kind: 'redeploy',
      piece: 'n',
      pattern: 'second-rank',
    },
    artPath: '/images/checkmate-chaos/cards/knight-home-call.webp',
  },
  {
    id: 'knight-rally-point',
    title: 'Knight Rally Point',
    points: 4,
    timing: 'instant',
    rules:
      'Move a friendly knight to an empty square on its own file in your third rank.',
    artPrompt:
      'A horse-headed courtier arrives at a third-rank rally tent; whimsical board-game painting.',
    effect: {
      kind: 'redeploy',
      piece: 'n',
      pattern: 'third-rank',
    },
    artPath: '/images/checkmate-chaos/cards/knight-rally-point.webp',
  },
  {
    id: 'knight-looking-glass',
    title: 'Knight Looking Glass',
    points: 4,
    timing: 'instant',
    rules:
      "Move a friendly knight to its empty mirror square across the board's vertical centerline.",
    artPrompt:
      'A horse-headed courtier steps into a tall mirror that reflects the opposite chess file; whimsical board-game painting.',
    effect: {
      kind: 'redeploy',
      piece: 'n',
      pattern: 'mirror-file',
    },
    artPath: '/images/checkmate-chaos/cards/knight-looking-glass.webp',
  },
  {
    id: 'knight-center-stage',
    title: 'Knight Center Stage',
    points: 4,
    timing: 'instant',
    rules:
      'Move a friendly knight from your half to an empty central-four square.',
    artPrompt:
      'A horse-headed courtier arrives beneath a spotlight on four central chess tiles; whimsical board-game painting.',
    effect: {
      kind: 'redeploy',
      piece: 'n',
      pattern: 'central-four',
    },
    artPath: '/images/checkmate-chaos/cards/knight-center-stage.webp',
  },
  {
    id: 'bishop-home-call',
    title: 'Bishop Home Call',
    points: 4,
    timing: 'instant',
    rules:
      'Move a friendly bishop to an empty square on its own file in your second rank.',
    artPrompt:
      'A stained-glass cleric returns to a luminous second-rank barracks; whimsical board-game painting.',
    effect: {
      kind: 'redeploy',
      piece: 'b',
      pattern: 'second-rank',
    },
    artPath: '/images/checkmate-chaos/cards/bishop-home-call.webp',
  },
  {
    id: 'bishop-rally-point',
    title: 'Bishop Rally Point',
    points: 4,
    timing: 'instant',
    rules:
      'Move a friendly bishop to an empty square on its own file in your third rank.',
    artPrompt:
      'A stained-glass cleric arrives at a third-rank rally tent; whimsical board-game painting.',
    effect: {
      kind: 'redeploy',
      piece: 'b',
      pattern: 'third-rank',
    },
    artPath: '/images/checkmate-chaos/cards/bishop-rally-point.webp',
  },
  {
    id: 'bishop-looking-glass',
    title: 'Bishop Looking Glass',
    points: 4,
    timing: 'instant',
    rules:
      "Move a friendly bishop to its empty mirror square across the board's vertical centerline.",
    artPrompt:
      'A stained-glass cleric steps into a tall mirror that reflects the opposite chess file; whimsical board-game painting.',
    effect: {
      kind: 'redeploy',
      piece: 'b',
      pattern: 'mirror-file',
    },
    artPath: '/images/checkmate-chaos/cards/bishop-looking-glass.webp',
  },
  {
    id: 'bishop-center-stage',
    title: 'Bishop Center Stage',
    points: 4,
    timing: 'instant',
    rules:
      'Move a friendly bishop from your half to an empty central-four square.',
    artPrompt:
      'A stained-glass cleric arrives beneath a spotlight on four central chess tiles; whimsical board-game painting.',
    effect: {
      kind: 'redeploy',
      piece: 'b',
      pattern: 'central-four',
    },
    artPath: '/images/checkmate-chaos/cards/bishop-center-stage.webp',
  },
  {
    id: 'rook-home-call',
    title: 'Rook Home Call',
    points: 4,
    timing: 'instant',
    rules:
      'Move a friendly rook to an empty square on its own file in your second rank.',
    artPrompt:
      'A walking castle tower returns to a luminous second-rank barracks; whimsical board-game painting.',
    effect: {
      kind: 'redeploy',
      piece: 'r',
      pattern: 'second-rank',
    },
    artPath: '/images/checkmate-chaos/cards/rook-home-call.webp',
  },
  {
    id: 'rook-rally-point',
    title: 'Rook Rally Point',
    points: 4,
    timing: 'instant',
    rules:
      'Move a friendly rook to an empty square on its own file in your third rank.',
    artPrompt:
      'A walking castle tower arrives at a third-rank rally tent; whimsical board-game painting.',
    effect: {
      kind: 'redeploy',
      piece: 'r',
      pattern: 'third-rank',
    },
    artPath: '/images/checkmate-chaos/cards/rook-rally-point.webp',
  },
  {
    id: 'rook-looking-glass',
    title: 'Rook Looking Glass',
    points: 4,
    timing: 'instant',
    rules:
      "Move a friendly rook to its empty mirror square across the board's vertical centerline.",
    artPrompt:
      'A walking castle tower steps into a tall mirror that reflects the opposite chess file; whimsical board-game painting.',
    effect: {
      kind: 'redeploy',
      piece: 'r',
      pattern: 'mirror-file',
    },
    artPath: '/images/checkmate-chaos/cards/rook-looking-glass.webp',
  },
  {
    id: 'rook-center-stage',
    title: 'Rook Center Stage',
    points: 4,
    timing: 'instant',
    rules:
      'Move a friendly rook from your half to an empty central-four square.',
    artPrompt:
      'A walking castle tower arrives beneath a spotlight on four central chess tiles; whimsical board-game painting.',
    effect: {
      kind: 'redeploy',
      piece: 'r',
      pattern: 'central-four',
    },
    artPath: '/images/checkmate-chaos/cards/rook-center-stage.webp',
  },
  {
    id: 'queen-home-call',
    title: 'Queen Home Call',
    points: 4,
    timing: 'instant',
    rules:
      'Move a friendly queen to an empty square on its own file in your second rank.',
    artPrompt:
      'A radiant crowned monarch returns to a luminous second-rank barracks; whimsical board-game painting.',
    effect: {
      kind: 'redeploy',
      piece: 'q',
      pattern: 'second-rank',
    },
    artPath: '/images/checkmate-chaos/cards/queen-home-call.webp',
  },
  {
    id: 'queen-rally-point',
    title: 'Queen Rally Point',
    points: 4,
    timing: 'instant',
    rules:
      'Move a friendly queen to an empty square on its own file in your third rank.',
    artPrompt:
      'A radiant crowned monarch arrives at a third-rank rally tent; whimsical board-game painting.',
    effect: {
      kind: 'redeploy',
      piece: 'q',
      pattern: 'third-rank',
    },
    artPath: '/images/checkmate-chaos/cards/queen-rally-point.webp',
  },
  {
    id: 'queen-looking-glass',
    title: 'Queen Looking Glass',
    points: 4,
    timing: 'instant',
    rules:
      "Move a friendly queen to its empty mirror square across the board's vertical centerline.",
    artPrompt:
      'A radiant crowned monarch steps into a tall mirror that reflects the opposite chess file; whimsical board-game painting.',
    effect: {
      kind: 'redeploy',
      piece: 'q',
      pattern: 'mirror-file',
    },
    artPath: '/images/checkmate-chaos/cards/queen-looking-glass.webp',
  },
  {
    id: 'queen-center-stage',
    title: 'Queen Center Stage',
    points: 4,
    timing: 'instant',
    rules:
      'Move a friendly queen from your half to an empty central-four square.',
    artPrompt:
      'A radiant crowned monarch arrives beneath a spotlight on four central chess tiles; whimsical board-game painting.',
    effect: {
      kind: 'redeploy',
      piece: 'q',
      pattern: 'central-four',
    },
    artPath: '/images/checkmate-chaos/cards/queen-center-stage.webp',
  },
  {
    id: 'pawn-escort',
    title: 'Pawn Escort',
    points: 2,
    timing: 'instant',
    rules:
      'Place a pawn on an eligible empty square orthogonally adjacent to a friendly pawn.',
    artPrompt:
      'A small lacquered foot soldier recruits a pawn on a neighboring straight tile, painted with bright original fantasy detail.',
    effect: {
      kind: 'recruit',
      piece: 'p',
      pattern: 'orthogonal',
    },
    artPath: '/images/checkmate-chaos/cards/pawn-escort.webp',
  },
  {
    id: 'pawn-apprentice',
    title: 'Pawn Apprentice',
    points: 2,
    timing: 'instant',
    rules:
      'Place a pawn on an eligible empty square diagonally adjacent to a friendly pawn.',
    artPrompt:
      'A small lacquered foot soldier welcomes a tiny apprentice on a neighboring diagonal tile, painted with bright original fantasy detail.',
    effect: {
      kind: 'recruit',
      piece: 'p',
      pattern: 'diagonal',
    },
    artPath: '/images/checkmate-chaos/cards/pawn-apprentice.webp',
  },
  {
    id: 'pawn-messenger',
    title: 'Pawn Messenger',
    points: 3,
    timing: 'instant',
    rules:
      "Place a pawn on an eligible empty square a knight's move from a friendly pawn.",
    artPrompt:
      'A small lacquered foot soldier sends a pawn messenger along an L-shaped arc, painted with bright original fantasy detail.',
    effect: {
      kind: 'recruit',
      piece: 'p',
      pattern: 'knight-leap',
    },
    artPath: '/images/checkmate-chaos/cards/pawn-messenger.webp',
  },
  {
    id: 'knight-escort',
    title: 'Knight Escort',
    points: 2,
    timing: 'instant',
    rules:
      'Place a pawn on an eligible empty square orthogonally adjacent to a friendly knight.',
    artPrompt:
      'A horse-headed courtier recruits a pawn on a neighboring straight tile, painted with bright original fantasy detail.',
    effect: {
      kind: 'recruit',
      piece: 'n',
      pattern: 'orthogonal',
    },
    artPath: '/images/checkmate-chaos/cards/knight-escort.webp',
  },
  {
    id: 'knight-apprentice',
    title: 'Knight Apprentice',
    points: 2,
    timing: 'instant',
    rules:
      'Place a pawn on an eligible empty square diagonally adjacent to a friendly knight.',
    artPrompt:
      'A horse-headed courtier welcomes a tiny apprentice on a neighboring diagonal tile, painted with bright original fantasy detail.',
    effect: {
      kind: 'recruit',
      piece: 'n',
      pattern: 'diagonal',
    },
    artPath: '/images/checkmate-chaos/cards/knight-apprentice.webp',
  },
  {
    id: 'knight-messenger',
    title: 'Knight Messenger',
    points: 3,
    timing: 'instant',
    rules:
      "Place a pawn on an eligible empty square a knight's move from a friendly knight.",
    artPrompt:
      'A horse-headed courtier sends a pawn messenger along an L-shaped arc, painted with bright original fantasy detail.',
    effect: {
      kind: 'recruit',
      piece: 'n',
      pattern: 'knight-leap',
    },
    artPath: '/images/checkmate-chaos/cards/knight-messenger.webp',
  },
  {
    id: 'bishop-escort',
    title: 'Bishop Escort',
    points: 2,
    timing: 'instant',
    rules:
      'Place a pawn on an eligible empty square orthogonally adjacent to a friendly bishop.',
    artPrompt:
      'A stained-glass cleric recruits a pawn on a neighboring straight tile, painted with bright original fantasy detail.',
    effect: {
      kind: 'recruit',
      piece: 'b',
      pattern: 'orthogonal',
    },
    artPath: '/images/checkmate-chaos/cards/bishop-escort.webp',
  },
  {
    id: 'bishop-apprentice',
    title: 'Bishop Apprentice',
    points: 2,
    timing: 'instant',
    rules:
      'Place a pawn on an eligible empty square diagonally adjacent to a friendly bishop.',
    artPrompt:
      'A stained-glass cleric welcomes a tiny apprentice on a neighboring diagonal tile, painted with bright original fantasy detail.',
    effect: {
      kind: 'recruit',
      piece: 'b',
      pattern: 'diagonal',
    },
    artPath: '/images/checkmate-chaos/cards/bishop-apprentice.webp',
  },
  {
    id: 'bishop-messenger',
    title: 'Bishop Messenger',
    points: 3,
    timing: 'instant',
    rules:
      "Place a pawn on an eligible empty square a knight's move from a friendly bishop.",
    artPrompt:
      'A stained-glass cleric sends a pawn messenger along an L-shaped arc, painted with bright original fantasy detail.',
    effect: {
      kind: 'recruit',
      piece: 'b',
      pattern: 'knight-leap',
    },
    artPath: '/images/checkmate-chaos/cards/bishop-messenger.webp',
  },
  {
    id: 'rook-escort',
    title: 'Rook Escort',
    points: 2,
    timing: 'instant',
    rules:
      'Place a pawn on an eligible empty square orthogonally adjacent to a friendly rook.',
    artPrompt:
      'A walking castle tower recruits a pawn on a neighboring straight tile, painted with bright original fantasy detail.',
    effect: {
      kind: 'recruit',
      piece: 'r',
      pattern: 'orthogonal',
    },
    artPath: '/images/checkmate-chaos/cards/rook-escort.webp',
  },
  {
    id: 'rook-apprentice',
    title: 'Rook Apprentice',
    points: 2,
    timing: 'instant',
    rules:
      'Place a pawn on an eligible empty square diagonally adjacent to a friendly rook.',
    artPrompt:
      'A walking castle tower welcomes a tiny apprentice on a neighboring diagonal tile, painted with bright original fantasy detail.',
    effect: {
      kind: 'recruit',
      piece: 'r',
      pattern: 'diagonal',
    },
    artPath: '/images/checkmate-chaos/cards/rook-apprentice.webp',
  },
  {
    id: 'rook-messenger',
    title: 'Rook Messenger',
    points: 3,
    timing: 'instant',
    rules:
      "Place a pawn on an eligible empty square a knight's move from a friendly rook.",
    artPrompt:
      'A walking castle tower sends a pawn messenger along an L-shaped arc, painted with bright original fantasy detail.',
    effect: {
      kind: 'recruit',
      piece: 'r',
      pattern: 'knight-leap',
    },
    artPath: '/images/checkmate-chaos/cards/rook-messenger.webp',
  },
  {
    id: 'queen-escort',
    title: 'Queen Escort',
    points: 2,
    timing: 'instant',
    rules:
      'Place a pawn on an eligible empty square orthogonally adjacent to a friendly queen.',
    artPrompt:
      'A radiant crowned monarch recruits a pawn on a neighboring straight tile, painted with bright original fantasy detail.',
    effect: {
      kind: 'recruit',
      piece: 'q',
      pattern: 'orthogonal',
    },
    artPath: '/images/checkmate-chaos/cards/queen-escort.webp',
  },
  {
    id: 'queen-apprentice',
    title: 'Queen Apprentice',
    points: 2,
    timing: 'instant',
    rules:
      'Place a pawn on an eligible empty square diagonally adjacent to a friendly queen.',
    artPrompt:
      'A radiant crowned monarch welcomes a tiny apprentice on a neighboring diagonal tile, painted with bright original fantasy detail.',
    effect: {
      kind: 'recruit',
      piece: 'q',
      pattern: 'diagonal',
    },
    artPath: '/images/checkmate-chaos/cards/queen-apprentice.webp',
  },
  {
    id: 'queen-messenger',
    title: 'Queen Messenger',
    points: 3,
    timing: 'instant',
    rules:
      "Place a pawn on an eligible empty square a knight's move from a friendly queen.",
    artPrompt:
      'A radiant crowned monarch sends a pawn messenger along an L-shaped arc, painted with bright original fantasy detail.',
    effect: {
      kind: 'recruit',
      piece: 'q',
      pattern: 'knight-leap',
    },
    artPath: '/images/checkmate-chaos/cards/queen-messenger.webp',
  },
  {
    id: 'pawn-farewell-knight',
    title: 'Pawn Farewell: Knight',
    points: 3,
    timing: 'instant',
    rules:
      'Remove a friendly pawn and move a different friendly knight onto its vacated square.',
    artPrompt:
      'A small lacquered foot soldier bows out as a horse-headed courtier steps onto its vacated pedestal, a dramatic stage farewell.',
    effect: {
      kind: 'sacrifice-redeploy',
      sacrifice: 'p',
      piece: 'n',
    },
    artPath: '/images/checkmate-chaos/cards/pawn-farewell-knight.webp',
  },
  {
    id: 'pawn-farewell-bishop',
    title: 'Pawn Farewell: Bishop',
    points: 3,
    timing: 'instant',
    rules:
      'Remove a friendly pawn and move a different friendly bishop onto its vacated square.',
    artPrompt:
      'A small lacquered foot soldier bows out as a stained-glass cleric steps onto its vacated pedestal, a dramatic stage farewell.',
    effect: {
      kind: 'sacrifice-redeploy',
      sacrifice: 'p',
      piece: 'b',
    },
    artPath: '/images/checkmate-chaos/cards/pawn-farewell-bishop.webp',
  },
  {
    id: 'pawn-farewell-rook',
    title: 'Pawn Farewell: Rook',
    points: 3,
    timing: 'instant',
    rules:
      'Remove a friendly pawn and move a different friendly rook onto its vacated square.',
    artPrompt:
      'A small lacquered foot soldier bows out as a walking castle tower steps onto its vacated pedestal, a dramatic stage farewell.',
    effect: {
      kind: 'sacrifice-redeploy',
      sacrifice: 'p',
      piece: 'r',
    },
    artPath: '/images/checkmate-chaos/cards/pawn-farewell-rook.webp',
  },
  {
    id: 'pawn-farewell-queen',
    title: 'Pawn Farewell: Queen',
    points: 3,
    timing: 'instant',
    rules:
      'Remove a friendly pawn and move a different friendly queen onto its vacated square.',
    artPrompt:
      'A small lacquered foot soldier bows out as a radiant crowned monarch steps onto its vacated pedestal, a dramatic stage farewell.',
    effect: {
      kind: 'sacrifice-redeploy',
      sacrifice: 'p',
      piece: 'q',
    },
    artPath: '/images/checkmate-chaos/cards/pawn-farewell-queen.webp',
  },
  {
    id: 'knight-farewell-bishop',
    title: 'Knight Farewell: Bishop',
    points: 2,
    timing: 'instant',
    rules:
      'Remove a friendly knight and move a different friendly bishop onto its vacated square.',
    artPrompt:
      'A horse-headed courtier bows out as a stained-glass cleric steps onto its vacated pedestal, a dramatic stage farewell.',
    effect: {
      kind: 'sacrifice-redeploy',
      sacrifice: 'n',
      piece: 'b',
    },
    artPath: '/images/checkmate-chaos/cards/knight-farewell-bishop.webp',
  },
  {
    id: 'knight-farewell-rook',
    title: 'Knight Farewell: Rook',
    points: 2,
    timing: 'instant',
    rules:
      'Remove a friendly knight and move a different friendly rook onto its vacated square.',
    artPrompt:
      'A horse-headed courtier bows out as a walking castle tower steps onto its vacated pedestal, a dramatic stage farewell.',
    effect: {
      kind: 'sacrifice-redeploy',
      sacrifice: 'n',
      piece: 'r',
    },
    artPath: '/images/checkmate-chaos/cards/knight-farewell-rook.webp',
  },
  {
    id: 'knight-farewell-queen',
    title: 'Knight Farewell: Queen',
    points: 2,
    timing: 'instant',
    rules:
      'Remove a friendly knight and move a different friendly queen onto its vacated square.',
    artPrompt:
      'A horse-headed courtier bows out as a radiant crowned monarch steps onto its vacated pedestal, a dramatic stage farewell.',
    effect: {
      kind: 'sacrifice-redeploy',
      sacrifice: 'n',
      piece: 'q',
    },
    artPath: '/images/checkmate-chaos/cards/knight-farewell-queen.webp',
  },
  {
    id: 'bishop-farewell-knight',
    title: 'Bishop Farewell: Knight',
    points: 2,
    timing: 'instant',
    rules:
      'Remove a friendly bishop and move a different friendly knight onto its vacated square.',
    artPrompt:
      'A stained-glass cleric bows out as a horse-headed courtier steps onto its vacated pedestal, a dramatic stage farewell.',
    effect: {
      kind: 'sacrifice-redeploy',
      sacrifice: 'b',
      piece: 'n',
    },
    artPath: '/images/checkmate-chaos/cards/bishop-farewell-knight.webp',
  },
  {
    id: 'bishop-farewell-rook',
    title: 'Bishop Farewell: Rook',
    points: 2,
    timing: 'instant',
    rules:
      'Remove a friendly bishop and move a different friendly rook onto its vacated square.',
    artPrompt:
      'A stained-glass cleric bows out as a walking castle tower steps onto its vacated pedestal, a dramatic stage farewell.',
    effect: {
      kind: 'sacrifice-redeploy',
      sacrifice: 'b',
      piece: 'r',
    },
    artPath: '/images/checkmate-chaos/cards/bishop-farewell-rook.webp',
  },
  {
    id: 'bishop-farewell-queen',
    title: 'Bishop Farewell: Queen',
    points: 2,
    timing: 'instant',
    rules:
      'Remove a friendly bishop and move a different friendly queen onto its vacated square.',
    artPrompt:
      'A stained-glass cleric bows out as a radiant crowned monarch steps onto its vacated pedestal, a dramatic stage farewell.',
    effect: {
      kind: 'sacrifice-redeploy',
      sacrifice: 'b',
      piece: 'q',
    },
    artPath: '/images/checkmate-chaos/cards/bishop-farewell-queen.webp',
  },
  {
    id: 'rook-farewell-knight',
    title: 'Rook Farewell: Knight',
    points: 2,
    timing: 'instant',
    rules:
      'Remove a friendly rook and move a different friendly knight onto its vacated square.',
    artPrompt:
      'A walking castle tower bows out as a horse-headed courtier steps onto its vacated pedestal, a dramatic stage farewell.',
    effect: {
      kind: 'sacrifice-redeploy',
      sacrifice: 'r',
      piece: 'n',
    },
    artPath: '/images/checkmate-chaos/cards/rook-farewell-knight.webp',
  },
  {
    id: 'rook-farewell-bishop',
    title: 'Rook Farewell: Bishop',
    points: 2,
    timing: 'instant',
    rules:
      'Remove a friendly rook and move a different friendly bishop onto its vacated square.',
    artPrompt:
      'A walking castle tower bows out as a stained-glass cleric steps onto its vacated pedestal, a dramatic stage farewell.',
    effect: {
      kind: 'sacrifice-redeploy',
      sacrifice: 'r',
      piece: 'b',
    },
    artPath: '/images/checkmate-chaos/cards/rook-farewell-bishop.webp',
  },
  {
    id: 'rook-farewell-queen',
    title: 'Rook Farewell: Queen',
    points: 2,
    timing: 'instant',
    rules:
      'Remove a friendly rook and move a different friendly queen onto its vacated square.',
    artPrompt:
      'A walking castle tower bows out as a radiant crowned monarch steps onto its vacated pedestal, a dramatic stage farewell.',
    effect: {
      kind: 'sacrifice-redeploy',
      sacrifice: 'r',
      piece: 'q',
    },
    artPath: '/images/checkmate-chaos/cards/rook-farewell-queen.webp',
  },
  {
    id: 'emergency-muster',
    title: 'Emergency Muster',
    points: 3,
    timing: 'instant',
    rules:
      'Remove a friendly knight or bishop to place two pawns on distinct eligible empty squares.',
    artPrompt:
      'A minor-piece commander breaks a ceremonial banner into two newly recruited pawn soldiers.',
    effect: {
      kind: 'sacrifice-recruit',
      piece: 'minor',
      count: 2,
    },
    artPath: '/images/checkmate-chaos/cards/emergency-muster.webp',
  },
  {
    id: 'tower-division',
    title: 'Tower Division',
    points: 2,
    timing: 'instant',
    rules:
      'Remove a friendly rook to place three pawns on distinct eligible empty squares.',
    artPrompt:
      'A walking castle opens three glowing doors and three pawns emerge.',
    effect: {
      kind: 'sacrifice-recruit',
      piece: 'r',
      count: 3,
    },
    artPath: '/images/checkmate-chaos/cards/tower-division.webp',
  },
  {
    id: 'crown-abdication',
    title: 'Crown Abdication',
    points: 1,
    timing: 'instant',
    rules:
      'Remove your queen to place four pawns on distinct eligible empty squares.',
    artPrompt:
      'A queen lays down her crown as four colorful pawn citizens take up banners.',
    effect: {
      kind: 'sacrifice-recruit',
      piece: 'q',
      count: 4,
    },
    artPath: '/images/checkmate-chaos/cards/crown-abdication.webp',
  },
  {
    id: 'knight-twins',
    title: 'Knight Twins',
    points: 2,
    timing: 'instant',
    rules:
      'Replace a friendly knight in your second through fourth rank with a pawn and place a second pawn on an eligible adjacent square.',
    artPrompt: 'A horse-headed knight splits into twin lacquered pawn figures.',
    effect: {
      kind: 'split-material',
      from: 'n',
    },
    artPath: '/images/checkmate-chaos/cards/knight-twins.webp',
  },
  {
    id: 'bishop-twins',
    title: 'Bishop Twins',
    points: 2,
    timing: 'instant',
    rules:
      'Replace a friendly bishop in your second through fourth rank with a pawn and place a second pawn on an eligible adjacent square.',
    artPrompt: 'A jeweled bishop separates into two glowing pawn pilgrims.',
    effect: {
      kind: 'split-material',
      from: 'b',
    },
    artPath: '/images/checkmate-chaos/cards/bishop-twins.webp',
  },
  {
    id: 'tower-twins',
    title: 'Tower Twins',
    points: 1,
    timing: 'instant',
    rules:
      'Replace a friendly rook in your second through fourth rank with a pawn and place a second pawn on an eligible adjacent square.',
    artPrompt:
      'A little fortress collapses into two bright pawn-shaped towers.',
    effect: {
      kind: 'split-material',
      from: 'r',
    },
    artPath: '/images/checkmate-chaos/cards/tower-twins.webp',
  },
  {
    id: 'crown-twins',
    title: 'Crown Twins',
    points: 1,
    timing: 'instant',
    rules:
      'Replace your queen in your second through fourth rank with a pawn and place a second pawn on an eligible adjacent square.',
    artPrompt: 'A crown dissolves into two tiny royal pawn silhouettes.',
    effect: {
      kind: 'split-material',
      from: 'q',
    },
    artPath: '/images/checkmate-chaos/cards/crown-twins.webp',
  },
  {
    id: 'knight-foundry',
    title: 'Knight Foundry',
    points: 3,
    timing: 'instant',
    rules:
      'Remove a friendly pawn to transform a different friendly knight into a rook.',
    artPrompt:
      'A pawn offers a brass gear as a knight becomes a miniature castle.',
    effect: {
      kind: 'upgrade-material',
      from: 'n',
      to: 'r',
      sacrifice: 'p',
    },
    artPath: '/images/checkmate-chaos/cards/knight-foundry.webp',
  },
  {
    id: 'bishop-foundry',
    title: 'Bishop Foundry',
    points: 3,
    timing: 'instant',
    rules:
      'Remove a friendly pawn to transform a different friendly bishop into a rook.',
    artPrompt:
      'A pawn delivers a stone block to a bishop turning into a tower.',
    effect: {
      kind: 'upgrade-material',
      from: 'b',
      to: 'r',
      sacrifice: 'p',
    },
    artPath: '/images/checkmate-chaos/cards/bishop-foundry.webp',
  },
  {
    id: 'knight-coronation',
    title: 'Knight Coronation',
    points: 4,
    timing: 'instant',
    rules:
      'Remove a friendly rook to transform a different friendly knight into a queen.',
    artPrompt:
      'A rook surrenders a crown to a horse-headed knight on a velvet platform.',
    effect: {
      kind: 'upgrade-material',
      from: 'n',
      to: 'q',
      sacrifice: 'r',
    },
    artPath: '/images/checkmate-chaos/cards/knight-coronation.webp',
  },
  {
    id: 'bishop-coronation',
    title: 'Bishop Coronation',
    points: 4,
    timing: 'instant',
    rules:
      'Remove a friendly rook to transform a different friendly bishop into a queen.',
    artPrompt: 'A tower presents a crown to a stained-glass bishop.',
    effect: {
      kind: 'upgrade-material',
      from: 'b',
      to: 'q',
      sacrifice: 'r',
    },
    artPath: '/images/checkmate-chaos/cards/bishop-coronation.webp',
  },
  {
    id: 'tower-coronation',
    title: 'Tower Coronation',
    points: 4,
    timing: 'instant',
    rules:
      'Remove a friendly bishop to transform a different friendly rook into a queen.',
    artPrompt: 'A bishop raises a radiant crown over a transforming rook.',
    effect: {
      kind: 'upgrade-material',
      from: 'r',
      to: 'q',
      sacrifice: 'b',
    },
    artPath: '/images/checkmate-chaos/cards/tower-coronation.webp',
  },
  {
    id: 'royal-workshop',
    title: 'Royal Workshop',
    points: 1,
    timing: 'instant',
    rules:
      'Transform your queen into a rook and place a pawn on an eligible adjacent empty square.',
    artPrompt:
      'A monarch dismantles her throne into a castle tower and a little pawn.',
    effect: {
      kind: 'royal-workshop',
    },
    artPath: '/images/checkmate-chaos/cards/royal-workshop.webp',
  },
  {
    id: 'pawn-bodyguard',
    title: 'Pawn Bodyguard',
    points: 3,
    timing: 'instant',
    rules:
      'Move a friendly pawn to an empty square orthogonally adjacent to your king.',
    artPrompt:
      'A small lacquered foot soldier rushes to stand beside a crowned king on a bright neighboring tile.',
    effect: {
      kind: 'anchor-redeploy',
      piece: 'p',
      anchor: 'king',
    },
    artPath: '/images/checkmate-chaos/cards/pawn-bodyguard.webp',
  },
  {
    id: 'pawn-court-visit',
    title: 'Pawn Court Visit',
    points: 3,
    timing: 'instant',
    rules:
      'Move a friendly pawn to an empty square diagonally adjacent to a different friendly queen.',
    artPrompt:
      'A small lacquered foot soldier visits a royal queen across a diagonally adjoining palace tile.',
    effect: {
      kind: 'anchor-redeploy',
      piece: 'p',
      anchor: 'queen',
    },
    artPath: '/images/checkmate-chaos/cards/pawn-court-visit.webp',
  },
  {
    id: 'knight-bodyguard',
    title: 'Knight Bodyguard',
    points: 4,
    timing: 'instant',
    rules:
      'Move a friendly knight to an empty square orthogonally adjacent to your king.',
    artPrompt:
      'A horse-headed courtier rushes to stand beside a crowned king on a bright neighboring tile.',
    effect: {
      kind: 'anchor-redeploy',
      piece: 'n',
      anchor: 'king',
    },
    artPath: '/images/checkmate-chaos/cards/knight-bodyguard.webp',
  },
  {
    id: 'knight-court-visit',
    title: 'Knight Court Visit',
    points: 4,
    timing: 'instant',
    rules:
      'Move a friendly knight to an empty square diagonally adjacent to a different friendly queen.',
    artPrompt:
      'A horse-headed courtier visits a royal queen across a diagonally adjoining palace tile.',
    effect: {
      kind: 'anchor-redeploy',
      piece: 'n',
      anchor: 'queen',
    },
    artPath: '/images/checkmate-chaos/cards/knight-court-visit.webp',
  },
  {
    id: 'bishop-bodyguard',
    title: 'Bishop Bodyguard',
    points: 4,
    timing: 'instant',
    rules:
      'Move a friendly bishop to an empty square orthogonally adjacent to your king.',
    artPrompt:
      'A stained-glass cleric rushes to stand beside a crowned king on a bright neighboring tile.',
    effect: {
      kind: 'anchor-redeploy',
      piece: 'b',
      anchor: 'king',
    },
    artPath: '/images/checkmate-chaos/cards/bishop-bodyguard.webp',
  },
  {
    id: 'bishop-court-visit',
    title: 'Bishop Court Visit',
    points: 4,
    timing: 'instant',
    rules:
      'Move a friendly bishop to an empty square diagonally adjacent to a different friendly queen.',
    artPrompt:
      'A stained-glass cleric visits a royal queen across a diagonally adjoining palace tile.',
    effect: {
      kind: 'anchor-redeploy',
      piece: 'b',
      anchor: 'queen',
    },
    artPath: '/images/checkmate-chaos/cards/bishop-court-visit.webp',
  },
  {
    id: 'rook-bodyguard',
    title: 'Rook Bodyguard',
    points: 4,
    timing: 'instant',
    rules:
      'Move a friendly rook to an empty square orthogonally adjacent to your king.',
    artPrompt:
      'A walking castle tower rushes to stand beside a crowned king on a bright neighboring tile.',
    effect: {
      kind: 'anchor-redeploy',
      piece: 'r',
      anchor: 'king',
    },
    artPath: '/images/checkmate-chaos/cards/rook-bodyguard.webp',
  },
  {
    id: 'rook-court-visit',
    title: 'Rook Court Visit',
    points: 4,
    timing: 'instant',
    rules:
      'Move a friendly rook to an empty square diagonally adjacent to a different friendly queen.',
    artPrompt:
      'A walking castle tower visits a royal queen across a diagonally adjoining palace tile.',
    effect: {
      kind: 'anchor-redeploy',
      piece: 'r',
      anchor: 'queen',
    },
    artPath: '/images/checkmate-chaos/cards/rook-court-visit.webp',
  },
  {
    id: 'queen-bodyguard',
    title: 'Queen Bodyguard',
    points: 4,
    timing: 'instant',
    rules:
      'Move a friendly queen to an empty square orthogonally adjacent to your king.',
    artPrompt:
      'A radiant crowned monarch rushes to stand beside a crowned king on a bright neighboring tile.',
    effect: {
      kind: 'anchor-redeploy',
      piece: 'q',
      anchor: 'king',
    },
    artPath: '/images/checkmate-chaos/cards/queen-bodyguard.webp',
  },
  {
    id: 'queen-court-visit',
    title: 'Queen Court Visit',
    points: 4,
    timing: 'instant',
    rules:
      'Move a friendly queen to an empty square diagonally adjacent to a different friendly queen.',
    artPrompt:
      'A radiant crowned monarch visits a royal queen across a diagonally adjoining palace tile.',
    effect: {
      kind: 'anchor-redeploy',
      piece: 'q',
      anchor: 'queen',
    },
    artPath: '/images/checkmate-chaos/cards/queen-court-visit.webp',
  },
  {
    id: 'quick-unravel',
    title: 'Quick Unravel',
    points: 1,
    timing: 'instant',
    rules: 'Retire one opposing temporary effect.',
    artPrompt: 'A small brass hourglass unravels into a ribbon of light.',
    effect: {
      kind: 'retire',
      controller: 'opponent',
      filter: 'temporary',
    },
    artPath: '/images/checkmate-chaos/cards/quick-unravel.webp',
  },
  {
    id: 'break-the-spell',
    title: 'Break the Spell',
    points: 1,
    timing: 'instant',
    rules: 'Retire one opposing continuous effect.',
    artPrompt:
      'A painted magician snaps an endless glowing ribbon with a pair of chess-piece scissors.',
    effect: {
      kind: 'retire',
      controller: 'opponent',
      filter: 'continuous',
    },
    artPath: '/images/checkmate-chaos/cards/break-the-spell.webp',
  },
  {
    id: 'pawn-holiday',
    title: 'Pawn Holiday',
    points: 3,
    timing: 'temporary',
    rules: 'Your opponent cannot move pawns until your next turn.',
    artPrompt:
      'A small lacquered foot soldier naps in a tiny holiday hammock beside the board.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'p',
      restriction: 'move',
    },
    ruleKey: 'restrict-piece:p:move',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/pawn-holiday.webp',
  },
  {
    id: 'pawn-truce',
    title: 'Pawn Truce',
    points: 2,
    timing: 'temporary',
    rules: 'Your opponent cannot capture with pawns until your next turn.',
    artPrompt:
      'A small lacquered foot soldier holds up a white peace pennant with open hands.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'p',
      restriction: 'capture',
    },
    ruleKey: 'restrict-piece:p:capture',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/pawn-truce.webp',
  },
  {
    id: 'pawn-daylight',
    title: 'Pawn Daylight',
    points: 2,
    timing: 'temporary',
    rules:
      "Until your next turn, your opponent's pawns may move only to light squares.",
    artPrompt:
      'A small lacquered foot soldier follows a sunlit trail of cream chess tiles.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'p',
      restriction: 'light',
    },
    ruleKey: 'restrict-piece:p:destination',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/pawn-daylight.webp',
  },
  {
    id: 'pawn-midnight',
    title: 'Pawn Midnight',
    points: 2,
    timing: 'temporary',
    rules:
      "Until your next turn, your opponent's pawns may move only to dark squares.",
    artPrompt:
      'A small lacquered foot soldier travels under moonlight along dark indigo chess tiles.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'p',
      restriction: 'dark',
    },
    ruleKey: 'restrict-piece:p:destination',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/pawn-midnight.webp',
  },
  {
    id: 'pawn-no-entry',
    title: 'Pawn No Entry',
    points: 2,
    timing: 'temporary',
    rules:
      "Your opponent's pawns cannot move to the central four squares until your next turn.",
    artPrompt:
      'A small lacquered foot soldier encounters a playful velvet rope surrounding four central squares.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'p',
      restriction: 'center',
    },
    ruleKey: 'restrict-piece:p:destination',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/pawn-no-entry.webp',
  },
  {
    id: 'knight-holiday',
    title: 'Knight Holiday',
    points: 3,
    timing: 'temporary',
    rules: 'Your opponent cannot move knights until your next turn.',
    artPrompt:
      'A horse-headed courtier naps in a tiny holiday hammock beside the board.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'n',
      restriction: 'move',
    },
    ruleKey: 'restrict-piece:n:move',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/knight-holiday.webp',
  },
  {
    id: 'knight-truce',
    title: 'Knight Truce',
    points: 2,
    timing: 'temporary',
    rules: 'Your opponent cannot capture with knights until your next turn.',
    artPrompt:
      'A horse-headed courtier holds up a white peace pennant with open hands.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'n',
      restriction: 'capture',
    },
    ruleKey: 'restrict-piece:n:capture',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/knight-truce.webp',
  },
  {
    id: 'knight-daylight',
    title: 'Knight Daylight',
    points: 2,
    timing: 'temporary',
    rules:
      "Until your next turn, your opponent's knights may move only to light squares.",
    artPrompt:
      'A horse-headed courtier follows a sunlit trail of cream chess tiles.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'n',
      restriction: 'light',
    },
    ruleKey: 'restrict-piece:n:destination',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/knight-daylight.webp',
  },
  {
    id: 'knight-midnight',
    title: 'Knight Midnight',
    points: 2,
    timing: 'temporary',
    rules:
      "Until your next turn, your opponent's knights may move only to dark squares.",
    artPrompt:
      'A horse-headed courtier travels under moonlight along dark indigo chess tiles.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'n',
      restriction: 'dark',
    },
    ruleKey: 'restrict-piece:n:destination',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/knight-midnight.webp',
  },
  {
    id: 'knight-no-entry',
    title: 'Knight No Entry',
    points: 2,
    timing: 'temporary',
    rules:
      "Your opponent's knights cannot move to the central four squares until your next turn.",
    artPrompt:
      'A horse-headed courtier encounters a playful velvet rope surrounding four central squares.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'n',
      restriction: 'center',
    },
    ruleKey: 'restrict-piece:n:destination',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/knight-no-entry.webp',
  },
  {
    id: 'bishop-holiday',
    title: 'Bishop Holiday',
    points: 3,
    timing: 'temporary',
    rules: 'Your opponent cannot move bishops until your next turn.',
    artPrompt:
      'A stained-glass cleric naps in a tiny holiday hammock beside the board.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'b',
      restriction: 'move',
    },
    ruleKey: 'restrict-piece:b:move',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/bishop-holiday.webp',
  },
  {
    id: 'bishop-truce',
    title: 'Bishop Truce',
    points: 2,
    timing: 'temporary',
    rules: 'Your opponent cannot capture with bishops until your next turn.',
    artPrompt:
      'A stained-glass cleric holds up a white peace pennant with open hands.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'b',
      restriction: 'capture',
    },
    ruleKey: 'restrict-piece:b:capture',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/bishop-truce.webp',
  },
  {
    id: 'bishop-daylight',
    title: 'Bishop Daylight',
    points: 2,
    timing: 'temporary',
    rules:
      "Until your next turn, your opponent's bishops may move only to light squares.",
    artPrompt:
      'A stained-glass cleric follows a sunlit trail of cream chess tiles.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'b',
      restriction: 'light',
    },
    ruleKey: 'restrict-piece:b:destination',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/bishop-daylight.webp',
  },
  {
    id: 'bishop-midnight',
    title: 'Bishop Midnight',
    points: 2,
    timing: 'temporary',
    rules:
      "Until your next turn, your opponent's bishops may move only to dark squares.",
    artPrompt:
      'A stained-glass cleric travels under moonlight along dark indigo chess tiles.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'b',
      restriction: 'dark',
    },
    ruleKey: 'restrict-piece:b:destination',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/bishop-midnight.webp',
  },
  {
    id: 'bishop-no-entry',
    title: 'Bishop No Entry',
    points: 2,
    timing: 'temporary',
    rules:
      "Your opponent's bishops cannot move to the central four squares until your next turn.",
    artPrompt:
      'A stained-glass cleric encounters a playful velvet rope surrounding four central squares.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'b',
      restriction: 'center',
    },
    ruleKey: 'restrict-piece:b:destination',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/bishop-no-entry.webp',
  },
  {
    id: 'rook-holiday',
    title: 'Rook Holiday',
    points: 3,
    timing: 'temporary',
    rules: 'Your opponent cannot move rooks until your next turn.',
    artPrompt:
      'A walking castle tower naps in a tiny holiday hammock beside the board.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'r',
      restriction: 'move',
    },
    ruleKey: 'restrict-piece:r:move',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/rook-holiday.webp',
  },
  {
    id: 'rook-truce',
    title: 'Rook Truce',
    points: 2,
    timing: 'temporary',
    rules: 'Your opponent cannot capture with rooks until your next turn.',
    artPrompt:
      'A walking castle tower holds up a white peace pennant with open hands.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'r',
      restriction: 'capture',
    },
    ruleKey: 'restrict-piece:r:capture',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/rook-truce.webp',
  },
  {
    id: 'rook-daylight',
    title: 'Rook Daylight',
    points: 2,
    timing: 'temporary',
    rules:
      "Until your next turn, your opponent's rooks may move only to light squares.",
    artPrompt:
      'A walking castle tower follows a sunlit trail of cream chess tiles.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'r',
      restriction: 'light',
    },
    ruleKey: 'restrict-piece:r:destination',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/rook-daylight.webp',
  },
  {
    id: 'rook-midnight',
    title: 'Rook Midnight',
    points: 2,
    timing: 'temporary',
    rules:
      "Until your next turn, your opponent's rooks may move only to dark squares.",
    artPrompt:
      'A walking castle tower travels under moonlight along dark indigo chess tiles.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'r',
      restriction: 'dark',
    },
    ruleKey: 'restrict-piece:r:destination',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/rook-midnight.webp',
  },
  {
    id: 'rook-no-entry',
    title: 'Rook No Entry',
    points: 2,
    timing: 'temporary',
    rules:
      "Your opponent's rooks cannot move to the central four squares until your next turn.",
    artPrompt:
      'A walking castle tower encounters a playful velvet rope surrounding four central squares.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'r',
      restriction: 'center',
    },
    ruleKey: 'restrict-piece:r:destination',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/rook-no-entry.webp',
  },
  {
    id: 'queen-holiday',
    title: 'Queen Holiday',
    points: 4,
    timing: 'temporary',
    rules: 'Your opponent cannot move queens until your next turn.',
    artPrompt:
      'A radiant crowned monarch naps in a tiny holiday hammock beside the board.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'q',
      restriction: 'move',
    },
    ruleKey: 'restrict-piece:q:move',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/queen-holiday.webp',
  },
  {
    id: 'queen-truce',
    title: 'Queen Truce',
    points: 2,
    timing: 'temporary',
    rules: 'Your opponent cannot capture with queens until your next turn.',
    artPrompt:
      'A radiant crowned monarch holds up a white peace pennant with open hands.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'q',
      restriction: 'capture',
    },
    ruleKey: 'restrict-piece:q:capture',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/queen-truce.webp',
  },
  {
    id: 'queen-daylight',
    title: 'Queen Daylight',
    points: 2,
    timing: 'temporary',
    rules:
      "Until your next turn, your opponent's queens may move only to light squares.",
    artPrompt:
      'A radiant crowned monarch follows a sunlit trail of cream chess tiles.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'q',
      restriction: 'light',
    },
    ruleKey: 'restrict-piece:q:destination',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/queen-daylight.webp',
  },
  {
    id: 'queen-midnight',
    title: 'Queen Midnight',
    points: 2,
    timing: 'temporary',
    rules:
      "Until your next turn, your opponent's queens may move only to dark squares.",
    artPrompt:
      'A radiant crowned monarch travels under moonlight along dark indigo chess tiles.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'q',
      restriction: 'dark',
    },
    ruleKey: 'restrict-piece:q:destination',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/queen-midnight.webp',
  },
  {
    id: 'queen-no-entry',
    title: 'Queen No Entry',
    points: 2,
    timing: 'temporary',
    rules:
      "Your opponent's queens cannot move to the central four squares until your next turn.",
    artPrompt:
      'A radiant crowned monarch encounters a playful velvet rope surrounding four central squares.',
    effect: {
      kind: 'restrict-piece',
      scope: 'opponent',
      piece: 'q',
      restriction: 'center',
    },
    ruleKey: 'restrict-piece:q:destination',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/queen-no-entry.webp',
  },
  {
    id: 'pawn-skates',
    title: 'Pawn Skates',
    points: 3,
    timing: 'temporary',
    rules:
      'Your pawns may also move one square sideways without capturing until your next turn.',
    artPrompt: 'A pawn wears colorful roller skates and glides sideways.',
    effect: {
      kind: 'grant-movement',
      scope: 'self',
      piece: 'p',
      pattern: 'sideways-noncapture',
    },
    ruleKey: 'grant-movement:p',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/pawn-skates.webp',
  },
  {
    id: 'knight-s-boots',
    title: "Knight's Boots",
    points: 3,
    timing: 'temporary',
    rules:
      'Your knights may also move or capture one square orthogonally until your next turn.',
    artPrompt: 'A horse-headed knight tries on enchanted marching boots.',
    effect: {
      kind: 'grant-movement',
      scope: 'self',
      piece: 'n',
      pattern: 'orthogonal-step',
    },
    ruleKey: 'grant-movement:n',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/knight-s-boots.webp',
  },
  {
    id: 'bishop-s-compass',
    title: "Bishop's Compass",
    points: 3,
    timing: 'temporary',
    rules:
      'Your bishops may also move or capture one square orthogonally until your next turn.',
    artPrompt: 'A bishop consults a glowing compass with four cardinal arrows.',
    effect: {
      kind: 'grant-movement',
      scope: 'self',
      piece: 'b',
      pattern: 'orthogonal-step',
    },
    ruleKey: 'grant-movement:b',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/bishop-s-compass.webp',
  },
  {
    id: 'rook-s-ballet',
    title: "Rook's Ballet",
    points: 3,
    timing: 'temporary',
    rules:
      'Your rooks may also move or capture one square diagonally until your next turn.',
    artPrompt: 'A stone tower pirouettes across a diagonal checkerboard tile.',
    effect: {
      kind: 'grant-movement',
      scope: 'self',
      piece: 'r',
      pattern: 'diagonal-step',
    },
    ruleKey: 'grant-movement:r',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/rook-s-ballet.webp',
  },
  {
    id: 'queen-s-wings',
    title: "Queen's Wings",
    points: 4,
    timing: 'temporary',
    rules:
      'Your queens may also move or capture like knights until your next turn.',
    artPrompt:
      'A crowned queen with bright mechanical wings leaps along an L-shaped path.',
    effect: {
      kind: 'grant-movement',
      scope: 'self',
      piece: 'q',
      pattern: 'knight-leap',
    },
    ruleKey: 'grant-movement:q',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/queen-s-wings.webp',
  },
  {
    id: 'queen-guard',
    title: 'Queen Guard',
    points: 4,
    timing: 'temporary',
    rules: 'Your queens cannot be captured until your next turn.',
    artPrompt:
      'A queen stands beneath a stained-glass shield shaped like a crown.',
    effect: {
      kind: 'capture-guard',
      scope: 'self',
      piece: 'q',
    },
    ruleKey: 'capture-guard:q',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/queen-guard.webp',
  },
  {
    id: 'drawbridge-jam',
    title: 'Drawbridge Jam',
    points: 2,
    timing: 'continuous',
    rules: 'Your opponent cannot castle while this card is active.',
    artPrompt:
      'A whimsical castle drawbridge is stuck halfway open with chess-rook gears.',
    effect: {
      kind: 'restrict-global',
      scope: 'opponent',
      restriction: 'castle',
    },
    ruleKey: 'restrict-global:castle',
    duration: 'until-retired',
    artPath: '/images/checkmate-chaos/cards/drawbridge-jam.webp',
  },
  {
    id: 'short-march',
    title: 'Short March',
    points: 2,
    timing: 'continuous',
    rules:
      "Your opponent's pawns cannot make a two-square advance while this card is active.",
    artPrompt:
      'Tiny pawn soldiers march across a board with one-tile footprints.',
    effect: {
      kind: 'restrict-global',
      scope: 'opponent',
      restriction: 'double-step',
    },
    ruleKey: 'restrict-global:double-step',
    duration: 'until-retired',
    artPath: '/images/checkmate-chaos/cards/short-march.webp',
  },
  {
    id: 'central-curtain',
    title: 'Central Curtain',
    points: 4,
    timing: 'temporary',
    rules:
      'Your opponent cannot move a non-king piece to the central four squares until your next turn.',
    artPrompt:
      'Four central chess tiles disappear behind a theatrical crimson curtain.',
    effect: {
      kind: 'restrict-global',
      scope: 'opponent',
      restriction: 'center',
    },
    ruleKey: 'restrict-global:center',
    duration: 'until-owner-next-start',
    artPath: '/images/checkmate-chaos/cards/central-curtain.webp',
  },
]
