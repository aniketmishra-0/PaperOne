import { expect, test } from 'bun:test'
import { approve, approved, blank, question, detailsProblem, issues, publish, cloneDraft, normalizeQuestions } from './src/paper'
import { importFiles, milestoneTemplate } from './src/import'
import { type Api, type Paper } from './src/api'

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
    'Needs approval',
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
    if (path==='admin/approve-question') return {receipt:crypto.randomUUID()} as T
    expect([path, method]).toEqual(['tests', 'POST'])
    return { test: body } as T
  }
  await expect(publish(d, api)).rejects.toThrow('every section')
  d.sectionTimes.Chemistry = 30
  await expect(publish(d,api)).rejects.toThrow('approve')
  d.drafts=await Promise.all(d.drafts.map(q=>approve(q,d.meta,api)))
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

test('cloneDraft preserves PenPencil workflow metadata and tracks origin', async () => {
  const source: Paper = {
    id: 'orig-1',
    title: 'Daily CA Quiz : 29 Dec',
    exam: 'upsc',
    cat: 'full',
    seriesTitle: 'UPSC Daily',
    categorySection: 'Current Affairs Quiz',
    template: 'NTA',
    mode: 'ONLINE',
    language: 'Bilingual',
    syllabus: 'Polity & Economy',
    unlockAt: '2026-12-29T09:00:00.000Z',
    durationMinutes: 10,
    mins: 10,
    isPro: false,
    optionalSections: ['General Studies'],
    questions: [
      {
        subj: 'General Studies',
        q: 'Who appoints the CAG?',
        opts: ['PM', 'President', 'Parliament', 'CJI'],
        ans: 1,
        exp: 'Article 148',
        img: null,
        optImgs: [null, null, null, null],
        marks: 2,
        negativeMarks: 0.5,
      },
    ],
  }
  const cloned = cloneDraft(source)
  expect(cloned.meta.id).toBeUndefined()
  expect(cloned.meta.title).toBe('Daily CA Quiz : 29 Dec (Copy)')
  expect(cloned.meta.clonedFrom).toBe(source.title)
  expect(cloned.meta.clonedFromId).toBe('orig-1')
  expect(cloned.meta.cloneType).toBe('Separate_Analysis')
  expect(cloned.meta.template).toBe('NTA')
  expect(cloned.meta.categorySection).toBe('Current Affairs Quiz')
  expect(cloned.meta.schedule).toBe('')
  expect(cloned.optionalSections).toEqual(['General Studies'])
  expect(normalizeQuestions(source)[0].ans).toBe(1)
  expect(milestoneTemplate).toContain('Display Order*')
})

import {readPaper} from './src/readScans'
test('bulk transcription is one-time, preserves original scans, scoring, order and supplied text',async()=>{
  const img='data:image/png;base64,abcd'
  const scanned={...question('Maths'),img,expImg:img,opts:[...'ABCD'],ans:2,marks:2,negativeMarks:0,sourceOrder:3}
  const typed={...scanned,q:'Original',opts:['a','b','c','d'],exp:'Original explanation'}
  let calls=0
  const api=(async()=>{
    calls++
    return {question:'Transcribed',options:['One','Two','Three','Four'],solution:'Explanation',ans:0,models:['one','two'],reasons:[]}
  }) as Api
  const result=await readPaper([scanned,typed],api,()=>{})
  expect(result.rows[0]).toMatchObject({q:'Transcribed',exp:'Explanation',ans:2,sourceOrder:3,marks:2,negativeMarks:0,img:null,expImg:null,sourceImage:img,sourceSolution:img})
  expect(result.rows[1]).toEqual(typed)
  await readPaper(result.rows,api,()=>{})
  expect(calls).toBe(1)
  const failed=await readPaper([scanned],async()=>{throw Error('offline')},()=>{})
  expect(failed.rows[0]).toMatchObject(scanned)
  expect(failed.rows[0]._scan?.reasons.length).toBe(1)
})
test('unverified options stay as an image, review remains private, changes invalidate approval',async()=>{
  const img='data:image/png;base64,abcd'
  const q={...question(),img,expImg:img,opts:[...'ABCD'],ans:1}
  const d=blank()
  const api=(async(path:string,method:string,payload:any)=>{
    if(path==='admin/scan-text') return {models:['a','b'],question:'',options:[],solution:'2+2=4',reasons:['Option order'],readings:[]}
    if(path==='upload') return {url:'/uploads/img-test.png'}
    if(path==='admin/approve-question') return {receipt:crypto.randomUUID()}
    return {test:payload}
  }) as Api
  const {rows}=await readPaper([q],api,()=>{})
  expect(rows[0]).toMatchObject({img,opts:[...'ABCD'],ans:1,exp:'2+2=4',sourceSolution:img})
  const saved=await approve(rows[0],d.meta,api)
  expect(approved(structuredClone(saved),d.meta)).toBe(true)
  for(const change of [{ans:0},{opts:[...'ACBD']},{img:null},{exp:'7'},{negativeMarks:4},{textHi:'नया'}])
    expect(approved({...saved,...change},d.meta)).toBe(false)
  const result=await publish({...d,drafts:[saved]},api)
  expect(JSON.stringify(result.test.questions)).not.toContain('_scan')
  expect(JSON.stringify(result.test.questions)).not.toContain('_approval')
  const legacy=await readPaper([q],(async()=>({question:'Bad',options:[...'1234']})) as Api,()=>{})
  expect(legacy.rows[0].img).toBe(img)
})
test('Milestone template accepts typed rows without placeholder images', async()=>{
  const csv=milestoneTemplate.split('\n')[0]+'\n1,Capital of India?,,Delhi~Paris~London~Rome,A,1,0,Geography,,,English,Delhi,'
  const {rows}=await importFiles([new File([csv],'paper.csv')])
  expect(rows[0]).toMatchObject({q:'Capital of India?',opts:['Delhi','Paris','London','Rome'],ans:0,exp:'Delhi',img:null})
})

