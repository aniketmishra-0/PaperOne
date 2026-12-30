import { join } from 'node:path'

export const localModel = 'local/apple-vision-v2'

// Only accept ordered, labelled options. Do not guess their positions or infer a missing label.
export function splitVisionText(text: string, solution: string, count: number) {
  // A few fonts produce Cyrillic lookalikes in the option labels only.
  text = text.replace(/(^|\s)\(([АВСЕ])\)/g, (_, space, label) =>
    space + '(' + 'ABCE'['АВСЕ'.indexOf(label)] + ')')
  const labels = [...text.matchAll(/(?:^|\s)(?:\(([A-F])\)|([A-F])[.)])/gi)]
  if (
    labels.length !== count ||
    labels.some((match, i) => (match[1] || match[2]).toUpperCase() !== 'ABCDEF'[i])
  )
    return { question: '', options: [], solution }
  const question = text.slice(0, labels[0].index).trim()
  const options = labels.map((match, i) =>
    text.slice(match.index! + match[0].length, labels[i + 1]?.index).trim(),
  )
  return { question, options, solution }
}

export const tesseract = 'local/tesseract-v1'
export const rapid = 'local/rapidocr-v1'
export const localReaders = process.platform === 'darwin' ? [localModel, tesseract] : [tesseract, rapid]

// Keep CPU and memory bounded on the shared Space. No scan data in argv, logs or files.
let active = 0
const waiting: Array<() => void> = []
async function run(cmd: string[], data: Blob) {
  const child = Bun.spawn(cmd, {
    stdin: data,
    stdout: 'pipe',
    stderr: 'ignore',
    env: { PATH: process.env.PATH, HOME: process.env.HOME, OMP_THREAD_LIMIT: '1', OPENBLAS_NUM_THREADS: '1' },
    timeout: 20000,
  })
  const [code, output] = await Promise.all([child.exited, new Response(child.stdout).text()])
  if (code !== 0 || output.length > 100000) throw Error('Local reader unavailable')
  return output
}
async function readTesseract(scan: string) {
  if (!scan) return ''
  const image = Buffer.from(scan.slice(scan.indexOf(',') + 1), 'base64')
  const language = process.platform === 'linux' ? 'eng+hin' : 'eng'
  return run(['tesseract', 'stdin', 'stdout', '-l', language, '--psm', '6'], new Blob([image]))
}

export async function readLocalVision(question: string, solution: string, count: number, model = localModel) {
  if (active >= 2) {
    if (waiting.length >= 4) throw Error('Local readers occupied')
    await new Promise<void>(resolve => waiting.push(resolve))
  } else active++
  try {
    if (model === tesseract)
      return splitVisionText(await readTesseract(question), await readTesseract(solution), count)
    const cmd = model === localModel && process.platform === 'darwin'
      ? ['/usr/bin/swift', join(import.meta.dir, 'scanVision.swift')]
      : model === rapid ? ['python3', join(import.meta.dir, 'scanOCR.py')] : null
    if (!cmd) throw Error('Local reader unsupported')
    const [stem, explanation] = JSON.parse(await run(cmd, new Blob([JSON.stringify([question, solution])])))
    return splitVisionText(stem, explanation, count)
  } finally {
    const next = waiting.shift()
    if (next) next()
    else active--
  }
}
