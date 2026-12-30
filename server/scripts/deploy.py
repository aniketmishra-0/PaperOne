"""Prepare PaperOne cloud credentials or deploy to a supported Docker Space."""
from pathlib import Path
import os
import json
import secrets
import shutil
import sys
import tempfile
import time
import re
import traceback
from dotenv import dotenv_values

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
INPUT = ROOT / ".paperone.env"
DESKTOP = DATA / "google-desktop.json"
STATE = DATA / "paperone-cloud.json"
SCOPE = "https://www.googleapis.com/auth/drive.file"
os.umask(0o077)


def save(state):
    tmp = STATE.with_suffix(".tmp")
    tmp.write_text(json.dumps(state, indent=2))
    tmp.chmod(0o600)
    tmp.replace(STATE)


def bundle(dest):
    for name in ("Dockerfile", "package.json", "bun.lock", "tsconfig.json", ".dockerignore"):
        shutil.copyfile(ROOT / name, dest / name)
    for name in ("src", "public"):
        for path in (ROOT / name).rglob("*"):
            if path.is_symlink():
                sys.exit("Remove symbolic links from the server bundle.")
            if path.is_file() and (path.relative_to(ROOT).as_posix()=="public/manrope-license.txt" or path.relative_to(ROOT).as_posix() in ("src/scanOCR.py", "src/smart_ocr.py") or path.suffix == ".ts" or path.name == "bundled-keys.json" or
                                   (path.is_relative_to(ROOT / "public/site/_next/data") and path.suffix == ".json") or
                                   (name == "public" and path.suffix in (".js", ".html", ".css", ".png", ".svg", ".woff2", ".webp")) or
                                   re.fullmatch(r"public/notes/n-[1-4]\.pdf", str(path.relative_to(ROOT)))):
                if path.name.startswith((".", "client_secret")):
                    continue
                target = dest / path.relative_to(ROOT)
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(path, target)
    shutil.copyfile(ROOT / "scripts/space.md", dest / "README.md")


def connect_google(state, client, second=False, expected=None, renew=False):
    from google_auth_oauthlib.flow import InstalledAppFlow
    from google.oauth2.credentials import Credentials
    from google.auth.transport.requests import AuthorizedSession
    token_key = "GOOGLE_SECOND_REFRESH_TOKEN" if second else "GOOGLE_REFRESH_TOKEN"
    folder_key = "GOOGLE_SECOND_FOLDER_ID" if second else "GOOGLE_DRIVE_FOLDER_ID"
    owner_key = "second_owner" if second else "primary_owner"
    refresh = state.get(token_key)
    if not refresh or renew:
        flow = InstalledAppFlow.from_client_config({"installed": client}, [SCOPE], autogenerate_code_verifier=True)
        hints = {"login_hint": expected} if expected else {}
        print("Waiting for the " + ("second" if second else "primary") + " Drive account.", flush=True)
        creds = flow.run_local_server(host="127.0.0.1", port=0, prompt="consent",
                                      timeout_seconds=600, authorization_prompt_message="Approve Drive access in the browser.", **hints)
        if not creds.refresh_token:
            sys.exit("Offline authorization missing. Retry Google sign-in.")
        refresh = creds.refresh_token
    credentials = Credentials(None, refresh_token=refresh,
        token_uri="https://oauth2.googleapis.com/token", client_id=client["client_id"],
        client_secret=client["client_secret"])
    session = AuthorizedSession(credentials)
    base = "https://www.googleapis.com/drive/v3/files"
    about = session.get("https://www.googleapis.com/drive/v3/about",
                        params={"fields":"user(permissionId,emailAddress)"},timeout=25)
    about.raise_for_status()
    user = about.json().get("user",{})
    owner = user.get("permissionId")
    if not owner or (expected and user.get("emailAddress","").lower()!=expected.lower()):
        sys.exit("Unexpected Google account. Choose the requested Gmail address.")
    if state.get(owner_key,owner)!=owner or state.get("primary_owner" if second else "second_owner")==owner:
        sys.exit("Use the original, distinct Google account for this Drive.")
    folder = state.get(folder_key)
    if not folder:
        res = session.post(base, json={"name": "PaperOne", "mimeType": "application/vnd.google-apps.folder"}, timeout=25)
        res.raise_for_status()
        folder = res.json()["id"]
    root = session.get(base + "/" + folder,
                       params={"fields": "mimeType,shared,trashed,ownedByMe"}, timeout=25)
    root.raise_for_status()
    meta = root.json()
    if (meta.get("mimeType") != "application/vnd.google-apps.folder" or
            meta.get("shared") is not False or meta.get("trashed") is not False or
            meta.get("ownedByMe") is not True):
        sys.exit("PaperOne needs a private, active Drive folder owned by you.")
    # A mistaken account selection must not replace working credentials.
    state.update({token_key:refresh,folder_key:folder,owner_key:owner})
    save(state)
    print("Private " + ("second" if second else "primary") + " Drive folder verified.", flush=True)


