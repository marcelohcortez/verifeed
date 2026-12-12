# VeriFeed Design System

**VeriFeed** is a single-admin personal news verification web application and Progressive Web App (PWA). The interface pairs calm editorial news typography with structured operational controls for comparing original reporting against corroborating coverage across independent outlets.

---

## 1. Design Principles

1. **Originality and Clarity First**: Article pages display the original plain-text body without rewriting, constrained to an optimal reading measure (`65–75ch`) and relaxed line height (`1.75`) so long-form verification reads comfortably on both desktop and phone.
2. **Unboxed Metadata**: Story cards and feeds separate topic, source, and `dd/mm/yyyy` date with subtle typographic separators (`·`) rather than enclosing metadata in pill badges.
3. **Glanceable, Accessible Status**: Source health and run status badges combine a semantic hue, an explicit text label, and a distinct icon—never color alone.
4. **Single-Elevation Depth**: Flat surfaces separated by `1px` hairline borders. Cards are never nested inside cards.
5. **Dual-Theme Parity**: Every canvas, surface, border, and text token has a calibrated Light (Newsprint) and Dark (Obsidian Ink) pair.

---

## 2. Color System (60–30–10)

| Role | Token | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **60% Canvas** | `canvas` | `#FAF9F6` | `#0C0D10` | Application background |
| **30% Surface** | `surface` | `#FFFFFF` | `#14161B` | Cards, sidebar, modals, top bar |
| **30% Subtle Surface** | `surface-muted` | `#F2F0EB` | `#1E2128` | Secondary buttons, hover tracks |
| **Hairline Border** | `border` | `#E6E4DF` | `#232730` | 1px card, table, and section dividers |
| **Primary Ink** | `ink-primary` | `#141413` | `#F3F4F6` | Headlines, body prose, primary labels |
| **Muted Ink** | `ink-muted` | `#5E5C56` | `#9CA3AF` | Excerpts, timestamps, table headers |
| **10% Accent** | `accent` | `#1D4ED8` | `#3B82F6` | Primary CTAs, active nav, story links |

### Semantic Status Palette

| State | Light Text / Bg / Border | Dark Text / Bg / Border |
| :--- | :--- | :--- |
| **Healthy / Completed / Sent / Active** | `#15803D` / `#ECFDF5` / `#BBF7D0` | `#4ADE80` / `#052E16` / `#166534` |
| **Degraded / Partial / Not Done** | `#B45309` / `#FFFBEB` / `#FDE68A` | `#FBBF24` / `#451A03` / `#92400E` |
| **Offline / Failed / Error** | `#B91C1C` / `#FEF2F2` / `#FECACA` | `#F87171` / `#450A0A` / `#991B1B` |
| **Running** | `#1D4ED8` / `#EFF6FF` / `#BFDBFE` | `#60A5FA` / `#172554` / `#1E40AF` |
| **Untested / Queued / Paused / Not Sent** | `#52525B` / `#F4F4F5` / `#E4E4E7` | `#A1A1AA` / `#1E2028` / `#2E323D` |

---

## 3. Typography & Date Formatting

### Font Families
- **Display & Story Headlines**: `Fraunces` (weights `500`, `600`, `700`) with `text-wrap: balance`.
- **UI Controls & Body Prose**: `Plus Jakarta Sans` (weights `400`, `500`, `600`, `700`).
- **Tabular Data, URLs & Timestamps**: `JetBrains Mono` (`font-variant-numeric: tabular-nums`).

### Type Scale
- **Story Detail H1**: `28px` (mobile) → `36px–40px` (desktop), line-height `1.18`.
- **Page / Screen Title H1**: `24px–30px`, line-height `1.25`.
- **Section Heading H2**: `20px–22px`, line-height `1.3`.
- **Article Body Prose**: `16px–17px`, line-height `1.75`, max width `68ch`.
- **UI Label / Card Excerpt**: `14px`, line-height `1.5`.
- **Metadata / Table Caption**: `12px`, line-height `1.4`.

### Date & Time Format
- All dates strictly use **`dd/mm/yyyy`** (e.g., `11/12/2026`).
- Date-time stamps use **`dd/mm/yyyy HH:mm`** (e.g., `11/12/2026 07:04`).

---

## 4. Layout Shell & Breakpoints

- **Desktop (`>= 768px`)**:
  - Persistent collapsible and resizable left sidebar (`216px–320px` expanded, `72px` collapsed rail).
  - Contains VeriFeed wordmark, 6 primary navigation items (`Overview`, `Topics`, `Stories`, `Sources`, `Run history`, `Settings`), Design System link, theme toggle, PWA install trigger, and user menu with `Sign out`.
  - Main reading/workspace container capped at `1160px` (`max-w-[1160px]`) with `24px–32px` padding.
- **Mobile (`< 768px`)**:
  - Sticky compact top bar (`56px` height, `< 15%` viewport height) with slide-over navigation drawer trigger, current route title, and theme switch.
  - All touch targets enforce minimum **`44px × 44px`** hit areas.

---

## 5. Spacing, Radius & Elevation

- **Base Grid**: `4px` spacing rhythm (`12px`, `16px`, `20px`, `24px`, `32px`).
- **Container Radius**: `12px` (`rounded-xl`) for cards/tables; `8px` (`rounded-lg`) for inputs, buttons, and filter tabs; `6px` (`rounded-md`) for status badges.
- **Dialogs**: Centered modal on desktop (`rounded-xl`), bottom-aligned sheet (`rounded-t-2xl`) on mobile.

---

## 6. Shared Components Inventory

- **StatusBadge**: `rounded-md` badge with `14px` icon + text label for Source Health (`Healthy`, `Degraded`, `Offline`, `Untested`), Run Status (`Queued`, `Running`, `Completed`, `Partial`, `Failed`), and Topic State (`Active`, `Paused`).
- **Button**: `primary`, `secondary`, `outline`, `ghost`, and `danger` variants with inline spinner `loading` state.
- **ToggleSwitch**: Accessible `role="switch"` control for topic active/paused and source enabled/disabled states.
- **Form Fields**: `InputField`, `TextareaField`, and `SelectField` with inline validation error banners (`role="alert"`).
- **Dialogs**: `ModalDialog` (Escape & backdrop close) and `ConfirmDialog` for destructive delete confirmations.
- **Feedback & Async States**: `ToastContainer` (run started, saved, error, warning), `ListSkeleton`, `EmptyState`, and `ErrorState` with retry action.

---

## 7. PWA Specification

- **Manifest**: `display: "standalone"`, `start_url: "/"`, `scope: "/"`, `short_name: "VeriFeed"`.
- **Icons**:
  - `public/icon.svg` (crisp vector mark)
  - `public/pwa-192x192.png` (`purpose: "any"`)
  - `public/pwa-512x512.png` (`purpose: "any"`)
  - `public/pwa-maskable-512x512.png` (`purpose: "maskable"` with 15% safe-zone padding)
  - `public/apple-touch-icon.png` (`180×180` iOS Safari icon)
- **In-App Install & Offline**: `PWAInstallButton` handles `beforeinstallprompt` on Chromium/Desktop/Android and provides Safari Share-sheet guidance on iOS. `OfflineIndicator` alerts when `navigator.onLine` is false.
