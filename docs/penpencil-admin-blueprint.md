# PenPencil Admin (`admin-v2`) — UI & Workflow Blueprint

Read-only structural and UX specification captured from the live `admin-v2` admin panel DOM (`1710 × 960` desktop viewport) for reference when upgrading PaperAdmin (`server/admin/src/`). No cookies, tokens, personal user info, or proprietary data were captured.

---

## 1. Tech Stack & Layout Shell

- **UI Framework:** Angular `12.2.3` + Fuse Admin Shell (`light`, `theme-default`) + Angular Material + Ant Design (`ng-zorro-antd`) + Tailwind utility classes.
- **Shell Geometry:**
  - **Left Sidebar (`fuse-vertical-navigation`):** fixed `280px` wide, full height, dark slate `#0F172A`, white text, right hairline divider `inset -1px 0 0 rgba(241, 245, 249, 0.12)`.
  - **Top Header Bar:** `64px` high, `#FFFFFF`, subtle shadow `0 1px 3px rgba(0,0,0,0.1), 0 1px 2px rgba(0,0,0,0.06)`, left sidebar toggle, right page title / utility / logout buttons.
  - **Main Content Canvas:** `#F1F5F9` background, `#1E293B` body text, `Inter var` font at `14px` base.
  - **Right Edge Tab:** compact floating `assistant` tab (`48 × 82px`, `border-radius: 16px 0 0 16px`).
  - **Floating Action Buttons (FABs):** stacked bottom-right (`right: 16px`, `bottom: 16px` and `80px`), `56 × 56px` circular `#FF4081`.

### Design Tokens

| Token | Value | Usage |
| --- | --- | --- |
| `--fuse-primary` | `#4F46E5` (`50: #EEF2FF` → `900: #312E81`) | Primary brand indigo |
| `--fuse-accent` | `#64748B` (`50: #F8FAFC` → `700: #334155`) | Neutral surfaces & secondary text |
| Action Accent (Material) | `#FF4081` | `Add Section` pill, primary FABs (`add`, `note_add`) |
| Sidebar Surface | `#0F172A` | Left navigation drawer |
| Page Canvas | `#F1F5F9` | Main viewport backdrop |
| Card / Table Surface | `#FFFFFF` | Data tables, pills, topbar |
| Active Pill Tab | `rgba(51, 65, 85, 0.1)` bg, `#1E293B` text, `9999px` radius | `OBJECTIVE TEST` / `SUBJECTIVE TEST` / `AI EVALUATED TEST` |
| Outlined Action Button | `1px solid #CBD5E1`, `#3F51B5` text, `9999px` radius, `40px` h | `Refresh` |
| Draggable Section Pill | `#FFF` bg, `1px solid #000`, `24px` radius, `40px` h, `4px 12px` pad | Category sub-sections bar |
| Table Header Cell | `12px / 500`, `rgba(0,0,0,0.54)`, `border-bottom: 1px solid rgba(0,0,0,0.12)` | Uppercase column headers |
| Table Body Cell | `14px / 400`, `rgba(0,0,0,0.87)`, `8px 16px 8px 24px` pad | Data rows |
| Breadcrumb | `16px`, `arrow_forward_ios` chevron separator | `Programs > Program Details > Category > Test` |

---

## 2. Sidebar Navigation Architecture