def main():
    DATA.mkdir(exist_ok=True)
    config = dotenv_values(INPUT, interpolate=False)
    local = dotenv_values(ROOT / ".env", interpolate=False)
    export = "--render-env" in sys.argv
    replace_vp = "--replace-vp" in sys.argv
    needed = ["TURSO_DATABASE_URL", "TURSO_AUTH_TOKEN"]
    if not export:
        needed.append("HF_TOKEN")
    missing = [key for key in needed if not config.get(key)]
    prepare = "--prepare" in sys.argv
    if prepare and export:
        sys.exit("Authorize Google Drive before exporting settings.")
    if not prepare and not DESKTOP.exists():
        missing.append("data/google-desktop.json")
    if not local.get("OPENROUTER_API_KEY"):
        missing.append("OPENROUTER_API_KEY in .env")
    with tempfile.TemporaryDirectory() as tmp:
        dest = Path(tmp)
        bundle(dest)
        print("Server package ready.", flush=True)
        if missing:
            sys.exit("Missing " + ", ".join(missing))
        INPUT.chmod(0o600)
        if not prepare:
            DESKTOP.chmod(0o600)
            client = json.loads(DESKTOP.read_text()).get("installed", {})
            if not client.get("client_secret") or client.get("auth_uri") != "https://accounts.google.com/o/oauth2/auth" or client.get("token_uri") != "https://oauth2.googleapis.com/token":
                sys.exit("Download a Google Desktop app OAuth JSON from Google Cloud.")
        db_url = config["TURSO_DATABASE_URL"].replace("libsql://", "https://").rstrip("/")
        if not re.fullmatch(r"https://[a-z0-9.-]+\.turso\.io", db_url):
            sys.exit("Check the Turso URL.")
        state = json.loads(STATE.read_text()) if STATE.exists() else {}
        if "--connect-drive" in sys.argv:
            if prepare or export or "--deploy" in sys.argv:
                sys.exit("Connect the Drive separately from deployment.")
            target = next((v.split("=",1)[1] for v in sys.argv if v.startswith("--account=")), None)
            if not target:
                sys.exit("Supply --account=your-Google-address for account verification.")
            second = "--second" in sys.argv
            if second and not state.get("primary_owner"):
                sys.exit("Verify the primary Drive first.")
            connect_google(state,client,second,target,"--reauthorize" in sys.argv)
            return
        if prepare and state.get("space") and (state.get("GOOGLE_REFRESH_TOKEN") or state.get("space")!="punepcmc/VP"):
            sys.exit("This Space is already initialized. Use --deploy to connect Drive.")
        if "--deploy" not in sys.argv and not prepare and not export:
            print("Local configuration present. Use --deploy to authorize and deploy.")
            return
        import requests
        if not export:
            from huggingface_hub import HfApi
            api = HfApi(endpoint="https://huggingface.co", token=config["HF_TOKEN"])
            owner = api.whoami()["name"]
            repo = "punepcmc/VP" if replace_vp else state.get("space", owner + "/paperone")
            if repo not in (owner + "/paperone", owner + "/VP") or (repo.endswith("/VP") and owner != "punepcmc"):
                sys.exit("Unexpected Space owner or name.")
            if state.get("space") and state["space"] != repo:
                sys.exit("Hugging Face account changed. Check your token.")
            if not replace_vp and not state.get("space") and api.repo_exists(repo_id=repo, repo_type="space"):
                sys.exit("A Space named paperone already exists. Stopping to preserve it.")
        if state.get("database", db_url) != db_url:
            sys.exit("Turso database changed. Check the selected database.")
        check = requests.post(db_url + "/v2/pipeline", timeout=20, allow_redirects=False,
            headers={"Authorization": "Bearer " + config["TURSO_AUTH_TOKEN"]},
            json={"requests":[{"type":"execute","stmt":{"sql":"SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"}},{"type":"close"}]})
        check.raise_for_status()
        tables = check.json()["results"][0]["response"]["result"]["rows"]
        if "database" not in state and tables:
            sys.exit("Use a new empty Turso database for PaperOne.")
        if not prepare:
            connect_google(state, client, renew="--reauthorize" in sys.argv and "--second" not in sys.argv)
            if state.get("GOOGLE_SECOND_REFRESH_TOKEN") or "--second" in sys.argv:
                connect_google(state, client, second=True, renew="--reauthorize" in sys.argv and "--second" in sys.argv)
        state["database"] = db_url
        state.setdefault("ADMIN_PIN", secrets.token_urlsafe(20))
        state.setdefault("BACKUP_KEY", secrets.token_hex(32))
        save(state)
        values = {key: state[key] for key in ("ADMIN_PIN", "BACKUP_KEY")}
        if not prepare:
            values.update(GOOGLE_REFRESH_TOKEN=state["GOOGLE_REFRESH_TOKEN"], GOOGLE_DRIVE_FOLDER_ID=state["GOOGLE_DRIVE_FOLDER_ID"],
                          GOOGLE_CLIENT_ID=client["client_id"], GOOGLE_CLIENT_SECRET=client["client_secret"])
            if state.get("GOOGLE_SECOND_REFRESH_TOKEN"):
                values.update(GOOGLE_SECOND_REFRESH_TOKEN=state["GOOGLE_SECOND_REFRESH_TOKEN"],
                              GOOGLE_SECOND_FOLDER_ID=state["GOOGLE_SECOND_FOLDER_ID"])
        values.update(PAPERONE_CLOUD="1",
                      TURSO_DATABASE_URL=db_url, TURSO_AUTH_TOKEN=config["TURSO_AUTH_TOKEN"],
                      OPENROUTER_API_KEY=local["OPENROUTER_API_KEY"], OPENROUTER_MODEL="openrouter/free")
        optional_keys = ("PAPERONE_REDIS_URL", "FACULTY_PIN", "REVIEWER_PIN",
                         "OPENROUTER_VISION_MODEL", "OPENROUTER_VERIFY_MODEL",
                         "ONEAI_WORKER_TOKEN", "ONEAI_MATH_ENGINE",
                         "GOOGLE_AUTH_CLIENT_ID", "GOOGLE_OAUTH_WEB_CLIENT_ID",
                         "GOOGLE_IOS_CLIENT_ID", "GOOGLE_ANDROID_CLIENT_ID",
                         "ADMIN_GOOGLE_EMAILS", "FACULTY_GOOGLE_EMAILS", "REVIEWER_GOOGLE_EMAILS",
                         "ADMIN_ALLOW_PIN_FALLBACK",
                         "RESEND_API_KEY", "BREVO_API_KEY", "AUTH_EMAIL_FROM", "AUTH_SMS_ENABLED",
                         "MSG91_AUTH_KEY", "MSG91_TEMPLATE_ID", "FAST2SMS_API_KEY",
                         "TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_FROM")
        for key in optional_keys:
            if key.startswith(("MSG91_", "TWILIO_", "FAST2SMS_")) and local.get("AUTH_SMS_ENABLED") != "1":
                continue
            if local.get(key):
                values[key] = local[key]
        values["PAPERONE_STORAGE_PENDING"] = "1" if prepare else "0"
        if export:
            if any(any(c in value for c in "\r\n") for value in values.values()):
                sys.exit("Remove unexpected line breaks from credentials.")
            private_env = DATA / "paperone-render.env"
            private_env.write_text("".join(f"{key}={value}\n" for key,value in values.items()))
            private_env.chmod(0o600)
            print("Render settings prepared in data/paperone-render.env. Keep private.")
            return
        if repo == "punepcmc/VP":
            from huggingface_hub import CommitOperationAdd, CommitOperationDelete
            info = api.space_info(repo)
            if info.sdk != "docker" or info.runtime.requested_hardware != "cpu-basic":
                sys.exit("Check the VP Space Docker hardware before updating.")
            if not state.get("space") and info.sha != "9a0e2d50cab0ae20ece1f3ab13cde526041f943b":
                sys.exit("The VP Space changed before replacement.")
            if state.get("space") and info.sha != state.get("space_revision"):
                sys.exit("The Space was updated externally. Check the revision.")
            docker = dest / "Dockerfile"
            docker.write_text(docker.read_text().replace("3000", "7860").replace("src/index.ts","src/space.ts"))
            readme = dest / "README.md"
            readme.write_text(readme.read_text().replace("app_port: 3000", "app_port: 7860"))
            files = {str(f.relative_to(dest)): f for f in dest.rglob("*") if f.is_file()}
            operations = [CommitOperationDelete(path_in_repo=f.rfilename) for f in info.siblings
                          if f.rfilename not in files and f.rfilename != ".gitattributes"]
            operations.extend(CommitOperationAdd(path_in_repo=name,path_or_fileobj=path) for name,path in files.items())
            revision = api.create_commit(repo_id=repo, repo_type="space", operations=operations,
                parent_commit=info.sha, commit_message="Deploy PaperOne and PaperAdmin")
            code_only = prepare and state.get("space") == repo
            state.update(space=repo,space_revision=revision.oid)
            save(state)
            if not code_only:
                api.add_space_secret(repo_id=repo,key="PAPERONE_CONFIG",value=json.dumps(values,separators=(",",":")))
        elif "space" not in state:
            api.create_repo(repo_id=repo, repo_type="space", space_sdk="docker", private=False,
                            space_secrets=[{"key":k,"value":v} for k,v in values.items()])
            state["space"] = repo
            save(state)
        else:
            for key in optional_keys:
                if local.get(key) == "":
                    api.delete_space_secret(repo_id=repo, key=key)
            for key, value in values.items():
                api.add_space_secret(repo_id=repo, key=key, value=value)
        if repo != "punepcmc/VP":
            api.upload_folder(repo_id=repo, folder_path=tmp, repo_type="space", commit_message="Deploy PaperOne server")
        print("Uploaded to https://huggingface.co/spaces/" + repo, flush=True)
        for _ in range(60):
            info = api.space_info(repo)
            host = getattr(info, "host", None)
            if host and info.runtime and info.runtime.stage == "RUNNING" and (repo != "punepcmc/VP" or info.runtime.raw.get("sha") == state["space_revision"]):
                url = "https://" + host.removeprefix("https://").rstrip("/")
                try:
                    health = requests.get(url+"/api/health",timeout=10).json()
                    if health.get("cloud") and health.get("storagePending") is prepare and requests.get(url+"/api/bootstrap",timeout=10).ok:
                        print("Verified PaperOne. Server URL",url,"PaperAdmin",url+"/admin")
                        (DATA / "server-url.txt").write_text(url)
                        return
                except (requests.RequestException, ValueError):
                    pass
            time.sleep(10)
        sys.exit("Upload finished. Check Space logs before connecting the app.")


if __name__ == "__main__":
    try:
        main()
    except Exception as err:
        status = getattr(getattr(err, "response", None), "status_code", "")
        if status == 402:
            sys.exit("Provider requires a paid plan. Deployment stopped without purchasing.")
        sys.exit(f"Setup stopped at line {next(f.lineno for f in reversed(traceback.extract_tb(err.__traceback__)) if f.filename == __file__)} ({type(err).__name__} {status}). No secrets printed.")
