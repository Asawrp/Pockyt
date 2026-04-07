# Task Plan & Checklist

## Phases

- [x] **Protocol 0: Initialization**
  - [x] Create memory files (`task_plan.md`, `findings.md`, `progress.md`, `gemini.md`)
  - [x] Answer Discovery Questions
  - [x] Define Data Schema in `gemini.md`
- [ ] **Phase 1: Blueprint**
  - [x] Answer 5 Discovery Questions (Derived from past conversations)
  - [x] Establish Data Schema (Wallet, Transactions, Savings Pots, Recurring)
  - [ ] Research specific implementation for multiple savings pots and live currency formatting
- [ ] **Phase 2: Link**
  - [ ] Verify Supabase auth/DB integrations
  - [ ] Verify components (`CurrencyInput`) link to the global state correctly
- [ ] **Phase 3: Architect**
  - [ ] Build global state wrapper / DB schema sync SOPs
  - [ ] Architect the AI Advisor rule-engine
- [ ] **Phase 4: Stylize**
  - [ ] Implement live currency formatting prefix across all inputs
  - [ ] Build out the AI advisor and multiple savings pot UI
- [ ] **Phase 5: Trigger**
  - [ ] Test persistence across browser refresh

## Goals
- Fix recurring transaction input bugs and add recurring income.
- Launch rule-based AI Advisor.
- Redesign savings to multiple independent pots.
- Ensure all app data is unified and fully persistent.
