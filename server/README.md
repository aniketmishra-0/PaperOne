# PaperOne Backend & Web Server (Bun + Hono + SQLite)

For Render Free, Turso and Google Drive setup see [Free deployment](FREE_SETUP.md).

Serves:
- Public exam and course catalog at `/`
- Student learning and test workspace at `/study`
- PaperAdmin: `/admin`
- REST API & OpenRouter AI Proxy: `/api/*`

## Student web

The Flutter application in `../lib` and the Next.js site in `student/pages` and `student/src` run independently. Both load PaperAdmin publications through `/api/bootstrap` and request PDFs from `/api/materials`. Content includes exam groups, test descriptions and questions, announcements, exam policies and layout changes. Use the App builder for batch names, visibility, order and home cards. Layout sections control the learning workspace. The public catalog uses its own responsive page structure. Reload the web page or pull down on the mobile home screen to refresh.

From the repository root, run `dart tool/student_catalog.dart` after changing Flutter's bundled sample catalog. This generates `server/public/study-data.js` and the Milestone images. Run `bun run student:build` from `server/` after editing the web code. Include the built assets under `public/` in deployments. PaperAdmin publications take effect on the next sync without a rebuild.

The student build requires Node.js and Bun. Next.js exports the public site and study routes to `public/site`. Hono serves the HTML, hashed chunks and APIs on one origin. Restart the server after rebuilding to reload the asset list. The study pages own the React shell, navigation and lesson plan. Existing exams, reader, purchase and sync handlers load from the public study scripts. The public catalog requests `/api/bootstrap?view=catalog` for listings without downloading questions. Legacy study deep links still work.

The public homepage uses `student/src/main.tsx`, `student/src/Students.tsx` and `public/explore.css`. The monochrome student illustration and six exam icons are generated artwork in `public/students.webp` and `public/exams.webp`. The icons use a 3 × 2 grid in the order of `artIds`. Manrope is served locally under the license at `/manrope-license.txt`.

Open `/study?tab=oneai` for OneAI, `/study?tab=library` for notes, or `/study?tab=tests&exam=jee&test=milestone-test-02` for an example test. Guests can browse without credentials. Open `/study?tab=account` to register once with an email and password of 10–128 characters. Use the same credentials on mobile. The previous demo profiles were never registered. Guest progress remains local. The admin password is for `/admin` only.

### Student progress

The student routes in `src/students.ts` create two additional tables in the existing database. Web uses an HttpOnly session cookie and mobile stores a separate bearer token in secure storage. Each session expires after 30 days. Sign out revokes the session on that device when online. Registration does not verify email ownership or grant access to purchases. Password recovery by email is not configured.

On login, app resume, browser focus, profile refresh or after a change, the client exchanges progress with `/api/student/sync`. Each change has an item key. Concurrent writes to different items merge, and the last received change wins for the same item. Pending changes are kept per account on that device. The shared record includes the selected exam, completed lectures, playback positions, daily tasks, study days, sample note bookmarks, DPP completion and the 50 newest submitted attempts with responses and timing. Shuffled browser answers are stored in original question order. Active exams, downloaded files, AI chats, device-specific ranking keys and payment sessions stay local. Local caches can remain on a device after sign out. Clear site data when using shared computers.

Run `bun test` in `server/` and `flutter test` at the project root to test session isolation, progress merging and offline retry.

## PaperAdmin

Open `/admin` and sign in with the admin password. In **Create test**, write the title and student description, then use **Questions** to type questions or import a file. Open **Review** to check the answers and publish. Drafts are stored in IndexedDB on this device and browser. Signing out keeps the draft. Use **Reset draft** to clear it before leaving a shared device.

### Importing scanned papers

In **Create test → Questions & Upload**, select the Excel workbook and image ZIP together. For typed questions use the standard template or supply the Milestone question, options and solution columns directly. Numbered images also work with an answers.csv file.

Super Admin can enable **OneAI · Convert scans to editable text on import** once per browser. In automatic mode, eligible scans are shared with the configured OpenRouter providers. The first reader uses `OPENROUTER_VISION_MODEL`. The second uses Apple Vision on Mac and a separate OpenRouter model elsewhere. Set `OPENROUTER_VERIFY_MODEL` to override it. Cloud mode requires free models. Choose **Use server OCR only** to keep scans on the PaperOne server and skip OpenRouter.

