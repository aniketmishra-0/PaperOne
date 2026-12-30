# PaperOne sign-in and recovery

Students use the same account on the website and in the Flutter app. Email or phone plus password works without a delivery provider. A phone number entered during signup is a login identifier. SMS verification is off by default.

## Recovery without a provider

While signed in with a password, open **Profile → Create backup code** and confirm the current password. Store the code in a password manager. The code appears once and expires after one year. Generating another code replaces the old one.

Choose **Forgot password?** and use the registered email or phone, backup code and a new password. A successful reset signs out all sessions and invalidates remaining codes. Sign in again and generate a new backup code. **Sign out other devices** keeps the current session active.

Without a previously saved code or a configured recovery channel, the app cannot recover a forgotten password. Never ask students to share a code or password.

## Optional configuration

Keep keys in the private `server/.env` file. Use `.env.example` for variable names. Keep `AUTH_SMS_ENABLED=0` for free mode. The VP deployment script reads this file and updates the private Space configuration. Run `bun run cloud:deploy` from the server folder after tests. Never commit the private file.

### Email recovery

Verify a sender in Brevo. Set `AUTH_EMAIL_FROM` to the bare verified email and `BREVO_API_KEY` to the private transactional API key. If using Resend instead, configure `RESEND_API_KEY` and its verified sender. Resend takes precedence when both are present. Confirm delivery with a test inbox before announcing availability. Six-digit reset codes expire in 15 minutes. Wait one minute between requests. Phone-only accounts should keep a backup code.

### Google Sign-In

Create OAuth login clients in Google Cloud. The Google Drive desktop credentials are separate.

1. Set `GOOGLE_AUTH_CLIENT_ID` to the Web client ID. Register the JavaScript origins `https://punepcmc-vp.hf.space` and `http://127.0.0.1:4798`, plus any other actual site origins. Test with a verified Gmail or Google Workspace account.
2. For Android, register package `com.paperone.app` with each required signing certificate SHA-1 and set `GOOGLE_ANDROID_CLIENT_ID`. Test signed releases with the certificate used for distribution.
3. For iOS, register bundle `com.paperone.app`. Set `GOOGLE_IOS_CLIENT_ID` and add the matching reversed client ID to the ignored file `ios/Flutter/GoogleAuth.xcconfig`. For example, `PAPERONE_GOOGLE_SCHEME = com.googleusercontent.apps.123-example` corresponds to `123-example.apps.googleusercontent.com`. Rebuild the iOS app. The sign-in button stays hidden if the callback scheme does not match.
4. For PaperAdmin, use comma-separated email addresses in `ADMIN_GOOGLE_EMAILS`, `FACULTY_GOOGLE_EMAILS` and `REVIEWER_GOOGLE_EMAILS` for their respective roles. Keep `ADMIN_ALLOW_PIN_FALLBACK=1` until an authorized owner signs in successfully. To switch to Google-only access, set it to 0 after verifying the owner allowlist.

Check `/api/student/auth-config` with the `X-PaperOne: web` header and `/api/admin/auth-config` after deploying. Flags indicate configuration. Verify an actual provider login and email delivery separately.
