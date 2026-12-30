// The reset handler and both delivery providers share the same expiry and copy.
export const RESET_MINUTES = 15
const logo = 'https://punepcmc-vp.hf.space/paperone.png'

export function resetEmail(code: string) {
  if (!/^\d{6}$/.test(code)) throw new Error('Expected a six-digit reset code.')
  const subject = 'PaperOne password reset code'
  const text = [
    'PaperOne',
    'Reset your password',
    'Enter this code in the PaperOne app or website to choose a new password.',
    code,
    `This code expires in ${RESET_MINUTES} minutes and works only once.`,
    'Never share this code. PaperOne will never ask you to send it by phone, email or chat.',
    'If you didn’t request a reset, ignore this email. Your password hasn’t changed.',
  ].join('\n\n')

  // Use one text node for OTP autofill and copying, even with images or styles blocked.
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <title>${subject}</title>
  <style>
    @media screen and (max-width:480px) {
      .outer { padding:16px 10px !important }
      .inner { padding:24px 20px !important }
      .title { font-size:24px !important; line-height:30px !important }
      .digits { font-size:32px !important; letter-spacing:5px !important; padding-left:5px !important }
    }
    @media (prefers-color-scheme:dark) {
      .outer, body { background:#101113 !important }
      .card { background:#1b1c1f !important; border-color:#34363b !important }
      .ink { color:#fafafa !important }
      .copy { color:#c2c5cb !important }
      .line { border-color:#37393e !important }
      .panel { background:#08090a !important }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:#f5f6f8">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">Your one-time code expires in ${RESET_MINUTES} minutes. Keep it private.</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
    <tr><td class="outer" align="center" style="padding:36px 14px;background:#f5f6f8">
      <!--[if mso]><table role="presentation" width="536" cellpadding="0" cellspacing="0"><tr><td><![endif]-->
      <table role="presentation" class="card" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:536px;background:#fff;border:1px solid #e2e4e8;border-radius:20px;box-shadow:0 6px 24px rgba(15,18,24,.04)">
        <tr><td class="inner" style="padding:32px 36px;font-family:Arial,Helvetica,sans-serif;text-align:left">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            <tr>
              <td width="46"><img src="${logo}" width="36" height="36" alt="" style="display:block;border:0;border-radius:9px"></td>
              <td class="ink" style="font:bold 23px Arial,Helvetica,sans-serif;letter-spacing:-1.1px;color:#101114">PaperOne</td>
              <td align="right" class="copy" style="font:bold 10px Arial,Helvetica,sans-serif;letter-spacing:1.5px;color:#656972">SECURITY</td>
            </tr>
          </table>
          <h1 class="ink title line" style="margin:24px 0 10px;padding-top:26px;border-top:1px solid #e5e6e9;color:#101114;font-size:29px;line-height:35px;letter-spacing:-1px">Reset your password</h1>
          <p class="copy" style="margin:0 0 22px;font-size:15px;line-height:23px;color:#50545e">Enter this code in the PaperOne app or website to choose a new password.</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            <tr><td align="center" class="panel" bgcolor="#111214" style="padding:21px 4px 22px;border-radius:14px;background:#111214;color:#fff">
              <div style="font:bold 10px/14px Arial,Helvetica,sans-serif;letter-spacing:1.8px;color:#c4c7cd">ONE-TIME CODE</div>
              <div dir="ltr" class="digits" style="padding:7px 0 7px 8px;font:bold 39px/46px 'Courier New',monospace;letter-spacing:8px;color:#fff;white-space:nowrap;user-select:all">${code}</div>
              <div style="font:13px/18px Arial,Helvetica,sans-serif;color:#d6d8dc">Expires in <strong>${RESET_MINUTES} minutes</strong></div>
            </td></tr>
          </table>
          <p class="copy" style="margin:23px 0 0;font-size:14px;line-height:21px;color:#50545e"><strong class="ink" style="color:#101114">Never share this code.</strong> PaperOne will never ask you to send it by phone, email or chat.</p>
          <p class="copy line" style="margin:22px 0 0;padding-top:18px;border-top:1px solid #e5e6e9;font-size:13px;line-height:20px;color:#656972">If you didn’t request a reset, ignore this email. Your password hasn’t changed.</p>
        </td></tr>
      </table>
      <!--[if mso]></td></tr></table><![endif]-->
    </td></tr>
  </table>
</body>
</html>`
  return { subject, text, html }
}
