# PaperOne Backend & Web Server (Bun + Hono + SQLite)

Serves:
- Student Web App: `/`
- PaperOne Studio: `/admin`
- REST API & OpenRouter AI Proxy: `/api/*`

## Local Run
```bash
cp .env.example .env   # Fill in OPENROUTER_API_KEY and ADMIN_PIN
bun install
bun run dev
```

## Required Environment Variables
| Variable | Purpose |
| --- | --- |
| `OPENROUTER_API_KEY` | Keeps your AI key safely on the server (never inside APK/IPA) |
| `OPENROUTER_MODEL` | Default: `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` |
| `ADMIN_PIN` | Protects PDF publishing and removal, `POST/DELETE /api/tests`, `PUT /api/announcement`, `PUT /api/policy` |
| `PORT` | Defaults to `3000` |
| `DB_PATH` | SQLite path (mount a persistent volume at `/app/data`) |

## Batch PDFs

Open `/admin` → **Batch PDFs**, choose a batch and one of its subjects, then select an unlocked PDF up to 25 MB. Edit the display title and press **Publish PDF**. Students can refresh **Batches → Notes** or **Library**. In the mobile app the download button saves a verified copy under **Profile → Offline Downloads**. Paid downloads stop opening on the next successful check after unpublishing. Free downloads are independent. Offline browser reload requires HTTPS or localhost and a supported browser.

Keep the entire directory containing `DB_PATH` on persistent storage. It holds both SQLite metadata and `uploads/materials`. Back up both together. Keep batch IDs and subjects in `src/batches.ts` aligned with the mobile and web catalogs.

### Paid study access

Use HTTPS before sharing the service outside a trusted development network. Configure a private `ADMIN_PIN`. If unset or set to the demo value, Studio generates a private PIN in `admin-pin.txt` beside the database. Keep it private. Admin requests use the `x-admin-pin` header.

#### Razorpay checkout

Students choose **Batches → Buy batch** and use their email and a purchase password of at least 10 characters. This is a separate sign-in for purchases because the existing demo profile does not verify passwords. A successful purchase unlocks the selected batch automatically. **Restore purchase** checks existing orders with the same email and purchase password. It never creates an order. The app keeps encrypted PDFs available offline for up to 24 hours after verification. Full refunds revoke access on the next sync. The free revision sprint remains open.

1. Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and a separate random `RAZORPAY_WEBHOOK_SECRET` in the server environment and restart Bun. See [.env.example](.env.example). Keep the API secret and webhook secret on the server. Use test keys and a separate test database first.
2. Configure automatic payment capture in Razorpay. In the [Razorpay dashboard](https://dashboard.razorpay.com/) set a webhook for `https://YOUR-PUBLIC-HOST/api/payments/webhook`. Use the same webhook secret and subscribe to `payment.captured`, `order.paid`, `payment.refunded` and `refund.processed`. Localhost and LAN addresses cannot receive public webhooks. Point the app at your HTTPS server using `SOFTPREP_API_URL` at build time or the server setting.
3. In **Studio → Batch PDFs** select a paid batch. The setup label reports whether credentials are present. It cannot validate credentials or webhook delivery. Verify a sandbox payment, cancellation, restoration on a second device and a full refund before using live credentials. Confirm server prices in `src/batches.ts` against both student catalogs.
4. Checkout uses [Razorpay Orders](https://razorpay.com/docs/api/orders/create/) in INR paise. The server verifies the [checkout signature](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/), [webhook signatures](https://razorpay.com/docs/webhooks/validate-test/) and captured payment details against its order. A browser or app success event alone never grants access. Retrying the same pending order checks prior payments before reopening checkout.
5. Run `bun test exam.test.ts` for the simulated provider tests. These do not contact Razorpay. Monitor failed webhook deliveries in the dashboard and retry them after resolving errors. Disable test checkout on public production services. Do not mix test and live databases.
6. The mobile Razorpay flow is for direct development builds. Before store distribution review [Apple in-app purchases](https://developer.apple.com/app-store/review/guidelines/#in-app-purchase) and [Google Play payments](https://support.google.com/googleplay/android-developer/answer/9858738). Use the required store billing flow unless eligible for an exception. No store billing integration is included.

#### Separately verified orders

For payments collected outside Razorpay, use **Studio → Batch PDFs → Paid access**. Enter the buyer email and unique payment reference, verify payment independently, and choose **Approve purchase**. Deliver the private code to the buyer. The student selects **Have an institute code?** in checkout. Use **Replace code** for a lost manual code. **Revoke** disables access, but does not process a payment refund.

Keep admin credentials and private student codes out of logs and URLs.

## Cloud Deploy Options

### 1. Render (Blueprint)
1. Push this repo to GitHub.
2. Open Render → **New → Blueprint** and select the repo (`render.yaml` is already at the repo root).
3. Add secret env vars: `OPENROUTER_API_KEY` and `ADMIN_PIN`.
4. Copy the live HTTPS URL (e.g. `https://softprep-server.onrender.com`).

### 2. Railway
1. Open Railway → **New Project → Deploy from GitHub**.
2. Set Root Directory to `server` (`railway.json` + `Dockerfile` auto-detected).
3. Attach a persistent Volume mounted at `/app/data`.
4. Set `OPENROUTER_API_KEY`, `ADMIN_PIN`, `DB_PATH=/app/data/softprep.sqlite`.

### 3. Fly.io (`bom` Mumbai region pre-configured)
```bash
cd server
fly launch --copy-config --no-deploy
fly volumes create softprep_data --size 1 --region bom
fly secrets set OPENROUTER_API_KEY="YOUR_KEY" ADMIN_PIN="YOUR_STRONG_PIN"
fly deploy
```

## Connect Flutter App to Your Deployed HTTPS URL
You can either paste the URL in-app (**Menu Drawer → Server Sync**), or bake it into your release builds:

```bash
# Android Release APK
flutter build apk --release --dart-define=SOFTPREP_API_URL=https://your-server-url

# iOS Release Build
flutter build ios --release --dart-define=SOFTPREP_API_URL=https://your-server-url
```

> Note: Before shipping to Play Store / App Store, rotate your OpenRouter key, replace the demo `ADMIN_PIN`, and remove `android:usesCleartextTraffic="true"` from `android/app/src/main/AndroidManifest.xml` once using HTTPS.