When a provider is busy, OneAI respects Retry-After, pauses requests to that model and automatically uses independent CPU readers. On Mac install Xcode command line tools and Tesseract (`brew install tesseract`). The Linux Docker image includes Tesseract and RapidOCR. Apple Vision only runs on a Mac server. Readings are cached per engine, scan and choice count. Student visits never trigger transcription.

Only matching text is inserted. Disputed stems, choices and solutions keep their original scans. If one reader fails, the batch continues. In **Compare readings and use a draft**, choose a question or solution to edit alongside the original. Check mathematical symbols carefully. Use **Convert remaining scans** to retry. Keep the workbook and ZIP until the draft is published.

In **Review → Verification dashboard**, filter by **Differences**, **Original images** or **Pending**. Compare the original, ordered choices, units, symbols, solution and spreadsheet key. The models transcribe the scans and do not solve the question. Even matching text can be wrong. **Edit question** or restore the original scan as needed. Approve each question individually, including manual questions and image fallbacks. Approval uploads the images and saves a receipt in the local draft. Changing a reviewed question, key or marks requires fresh approval. Reopening an already published paper for a full edit or clone also requires fresh approval.

Both web and Flutter publication require a Super Admin review via `POST /api/admin/approve-question` with `{question, confirmed: true}` for each exact question. Pass the returned receipts in question order as `_approvals` to `POST /api/tests`. The server checks all receipts before writing, rejects divergent mobile/web payloads and removes receipts from published data. Description-only edits do not replace questions.

### Website editor

The Flutter app, student website and PaperAdmin have separate UI code. The website and PaperAdmin use the API on their own origin. Flutter uses `SOFTPREP_API_URL` or the server saved on the device. Connect them to the same server to share published data. A local database and the production database are independent.

The homepage defaults to the grid mosaic, statistics, OneAI advisor and three shortcuts. Reorder the four available shortcut links to select which three appear. The Flutter home screen keeps its own shortcut list.

Open `/admin?edit=1` as Super Admin or use **Website editor** in PaperAdmin. Select a section in the preview or sidebar. Edit English and Hindi text, buttons, hero and benefits artwork, shortcuts, FAQ, sign-in copy and library headings. Use the arrows and eye controls for homepage order and visibility. The preview supports phone, desktop, light and dark views. Drafts stay in this browser until you publish or discard. Uploading an image transfers the file immediately, but students see the replacement after publication.

**Folders** opens directly at `/admin?edit=1#folders`. Choose **New folder**, enter a title, then open it to add subfolders, notes, batches, tests, PDF references or internal links. Choose **Add content → Batch PDF** to link an existing file or upload one for a selected batch and subject. Confirming **Publish PDF** immediately publishes the document to that batch. The folder link appears when you publish the website. Names and note bodies appear publicly on the website. Use an access-controlled batch PDF for paid material. These folders organize website content and do not move Google Drive files. Up to 200 items share the layout's 512 KB request limit. Move or remove children before deleting a folder.

Check the preview before choosing **Publish website**. Publishing shares a revision with App builder. Refresh after another administrator publishes, keeping a copy of any unfinished text. Use the catalog management screens for exam records, fees and test questions.

**Test library → Edit test** updates a published single-choice test in place after checking the original version. Use **Batch PDFs → Rename** to correct a document title without reuploading it.

**Test library → Edit description** updates the student catalog without changing test IDs or questions. The card shows two lines and the exam details screen shows the full description. The limit is 2,000 characters. Devices see edits on the next sync. To update a downloaded copy, save it again while online.

The React 19 workspace lives in `admin/src`. It uses strict TypeScript, Tailwind CSS, local shadcn/ui components and Lucide. Hono serves the browser build and existing APIs from the same origin. No database migration is needed.

Run `bun run admin:build` in `server/` after editing the admin. This installs the locked frontend dependencies, checks TypeScript and writes `public/studio.js` and `public/studio.css`. Include both generated files with `public/admin.html` in deployments. The runtime image only needs the compiled frontend. Run `bun test` for API and editor regression tests.

The Overview counts come from the server. Press Cmd/Ctrl + K for quick search. **App builder** works with the existing layout revisions and draft saved in the browser. Preview data is illustrative. Only publishing or restoring changes the student layout.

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

Students choose **Batches → Buy batch** and use their email and a purchase password of at least 10 characters. This is a separate sign-in for purchases because student accounts and purchase entitlements use separate credentials. A successful purchase unlocks the selected batch automatically. **Restore purchase** checks existing orders with the same email and purchase password. It never creates an order. The app keeps encrypted PDFs available offline for up to 24 hours after verification. Full refunds revoke access on the next sync. The free revision sprint remains open.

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
