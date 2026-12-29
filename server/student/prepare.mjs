import { readFileSync, writeFileSync } from 'node:fs'
const source = readFileSync('../public/study-data.js', 'utf8')
const data = JSON.parse(source.split('window.paperCatalog = ')[1].trim().replace(/;$/, ''))
// Never ship answer keys in discovery page data.
data.papers = data.papers.map(({ qs, questions, ...paper }) => {
  const rows = questions || qs || []
  return {
    ...paper,
    questionCount: rows.length,
    subjectCounts: Object.fromEntries(
      Object.entries(Object.groupBy(rows, (q) => q.subject || q.subj || 'General')).map(
        ([subject, list]) => [subject, list.length],
      ),
    ),
    topics: [...new Set(rows.flatMap((q) => [q.subject || q.subj, q.chapter]).filter(Boolean))],
  }
})
writeFileSync('src/listings.json', JSON.stringify(data))
