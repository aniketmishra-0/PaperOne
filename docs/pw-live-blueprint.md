# PW.live (`study-v2`) — Student UI & Workflow Blueprint

Read-only structural and UX specification captured from the live `study-v2` student portal (`1710 × 960` desktop viewport) for reference when polishing PaperOne's Student Website (`server/student/`) and Flutter App (`lib/`). No personal user info, cookies, tokens, or account identifiers were captured.

---

## 1. Visual Design Tokens

| Token | Value | Usage |
| --- | --- | --- |
| Primary Brand Violet | `#5A4BDA` (`rgb(90, 75, 218)`) | Active nav states, primary highlights, badges |
| Soft Active Tint | `#F1EFFF` (`rgb(241, 239, 255)`) | Selected nav items, icon wells, soft badges |
| Sidebar Surface | `#FFFFFF` (`240px` wide) | Clean light navigation rail |
| Primary Text | `#3D3D3D` | Headings, card titles, button text |
| Muted Group Labels | `#757575` (`12px` uppercase) | Sidebar group headers |
| Button Border | `1px solid #D9DCE1` (`6px` radius) | Outlined `View Now` actions |
| Language Badge Surface | `#F8F8F8` (`12px / 600`) | Compact `En` / `हि` pill badges |
| Base Typography | `RedditSans`, `16px` | Clean, highly legible body & headings |

---

## 2. Student Sidebar Information Architecture

| Group | Items |
| --- | --- |
| **LEARN ONLINE** | Study, Pi (AI), Library |
| **STUDY PACKS** | Batches, Test Series, My Test, Scholarship |
| **OFFLINE** | Centres |
| **EXPLORE** | Store, Books, Career Pass, Upskilling |
| **MORE** | Refer & Earn, Help & Support, About us, Privacy Policy |

---

## 3. Library / Daily Current Affairs Summary Flow

Route pattern: `/study-v2/library/books/:bookId?title=...`

- **Top Filter Bar (3 compact dropdowns):** `Language` | `Year` | `Month`
- **Card Grid Layout:**
  - Date title (e.g. `24 December 2026`)
  - Subject / Category subtitle (`Hindi Current Affairs` / `English Current Affairs`)
  - Compact language chip (`En` / `हि`)
  - Single clear CTA: **`View Now`** (outlined button, opens PDF viewer cleanly)

---

## 4. Test Series Flow (`/study-v2/test-series`)

- **Top Bar:** Page title (`Test Series`) + `My Tests` count button
- **Filter Bar:** `Type` | `Mode` | `Filters`
- **Section Heading:** `Recommended (N)`
- **Rich Test Series Card Pattern:**
  - Title + metadata pills (`English/Hindi - Online`, `NEW`)
  - Short 1-2 line description
  - **Structured Count Breakdown** (e.g., `68 Daily Tests · 6 Subject Completion Tests · 5 Current Affairs Tests · 14 FLTs`)
  - Validity / schedule label
  - Dual CTA: **`EXPLORE`** (details/syllabus) + primary action button

---

## 5. High-Impact Patterns Mapped to PaperOne

| PW.live Pattern | PaperOne Website (`server/student/`) | PaperOne Flutter App (`lib/`) |
| --- | --- | --- |
| `Language · Year · Month` filters in Library | Add compact `Search / Language / Month` filters + clean `En`/`हि` chips & `View Now` cards in `/study/library` | Mirror subject/language filters cleanly in notes/library views |
| `My Tests` quick shortcut + `Type · Mode · Filters` | Catalog already has `Exam`, `Type`, `Free`, `PYQ`, **Category Sections**; add `Language` & `Mode` visibility cleanly | `tests_screen.dart` already groups by `categorySection` + shows `template` & `language` chips |
| Crisp `#5A4BDA` / `#F1EFFF` palette clarity | Compatible with existing Indigo `#4F46E5` PaperAdmin theme & clean light/dark student theme | Keep SoftTheme calm surfaces + high-contrast metadata chips |
| Structured Test Breakdown & Syllabus | `Outline.tsx` shows subject question distribution bars + `Optional` tag + `Syllabus` | `test_briefing_screen.dart` shows subject pattern table + `Optional` tag + `Syllabus` |