| Top-Level Group | Sub-Items / Routes |
| --- | --- |
| **Configuration** | Profile (`/profile`), Preferences (`/preferences`), Student Form (`/student-form`) |
| **Users** | All Users (`/users`), Roles (`/roles`), Global User CMS (`/global-user-cms`), Gyaane User CMS (`/gyaane-user-cms`), Offline Centre Client (`/offline-centre-client`), Counsellor (`/counsellor`), Students (`/students`), QBG Users (`/qbg_users`), SST Users (`/sst-agents`), Block History (`/odyssey/block-history`) |
| **Application** | Programs (`/programs`), Subject Expertise (`/subject-expertise`) |
| **Management** | Batch Category (`/batch-category`), Margdarshak (`/margdarshak`) |
| **All Cohorts** | Cohort (`/cohort`), Meta *(nested group)* |
| **Batch Automation** | Announcement Automation, Announcement Jobs, Announcement Dashboard, Tags Automation, Multi Schedules Deletion, Schedule Transfer |
| **Video Player** | Configuration (`/video-player-quality`) |
| **Videos** | Drive To Secure Bulk (`/drive-secure-bulk`), Secure Videos (`/videos-tags`) |
| **Books** | Book Tags (`/book-tags`) |
| **Promotions** | PW Cash *(nested group)* |
| **Offline Centre** | Scholarship Test (`/scholarship-test`) |
| **Engagement** | Coach Marks (`/coach-marks`), Battleground (`/battleground`), Library (`/library`) |
| **External** | Multi Batch, Adobe Design (`/odyssey/adobe-design`) |
| **Quick Tools** | Image Link Gen (`/image-link-gen`), Deeplink Gen (`/deeplink-gen`), Banner Generator (`/banner-generator`) |
| **Lesson Creation** | Direct link (`/lesson/list`) |
| **Audit Scorecard Management** | Scorecard Dashboard, Escalation Management, Hierarchy Management, Working Days Configuration, BM Batch Subject Mapping |
| **YT Multiplier** | Direct link (`/yt-multiplier`) |

*(Role-gated empty groups visible in sidebar shell: Doubt, Studio, OTT, Cross-Sell, Feeds, SST, Pi Lens, Loan Buddies, Jobs.)*

---

## 3. Core Content & Test Management Workflow

```mermaid
flowchart LR
  A["Programs List<br/>(/programs)"] --> B["Program Details<br/>(6 Tabs)"]
  B -->|"Test Category tab"| C["Category Tests (v3)<br/>Objective / Subjective / AI"]
  C -->|"Draggable Section Pills"| D["Tests Table<br/>(Filter, Clone, Sync)"]
  D -->|"Edit / Add"| E["2-Step Test Stepper<br/>Basic Details -> Timing & Language"]
  D -->|"Bulk Upload QnA & Sets"| F["Excel + Images Zip<br/>+ Question Sets"]
  D -->|"Open Sections"| G["Test Sections<br/>(Display Order, Optional, Subject)"]
  G -->|"Open Questions"| H["Section Questions<br/>(+/- Marks, Difficulty, Type)"]
  D -->|"Preview"| I["Preview Modal<br/>Instructions, Syllabus, Qs"]
```

### Level 1 — Programs (`/programs?page=0&limit=20`)
- **Filters:** `Search by Name`, `Search by Class Name`.
- **Paginator:** `Items per page: 20` + `Refresh` pill button.
- **Columns:** `S.No.`, `NAME`, `CLASS`, `LANGUAGE`, `COUNTRY GROUP`, `IS KHAZANA`, `ACTIONS`.
- **Row Actions (`more_vert`):**
  - `Open Programs`
  - `Download Chapters`
  - `Program Log Dashboard`

### Level 2 — Program Details (`/programs/:programId/program-details/:tabIndex`)
6 horizontal tabs:

| Tab Index | Name | Table Columns / Purpose |
| --- | --- | --- |
| `0` | **Courses(Subject)** | `S.No.`, `LOGO`, `NAME`, `DISPLAY ORDER`, `DESCRIPTION`, `ACTIONS` |
| `1` | **Test Category** | Filters: `Search by Cohort`, `Search by Mode` (`ONLINE` / `OFFLINE` / `HOMEDELIVERY`), `Search by Name`. Columns: `[checkbox]`, `S.No.`, `NAME`, `DISPLAY ORDER`, `ACTIONS`. Row menu: `Edit Category`, `Delete Category`, `Open Tests - Growth + UX`, `Open Test Series`, `Upload Test Groups`. FABs: `add`, `note_add`. |
| `2` | **Question Tags** | `S.No.`, `NAME`, `TAG ID`, `ACTIONS` |
| `3` | **Modules** | `Search by Cohort`. Columns: `S.No.`, `MODULE NAME`, `DISPLAY ORDER`, `ACTIONS` |
| `4` | **Booklet** | `Search by Cohort`. Columns: `S.No.`, `NAME`, `ICON`, `DISPLAY ORDER`, `ACTIONS` |
| `5` | **Free Test and Test Series** | Submit form view |

