import { seed, subSlug } from '@/catalog'
export { default } from '@/main'
export const getStaticPaths = () => ({
  paths: [
    'exams',
    'batches',
    'test-series',
    'previous-papers',
    'free-tests',
    ...seed.exams.map((e) => 'exams/' + e.id),
    ...seed.exams.flatMap((e) => (e.subExams || []).map((s) => `exams/${e.id}/${subSlug(s)}`)),
    ...seed.courses.map((e) => 'batches/' + e.id),
    ...seed.papers.map((e) => 'test-series/' + e.id),
  ].map((p) => ({ params: { path: p.split('/') } })),
  fallback: false,
})
export const getStaticProps = ({ params }: { params: { path: string[] } }) => ({ props: params })
