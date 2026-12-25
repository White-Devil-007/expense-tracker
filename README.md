# Personal Ledger

An offline-first personal finance, budgeting, and savings tracker built with **Expo**, **React Native**, **Expo Router**, **SQLite**, and **Zustand**. All data lives locally on the device in SQLite with INR (`₹`) integer-paise precision and full CSV/JSON backup support.

## Features

### Expense Tracking (`Track` tab)
- **Summary Header**: Shows today's personal spend, safe daily limit for the remainder of the month, monthly spend vs. budget, and weekly (Mon–Sun) spend vs. budget.
- **Quick Entry Card**: Log expenses with amount (`₹`), payment mode (`UPI`, `CARD`, `CASH`), category, optional note, date picker (`Today`, `Yesterday`, or calendar modal), and a **Split / Reimbursable** toggle (excluded from personal spend totals and budgets).
- **Quick Log Presets**: Horizontal one-tap chips for frequent purchases (seeded with `Tea / Coffee`, `Metro / Auto`, and `Lunch`).
- **Due Recurring Bills**: Surfaces bills whose due day (`1–28`) has passed for the current month with a one-tap **Log Now** action.
- **Daily Grouped Feed**: Transactions grouped by local date with daily personal totals; tap any row to edit or delete it.
- **Floating Save Dock**: Single tap opens the **Quick Save** modal to top up a savings goal; double tap opens the full **Savings Goals** screen.

### Savings Wallets & Priority Coverage (`Savings` tab)
- Manage multiple savings wallets with deposits, withdrawals, quick-deposit chips (`₹500`, `₹1,000`, `₹2,000`), and editable descriptions.
- Automatically computes sequential priority-based goal coverage (`high` → `medium` → `low`) using total wallet savings, labeling each goal as **Can Satisfy**, **Partial**, **Waiting**, or **Already Funded** along with any unallocated balance.

### Savings Goals (`/goals`)
- Create, edit, and delete savings goals with target amount, saved amount, description, and priority (`high`, `medium`, `low`).
- Add quick top-ups directly to individual goals.

### Spend Insights (`Insights` tab)
- Browse month by month with **Personal Spend** and **Daily Average** KPIs.
- Displays excluded split/reimbursable spend for the selected month when present.
- **Monthly & Weekly Spend Pace** bars compare budget usage against elapsed time (`On Pace`, `% Ahead of Pace`, `% Under Pace`, or `Over Budget`).
- Breakdown charts for **Spending by Category** and **Payment Modes** with totals, shares, and entry counts.

