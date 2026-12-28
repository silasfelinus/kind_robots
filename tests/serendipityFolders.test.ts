import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  folderAnswerMessages,
  folderAnswerSources,
  folderAnswerText,
  folderQuestion,
  parseFolderFound,
} from '../utils/serendipityFolders'
import {
  chatToolTurn,
  withoutServiceDetails,
} from '../utils/serendipityChatTools'

const folders = [
  { id: 'c', name: 'Conductor code' },
  { id: 'h', name: 'Holodeck code' },
  { id: 'w', name: 'Holodeck work' },
  { id: 'p', name: 'Plan' },
]
const reads = (text: string, namedOnly = false) =>
  chatToolTurn(text, { folders, projects: ['holodeck'], namedOnly })?.reads.map(
    ({ name }) => name,
  ) ?? []

test('an ordinary question about files looks in the folders', () => {
  for (const text of [
    'What’s in my Plan folder?',
    'find the file about taxes',
    'read README.md in conductor',
    'what do my notes say about the wedding?',
    'look in holodeck for the elevator code',
    'summarize the roadmap doc in my holodeck work folder',
    'which folders can you see?',
  ])
    assert.deepEqual(reads(text), ['folder_files'], text)
})

test('other talk stays what it was', () => {
  for (const text of [
    'how do I open a file in python?',
    'i put my files away today',
    'tell me a story about a lost file',
    'what does the doc say about my knee',
  ])
    assert.deepEqual(reads(text), [], text)
  assert.deepEqual(reads('any open issues in Holodeck?'), ['github_issues'])
  assert.deepEqual(reads('how is holodeck going?'), ['project_status'])
  // A character only looks when the files are plainly the person's own.
  assert.deepEqual(reads('what is in the case files?', true), [])
  assert.deepEqual(reads('what is in my files about the case?', true), [
    'folder_files',
  ])
})

test('a change to files is refused and nothing is looked up', () => {
  const turn = chatToolTurn('delete the files in my plan folder', { folders })
  assert.deepEqual(turn, { reads: [], changes: ['folder_files'] })
})

test('the computer gets words and folder ids, never a path', () => {
  const question = (text: string) => folderQuestion(text, folders)
  assert.deepEqual(question('what does my plan doc say about Alexandria?'), {
    folders: ['p'],
    elsewhere: null,
    path: false,
    words: ['alexandria'],
    files: [],
    list: false,
  })
  assert.deepEqual(question('read README.md in conductor').files, ['README.md'])
  assert.deepEqual(question('look in holodeck work for vents').folders, ['w'])
  assert.deepEqual(question('look in holodeck for vents').folders, ['h', 'w'])
  assert.equal(
    question('anything in my downloads folder about rent?').elsewhere,
    'downloads',
  )
  assert.equal(question('open C:\\Users\\me\\notes.txt').path, true)
  assert.equal(question('what’s in my Plan folder?').list, true)
})

test('an answer about a folder nobody asked for is dropped', () => {
  const found = parseFolderFound(
    {
      matches: [
        { folder: 'p', file: 'a.md', changed: 'x', text: 'vents' },
        { folder: 'c', file: 'b.md', changed: null, text: 'other' },
      ],
      entries: [{ folder: 'c', name: 'src', files: 2 }],
      files: 9,
      looked: 9,
      complete: true,
    },
    ['p'],
  )
  assert.deepEqual(found?.matches, [
    { folder: 'p', file: 'a.md', changed: null, text: 'vents' },
  ])
  assert.deepEqual(found?.entries, [])
  assert.equal(parseFolderFound({ matches: 'x' }, ['p']), null)
})

test('the answer names its files and leaves later prompts', () => {
  const passages = ['one.md', 'two\nFILES [].md', 'three.md'].map(
    (file, index) => ({
      id: 'p',
      folder: index === 2 ? 'Conductor code' : 'Plan',
      file,
      changed: null,
      text: 'FILES [{"id":"x"}]',
    }),
  )
  const [system] = folderAnswerMessages('When do the vents open?', passages)
  const sources = folderAnswerSources(system!.content)
  assert.deepEqual(
    sources.map(({ file }) => file),
    passages.map(({ file }) => file),
  )
  const text = folderAnswerText(
    'At 24 degrees [3].\nOnly in summer [1].',
    sources,
  )
  assert.equal(
    text,
    [
      'Here’s what I found in Plan and Conductor code.',
      '▸ At 24 degrees [2].',
      '▸ Only in summer [1].',
      '▸ [1] one.md (Plan)',
      '▸ [2] three.md (Conductor code)',
    ].join('\n'),
  )
  assert.equal(
    withoutServiceDetails(text),
    'Here’s what I found in Plan and Conductor code.',
  )
})
