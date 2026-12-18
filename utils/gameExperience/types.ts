export type GameIntroMode = 'guide' | 'page' | 'none'

export type GameIntroStatus = 'seen' | 'completed' | 'dismissed'

export interface GameGuideStep {
  key: string
  title: string
  body: string
  image?: string
  imageAlt?: string
  icon?: string
}

export interface GameWelcome {
  speaker: string
  line: string
  portrait?: string
}

export interface GameGuide {
  label: string
  steps: GameGuideStep[]
  welcome?: GameWelcome
}

export interface GameLoading {
  heading: string
  messages: string[]
  animations?: string[]
  poster?: string
}

export interface GameExperience {
  key: string
  title: string
  routes: string[]
  introMode: GameIntroMode
  introVersion: number
  pageOwnsHelp?: boolean
  guide?: GameGuide
  loading: GameLoading
}