### Settings, Automation & Backups (`Settings` tab)
- Configure editable **Monthly Budget** (default `₹25,000`) and **Weekly Budget** (default `₹6,000`); set either to `0` to disable its limit.
- Create and delete **Quick Log Presets** and **Recurring Bills**.
- **Export CSV**: Generates `ledger-export-YYYY-MM-DD.csv` via the native share sheet.
- **Export / Import JSON Backup**: Saves or restores the complete ledger (`schemaVersion: 1`, `ledger-backup-YYYY-MM-DD.json`) inside an exclusive SQLite transaction.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | [Expo](https://expo.dev/) `~58.1.1` / React Native `0.88.1` / React `19.3.0` |
| Navigation | [Expo Router](https://docs.expo.dev/router/introduction/) `~58.0.34` (typed routes enabled) |
| Local Database | `expo-sqlite` `~58.0.18` (WAL mode, foreign keys enabled) |
| State Management | [Zustand](https://zustand-demo.pmnd.rs/) `^5.1.0` |
| File I/O & Sharing | `expo-file-system`, `expo-document-picker`, `expo-sharing` |
| Icons & UI | `lucide-react-native`, `react-native-svg`, `react-native-reanimated` |
| Language | TypeScript `~6.0.3` (strict mode) |

## Data & Architecture

- **Database file**: `finance_ledger.db` (initialized in `src/db/client.ts` before hiding the splash screen).
- **Integer-paise currency storage**: All monetary values are stored as integer paise (`1 INR = 100 paise`) to eliminate IEEE-754 floating-point drift, with formatting/parsing helpers in `src/services/format.ts`.
- **SQLite tables**:
  - `categories` — 8 seeded categories (`Food`, `Transport`, `Groceries`, `Bills`, `Shopping`, `Health`, `Leisure`, `Other`)
  - `transactions` — indexed by `created_at DESC` and `category_id`
  - `presets` — one-tap expense templates
  - `recurring_bills` — monthly recurring bills tracking `last_logged_month`
  - `settings` — key/value store (`monthly_budget_paise`, `weekly_budget_paise`, `seeded_v1`)
  - `savings_goals` — prioritized goals with target and saved amounts
  - `savings_wallets` — named savings wallets with running balances
- **State flow**: UI screens read from and dispatch actions to `useFinanceStore` (`src/store/useFinanceStore.ts`), which persists mutations through `src/db/repositories.ts` and refreshes computed period metrics (today, week, selected month, category/payment breakdowns).
- **Design tokens**: `src/theme/tokens.ts` defines spacing, radii, tabular numerals (`tabular-nums`), and colors anchored on **Sanzo Wada Combination #139** (`#051230` Deep Indigo, `#97acc8` Salvia Blue, `#b6bfc1` Neutral Gray) paired with high-contrast neutral surfaces.

## Project Structure

```text
.
├── app/
│   ├── _layout.tsx              # Root stack, font & DB initialization, splash screen
│   ├── goals.tsx                # Savings Goals management screen (/goals)
│   ├── +html.tsx                # Web HTML shell
│   ├── +not-found.tsx           # Fallback route
│   └── (tabs)/
│       ├── _layout.tsx          # Bottom tab navigator (Track, Savings, Insights, Settings)
│       ├── index.tsx            # Track screen (quick entry, presets, due bills, feed)
│       ├── savings.tsx          # Savings wallets & priority goal coverage
│       ├── insights.tsx         # Monthly KPIs, pace bars, category & mode breakdowns
│       └── settings.tsx         # Budgets, presets, recurring bills, CSV/JSON backups
├── src/
│   ├── components/              # Feature UI components & modals
│   │   ├── CategoryIcon.tsx
│   │   ├── DatePickerModal.tsx
│   │   ├── EditTransactionModal.tsx
│   │   ├── InstaSaveModal.tsx
│   │   ├── PaceBar.tsx
│   │   ├── QuickEntryCard.tsx
│   │   ├── SummaryHeader.tsx
│   │   └── TransactionRow.tsx
│   ├── db/
│   │   ├── client.ts            # SQLite connection, schema init, ID helper
│   │   ├── repositories.ts      # CRUD queries, metrics aggregation, backup/restore
│   │   └── seed.ts              # First-run default categories, presets, and budgets
│   ├── services/
│   │   ├── backup.ts            # CSV export, JSON backup export/import
│   │   ├── format.ts            # INR formatting, paise parsing, date window helpers
│   │   └── goalAllocation.ts    # Priority-order goal coverage algorithm
│   ├── store/
│   │   └── useFinanceStore.ts   # Zustand store bridging UI and repositories
│   ├── theme/
│   │   └── tokens.ts            # Colors, spacing, radii, typography tokens
│   └── types/
│       └── finance.ts           # Shared TypeScript interfaces and types
├── assets/                      # Fonts (Space Mono) and app/splash/adaptive icons
├── components/                  # Template platform hooks (color scheme, client-only)
├── constants/                   # Template theme colors
├── app.json                     # Expo app config ("Personal Ledger", com.personal.ledger)
├── eas.json                     # EAS Build profiles (development, preview, production)
├── package.json
└── tsconfig.json
```

## Getting Started

### Prerequisites
- Node.js (LTS recommended) and `npm`
- [Expo Go](https://expo.dev/go) on a physical device, an Android emulator / iOS simulator, or a dev build

### Installation & Running

```bash
npm install
npm start
```

Platform shortcuts:

```bash
npm run android   # Start Expo targeting Android
npm run ios       # Start Expo targeting iOS
npm run web       # Start Expo web bundler
```

### Typecheck & Diagnostics

```bash
npx tsc --noEmit
npx expo-doctor
```

> **Note:** Native `ios/` and `android/` directories are gitignored (Continuous Native Generation). Configure native settings through `app.json` and config plugins.

## Building with EAS

`eas.json` defines three build profiles:

- `development` — internal development client (`developmentClient: true`)
- `preview` — internal Android APK
- `production` — Android App Bundle (`.aab`)

Run with:

```bash
npx eas-cli@latest build --profile preview --platform android
```

## License

Licensed under the [MIT License](./LICENSE).