### Level 3 — Test Categories v3 (`.../test-categories-v3/:activeTab`)
Example: `UPSC Daily Quiz`
- **3 Mode Pill Tabs:** `OBJECTIVE TEST` | `SUBJECTIVE TEST` | `AI EVALUATED TEST`
- **Draggable Sub-Section Bar:**
  - Reorderable pills (`drag_indicator` + section name + inline `edit` + `close`), e.g. `Current Affairs Quiz`, `Current Affairs Quiz (Part 02)`, `Static Quiz`, fallback `Other Tests`, plus pink **`Add Section`** button.
- **Filters & Toolbar:** `Search by Mode`, `Search by testId`, `Items per page: 20`, `Refresh`.
- **Objective Test Table Columns:**
  `[checkbox]`, `S.No.`, `NAME`, `TYPE`, `TEMPLATE`, `PRICE`, `RESULT RE-CALCULATE COUNT`, `TOTAL QUESTIONS`, `DISPLAY ORDER`, `CLONE TYPE`, `CLONED FROM`, `ACTIONS`
- **Subjective / AI Evaluated Columns:**
  `S.No.`, `NAME`, `TYPE`, `PRICE`, `CLONE TYPE`, `CLONED FROM`, `DISPLAY ORDER`, `ACTIONS`
- **Test Row Actions (`more_vert` — 10 actions):**
  1. `Copy Test Id`
  2. `Redirect to parent test`
  3. `Preview Test & Questions`
  4. `Download Questions`
  5. `Show Students`
  6. `Edit Test`
  7. `Open Sections`
  8. `Bulk Upload QnA & Sets`
  9. `Sync Test`
  10. `Delete Test`
- **Two FABs:** `add` (create test), `note_add` (quick/bulk test creation).

### Level 4a — Create / Edit Test Dialog (2-Step Stepper)
1. **Step 1 — `Select Basic Details`:**
   - `Name *` (text)
   - `Select Type *` (`Regular` | `Mock` | `MockAndRegular`)
   - `Test Category Modes *` (select)
   - `Select Template` (`PW` | `NTA` | `GATE/BANKING` | `SSC`)
   - `Select Test Category Section` (links test into a Level 3 pill section)
   - `Difficulty Level *` (`Easy` | `Medium` | `Hard`)
   - `Price *` (number)
   - `Select Currency *` (`INR` + `AED`, `QAR`, `SAR`, `BHD`, `KWD`, `OMR`, `SGD`, `MYR`, `UGX`, `TZS`, `NGN`)
   - `QBG is enabled` (checkbox)
   - `isNsat` (checkbox)
2. **Step 2 — `Select Timing and Language`:**
   - Schedule window, duration, and language configuration. *(Header becomes accessible after Step 1 validation.)*

### Level 4b — Preview Test & Questions Modal
Displays: Test title + type tag, language, Program Category, Created/Updated timestamps, Price, Difficulty Level, General Instructions (question count, duration, total marks), Test Instructions, Syllabus, and rendered Question list.

### Level 4c — Bulk Upload QnA & Sets (`.../bulk-upload`)
- **Tab 1 — `QUESTION UPLOAD`:**
  - `Download Sheet Format` button
  - Lock notice: *"After the test has begun, questions cannot be uploaded."*
  - `Enable QBG Question ID` toggle
  - `Upload Excel File *`
  - `Upload Images Zip File`
  - `Upload Questions` submit button
- **Tab 2 — `SETS`:**
  - `Number of Sets` input + `Add Sets` action
  - Table: `S.No.`, `SET`, `ACTIONS`

### Level 5 — Test Sections & Questions
- **Sections Page (`.../sections`):**
  - Columns: `S.No.`, `DISPLAY ORDER`, `NAME`, `IS OPTIONAL`, `STATUS`, `CREATED DATE`, `UPDATED DATE`, `ACTIONS`.
  - Row menu: `Edit Section`, `Open Questions`, `Copy Section Id`, `Delete Section`.
  - **Edit Section Dialog:** `Section Name *`, `Display Order *`, `Make Optional` (checkbox), `Select Subject *`, `Difficulty Level`.
