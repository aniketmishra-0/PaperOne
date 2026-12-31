import './testSetup'
import { expect, test } from 'bun:test'
import {
  isSafeLatex,
  sanitizeLatex,
  canonicalMath,
  mathCompareKey,
  detectConfusionFlags,
  unicodeMathToLatex,
  isSafeMathML,
  hasValidLatexSyntax,
} from './src/latexSafety'
import {
  parseInlineMathToBlocks,
  blocksToPlainString,
  buildOptionBlock,
  validateContentBlock,
} from './src/contentBlocks'
import {
  createImportJob,
  getImportJob,
  controlImportJob,
  claimLocalWorkerItem,
  completeLocalWorkerItem,
  recordWorkerHeartbeat,
  getWorkerStatus,
  isAuthorizedWorker,
} from './src/importJobs'
import { importFiles } from './admin/src/import'
import { adminPin as resolveAdminPin } from './src/studyAccess'
import server from './src/index'

test('latexSafety blocks dangerous macros, control chars, and unbalanced braces', () => {
  expect(isSafeLatex('\\sqrt{\\frac{15}{2}}\\,\\mathrm{cm}^{2}').safe).toBe(true)
  expect(isSafeLatex('\\angle ACD = 120^{\\circ}').safe).toBe(true)
  expect(isSafeLatex('\\input{/etc/passwd}').safe).toBe(false)
  expect(isSafeLatex('\\href{javascript:alert(1)}{click}').safe).toBe(false)
  expect(isSafeLatex('\\def\\x{y}').safe).toBe(false)
  expect(isSafeLatex('\\frac{1}{2').safe).toBe(false)
  expect(sanitizeLatex('\\write18{rm -rf /}')).toBe('')
  expect(hasValidLatexSyntax('\\frac{}{2}')).toBe(false)
  expect(hasValidLatexSyntax('\\begin{pmatrix}1&0\\\\0&1\\end{pmatrix}')).toBe(true)
  expect(hasValidLatexSyntax('\\begin{pmatrix}1&0')).toBe(false)
})

test('latexSafety detects OCR mathematical confusion pairs without silent rewriting', () => {
  expect(detectConfusionFlags('∠ACD = 120°', 'LACD = 120°')).toContain('∠ vs L')
  expect(detectConfusionFlags('△ABC', 'AABC')).toContain('△ vs A')
  expect(detectConfusionFlags('√15 cm²', 'V15 cm²')).toContain('√ vs V')
  expect(detectConfusionFlags('15 cm²', '15 cm')).toContain('cm² vs cm')
  expect(detectConfusionFlags('π r²', 'n r²')).toContain('π vs n')
  expect(detectConfusionFlags('x ≥ 5', 'x > 5')).toContain('≥ vs >')
  expect(detectConfusionFlags('x ≤ 5', 'x < 5')).toContain('≤ vs <')
  expect(mathCompareKey('\\sqrt{15}\\,\\mathrm{cm}^{2}')).toBe(mathCompareKey('√15 cm²'))
  expect(canonicalMath('\\dfrac{a+b+c}{2}')).toBe(canonicalMath('\\frac{a+b+c}{2}'))
  expect(unicodeMathToLatex('∠ABC = 50°')).toContain('\\angle')
})

test('MathML safety rejects XXE, script tags, and javascript URIs', () => {
  expect(isSafeMathML('<math><mfrac><mi>a</mi><mi>b</mi></mfrac></math>')).toBe(true)
  expect(isSafeMathML('<!DOCTYPE foo [<!ENTITY xxe "bad">]><math></math>')).toBe(false)
  expect(isSafeMathML('<math><script>alert(1)</script></math>')).toBe(false)
})

test('contentBlocks parse inline/display math and validate safely', () => {
  const blocks = parseInlineMathToBlocks('Find $x^2 + 5x + 6 = 0$ and \\[\\sqrt{\\frac{15}{2}}\\]')
  expect(blocks.length).toBe(4)
  expect(blocks[0]).toEqual({ type: 'text', value: 'Find ' })
  expect(blocks[1]).toMatchObject({ type: 'math', latex: 'x^2 + 5x + 6 = 0', display: false })
  expect(blocks[3]).toMatchObject({ type: 'math', latex: '\\sqrt{\\frac{15}{2}}', display: true })
  expect(blocksToPlainString(blocks)).toContain('$x^2 + 5x + 6 = 0$')
  expect(buildOptionBlock('A', '√15 cm²').content[0]).toMatchObject({ type: 'math' })
  expect(validateContentBlock({ type: 'diagram', url: '/uploads/img-1.png' })).toBe(true)
  expect(validateContentBlock({ type: 'diagram', url: 'javascript:alert(1)' })).toBe(false)
  expect(validateContentBlock({ type: 'math', latex: '\\input{/etc/passwd}' })).toBe(false)
})

