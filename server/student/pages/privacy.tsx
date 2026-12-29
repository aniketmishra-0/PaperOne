import Head from 'next/head'
export default function Privacy() {
  return (
    <>
      <Head>
        <title>Privacy policy · PaperOne</title>
        <link rel="stylesheet" href="/explore.css" />
        <style>
          {
            '\n  main{width:min(90%,710px);margin:auto;padding:36px 0 72px}\n  h1{font-size:clamp(36px,6vw,54px);letter-spacing:-.045em;margin:46px 0 18px}\n  h2{text-align:left;font-size:22px;letter-spacing:-.03em;margin:32px 0 8px}\n  p{line-height:1.75;color:var(--sub);margin-bottom:14px}\n  p a{display:inline;color:var(--fg);text-decoration:underline;text-underline-offset:3px}\n'
          }
        </style>
      </Head>
      <div className="page">
        <main>
          <a className="brand" href="/">
            <img alt="" src="/paperone.png" width="38" height="38" />
            PaperOne
          </a>
          <h1>Privacy policy</h1>
          <p>
            PaperOne helps students study for exams with online batches, practice tests and notes. Students
            can read published material without connecting their own Google Drive.
          </p>
          <h2>Students and learning data</h2>
          <p>
            When you register, PaperOne stores your name, email, password hash and study progress in Turso.
            Signing in lets you sync progress between devices. The website uses a session cookie. Guest
            activity, preferences and downloaded material can remain on your device. For paid batches, the
            server uses purchase records to check access.
          </p>
          <p>
            Questions posted in the shared doubts area are visible to other users. OneAI sends your
            submitted prompts and attachments to OpenRouter and the selected model provider to generate a
            response. Keep personal or confidential information out of these submissions.
          </p>
          <h2>Google Drive for PaperOne administrators</h2>
          <p>
            Only the operator connects storage accounts. PaperOne asks for Google's{' '}
            <a href="https://developers.google.com/workspace/drive/api/guides/api-specific-auth">
              drive.file permission
            </a>{' '}
            to manage files it creates or files explicitly shared with it. During setup it checks the
            account email and Google user identifier so the correct account owns each folder.
          </p>
          <p>
            PaperOne stores authorization credentials privately on the setup computer and in the server's
            deployment secrets. It uses the credentials to upload and retrieve PDFs and question images,
            check folder ownership and sharing, move removed files to trash and save encrypted database
            backups. A second connected account can store new uploads when the first account runs out of
            space and receive its own encrypted database backup.
          </p>
          <h2>Who can access files</h2>
          <p>
            The server on Hugging Face Spaces delivers public question images and free notes to visitors.
            Paid PDFs require a valid entitlement. Keep the Drive folders private. Sharing them directly can
            bypass the app's access checks. PaperOne does not sell Google account data or send Drive
            authorization credentials to students or AI models.
          </p>
          <h2>Retention and controls</h2>
          <p>
            Files remain in Drive until removed. Database backups can contain earlier student records and
            remain until the operator deletes them. Removing a publication does not erase earlier backups or
            downloaded copies.
          </p>
          <p>
            Drive owners can{' '}
            <a href="https://myaccount.google.com/connections">
              revoke PaperOne access in Google Account settings
            </a>
            . Revoking access stops further authorized use of that account after active credentials expire.
            It does not delete existing files. For access, correction or deletion requests, contact the
            administrator who provided your batch or the support contact shown on the Google consent screen.
          </p>
          <p>
            <a href="/">Return to PaperOne</a>
          </p>
        </main>
      </div>
    </>
  )
}
