import { zipSync, strToU8 } from 'fflate'

function xmlEscape(val: string) {
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function colLetter(idx: number) {
  let s = ''
  let n = idx + 1
  while (n > 0) {
    const r = (n - 1) % 26
    s = String.fromCharCode(65 + r) + s
    n = Math.floor((n - 1) / 26)
  }
  return s
}

/**
 * Generates a real minimal OOXML .xlsx workbook using fflate (zero extra dependencies).
 * Compatible with Microsoft Excel, Google Sheets, LibreOffice, and read-excel-file.
 */
export function buildXlsxBytes(rows: string[][], sheetName = 'Questions'): Uint8Array {
  const safeSheet = xmlEscape(sheetName.slice(0, 31) || 'Questions')
  const sheetRows = rows
    .map((cells, rIdx) => {
      const rNum = rIdx + 1
      const cXml = cells
        .map((val, cIdx) => {
          const ref = `${colLetter(cIdx)}${rNum}`
          return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(String(val ?? ''))}</t></is></c>`
        })
        .join('')
      return `<row r="${rNum}">${cXml}</row>`
    })
    .join('')

  const files: Record<string, Uint8Array> = {
    '[Content_Types].xml': strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
        `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
        `<Default Extension="xml" ContentType="application/xml"/>` +
        `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
        `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
        `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
        `</Types>`,
    ),
    '_rels/.rels': strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
        `</Relationships>`,
    ),
    'xl/workbook.xml': strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
        `<sheets><sheet name="${safeSheet}" sheetId="1" r:id="rId1"/></sheets>` +
        `</workbook>`,
    ),
    'xl/_rels/workbook.xml.rels': strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>` +
        `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
        `</Relationships>`,
    ),
    'xl/styles.xml': strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
        `<fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts>` +
        `<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>` +
        `<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>` +
        `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
        `<cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs>` +
        `</styleSheet>`,
    ),
    'xl/worksheets/sheet1.xml': strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
        `<sheetData>${sheetRows}</sheetData>` +
        `</worksheet>`,
    ),
  }
  return zipSync(files, { level: 6 })
}

export function downloadXlsx(rows: string[][], filename: string, sheetName = 'Questions') {
  const bytes = buildXlsxBytes(rows, sheetName)
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  const blob = new Blob([copy], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}

export const MILESTONE_XLSX_ROWS: string[][] = [
  [
    'Display Order*',
    'Question text',
    'Question Image',
    'Option Text',
    'Option Image',
    'Answer',
    'Positive Marks*',
    'Negative Marks',
    'Partial Marks',
    'Question Type',
    'Subject',
    'Chapter',
    'Difficulty',
    'Language*',
    'Sol Text',
    'Sol Image',
    'Comp Id',
    'Comp Texts',
    'Comp Image',
  ],
  [
    '1',
    'What is the SI unit of electric charge?',
    '',
    'Volt~Coulomb~Ohm~Watt',
    '',
    'B',
    '4',
    '1',
    '0',
    'Single',
    'Physics',
    'Electrostatics',
    'Easy',
    'English',
    'Coulomb (C) is the SI unit of electric charge.',
    '',
    '',
    '',
    '',
  ],
  [
    '2',
    'Refer to the figure shown in q2.png.',
    'q2.png',
    'A~B~C~D',
    '',
    'C',
    '4',
    '1',
    '0',
    'Single',
    'Mathematics',
    'Geometry',
    'Moderate',
    'English',
    'See solution image attached.',
    'q2_sol.png',
    '',
    '',
    '',
  ],
]

export const STANDARD_XLSX_ROWS: string[][] = [
  [
    'question',
    'option_a',
    'option_b',
    'option_c',
    'option_d',
    'answer',
    'subject',
    'explanation',
    'chapter',
    'difficulty',
    'question_hi',
    'a_hi',
    'b_hi',
    'c_hi',
    'd_hi',
  ],
  [
    'SI unit of electric charge?',
    'Volt',
    'Coulomb',
    'Ohm',
    'Watt',
    'B',
    'Physics',
    'Coulomb (C) is the SI unit of charge.',
    'Electrostatics',
    'Easy',
    'विद्युत आवेश की SI इकाई क्या है?',
    'वोल्ट',
    'कूलम्ब',
    'ओम',
    'वाट',
  ],
]
