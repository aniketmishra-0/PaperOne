import Head from 'next/head'

export default function Terms() {
  return (
    <>
      <Head>
        <title>Terms of service · PaperOne</title>
        <meta
          name="description"
          content="Terms of service for PaperOne Android app and web platform at paperone.aniket.one."
        />
        <link rel="stylesheet" href="/explore.css" />
        <style>
          {`
  main{width:min(90%,740px);margin:auto;padding:36px 0 72px}
  h1{font-size:clamp(34px,6vw,52px);letter-spacing:-.045em;margin:42px 0 12px}
  h2{text-align:left;font-size:21px;letter-spacing:-.03em;margin:32px 0 8px}
  p,li{line-height:1.75;color:var(--sub);margin-bottom:12px}
  ul{padding-left:20px;margin:0 0 16px}
  p a,li a{display:inline;color:var(--fg);text-decoration:underline;text-underline-offset:3px}
  .meta{font-size:14px;color:var(--sub);margin-bottom:24px}
  .legal-nav{display:flex;flex-wrap:wrap;gap:14px;margin-top:34px;padding-top:20px;border-top:1px solid rgba(128,128,128,.22)}
  .legal-nav a{color:var(--fg);text-decoration:underline;text-underline-offset:3px;font-size:14px}
`}
        </style>
      </Head>
      <div className="page">
        <main>
          <a className="brand" href="/">
            <img alt="" src="/paperone.png" width="38" height="38" />
            PaperOne
          </a>
          <h1>Terms of service</h1>
          <p className="meta">
            Effective date: December 31, 2026 · App package: <code>com.paperone.app</code>
          </p>
          <p>
            By accessing or using PaperOne on Android or at{' '}
            <a href="https://paperone.aniket.one">https://paperone.aniket.one</a>, you agree to these terms
            and our <a href="/privacy">Privacy Policy</a>.
          </p>

          <h2>1. Eligibility &amp; accounts</h2>
          <p>
            PaperOne is intended for students aged 13 and older. Keep your login credentials private and do
            not share your account with others. You may permanently delete your account at any time from{' '}
            <a href="/delete-account">/delete-account</a>.
          </p>

          <h2>2. Study content &amp; OneAI</h2>
          <p>
            Mock tests, batch PDFs, and notes are provided for personal educational preparation only. Do not
            redistribute, scrape, or resell paid study material. OneAI answers are AI-generated study aids
            and may occasionally contain errors; always verify critical formulas and facts against official
            exam syllabi and textbooks.
          </p>

          <h2>3. Mock tests &amp; fair use</h2>
          <p>
            To keep test leaderboards fair, do not attempt to bypass timers, screenshot shields, or API
            access controls. Abusive content in shared doubts or automated abuse may result in suspension.
          </p>

          <h2>4. Paid batches &amp; access</h2>
          <p>
            Where paid batches are offered, access is granted only after verified payment confirmation and
            is tied to the purchasing account. Availability, pricing, and refund eligibility follow the
            terms displayed before checkout.
          </p>

          <h2>5. Availability &amp; contact</h2>
          <p>
            We work to keep PaperOne reliable, though temporary downtime or updates may occur. PaperOne is
            an independent exam-preparation platform and is not affiliated with or endorsed by NTA, UPSC,
            SSC, or any government agency. For support, use the developer contact email on the PaperOne
            Google Play Store listing.
          </p>

          <div className="legal-nav">
            <a href="/privacy">Privacy policy</a>
            <a href="/delete-account">Delete account &amp; data</a>
            <a href="/">Return to PaperOne</a>
          </div>
        </main>
      </div>
    </>
  )
}
