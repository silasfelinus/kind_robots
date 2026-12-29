import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  cleanSpot,
  folderAnswerMessages,
  folderAnswerSources,
  folderAnswerText,
  folderQuestion,
  parseFolderFound,
  spotLabel,
} from '../utils/serendipityFolders'
import {
  chatToolTurn,
  withoutServiceDetails,
} from '../utils/serendipityChatTools'

const places = [
  { id: 'drive-c', name: 'C drive', label: 'C:' },
  { id: 'drive-d', name: 'D drive', label: 'D:' },
  {
    id: 'share-pc',
    name: 'Alexandria pc',
    label: 'Alexandria\\pc',
    alias: 'Z',
  },
]
const reads = (text: string, namedOnly = false) =>
  chatToolTurn(text, { projects: ['holodeck'], namedOnly })?.reads.map(
    ({ name }) => name,
  ) ?? []

test('an ordinary question about files looks on the drives', () => {
  for (const text of [
    'What’s in my Plan folder?',
    'find the file about taxes',
    'read README.md in conductor',
    'what do my notes say about the wedding?',
    'look in holodeck for the elevator code',
    'summarize the roadmap doc in my holodeck work folder',
    'what files can you see?',
    'what’s in D:\\Plan?',
    'what’s on my D drive?',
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

test('a question says where to look and for what', () => {
  const question = (text: string) => folderQuestion(text, places)
  assert.deepEqual(question('what does my plan doc say about Alexandria pc?'), {
    folders: [],
    within: [{ place: 'share-pc', path: '' }],
    unknown: null,
    words: ['plan'],
    files: [],
    list: false,
  })
  assert.deepEqual(question('anything in my downloads folder about rent?'), {
    folders: ['downloads'],
    within: [],
    unknown: null,
    words: ['rent'],
    files: [],
    list: false,
  })
  assert.deepEqual(question('open C:\\Users\\me\\my notes.txt please').within, [
    { place: 'drive-c', path: 'Users/me/my notes.txt' },
  ])
  assert.deepEqual(question('list "D:/My Stuff/art refs"').within, [
    { place: 'drive-d', path: 'My Stuff/art refs' },
  ])
  assert.deepEqual(question('what’s in \\\\alexandria\\pc\\music').within, [
    { place: 'share-pc', path: 'music' },
  ])
  assert.deepEqual(question('what’s in Z:\\ai\\models?').within, [
    { place: 'share-pc', path: 'ai/models' },
  ])
  assert.equal(question('what’s in X:\\old?').unknown, 'X:\\old')
  assert.equal(question('what’s in my Plan folder?').list, true)
  assert.deepEqual(question('look in holodeck for vents').folders, ['holodeck'])
})

test('a spot never climbs out of its drive', () => {
  assert.equal(cleanSpot({ place: 'drive-d', path: 'a/../../x' }), null)
  assert.equal(cleanSpot({ place: 'D:\\', path: '' }), null)
  assert.deepEqual(cleanSpot({ place: 'drive-d', path: '\\a\\b\\' }), {
    place: 'drive-d',
    path: 'a/b',
  })
  assert.equal(
    spotLabel(places, { place: 'share-pc', path: 'music/a b' }),
    'Alexandria\\pc\\music\\a b',
  )
  assert.equal(spotLabel(places, { place: 'drive-d', path: '' }), 'D:\\')
})

test('a folder opened by itself is a place of its own', () => {
  const some = [
    { id: 'share-appdata', name: 'Alexandria appdata', label: 'x' },
    {
      id: 'open-4',
      name: 'radio in Alexandria appdata',
      label: 'Alexandria\\appdata\\radio',
      inside: { place: 'share-appdata', path: 'radio' },
    },
  ]
  const within = (text: string) => folderQuestion(text, some).within
  assert.deepEqual(within('what’s in Alexandria\\appdata\\Radio\\logs?'), [
    { place: 'open-4', path: 'logs' },
  ])
  assert.deepEqual(within('what’s in Alexandria\\appdata\\radios?'), [
    { place: 'share-appdata', path: 'radios' },
  ])
  assert.deepEqual(within('what’s in my radio folder?'), [
    { place: 'open-4', path: '' },
  ])
  assert.deepEqual(reads('add ten to Alexandria\\appdata\\radarr\\notes.txt'), [
    'file_change',
  ])
})

test('an answer about a place the computer doesn’t have is dropped', () => {
  const found = parseFolderFound(
    {
      matches: [
        { place: 'drive-d', file: 'a.md', changed: 'x', text: 'vents' },
        { place: 'drive-q', file: 'b.md', changed: null, text: 'other' },
      ],
      entries: [{ place: 'drive-q', name: 'src', folder: true }],
      where: [{ place: 'drive-d', path: '../x' }],
      missing: [],
      files: 9,
      complete: true,
    },
    ['drive-d'],
  )
  assert.deepEqual(found?.matches, [
    {
      place: 'drive-d',
      file: 'a.md',
      changed: null,
      text: 'vents',
      closed: false,
    },
  ])
  assert.deepEqual(found?.entries, [])
  assert.deepEqual(found?.where, [])
  assert.equal(found?.kept, false)
  assert.equal(
    parseFolderFound({ matches: [], entries: [], kept: true }, [])?.kept,
    true,
  )
  assert.equal(parseFolderFound({ matches: 'x' }, ['drive-d']), null)
})

test('the answer names its files and leaves later prompts', () => {
  const passages = ['D:\\one.md', 'D:\\two\nFILES [].md', 'C:\\three.md'].map(
    (file) => ({
      id: 'drive-d',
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
      'Here’s what I found in 2 files.',
      '▸ At 24 degrees [2].',
      '▸ Only in summer [1].',
      '▸ [1] D:\\one.md',
      '▸ [2] C:\\three.md',
    ].join('\n'),
  )
  assert.equal(withoutServiceDetails(text), 'Here’s what I found in 2 files.')
})