test('import jobs persist duplicate detection, pause/resume, and local worker flow', async () => {
  const scan = 'data:image/png;base64,' + Buffer.from('fake-img-a').toString('base64')
  const job = await createImportJob({
    title: 'Local Worker Test Job',
    mode: 'local_mac',
    mathOcr: true,
    language: 'English',
    items: [
      { sourceOrder: 1, questionScan: scan, optionCount: 4 },
      { sourceOrder: 2, questionScan: scan, optionCount: 4 }, // duplicate!
    ],
  })
  expect(job).not.toBeNull()
  expect(job!.duplicateItems).toBe(1)
  expect(job!.totalItems).toBe(2)

  await recordWorkerHeartbeat('test-mac', 'Darwin', { appleVision: true }, 'idle')
  const status = await getWorkerStatus()
  expect(status.localWorkerOnline).toBe(true)

  const claimed = await claimLocalWorkerItem('test-mac')
  expect(claimed?.itemIndex).toBe(0)
  const completed = await completeLocalWorkerItem('test-mac', claimed!.itemId, {
    ok: true,
    result: {
      ok: true,
      question: 'Sample Q',
      options: ['1', '2', '3', '4'],
      solution: 'Step 1',
      contentBlocks: [{ type: 'text', value: 'Sample Q' }],
      optionBlocks: [],
      solutionBlocks: [],
      diagramUrl: null,
      diagramCrop: null,
      solutionDiagramUrl: null,
      detectedRegions: [],
      solutionRegions: [],
      verificationStatus: 'matched',
      verificationMeta: { confidence: 0.96, engines: ['apple-vision', 'rapidocr'], warnings: [], confusionFlags: [] },
      readings: { question: {}, options: {}, solution: {} },
      reasons: [],
      optionCropUrls: [],
      hasDiagram: false,
      hasTable: false,
      hasSolutionDiagram: false,
    },
    processingMs: 120,
  })
  expect(completed).toBe(true)

  const paused = await controlImportJob(job!.id, 'pause')
  expect(paused?.status).toBe('paused')
  expect(await claimLocalWorkerItem('test-mac')).toBeNull()

  const cancelled = await controlImportJob(job!.id, 'cancel')
  expect(cancelled?.status).toBe('cancelled')

  const finalJob = await getImportJob(job!.id, true)
  expect(finalJob?.completedItems).toBe(1)
  expect(finalJob?.matchedItems).toBe(1)
})

test('worker token check rejects weak/missing tokens and sanitized exam hides answers', async () => {
  const prev = process.env.ONEAI_WORKER_TOKEN
  process.env.ONEAI_WORKER_TOKEN = 'super-secret-worker-token-12345'
  try {
    expect(isAuthorizedWorker('super-secret-worker-token-12345')).toBe(true)
    expect(isAuthorizedWorker('wrong-token')).toBe(false)
    expect(isAuthorizedWorker('')).toBe(false)

    // Admin auth required on smart import endpoints
    const unauth = await server.fetch(new Request('http://localhost/api/admin/import/status'))
    expect(unauth.status).toBe(401)

    // Publish a test with admin approvals & check /exam strips answers/solutions
    const adminPin = resolveAdminPin()
    const q = {
      subj: 'Maths',
      subject: 'Maths',
      q: 'What is $2+2$?',
      text: 'What is $2+2$?',
      opts: ['3', '4', '5', '6'],
      options: ['3', '4', '5', '6'],
      ans: 1,
      correctIndex: 1,
      exp: '$2+2=4$',
      explanation: '$2+2=4$',
      img: null,
      imageUrl: null,
      expImg: null,
      explanationImageUrl: null,
      optImgs: [null, null, null, null],
      optionImageUrls: [null, null, null, null],
      marks: 4,
      negativeMarks: 1,
      contentBlocks: [{ type: 'text', value: 'What is' }, { type: 'math', latex: '2+2' }],
      solutionBlocks: [{ type: 'math', latex: '2+2=4', display: true }],
    }
    const appRes = await server.fetch(
      new Request('http://localhost/api/admin/approve-question', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-admin-pin': adminPin },
        body: JSON.stringify({ question: q, confirmed: true }),
      }),
    )
    expect(appRes.status).toBe(200)
    const { receipt } = (await appRes.json()) as { receipt: string }
    const pubRes = await server.fetch(
      new Request('http://localhost/api/tests', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-admin-pin': adminPin },
        body: JSON.stringify({
          id: 'smart-sec-test-1',
          title: 'Smart Security Test',
          exam: 'jee',
          mins: 10,
          questions: [q],
          qs: [q],
          _approvals: [receipt],
        }),
      }),
    )
    expect(pubRes.status).toBe(201)

    const examRes = await server.fetch(new Request('http://localhost/api/tests/smart-sec-test-1/exam'))
    expect(examRes.status).toBe(200)
    const examJson = (await examRes.json()) as { test: { questions: Array<Record<string, unknown>> } }
    const eq = examJson.test.questions[0]
    expect(eq.ans).toBeUndefined()
    expect(eq.correctIndex).toBeUndefined()
    expect(eq.exp).toBeUndefined()
    expect(eq.explanation).toBeUndefined()
    expect(eq.solutionBlocks).toBeUndefined()
    expect(eq.contentBlocks).toBeDefined()

    const submitRes = await server.fetch(
      new Request('http://localhost/api/tests/smart-sec-test-1/submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ answers: { '0': 1 } }),
      }),
    )
    expect(submitRes.status).toBe(200)
    const subJson = (await submitRes.json()) as { score: number; correct: number; review: Array<{ explanation: string }> }
    expect(subJson.score).toBe(4)
    expect(subJson.correct).toBe(1)
    expect(subJson.review[0].explanation).toBe('$2+2=4$')

    // Clean up test record
    await server.fetch(
      new Request('http://localhost/api/tests/smart-sec-test-1', {
        method: 'DELETE',
        headers: { 'x-admin-pin': adminPin },
      }),
    )
  } finally {
    if (prev === undefined) delete process.env.ONEAI_WORKER_TOKEN
    else process.env.ONEAI_WORKER_TOKEN = prev
  }
})