- **Questions Page (`.../sections/:sectionId/questions`):**
  - Columns: `S.No.`, `TEXT`, `TYPE`, `QUESTION NO.`, `POSITIVE MARKS`, `NEGATIVE MARKS`, `DIFFICULTY LEVEL`, `ACTIONS`.
  - Controls: `Refresh`, `Items per page`, `add` FAB.

---

## 4. Key Workflow Patterns Worth Adopting in PaperAdmin (`server/admin/src/`)

| PenPencil Pattern | Why It Works | PaperAdmin Mapping (`React 19 + Radix + Tailwind`) |
| --- | --- | --- |
| Dark `#0F172A` sidebar + `#F1F5F9` canvas + `#4F46E5` primary | Clean visual hierarchy, low eye strain for heavy CRUD ops | Upgrade `main.tsx` shell layout + `style.css` tokens |
| `Program → Test Category → Sub-Section Pills → Test → Section → Questions` | Scales cleanly across Daily Quizzes, Full Mocks, and Subjects | Extend `Manage.tsx` hierarchy & breadcrumbs |
| Draggable sub-section pills (`Current Affairs Quiz`, `Static Quiz`, `Other Tests`) | Lets ops organize tests inside a category without extra pages | Add horizontal pill strip with reorder/rename/delete |
| 2-Step Test Create/Edit Stepper | Prevents overwhelming single-page forms | Split `Create.tsx` metadata into Basic Details + Timing/Language |
| Clone tracking (`CLONE TYPE`, `CLONED FROM`, `Redirect to parent`) | Huge time saver for daily recurring quizzes | Add clone metadata & "Clone from latest" in `Manage.tsx` |
| Dedicated Bulk Upload (`Excel + Images Zip`) + lock rule after test start | Fast safe authoring + prevents corrupting live attempts | Pair with existing `import.ts` (`read-excel-file` + `fflate`) |
| `Sync Test` + `Result Re-calculate Count` + `Preview` modal | Confidence before publishing & easy post-edit recovery | Surface sync status, attempt lock, and live preview dialog |

---

## 5. Implemented in PaperAdmin (`server/admin/src/`)

- **Shell & Theme (`style.css`, `main.tsx`):** Dark `#0F172A` sidebar (`252px`), `#4F46E5` Indigo active indicator, `64px` sticky topbar with breadcrumb & Refresh pill button, `#F1F5F9` canvas (with full dark-mode support), and `#FF4081` floating Create FAB.
- **Data Model & Helpers (`api.ts`, `paper.ts`, `import.ts`):** Added `template` (`Standard`/`NTA`/`SSC`/`GATE/BANKING`), `mode` (`ONLINE`/`OFFLINE`/`HYBRID`), `language` (`English`/`Hindi`/`Bilingual`), `categorySection`, `syllabus`, `displayOrder`, `clonedFrom`/`clonedFromId`/`cloneType`, `optionalSections`, `cloneDraft()`, `normalizeQuestions()`, and downloadable `milestoneTemplate` CSV header format.
- **Test Library (`Manage.tsx`):** Pill tabs (`All`/`Full mock`/`Sectional`/`Live`/`PYQ`/`Scheduled`), dynamic Category Section pill filter bar, search by title/Test ID/exam/series/section, pagination (`10/20/50/100`), Table/Card view toggle, `more_vert` row action menu (`Copy Test ID`, `Preview & Questions`, `Download CSV`, `Edit Test`, `Clone Test`, `Edit Description`, `Delete Test`), and full PenPencil-style **Preview Test & Questions Modal**.
- **Create / Edit / Clone Wizard (`Create.tsx`):** 3-step stepper (`1 Basic Details` → `2 Questions & Upload` → `3 Review`), clone banner, dual downloadable templates (`Standard CSV` + `Milestone Excel format`), `Editor` / `Table` view toggle, question status filters (`All`/`Needs fix`/`Ready`), reorder/duplicate/remove row actions, per-section timer & `Optional section` toggle.
- **Verified:** `bun test` (`4 pass, 0 fail`) and `bun run build` (`tsc --noEmit` + `studio.js` + `studio.css`).
