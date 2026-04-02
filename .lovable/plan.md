

# Moneta — Finance Manager for College Students

A modern finance management app with light/dark theme toggle, inspired by the clean dashboard aesthetics from the reference images.

## Pages & Navigation

**Sidebar navigation** (collapsible on mobile) with these sections:
- **Dashboard** — Overview of balances, income vs expenses, spending chart
- **Accounts/Wallets** — Manage wallet categories (Cash, Bank, PayPal, etc.)
- **Transactions** — Add/view/filter income & expenses manually
- **Budgets** — Create spending envelopes (Food, Transport, Entertainment) with limits
- **Recurring** — Set up recurring transactions (rent, subscriptions) that auto-post monthly
- **Savings** — Monthly auto-savings feature + savings history
- **Goals** — Financial goals with progress tracking (e.g. "Save $500 by June")
- **AI Advisor** — Spending analysis & advice powered by AI
- **Settings** — Profile, currency selection, theme toggle

## Core Features

### 1. Dashboard
- Total balance across all wallets
- Income vs Expenses summary cards with % change
- Cash flow bar chart (monthly, like reference image 1)
- Spending by category donut chart
- Recent transactions table

### 2. Wallets & Budgets
- Create multiple wallets (Cash, Bank, PayPal, etc.) each with its own balance
- Create budget envelopes with spending limits per category
- Visual progress bars showing budget usage

### 3. Transactions
- Manual entry: amount, category, wallet, date, notes
- Income or expense toggle
- Search, filter by date/category/wallet
- Status indicators (pending/complete)

### 4. Recurring Transactions
- Set up repeating expenses/income (monthly, weekly)
- Auto-posts to transaction history on schedule
- Edit/pause/delete recurring items

### 5. Auto-Savings (Month End)
- At month end, calculates leftover balance (Income - Expenses)
- User can set a percentage of the leftover to save (default: 100%)
- Shows a confirmation prompt: "Save $X this month?" — user approves or adjusts
- Transfers approved amount to a dedicated "Monthly Savings" wallet
- Savings history with monthly breakdown

### 6. Financial Goals
- Create goals with target amount and deadline
- Track progress with visual indicators
- Link goals to savings contributions

### 7. AI Spending Advisor
- Analyzes spending patterns across categories
- Provides actionable tips (e.g. "You spent 40% more on food this month")
- Accessible via a dedicated page with chat-like Q&A interface

### 8. User Profile & Auth
- Email/password signup & login via Supabase
- Profile: name, avatar, college, year
- User-selectable currency (USD, PKR, EUR, GBP, etc.)
- Light/dark theme toggle

## Design Direction
- Clean, card-based layout inspired by the Moneta reference (image 1)
- Dark mode inspired by the Masaasi reference (image 2) with glassmorphism touches
- Smooth transitions between themes
- Recharts for all charts (bar, donut)
- Mobile-responsive sidebar that collapses to a bottom nav or hamburger

## Tech Stack
- React + TypeScript + Tailwind + shadcn/ui
- Supabase (Lovable Cloud) for auth, database, and edge functions
- Recharts for data visualization
- Lovable AI Gateway for the spending advisor

