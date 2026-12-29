import Head from 'next/head'
import type { AppProps } from 'next/app'
import { useEffect } from 'react'

declare global {
  interface Window {
    OneAIWidget?: {
      open(initialPrompt?: string): void
      close(): void
      toggle(): void
      clear(): void
      isOpen(): boolean
      send(prompt: string): void
    }
  }
}

export default function PaperOne({ Component, pageProps }: AppProps) {
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.OneAIWidget ||
      new URLSearchParams(location.search).has('preview')
    )
      return
    if (document.querySelector('script[src="/oneai-widget.js"]')) return
    const script = document.createElement('script')
    script.src = '/oneai-widget.js'
    script.async = true
    document.body.appendChild(script)
  }, [])
  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <link rel="icon" href="/paperone.png" />
        <link rel="preload" href="/manrope.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="stylesheet" href="/oneai-widget.css?v=20261230-grid1" />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){var m='system';try{m=localStorage.getItem('softprep_theme_mode')||'system'}catch(e){}var s=false;try{s=matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches}catch(e){}var d=m==='dark'||(m==='system'&&s);var r=document.documentElement;r.classList.toggle('theme-dark',d);r.classList.toggle('theme-light',!d);r.style.backgroundColor=d?'#111215':'#FAFBFC';})();",
          }}
        />
      </Head>
      <Component {...pageProps} />
    </>
  )
}
