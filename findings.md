# Findings & Discoveries

## Research Notes
- **Project Identity:** Student Smart Wallet (formerly Moneta).
- **Core Requirements:** Fully persistent multi-user system, AI Advisor, live currency formatting, multiple savings pots, recurring income/expenses.

## Blueprint Discovery Answers
1. **North Star:** Transform the application into a fully persistent, multi-user financial management system featuring a rule-based AI Advisor, multiple independent savings pots, and live currency formatting.
2. **Integrations:** Supabase (for persistent DB/Auth) and potentially an LLM for AI insight text generation.
3. **Source of Truth:** A persistent global state (via Supabase) that survives browser refreshes.
4. **Delivery Payload:** Dynamic React/Vite UI updates across Dashboard, Transactions, and Savings interfaces.
5. **Behavioral Rules:** Premium aesthetic, deterministic precision for math/transactions, real-time syncing, and a helpful, strictly rule-based AI tone.

## Constraints
- Local state must correctly merge and sync with the global database.
- CurrencyInput must flawlessly handle prefix formatting without breaking numeric calculations.
