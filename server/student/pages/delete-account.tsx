import Head from 'next/head'
import { useEffect, useState, type FormEvent } from 'react'

type AccountInfo = {
  id: string
  email: string
  name: string
  phone?: string | null
  authProvider?: string
}

export default function DeleteAccount() {
  const [checking, setChecking] = useState(true)
  const [user, setUser] = useState<AccountInfo | null>(null)
  const [confirmText, setConfirmText] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  useEffect(() => {
    let active = true
    fetch('/api/student/me', {
      headers: { 'x-paperone': 'web' },
      credentials: 'same-origin',
    })
      .then(async (res) => {
        if (!active) return
        if (!res.ok) {
          setUser(null)
          return
        }
        const data = await res.json().catch(() => null)
        if (data?.user?.id) setUser(data.user)
      })
      .catch(() => {
        if (active) setUser(null)
      })
      .finally(() => {
        if (active) setChecking(false)
      })
    return () => {
      active = false
    }
  }, [])

  const needsPassword = (user?.authProvider || 'password') === 'password'

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (busy || !user) return
    setError('')
    if (confirmText.trim().toUpperCase() !== 'DELETE') {
      setError('Please type DELETE to confirm permanent account deletion.')
      return
    }
    if (needsPassword && !password) {
      setError('Please enter your current password.')
      return
    }
    setBusy(true)
    try {
      const res = await fetch('/api/student/delete-account', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'content-type': 'application/json',
          'x-paperone': 'web',
        },
        body: JSON.stringify({
          confirm: confirmText.trim().toUpperCase(),
          ...(needsPassword ? { password } : {}),
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data?.error || 'Could not delete account. Please try again.')
        return
      }
      setDone(true)
      setUser(null)
      setPassword('')
      setConfirmText('')
    } catch {
      setError('Network error while deleting account. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Head>
        <title>Delete account · PaperOne</title>
        <meta
          name="description"
          content="Delete your PaperOne account and associated learning data permanently."
        />
        <link rel="stylesheet" href="/explore.css" />
        <style>
          {`
  main{width:min(90%,740px);margin:auto;padding:36px 0 72px}
  h1{font-size:clamp(32px,5.6vw,48px);letter-spacing:-.045em;margin:40px 0 12px}
  h2{text-align:left;font-size:21px;letter-spacing:-.03em;margin:30px 0 8px}
  p,li{line-height:1.75;color:var(--sub);margin-bottom:12px}
  ul,ol{padding-left:20px;margin:0 0 16px}
  p a,li a{display:inline;color:var(--fg);text-decoration:underline;text-underline-offset:3px}
  .card{margin:24px 0;padding:22px;border-radius:16px;border:1px solid rgba(128,128,128,.25);background:rgba(128,128,128,.06)}
  .field{display:block;margin:14px 0}
  .field label{display:block;font-size:14px;font-weight:600;color:var(--fg);margin-bottom:6px}
  .field input{width:100%;box-sizing:border-box;padding:12px 14px;border-radius:10px;border:1px solid rgba(128,128,128,.35);background:var(--bg,#fff);color:var(--fg);font-size:15px}
  .danger-btn{margin-top:10px;padding:12px 18px;border-radius:10px;border:none;background:#c62828;color:#fff;font-weight:700;font-size:15px;cursor:pointer}
  .danger-btn:disabled{opacity:.6;cursor:not-allowed}
  .primary-link{display:inline-block;margin-top:8px;padding:11px 18px;border-radius:10px;background:var(--fg);color:var(--bg,#fff);font-weight:600;text-decoration:none}
  .err{color:#c62828;font-size:14px;font-weight:600;margin-top:10px}
  .ok{color:#1b7f46;font-size:15px;font-weight:600}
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
          <h1>Delete your PaperOne account</h1>
          <p>
            Use this page to permanently delete your PaperOne account (<code>com.paperone.app</code>) and
            associated synced data. This action cannot be undone.
          </p>

          <div className="card">
            {checking ? (
              <p style={{ margin: 0 }}>Checking your sign-in status…</p>
            ) : done ? (
              <div>
                <p className="ok" style={{ marginTop: 0 }}>
                  Your PaperOne account and synced server data have been permanently deleted.
                </p>
                <p style={{ marginBottom: 0 }}>
                  If you also have the Android app installed, clear app storage or uninstall it to remove
                  local cached data and offline PDFs from your device.
                </p>
              </div>
            ) : user ? (
              <form onSubmit={onSubmit}>
                <p style={{ marginTop: 0, color: 'var(--fg)' }}>
                  Signed in as <strong>{user.name}</strong> (
                  {user.email.endsWith('@phone.paperone.local') ? user.phone || user.email : user.email})
                </p>
                {needsPassword && (
                  <div className="field">
                    <label htmlFor="del-password">Current password</label>
                    <input
                      id="del-password"
                      type="password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                    />
                  </div>
                )}
                <div className="field">
                  <label htmlFor="del-confirm">Type DELETE to confirm</label>
                  <input
                    id="del-confirm"
                    type="text"
                    autoComplete="off"
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    placeholder="DELETE"
                    required
                  />
                </div>
                {error && <p className="err">{error}</p>}
                <button type="submit" className="danger-btn" disabled={busy}>
                  {busy ? 'Deleting account…' : 'Delete my account permanently'}
                </button>
              </form>
            ) : (
              <div>
                <p style={{ marginTop: 0 }}>
                  Sign in with your PaperOne account first, then return to this page to permanently delete
                  it in one step.
                </p>
                <a className="primary-link" href="/study/account">
                  Sign in to delete account
                </a>
              </div>
            )}
          </div>

          <h2>How to delete your account</h2>
          <ol>
            <li>
              Sign in at <a href="/study/account">PaperOne Student Login</a> using the email, phone number,
              or Google account you registered with.
            </li>
            <li>
              Return to <a href="/delete-account">https://paperone.aniket.one/delete-account</a>.
            </li>
            <li>
              Enter your current password (for password-based accounts), type <strong>DELETE</strong>, and
              click <strong>Delete my account permanently</strong>.
            </li>
            <li>
              If you used Google Sign-In, you can also revoke PaperOne access in{' '}
              <a href="https://myaccount.google.com/connections">Google Account settings</a>.
            </li>
          </ol>

          <h2>What is deleted immediately</h2>
          <ul>
            <li>Your PaperOne profile (name, email address, phone number, and Google account link)</li>
            <li>Your hashed password, active login sessions, and pending reset codes / OTPs</li>
            <li>Your synced study progress, exam cohort, test attempts, bookmarks, and daily tasks</li>
            <li>Your pass requests and linked pass entitlements in the student database</li>
          </ul>

          <h2>What may be retained temporarily or separately</h2>
          <ul>
            <li>
              <strong>Device-local data:</strong> Offline PDFs, guest progress, and preferences stored on
              your phone or browser remain until you clear app storage, clear browser data, or uninstall the
              app.
            </li>
            <li>
              <strong>Encrypted backups:</strong> Earlier encrypted database backups may temporarily contain
              previous snapshots until rotated or deleted by the operator.
            </li>
            <li>
              <strong>Payment records:</strong> If you completed a paid batch checkout through Razorpay,
              order/transaction records may be retained separately as required for accounting, tax, refund,
              or fraud-prevention compliance.
            </li>
            <li>
              <strong>Shared doubts:</strong> Questions posted publicly in the shared doubts section are
              not automatically matched to your deleted profile; contact support if you need a specific
              post removed.
            </li>
          </ul>

          <h2>Need help?</h2>
          <p>
            If you cannot sign in to delete your account, send a deletion request from your registered email
            address to the developer support email listed on the PaperOne Google Play Store listing (
            <code>com.paperone.app</code>).
          </p>

          <div className="legal-nav">
            <a href="/privacy">Privacy policy</a>
            <a href="/terms">Terms of service</a>
            <a href="/">Return to PaperOne</a>
          </div>
        </main>
      </div>
    </>
  )
}
