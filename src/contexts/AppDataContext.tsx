import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { Wallet, CreditCard, Smartphone } from "lucide-react";

// ─── Core Types ───────────────────────────────────────────────────────────────

export type IconKey = "wallet" | "card" | "digital";
export type TransactionType = "income" | "expense" | "transfer";
export type TransferDirection = "out" | "in";

export interface WalletTransaction {
  id: string;
  type: TransactionType;
  transferDirection?: TransferDirection;
  description: string;
  /** Always stored in the wallet's own currency (used for balance math). */
  amount: number;
  date: string;
  category: string;
  relatedWalletId?: string;
  linkedTxId?: string;
  /**
   * Set only when the user chose a different currency for this specific transaction.
   * The currency code of `originalAmount`.
   */
  txCurrency?: string;
  /**
   * The amount as entered by the user in `txCurrency`.
   * `amount` holds the equivalent value already converted into the wallet's currency.
   */
  originalAmount?: number;
}

export interface WalletItem {
  id: string;
  name: string;
  balance: number;
  currency: string;
  inheritsCurrency?: boolean;
  iconKey: IconKey;
  color: string;
  transactions: WalletTransaction[];
}

export const iconMap: Record<IconKey, typeof Wallet> = {
  wallet: Wallet,
  card: CreditCard,
  digital: Smartphone,
};

export interface BudgetItem {
  id: string;
  name: string;
  category: string;
  limit: number;
  color: string;
}

export interface RecurringItem {
  id: string;
  type: "income" | "expense";
  description: string;
  amount: number;
  frequency: "weekly" | "monthly" | "yearly";
  category: string;
  walletId: string;
  active: boolean;
  nextDate: string;
  txCurrency?: string;
  originalAmount?: number;
}

export interface SavingsPot {
  id: string;
  name: string;
  walletId: string;
  balance: number;
  targetAmount?: number;
  color: string;
}

export interface GoalContribution {
  id: string;
  amount: number;
  date: string;
  walletId: string;
}

export interface GoalItem {
  id: string;
  name: string;
  target: number;
  deadline: string;
  contributions: GoalContribution[];
}

export interface SavingsData {
  autoSavePct: number;
}

export interface FlatTransaction extends WalletTransaction {
  walletId: string;
  walletName: string;
  walletCurrency: string;
}

// ─── Payload Types ────────────────────────────────────────────────────────────

export interface AddTransactionPayload {
  walletId: string;
  type: TransactionType;
  description: string;
  /** Balance-impact amount, already in the wallet's currency. */
  amount: number;
  /** Original entered amount in txCurrency (only when different from wallet currency). */
  originalAmount?: number;
  /** Currency the user selected for this transaction (only when ≠ wallet currency). */
  txCurrency?: string;
  date: string;
  category: string;
  toWalletId?: string;
}

export interface EditTransactionPayload {
  walletId: string;
  txId: string;
  type: TransactionType;
  description: string;
  amount: number;
  originalAmount?: number;
  txCurrency?: string;
  date: string;
  category: string;
  toWalletId?: string;
}

// ─── Internal Data Shape ──────────────────────────────────────────────────────

export interface AppData {
  wallets: WalletItem[];
  budgets: BudgetItem[];
  recurring: RecurringItem[];
  savings: SavingsData;
  savingsPots: SavingsPot[];
  goals: GoalItem[];
}

function getDefaultData(defaultCurrency = "USD"): AppData {
  return {
    wallets: [
      { id: "w1", name: "Cash",         balance: 0, currency: defaultCurrency, inheritsCurrency: true, iconKey: "wallet",  color: "hsl(var(--chart-1))", transactions: [] },
      { id: "w2", name: "Bank Account", balance: 0, currency: defaultCurrency, inheritsCurrency: true, iconKey: "card",    color: "hsl(var(--chart-2))", transactions: [] },
      { id: "w3", name: "PayPal",       balance: 0, currency: defaultCurrency, inheritsCurrency: true, iconKey: "digital", color: "hsl(var(--chart-3))", transactions: [] },
    ],
    budgets: [],
    recurring: [],
    savings: { autoSavePct: 50 },
    savingsPots: [],
    goals: [],
  };
}

