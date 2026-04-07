# Project Constitution

## Data Schemas
- **Wallet Schema:** Balance, Owner.
- **Transaction Schema:** Amount, type (income/expense), category, date, recurring flag.
- **Savings Schema:** Multiple independent "pots" per wallet, target amounts, current saved amounts.
- **Recurring Schema:** Both Income and Expenses, frequency, amount.
- **AI Advisor Schema:** Rule-sets mapping current financial state to actionable insights.

## Behavioral Rules
- **UI/UX Aesthetics:** Premium "Smart Wallet" feel. Dynamic, live currency formatting in all input fields (`CurrencyInput`).
- **Precision:** Deterministic math for transactions; do not lose state on browser refreshes.
- **AI Tone:** The AI Advisor should be helpful, precise, providing live and account-specific financial insights without hallucinating specific numbers.

## Architectural Invariants
- **Source of Truth:** A centralized persistent global state (DB/Supabase) mapped to the frontend store that survives browser refreshes. Data must be dynamically reflected.
- **B.L.A.S.T Protocol:** All new features must have schema definitions upfront before writing UI components.
