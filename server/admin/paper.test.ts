import { expect, test } from 'bun:test'
import { blank, question, detailsProblem, issues, publish } from './src/paper'
import { importFiles } from './src/import'
import { type Api } from './src/api'

test('import keeps Hindi, zero, quoted fields, numeric keys and invalid row counts', async () => {
  const csv =
    'question,a,b,c,d,answer,subject,explanation,chapter,difficulty,question_hi,a_hi,b_hi,c_hi,d_hi\n"Three, minus three?",0,1,2,3,1,Maths,Zero,Arithmetic,Easy,तीन घटा तीन,०,१,२,३\ninvalid,,,,'
  const result = await importFiles([new File([csv], 'input.csv')])
  expect(result.skipped).toBe(1)
  expect(result.rows[0]).toMatchObject({
    q: 'Three, minus three?',
    opts: ['0', '1', '2', '3'],
    ans: 0,
    textHi: 'तीन घटा तीन',
  })
})
test('test review catches duplicate questions, missing keys and pending storage', () => {
  const d = blank()
  expect(detailsProblem(d.meta)).toContain('title')
  d.drafts = [{ ...question(), q: '2+2', opts: ['1', '2', '3', '4'], ans: 3 }]
  d.drafts.push(
    { ...d.drafts[0] },
    { ...d.drafts[0], q: '3+1', ans: -1 },
    { ...d.drafts[0], img: 'data:image/png;base64,abc' },
  )
  expect(issues(d, true)).toEqual([
    '',
    'Duplicate question',
    'Choose an answer',
    'Connect Drive to publish images',
  ])
})
test('publishing preserves mobile and web payloads and strips local fields', async () => {
  const d = blank()
  d.meta = {
    ...d.meta,
    id: 'test-qa',
    title: 'Mock',
    desc: 'Unit test',
    marks: '4',
    neg: '1',
    mins: '50',
  }
  d.drafts = ['Physics', 'Chemistry'].map((subj) => ({
    ...question(subj),
    q: subj + ' question',
    opts: ['A', 'B', 'C', 'D'],
    ans: 2,
    _originalimg: 'local-only',
  }))
  d.drafts[0].marks = 2
  d.sectionTimes = { Physics: 20 }
  const api: Api = async <T>(path: string, method?: string, body?: unknown) => {
    expect([path, method]).toEqual(['tests', 'POST'])
    return { test: body } as T
  }
  await expect(publish(d, api)).rejects.toThrow('every section')
  d.sectionTimes.Chemistry = 30
  const { test: result } = await publish(d, api)
  expect(result).toMatchObject({
    id: 'test-qa',
    description: 'Unit test',
    totalMarks: 6,
    durationMinutes: 50,
    marks: 6,
  })
  expect(result.questions).toEqual(result.qs)
  expect(result.questions?.[0]).toMatchObject({ correctIndex: 2, ans: 2, negativeMarks: 1 })
  expect(JSON.stringify(result)).not.toContain('local-only')
})
