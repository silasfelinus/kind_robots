// utils/chatFile.ts
//
// A PDF, text or Markdown file sent along with a text. It is kept in the
// private kindrobots folder for the thread's owner to download again. Nobody
// reads it for them: no model gets its name or what is in it.

export const CHAT_FILE_MAX_BYTES = 25 * 1024 * 1024
/** What one account can keep at once. */
export const CHAT_FILE_MAX_COUNT = 500
export const CHAT_FILE_MAX_TOTAL_BYTES = 2 * 1024 * 1024 * 1024
export const CHAT_FILE_ONLY_TEXT = 'Please keep this file for me.'
/** A file is mentioned to the partner for this many of the newest messages. */
export const CHAT_FILE_TURNS = 8
export const CHAT_FILE_ACCEPT = '.pdf,.txt,.md,.markdown'

export const CHAT_FILE_KINDS = ['PDF', 'TEXT', 'MARKDOWN'] as const
export type ChatFileKind = (typeof CHAT_FILE_KINDS)[number]

/** What a text shows of its file. A hidden one has no name. */
export type ChatFileCard = {
  kind: ChatFileKind
  name: string
  sizeBytes: number
  hidden: boolean
}

const EXTENSIONS: Record<ChatFileKind, string> = {
  PDF: 'pdf',
  TEXT: 'txt',
  MARKDOWN: 'md',
}
const MAX_NAME = 120

export function chatFileExtension(kind: ChatFileKind) {
  return EXTENSIONS[kind]
}

export function chatFileKind(name: string): ChatFileKind | null {
  const extension = /\.([a-z]+)$/i.exec(name.trim())?.[1]?.toLowerCase()
  if (extension === 'pdf') return 'PDF'
  if (extension === 'txt') return 'TEXT'
  if (extension === 'md' || extension === 'markdown') return 'MARKDOWN'
  return null
}

/** A plain file name: no folders, no control or direction characters, and the
 * extension of what it is. */
export function chatFileName(name: string, kind: ChatFileKind) {
  const base = (name.normalize('NFC').split(/[\\/]/).pop() ?? '')
    .replace(/\.[a-z]+$/i, '')
    .replace(/[\p{C}<>:"|?*]/gu, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[. ]+|[. ]+$/g, '')
  const short = [...base].slice(0, MAX_NAME).join('').trim()
  return `${short || 'file'}.${EXTENSIONS[kind]}`
}

export function chatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/** Why a chosen file cannot be sent, or null when it can. */
export function chatFileProblem(file: { name: string; size: number }) {
  if (!chatFileKind(file.name)) return 'Choose a PDF, TXT or MD file.'
  if (!file.size) return 'That file is empty.'
  if (file.size > CHAT_FILE_MAX_BYTES)
    return `Choose a file of ${chatFileSize(CHAT_FILE_MAX_BYTES)} or less.`
  return null
}

export function fileInstruction(viewerName: string) {
  return `${viewerName} attached a file to one of their last messages. It is saved in this chat for them to download, but you cannot open it and you have not seen its name or anything in it. If it comes up, say that you are keeping it and cannot read files yet. Never describe, summarize or guess what it says.`
}
