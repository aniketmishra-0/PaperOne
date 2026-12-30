import Head from 'next/head'

export default function Privacy() {
  return (
    <>
      <Head>
        <title>Privacy policy · PaperOne</title>
        <meta
          name="description"
          content="Privacy policy for PaperOne Android app and web platform at paperone.aniket.one."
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
          <h1>Privacy policy</h1>
          <p className="meta">
            Effective date: December 31, 2026 · App package: <code>com.paperone.app</code> · Website:{' '}
            <a href="https://paperone.aniket.one">https://paperone.aniket.one</a>
          </p>
          <p>
            PaperOne helps students prepare for competitive exams (such as JEE, NEET, SSC, UPSC, Banking,
            Railway, Teaching, and school exams) with structured batches, CBT mock tests, PDF revision notes,
            and the OneAI study assistant. Students can browse published material without connecting their
            own Google Drive.
          </p>

          <h2>1. Data we collect</h2>
          <ul>
            <li>
              <strong>Account &amp; identity information:</strong> When you create an account, PaperOne
              stores your name, email address (or optional phone number when phone sign-in is enabled), an
              Argon2id password hash, or your Google account identifier, name, and email if you use Google
              Sign-In.
            </li>
            <li>
              <strong>Study progress &amp; app activity:</strong> Your chosen exam cohort, mock test
              attempts, scores, accuracy metrics, completed lectures, bookmarks, flashcards, and daily study
              tasks. Signing in syncs this data between the PaperOne Android app and web app.
            </li>
            <li>
              <strong>Shared doubts &amp; OneAI submissions:</strong> Questions posted in the shared doubts
              area may be visible to other students. Prompts and optional files or images you submit to
              OneAI are sent to OpenRouter and the selected AI model provider solely to generate your answer.
              Please avoid entering sensitive personal information in doubts or AI prompts.
            </li>
            <li>
              <strong>Purchase records (optional):</strong> If paid batches are enabled and you choose to
              buy a batch, checkout is processed through Razorpay. PaperOne stores order status, batch
              entitlement records, and pass requests to verify access. PaperOne does not store raw card,
              CVV, or UPI PIN details.
            </li>
            <li>
              <strong>Local device data &amp; notifications:</strong> On the web, PaperOne uses a session
              cookie to keep you signed in. On Android, authentication tokens are stored using encrypted
              device storage (<code>flutter_secure_storage</code>). Guest activity, preferences, theme
              choices, revision reminder schedules, and offline downloaded PDFs remain on your device.
            </li>
          </ul>

          <h2>2. How we use data and third-party services</h2>
          <p>
            PaperOne does <strong>not</strong> sell your personal data and does <strong>not</strong> show
            third-party advertisements or integrate advertising SDKs. Data is processed only to operate the
            service:
          </p>
          <ul>
            <li>
              <strong>Turso (database hosting):</strong> Stores student account records, study progress,
              entitlements, and app configuration.
            </li>
            <li>
              <strong>Google Sign-In (optional authentication):</strong> Verifies your identity when you
              choose &ldquo;Continue with Google&rdquo;.
            </li>
            <li>
              <strong>OpenRouter &amp; selected AI model providers:</strong> Generates OneAI study
              responses from prompts and attachments you explicitly submit.
            </li>
            <li>
              <strong>Razorpay (optional payments):</strong> Processes paid batch checkout and verifies
              payment status when paid checkout is enabled.
            </li>
            <li>
              <strong>Email delivery provider (optional):</strong> Sends one-time password reset codes when
              you request a password reset.
            </li>
          </ul>

          <h2>3. Security</h2>
          <p>
            All communication between the PaperOne Android app, web app, and servers uses HTTPS encryption
            in transit (cleartext HTTP is disabled in Android release builds). Passwords are stored hashed
            with Argon2id. On-device sessions use secure encrypted storage. During CBT mock exams, PaperOne
            may enable screenshot protection (<code>FLAG_SECURE</code>) and focus monitoring strictly for
            exam integrity; screen contents are never uploaded.
          </p>

          <h2>4. Google Drive for PaperOne administrators</h2>
          <p>
            Only the PaperOne operator connects storage accounts. PaperOne asks for Google&apos;s{' '}
            <a href="https://developers.google.com/workspace/drive/api/guides/api-specific-auth">
              drive.file permission
            </a>{' '}
            to manage files it creates or files explicitly shared with it. During setup it checks the
            account email and Google user identifier so the correct account owns each folder.
          </p>
          <p>
            PaperOne stores authorization credentials privately in server deployment secrets to upload and
            retrieve PDFs and question images, check folder ownership and sharing, move removed files to
            trash, and save encrypted database backups. PaperOne does not sell Google account data or send
            Drive authorization credentials to students or AI models.
          </p>
          <p>
            Drive owners can{' '}
            <a href="https://myaccount.google.com/connections">
              revoke PaperOne access in Google Account settings
            </a>
            . Revoking access stops further authorized use after active credentials expire; it does not
            delete existing files.
          </p>

          <h2>5. Data retention &amp; account deletion</h2>
          <p>
            Your account and synced learning data remain active until you delete your account. You can
            permanently delete your PaperOne account and associated synced records at any time using our{' '}
            <a href="/delete-account">Account &amp; Data Deletion page</a> (
            <a href="https://paperone.aniket.one/delete-account">
              https://paperone.aniket.one/delete-account
            </a>
            ).
          </p>
          <p>
            Encrypted database backups may retain earlier records temporarily until rotated or deleted by
            the operator. Minimal payment or order records may be kept where required for accounting,
            tax, dispute handling, or fraud prevention. Offline PDFs and local preferences stay on your
            device until you clear app storage or uninstall the app.
          </p>

          <h2>6. Children&apos;s privacy</h2>
          <p>
            PaperOne is designed for exam aspirants aged 13 and older and is not directed at children under
            13. If you believe a child under 13 has provided personal information, please contact support so
            we can delete the account and associated data.
          </p>

          <h2>7. Changes and contact</h2>
          <p>
            We may update this policy as PaperOne evolves; the effective date above reflects the latest
            revision. For privacy questions, access or correction requests, or data deletion help, contact
            the PaperOne support team using the developer support email listed on the PaperOne Google Play
            Store listing (<code>com.paperone.app</code>).
          </p>

          <div className="legal-nav">
            <a href="/delete-account">Delete account &amp; data</a>
            <a href="/terms">Terms of service</a>
            <a href="/">Return to PaperOne</a>
          </div>
        </main>
      </div>
    </>
  )
}
