# PaperOne — Soft Neumorphic EdTech App & PaperOne Studio CMS

A soft neumorphic EdTech platform (inspired by Testbook & Physics Wallah) featuring:

- **Flutter Student App** (`lib/main.dart`) — First-time Cohort Onboarding (`JEE`, `NEET`, `SSC`, `UPSC`), Soft UI Light/Dark & System Auto theme, Haptic Feedback, App Settings, Live Batches & Lecture Player (`Summary | Live Poll | Live Chat`), Mock Test CBT engine with Pre-Test Briefing, Auto-Fullscreen, Anti-Cheat guards, `FLAG_SECURE` (Android) / `UIScreen` capture shield (iOS), 3-tab Result / Solutions / Leaderboard Podium, Mistake Notebook, Custom Test Generator, Pass Pro modal, AI Instant Doubt Solver, and Parent Report View.
- **Separate Flutter PaperOne Studio CMS** (`lib/main_admin.dart`) — Desktop-responsive sidebar (`>= 900px`) and mobile layout with a private admin PIN, batch PDF uploads and purchase approvals, bulk CSV/demo photo ZIP import, A–D answer key review, and published test manager.
- **Bun + Hono Website & SQLite API Server** (`server/`) — Serves the responsive **Student Web App** (`/`) and **Desktop + Mobile PaperOne Studio CMS** (`/admin`) backed by persistent `bun:sqlite` REST APIs (`/api/health`, `/api/cohorts`, `/api/bootstrap`, `/api/tests`, `/api/announcement`, `/api/policy`, `/api/flags`, `/api/doubts`).

## Batch payments

[Set up Razorpay and automatic batch access](server/README.md#razorpay-checkout). Checkout stays disabled until the gateway is configured on the server.

## Quick Start

### 1. Flutter Student App
```bash
flutter pub get
flutter run
```

### 2. Separate Flutter PaperOne Studio App
```bash
flutter run -t lib/main_admin.dart
```
Studio checks your private PIN against the running server. Set `ADMIN_PIN` or open the generated `server/data/admin-pin.txt` on the server machine. See [paid study access](server/README.md#paid-study-access) for buyer verification, encrypted downloads and revocation.

### 3. Bun + Hono Desktop & Mobile Website + API
```bash
cd server
bun install
bun run dev
```
- Student Web App: `http://localhost:3000/`
- PaperOne Studio CMS (Desktop & Mobile): `http://localhost:3000/admin`
- API Health: `http://localhost:3000/api/health`

## Build & Verify
```bash
flutter analyze
flutter test
flutter build web --release
flutter build apk --release
```