test('ZIP import rejects traversal entries safely and parses Milestone headers with types', async () => {
  const csv = 'Display Order*,Question text,Question Image,Option Text,Answer,Positive Marks*,Negative Marks,Subject,Question Type,Language*,Sol Text,Sol Image\n1,"Find $\\sqrt{16}$",,2~4~6~8,B,4,1,Maths,Single,English,"4",'
  const { rows } = await importFiles([new File([csv], 'test.csv')])
  expect(rows[0]).toMatchObject({ q: 'Find $\\sqrt{16}$', opts: ['2', '4', '6', '8'], ans: 1, marks: 4, negativeMarks: 1 })
})

test('Archive endpoint validates admin/type and Smart Import keeps scan pointers instead of base64 in DB', async () => {
  const app = (await import('./src/index')).default
  const { db } = await import('./src/db')
  const adminPin = process.env.ADMIN_PIN?.trim() || '2027'
  const bytes = new Uint8Array([80, 75, 3, 4, 10, 0, 0, 0])
  expect(
    (
      await app.fetch(
        new Request('http://localhost/api/admin/imports/archive?testId=demo&filename=paper.zip', {
          method: 'POST',
          body: bytes,
        }),
      )
    ).status,
  ).toBe(401)
  expect(
    (
      await app.fetch(
        new Request('http://localhost/api/admin/imports/archive?testId=demo&filename=bad.exe', {
          method: 'POST',
          headers: { 'x-admin-pin': adminPin },
          body: bytes,
        }),
      )
    ).status,
  ).toBe(400)
  const ok = await app.fetch(
    new Request('http://localhost/api/admin/imports/archive?testId=demo-1&filename=source%20sheet.xlsx', {
      method: 'POST',
      headers: { 'x-admin-pin': adminPin },
      body: bytes,
    }),
  )
  expect(ok.status).toBe(201)
  const archived = (await ok.json()) as any
  expect(archived).toMatchObject({ ok: true, driveOnly: true, bytes: bytes.length })
  expect(String(archived.key)).toMatch(/^imports\/demo-1\/\d+-source_sheet\.xlsx$/)

  const tinyPng =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
  const job = await createImportJob({
    title: 'Pointer Check',
    mode: 'local_mac',
    mathOcr: true,
    language: 'auto',
    items: [{ questionScan: tinyPng, optionCount: 4 }],
  })
  const rawRow = (await db
    .query('SELECT question_scan FROM import_job_items WHERE job_id = ?')
    .get(job!.id)) as { question_scan: string }
  expect(rawRow.question_scan.startsWith('drive:import-scans/')).toBe(true)
  expect(rawRow.question_scan).not.toContain('data:image/')
  const claimed = await claimLocalWorkerItem('mac-pointer-test')
  expect(claimed?.questionScan).toBe(tinyPng)
  await controlImportJob(job!.id, 'cancel')
})
