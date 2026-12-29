export { default } from '@/Study'
export const getStaticPaths = () => ({
  paths: ['home', 'batches', 'tests', 'profile', 'practice', 'library', 'doubts', 'account'].map(
    (view) => ({ params: { view } }),
  ),
  fallback: false,
})
export const getStaticProps = () => ({ props: {} })