function migrateData(raw: AppData): AppData {
  return {
    ...raw,
    // Ensure wallets have the inheritsCurrency flag by default if missing
    wallets: (raw.wallets ?? []).map((w) => ({
      ...w,
      inheritsCurrency: w.inheritsCurrency ?? true,
    })),
    // Ensure savingsPots exists (migration from old schema)
    savingsPots: raw.savingsPots ?? [],
    // Ensure savings has no stale `balance` field issues
    savings: { autoSavePct: raw.savings?.autoSavePct ?? 50 },
    // Ensure recurring items have a type
    recurring: (raw.recurring ?? []).map((r) => ({ type: "expense" as const, ...r })),
  };
}

function loadData(userId: string, defaultCurrency: string): AppData {
  try {
    const raw = localStorage.getItem(`moneta_data_${userId}`);
    if (raw) return migrateData(JSON.parse(raw) as AppData);
  } catch {}
  return getDefaultData(defaultCurrency);
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function balanceDelta(tx: WalletTransaction): number {
  if (tx.type === "income") return tx.amount;
  if (tx.type === "expense") return -tx.amount;
  return tx.transferDirection === "in" ? tx.amount : -tx.amount;
}

function monthPrefix(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

/** Advances a YYYY-MM-DD string by one frequency period. */
function advanceDate(dateStr: string, frequency: "weekly" | "monthly" | "yearly"): string {
  const d = new Date(dateStr + "T00:00:00");
  if (frequency === "weekly") {
    d.setDate(d.getDate() + 7);
  } else if (frequency === "monthly") {
    d.setMonth(d.getMonth() + 1);
  } else {
    d.setFullYear(d.getFullYear() + 1);
  }
  return d.toISOString().split("T")[0];
}

/**
 * Processes all overdue recurring items:
 * - Creates real wallet transactions for each missed occurrence
 * - Updates wallet balances
 * - Advances nextDate past today
 * Returns the updated AppData (or the same object if nothing changed)
 */
function processRecurringDue(data: AppData): AppData {
  const today = new Date().toISOString().split("T")[0];

  // Find recurring items that are active and due
  const duItems = data.recurring.filter(
    (r) => r.active && r.nextDate <= today
  );
  if (duItems.length === 0) return data;

  // Build a mutable wallets map for efficient updates
  const walletsMap = new Map(data.wallets.map((w) => [w.id, { ...w, transactions: [...w.transactions] }]));
  const updatedRecurring = [...data.recurring];

  for (const item of duItems) {
    const wallet = walletsMap.get(item.walletId);
    if (!wallet) continue; // wallet deleted, skip

    let nextDate = item.nextDate;
    const newTxs: WalletTransaction[] = [];

    // Process every missed occurrence up to and including today
    while (nextDate <= today) {
      const tx: WalletTransaction = {
        id: `rec_${item.id}_${nextDate.replace(/-/g, "")}`,
        type: item.type,
        description: `[Recurring] ${item.description}`,
        amount: item.amount,
        originalAmount: item.originalAmount,
        txCurrency: item.txCurrency,
        date: nextDate,
        category: item.category,
      };
      newTxs.push(tx);
      nextDate = advanceDate(nextDate, item.frequency);
    }

    // Apply transactions to wallet
    for (const tx of newTxs) {
      wallet.balance += balanceDelta(tx);
      wallet.transactions.unshift(tx);
    }

    // Advance the recurring item's nextDate
    const idx = updatedRecurring.findIndex((r) => r.id === item.id);
    if (idx !== -1) updatedRecurring[idx] = { ...updatedRecurring[idx], nextDate };
  }

  return {
    ...data,
    wallets: data.wallets.map((w) => walletsMap.get(w.id) ?? w),
    recurring: updatedRecurring,
  };
}

// ─── Context Type ─────────────────────────────────────────────────────────────

interface AppDataContextType {
  wallets: WalletItem[];
  allTransactions: FlatTransaction[];
  totalBalance: number;
  currentMonthIncome: number;
  currentMonthExpenses: number;
  lastMonthIncome: number;
  lastMonthExpenses: number;
  savingsRate: number;
  addWallet: (name: string, balance: number, currency: string, iconKey: IconKey, inheritsCurrency?: boolean) => void;
  editWallet: (id: string, name: string, currency: string, inheritsCurrency: boolean) => void;
  deleteWallet: (id: string) => void;
  updateInheritedCurrencies: (newCurrency: string) => void;
  addTransaction: (payload: AddTransactionPayload) => void;
  editTransaction: (payload: EditTransactionPayload) => void;
  deleteTransaction: (walletId: string, txId: string) => void;
  resetData: () => void;
  overrideData: (newData: AppData) => void;

  budgets: BudgetItem[];
  getBudgetSpent: (category: string) => number;
  addBudget: (name: string, category: string, limit: number) => void;
  editBudget: (id: string, name: string, category: string, limit: number) => void;
  deleteBudget: (id: string) => void;

  recurring: RecurringItem[];
  addRecurring: (item: Omit<RecurringItem, "id">) => void;
  editRecurring: (id: string, item: Omit<RecurringItem, "id">) => void;
  deleteRecurring: (id: string) => void;
  toggleRecurring: (id: string) => void;

  // Savings (auto-save setting)
  savings: SavingsData;
  currentMonthLeftover: number;
  updateSavings: (data: Partial<SavingsData>) => void;

  // Savings Pots
  savingsPots: SavingsPot[];
  addSavingsPot: (name: string, walletId: string, targetAmount?: number) => void;
  editSavingsPot: (id: string, name: string, walletId: string, targetAmount?: number) => void;
  deleteSavingsPot: (id: string) => void;
  depositToPot: (potId: string, amount: number, walletId: string) => void;
  withdrawFromPot: (potId: string, amount: number, walletId: string) => void;

  goals: GoalItem[];
  addGoal: (name: string, target: number, deadline: string) => void;
  editGoal: (id: string, name: string, target: number, deadline: string) => void;
  deleteGoal: (id: string) => void;
  contributeToGoal: (goalId: string, amount: number, walletId: string) => void;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const AppDataContext = createContext<AppDataContextType | undefined>(undefined);

interface AppDataProviderProps {
  children: ReactNode;
  userId: string;
  defaultCurrency: string;
}

export function AppDataProvider({ children, userId, defaultCurrency }: AppDataProviderProps) {
  const [data, setData] = useState<AppData>(() => loadData(userId, defaultCurrency));

  // ── Persist to localStorage whenever data changes ──────────────────────────
  useEffect(() => {
    try {
      localStorage.setItem(`moneta_data_${userId}`, JSON.stringify(data));
    } catch {}
  }, [data, userId]);

  // ── Process recurring transactions once per calendar day on mount ──────────
  useEffect(() => {
    const todayKey = `moneta_recurring_processed_${userId}`;
    const lastRun  = localStorage.getItem(todayKey);
    const today    = new Date().toISOString().split("T")[0];
    if (lastRun === today) return; // already processed today

    setData((prev) => {
      const updated = processRecurringDue(prev);
      // Only mark as processed if something actually changed
      if (updated !== prev) localStorage.setItem(todayKey, today);
      return updated;
    });
    localStorage.setItem(todayKey, today);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Derived ────────────────────────────────────────────────────────────────
  const allTransactions: FlatTransaction[] = data.wallets
    .flatMap((w) =>
      w.transactions.map((tx) => ({
        ...tx,
        walletId: w.id,
        walletName: w.name,
        walletCurrency: w.currency,
      }))
    )
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const totalBalance = data.wallets.reduce((s, w) => s + w.balance, 0);
  const thisMonth = monthPrefix();
  const lastMonthDate = new Date();
  lastMonthDate.setMonth(lastMonthDate.getMonth() - 1);
  const lastMonth = monthPrefix(lastMonthDate);

  const currentMonthIncome = allTransactions
    .filter((t) => t.type === "income" && t.date.startsWith(thisMonth))
    .reduce((s, t) => s + t.amount, 0);

  const currentMonthExpenses = allTransactions
    .filter((t) => t.type === "expense" && t.date.startsWith(thisMonth))
    .reduce((s, t) => s + t.amount, 0);

  const lastMonthIncome = allTransactions
    .filter((t) => t.type === "income" && t.date.startsWith(lastMonth))
    .reduce((s, t) => s + t.amount, 0);

  const lastMonthExpenses = allTransactions
    .filter((t) => t.type === "expense" && t.date.startsWith(lastMonth))
    .reduce((s, t) => s + t.amount, 0);

  const savingsRate =
    currentMonthIncome > 0
      ? Math.max(0, Math.round(((currentMonthIncome - currentMonthExpenses) / currentMonthIncome) * 100))
      : 0;

  const currentMonthLeftover = currentMonthIncome - currentMonthExpenses;

  // ── Wallet CRUD ────────────────────────────────────────────────────────────
  const addWallet = (name: string, balance: number, currency: string, iconKey: IconKey, inheritsCurrency: boolean = false) =>
    setData((prev) => ({
      ...prev,
      wallets: [
        ...prev.wallets,
        {
          id: Date.now().toString(),
          name, balance, currency, iconKey, inheritsCurrency,
          color: `hsl(var(--chart-${(prev.wallets.length % 5) + 1}))`,
          transactions: [],
        },
      ],
    }));

  const editWallet = (id: string, name: string, currency: string, inheritsCurrency: boolean) =>
    setData((prev) => ({
      ...prev,
      wallets: prev.wallets.map((w) => (w.id === id ? { ...w, name, currency, inheritsCurrency } : w)),
    }));

  const deleteWallet = (id: string) =>
    setData((prev) => ({ ...prev, wallets: prev.wallets.filter((w) => w.id !== id) }));

  const updateInheritedCurrencies = (newCurrency: string) =>
    setData((prev) => ({
      ...prev,
      wallets: prev.wallets.map((w) =>
        w.inheritsCurrency ? { ...w, currency: newCurrency } : w
      ),
    }));

  const resetData = () => setData(getDefaultData(defaultCurrency));
  const overrideData = (newData: AppData) => setData(newData);

  // ── Transactions ───────────────────────────────────────────────────────────
  const addTransaction = ({
    walletId, type, description, amount, originalAmount, txCurrency, date, category, toWalletId,
  }: AddTransactionPayload) => {
    const srcId  = Date.now().toString();
    const destId = (Date.now() + 1).toString();
    setData((prev) => ({
      ...prev,
      wallets: prev.wallets.map((w) => {
        if (w.id === walletId) {
          const tx: WalletTransaction = {
            id: srcId, type,
            transferDirection: type === "transfer" ? "out" : undefined,
            description: type === "transfer"
              ? `Transfer to ${prev.wallets.find((x) => x.id === toWalletId)?.name ?? "wallet"}`
              : description,
            amount, date, category,
            relatedWalletId: type === "transfer" ? toWalletId : undefined,
            linkedTxId:      type === "transfer" ? destId    : undefined,
            txCurrency:      type !== "transfer" ? txCurrency    : undefined,
            originalAmount:  type !== "transfer" ? originalAmount : undefined,
          };
          return { ...w, balance: w.balance + balanceDelta(tx), transactions: [tx, ...w.transactions] };
        }
        if (type === "transfer" && w.id === toWalletId) {
          const mirror: WalletTransaction = {
            id: destId, type: "transfer", transferDirection: "in",
            description: `Transfer from ${prev.wallets.find((x) => x.id === walletId)?.name ?? "wallet"}`,
            amount, date, category: "Transfer",
            relatedWalletId: walletId, linkedTxId: srcId,
          };
          return { ...w, balance: w.balance + amount, transactions: [mirror, ...w.transactions] };
        }
        return w;
      }),
    }));
  };

  const editTransaction = ({
    walletId, txId, type, description, amount, originalAmount, txCurrency, date, category, toWalletId,
  }: EditTransactionPayload) => {
    setData((prev) => {
      const srcWallet = prev.wallets.find((w) => w.id === walletId);
      const oldTx = srcWallet?.transactions.find((t) => t.id === txId);
      if (!oldTx) return prev;

      const oldDelta      = balanceDelta(oldTx);
      const oldLinkedTxId = oldTx.linkedTxId;
      const oldRelatedId  = oldTx.relatedWalletId;

      const updatedTx: WalletTransaction = {
        ...oldTx, type,
        transferDirection: type === "transfer" ? "out" : undefined,
        description: type === "transfer"
          ? `Transfer to ${prev.wallets.find((x) => x.id === toWalletId)?.name ?? "wallet"}`
          : description,
        amount, date, category,
        relatedWalletId: type === "transfer" ? toWalletId : undefined,
        linkedTxId: oldLinkedTxId,
        txCurrency:     type !== "transfer" ? txCurrency    : undefined,
        originalAmount: type !== "transfer" ? originalAmount : undefined,
      };
      const newDelta = balanceDelta(updatedTx);

      return {
        ...prev,
        wallets: prev.wallets.map((w) => {
          if (w.id === walletId)
            return {
              ...w,
              balance: w.balance - oldDelta + newDelta,
              transactions: w.transactions.map((t) => (t.id === txId ? updatedTx : t)),
            };

          if (oldTx.type === "transfer" && oldTx.transferDirection !== "in" && w.id === oldRelatedId) {
            const mirrorTx = w.transactions.find((t) => t.id === oldLinkedTxId);
            const mirrorDelta = mirrorTx ? balanceDelta(mirrorTx) : 0;
            if (type === "transfer" && w.id === toWalletId) {
              const updMirror: WalletTransaction = { ...mirrorTx!, description: `Transfer from ${srcWallet?.name ?? "wallet"}`, amount, date };
              return { ...w, balance: w.balance - mirrorDelta + amount, transactions: w.transactions.map((t) => (t.id === oldLinkedTxId ? updMirror : t)) };
            } else {
              return { ...w, balance: w.balance - mirrorDelta, transactions: w.transactions.filter((t) => t.id !== oldLinkedTxId) };
            }
          }

          if (type === "transfer" && w.id === toWalletId && w.id !== oldRelatedId) {
            const newMirror: WalletTransaction = {
              id: oldLinkedTxId ?? Date.now().toString(),
              type: "transfer", transferDirection: "in",
              description: `Transfer from ${srcWallet?.name ?? "wallet"}`,
              amount, date, category: "Transfer",
              relatedWalletId: walletId, linkedTxId: txId,
            };
            return { ...w, balance: w.balance + amount, transactions: [newMirror, ...w.transactions] };
          }
          return w;
        }),
      };
    });
  };

  const deleteTransaction = (walletId: string, txId: string) =>
    setData((prev) => {
      const srcWallet = prev.wallets.find((w) => w.id === walletId);
      const tx = srcWallet?.transactions.find((t) => t.id === txId);
      if (!tx) return prev;
      const delta = balanceDelta(tx);
      return {
        ...prev,
        wallets: prev.wallets.map((w) => {
          if (w.id === walletId)
            return { ...w, balance: w.balance - delta, transactions: w.transactions.filter((t) => t.id !== txId) };
          if (tx.type === "transfer" && tx.transferDirection !== "in" && w.id === tx.relatedWalletId && tx.linkedTxId) {
            const mirror = w.transactions.find((t) => t.id === tx.linkedTxId);
            const mDelta = mirror ? balanceDelta(mirror) : 0;
            return { ...w, balance: w.balance - mDelta, transactions: w.transactions.filter((t) => t.id !== tx.linkedTxId) };
          }
          return w;
        }),
      };
    });

  // ── Budget CRUD ────────────────────────────────────────────────────────────
  const getBudgetSpent = (category: string): number =>
    allTransactions
      .filter((t) => t.type === "expense" && t.category === category)
      .reduce((s, t) => s + t.amount, 0);

  const addBudget = (name: string, category: string, limit: number) =>
    setData((prev) => ({
      ...prev,
      budgets: [
        ...prev.budgets,
        { id: Date.now().toString(), name, category, limit, color: `hsl(var(--chart-${(prev.budgets.length % 5) + 1}))` },
      ],
    }));

  const editBudget = (id: string, name: string, category: string, limit: number) =>
    setData((prev) => ({
      ...prev,
      budgets: prev.budgets.map((b) => (b.id === id ? { ...b, name, category, limit } : b)),
    }));

  const deleteBudget = (id: string) =>
    setData((prev) => ({ ...prev, budgets: prev.budgets.filter((b) => b.id !== id) }));

  // ── Recurring CRUD ─────────────────────────────────────────────────────────
  const addRecurring = (item: Omit<RecurringItem, "id">) =>
    setData((prev) => ({
      ...prev,
      recurring: [...prev.recurring, { ...item, id: Date.now().toString() }],
    }));

  const editRecurring = (id: string, item: Omit<RecurringItem, "id">) =>
    setData((prev) => ({
      ...prev,
      recurring: prev.recurring.map((r) => (r.id === id ? { ...item, id } : r)),
    }));

  const deleteRecurring = (id: string) =>
    setData((prev) => ({ ...prev, recurring: prev.recurring.filter((r) => r.id !== id) }));

  const toggleRecurring = (id: string) =>
    setData((prev) => ({
      ...prev,
      recurring: prev.recurring.map((r) => (r.id === id ? { ...r, active: !r.active } : r)),
    }));

  // ── Savings ────────────────────────────────────────────────────────────────
  const updateSavings = (update: Partial<SavingsData>) =>
    setData((prev) => ({ ...prev, savings: { ...prev.savings, ...update } }));

  // ── Savings Pots ───────────────────────────────────────────────────────────
  const POT_COLORS = [
    "hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))",
    "hsl(var(--chart-4))", "hsl(var(--chart-5))",
  ];

  const addSavingsPot = (name: string, walletId: string, targetAmount?: number) =>
    setData((prev) => ({
      ...prev,
      savingsPots: [
        ...prev.savingsPots,
        {
          id: Date.now().toString(), name, walletId, balance: 0,
          targetAmount: targetAmount && targetAmount > 0 ? targetAmount : undefined,
          color: POT_COLORS[prev.savingsPots.length % POT_COLORS.length],
        },
      ],
    }));

  const editSavingsPot = (id: string, name: string, walletId: string, targetAmount?: number) =>
    setData((prev) => ({
      ...prev,
      savingsPots: prev.savingsPots.map((p) =>
        p.id === id
          ? { ...p, name, walletId, targetAmount: targetAmount && targetAmount > 0 ? targetAmount : undefined }
          : p
      ),
    }));

  const deleteSavingsPot = (id: string) =>
    setData((prev) => ({ ...prev, savingsPots: prev.savingsPots.filter((p) => p.id !== id) }));

  const depositToPot = (potId: string, amount: number, walletId: string) => {
    const tx: WalletTransaction = {
      id: Date.now().toString(), type: "expense",
      description: `Deposit to Savings`, amount,
      date: new Date().toISOString().split("T")[0], category: "Savings",
    };
    setData((prev) => ({
      ...prev,
      wallets: prev.wallets.map((w) =>
        w.id === walletId ? { ...w, balance: w.balance - amount, transactions: [tx, ...w.transactions] } : w
      ),
      savingsPots: prev.savingsPots.map((p) =>
        p.id === potId ? { ...p, balance: p.balance + amount } : p
      ),
    }));
  };

  const withdrawFromPot = (potId: string, amount: number, walletId: string) => {
    const tx: WalletTransaction = {
      id: Date.now().toString(), type: "income",
      description: `Withdrawal from Savings`, amount,
      date: new Date().toISOString().split("T")[0], category: "Savings",
    };
    setData((prev) => ({
      ...prev,
      wallets: prev.wallets.map((w) =>
        w.id === walletId ? { ...w, balance: w.balance + amount, transactions: [tx, ...w.transactions] } : w
      ),
      savingsPots: prev.savingsPots.map((p) =>
        p.id === potId ? { ...p, balance: Math.max(0, p.balance - amount) } : p
      ),
    }));
  };

  // ── Goals ──────────────────────────────────────────────────────────────────
  const addGoal = (name: string, target: number, deadline: string) =>
    setData((prev) => ({
      ...prev,
      goals: [
        ...prev.goals,
        { id: Date.now().toString(), name, target, deadline, contributions: [] },
      ],
    }));

  const editGoal = (id: string, name: string, target: number, deadline: string) =>
    setData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === id ? { ...g, name, target, deadline } : g)),
    }));

  const deleteGoal = (id: string) =>
    setData((prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== id) }));

  const contributeToGoal = (goalId: string, amount: number, walletId: string) => {
    const goalName = data.goals.find((g) => g.id === goalId)?.name ?? "Goal";
    const contrib: GoalContribution = {
      id: Date.now().toString(), amount,
      date: new Date().toISOString().split("T")[0], walletId,
    };
    const tx: WalletTransaction = {
      id: (Date.now() + 1).toString(), type: "expense",
      description: `Contribution to ${goalName}`, amount,
      date: new Date().toISOString().split("T")[0], category: "Goals",
    };
    setData((prev) => ({
      ...prev,
      wallets: prev.wallets.map((w) =>
        w.id === walletId ? { ...w, balance: w.balance - amount, transactions: [tx, ...w.transactions] } : w
      ),
      goals: prev.goals.map((g) =>
        g.id === goalId ? { ...g, contributions: [...g.contributions, contrib] } : g
      ),
    }));
  };

  return (
    <AppDataContext.Provider
      value={{
        wallets: data.wallets, allTransactions,
        totalBalance, currentMonthIncome, currentMonthExpenses,
        lastMonthIncome, lastMonthExpenses, savingsRate, currentMonthLeftover,
        addWallet, editWallet, deleteWallet, updateInheritedCurrencies,
        addTransaction, editTransaction, deleteTransaction,
        budgets: data.budgets, getBudgetSpent,
        addBudget, editBudget, deleteBudget,
        recurring: data.recurring,
        addRecurring, editRecurring, deleteRecurring, toggleRecurring,
        savings: data.savings, updateSavings,
        savingsPots: data.savingsPots,
        addSavingsPot, editSavingsPot, deleteSavingsPot,
        depositToPot, withdrawFromPot,
        goals: data.goals,
        addGoal, editGoal, deleteGoal, contributeToGoal,
        resetData, overrideData,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error("useAppData must be used within AppDataProvider");
  return ctx;
}

export const useWallets = useAppData;