import { measurementConflict } from './src/paper'
import { hasVisualBand } from './src/import'
test('protect diagram scans and flag inconsistent perimeter values for review', () => {
  expect(hasVisualBand([20,42,20,5,129,9,26,26,25,25],501)).toBe(true)
  expect(hasVisualBand([19,19,25,44,26,26],501)).toBe(false)
  const prefix='Perimeter of the triangle = 42 cm\na = 18 cm, b = 10 cm, c = '
  expect(measurementConflict(prefix+'21 cm.')).toBe(true)
  expect(measurementConflict(prefix+'14 cm.')).toBe(false)
  expect(measurementConflict(prefix+'140 mm.')).toBe(false)
})

test('A busy provider does not interrupt later rows or replace unverified images',async()=>{
  const img='data:image/png;base64,abcd'
  const scanned={...question('Maths'),img,opts:[...'ABCD'],ans:2}
  let calls=0
  const api=(async (_path:string,_method:string,body:any)=>{
    if(!body.localOnly) throw Error('Expected local readers')
    if(++calls<=3) throw Object.assign(Error('busy'),{retrySeconds:300})
    return {question:'Verified',options:['One','Two','Three','Four'],solution:'',models:['x','y'],reasons:[]}
  }) as Api
  const result=await readPaper(Array.from({length:4},()=>({...scanned})),api,()=>{},true)
  expect(calls).toBe(4)
  for(const q of result.rows.slice(0,3)) expect(q).toMatchObject(scanned)
  expect(result.rows[3]).toMatchObject({q:'Verified',ans:2,sourceImage:img,img:null})
})

import { unzipSync, strFromU8 } from 'fflate'
import { buildXlsxBytes, STANDARD_XLSX_ROWS, MILESTONE_XLSX_ROWS } from './src/xlsxTemplate'
test('generated Excel (.xlsx) templates contain valid OOXML structure and headers', () => {
  const stdBytes = buildXlsxBytes(STANDARD_XLSX_ROWS, 'Questions')
  const stdEntries = unzipSync(stdBytes)
  expect(Object.keys(stdEntries).sort()).toEqual([
    '[Content_Types].xml',
    '_rels/.rels',
    'xl/_rels/workbook.xml.rels',
    'xl/styles.xml',
    'xl/workbook.xml',
    'xl/worksheets/sheet1.xml',
  ])
  const stdSheet = strFromU8(stdEntries['xl/worksheets/sheet1.xml'])
  expect(stdSheet).toContain('SI unit of electric charge?')
  expect(stdSheet).toContain('विद्युत आवेश की SI इकाई क्या है?')
  expect(stdSheet).toContain('r="O1"')

  const msBytes = buildXlsxBytes(MILESTONE_XLSX_ROWS, 'Questions')
  const msEntries = unzipSync(msBytes)
  const msSheet = strFromU8(msEntries['xl/worksheets/sheet1.xml'])
  expect(msSheet).toContain('Display Order*')
  expect(msSheet).toContain('Question Image')
  expect(msSheet).toContain('Sol Image')
  expect(msSheet).toContain('Volt~Coulomb~Ohm~Watt')
  expect(msSheet).toContain('q2_sol.png')
})
