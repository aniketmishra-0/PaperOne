# PaperOne cloud deployment

## Current deployment on the existing VP Docker Space

The student app runs at [PaperOne](https://punepcmc-vp.hf.space/) and [PaperAdmin](https://punepcmc-vp.hf.space/admin). This uses the existing CPU Basic Space. No new Space is needed. Turso stores application records. Two private Google Drive accounts are connected. The Google consent screen is in Production with only the drive.file scope. The public [privacy policy](https://punepcmc-vp.hf.space/privacy) describes this setup.

Keep the local `data/paperone-cloud.json` private. It stores the active Space, revision and PaperAdmin password. For later releases with the saved Desktop client, use `bun run cloud:deploy` from the server directory. The installer updates this same Space, checks the previous revision, and uses the single private `PAPERONE_CONFIG` secret. Verify that `/api/health` shows storagePending false. Do not use the first-time replacement flag on later releases.

### Using two Google Drives

The primary account receives new files. When Google returns a storageQuotaExceeded error for that account, new uploads can go to the secondary account. Access errors, missing permissions and private folder failures stop uploads. Existing files stay on their original accounts. Each secondary file has a second: prefix in the drive_files mapping. Keep both accounts connected to keep these files readable.

The server writes an encrypted database backup to each configured account under PaperOne / Database Backups. The server retries failed destinations independently while awake. Backups exclude the actual PDFs and images. Keep a separate secure copy of the backup key, keep both folders private and check space regularly. Google Drive Trash can count against available space.

To reconnect one account, run the following from server/ with the original email address. For the primary account omit --second. Open the browser, verify the account and approve the file permission. The first command validates the account and folder locally. The second updates the existing server.

```sh
data/deploy-venv/bin/python scripts/deploy.py --connect-drive --second --account=YOUR_GOOGLE_EMAIL --reauthorize
bun run cloud:deploy
```

The server stores both refresh tokens in the existing private deployment secret. Never share tokens, OAuth downloads or the local cloud configuration. Use the same OAuth client and accounts when reconnecting.

## Alternative hosting with Render

Hugging Face rejected new Docker Space creation on the free plan. Do not run the Space deployment command for a zero-budget launch. Use [Render Free](https://render.com/docs/free) after approving the provider. The separate `render-paperone.yaml` in the project root selects a free web service with no persistent disk. The older `render.yaml` requests a disk and should be avoided for the free setup.

Follow the Google and Turso steps below. With the existing Mac setup, run `bun run cloud:render-env` from `server/` and approve Drive access in the browser. The command verifies the database and generates the private file `server/data/paperone-render.env`. It never sends keys to Render. A Hugging Face token is unnecessary for this flow.

Deploy the updated repository using the PaperOne blueprint or a Free Docker web service with root directory `server`. Use the generated environment settings in the private service dashboard. Keep payment methods disabled to avoid metered bandwidth charges. Check `/api/health` for cloud enabled and storagePending false, then verify `/api/bootstrap` before using the service origin in Server Sync. Free services sleep after inactivity.

## Hugging Face alternative for eligible accounts only

The Space installer deploys a **new public Docker Space** called `paperone` under the Hugging Face token owner's account. Server source, the student site, the PaperAdmin login and four built-in sample notes are public. The deployer excludes local configuration, databases and uploaded files. PaperAdmin credentials and provider secrets go to Space Secrets. The Hugging Face write token stays on the Mac. Existing Spaces such as VP are left alone.

## Before first deployment

Use a dedicated empty [Turso database](https://app.turso.tech/) on Free. Get its URL and a database read/write token. Generate a [Hugging Face token](https://huggingface.co/settings/tokens) with permission to create and manage your PaperOne Space. In the server folder, create a private file called `.paperone.env` containing the following fields. Keep all tokens out of chat, screenshots, Git and the mobile build.

```dotenv
HF_TOKEN=
TURSO_DATABASE_URL=
TURSO_AUTH_TOKEN=
```

1. In [Google Cloud](https://console.cloud.google.com/apis/library/drive.googleapis.com) select a project, enable Google Drive API and configure the Google Auth consent screen. Use a Google account you control as a test user when in Testing.
2. Create a [Desktop app OAuth client](https://console.cloud.google.com/auth/clients) and save the downloaded JSON as `server/data/google-desktop.json`. Only the [drive.file scope](https://developers.google.com/workspace/drive/api/guides/api-specific-auth) is requested. Keep the new PaperOne folder and all children private. Testing refresh tokens can [expire in seven days](https://developers.google.com/identity/protocols/oauth2#expiration). For longer use configure the consent screen for production.
3. Set `OPENROUTER_API_KEY` in `server/.env` using a dedicated key. The installer selects free models. OneAI requests share the account quota. Checkout stays disabled. No live Razorpay keys are copied.
4. From `server/`, install the deployment helper on a fresh Mac with Python 3.10+ and Bun. Skip the first two lines if the environment already exists.

```sh
python3 -m venv data/deploy-venv
data/deploy-venv/bin/python -m pip install -r scripts/requirements.txt
bun install --frozen-lockfile
bun run cloud:check
bun run cloud:test
bun run cloud:deploy
```

The check inspects files locally. Deployment validates the accounts and opens a Google approval window. It creates a private folder, provisions the Space, uploads the server and checks health and bootstrap. Use CPU Basic. For reauthorization run `bun run cloud:deploy --reauthorize` with the same Google account and OAuth client.

## After deployment

- Copy the verified HTTPS origin from `data/server-url.txt` into **PaperOne → Menu → Server Sync**. For a new Flutter build use `--dart-define=SOFTPREP_API_URL=https://YOUR-SPACE.hf.space`. An existing saved server preference takes priority.
- Open the origin plus `/admin`. Find the generated PaperAdmin password under `ADMIN_PIN` in `data/paperone-cloud.json`. Store a secure copy of this file, including the backup key, outside the computer. Never share it. Losing it can make encrypted backups unreadable.
- This starts an empty cloud database with default exam categories. It leaves the local SQLite database untouched. Publish a small free PDF and a paid PDF, check access from the app, restart the Space and verify both records persist. Question images use public app URLs. Paid PDFs pass through the purchase check.
- While the Space is awake it checks for a backup at startup and hourly. It tracks one successful encrypted SQL dump per UTC day for each configured Drive. The current limit is 64 MiB of SQL before compression. Check the folder, available space and Space logs. No automatic pruning. Files stored in Drive need their own backup. Download a dump into `server/data/` and run `bun scripts/decrypt.ts data/YYYY-MM-DD.sql.gz.enc` to produce a private SQL file. Test it in a new database before any restore.
- Free hosting can sleep. Database and Drive quotas can interrupt access. Test concurrent students and payment callbacks before a paid launch.
