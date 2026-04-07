import { createContext, useContext, useState, ReactNode } from "react";
import { Wallet, CreditCard, Smartphone } from "lucide-react";

export type IconKey = "wallet" | "card" | "digital";

export type TransactionType = "income" | "expense" | "transfer";
export type TransferDirection = "out" | "in";

export interface WalletTransaction {
  id: string;
  type: TransactionType;
  transferDirection?: TransferDirection; // "out" = money sent, "in" = money received
  description: string;
  amount: number;
  date: string;
  category: string;
  relatedWalletId?: string;   // partner wallet for transfers
  linkedTxId?: string;        // the mirror record in the other wallet
}

export interface WalletItem {
  id: string;
  name: string;
  balance: number;
  currency: string;
  iconKey: IconKey;
  color: string;
  transactions: WalletTransaction[];
}

export const iconMap: Record<IconKey, typeof Wallet> = {
  wallet: Wallet,
  card: CreditCard,
  digital: Smartphone,
};

// ─── helpers ─────────────────────────────────────────────────────────────────

/** How much does a transaction change the balance of its own wallet? */
function balanceDelta(tx: WalletTransaction): number {
  if (tx.type === "income") return tx.amount;
  if (tx.type === "expense") return -tx.amount;
  // transfer
  return tx.transferDirection === "in" ? tx.amount : -tx.amount;
}

// ─── default data ─────────────────────────────────────────────────────────────

const defaultWallets: WalletItem[] = [
  {
    id: "1",
    name: "Cash",
    balance: 450,
    currency: "USD",
    iconKey: "wallet",
    color: "hsl(var(--chart-1))",
    transactions: [],
  },
  {
    id: "2",
    name: "Bank Account",
    balance: 3200,
    currency: "USD",
    iconKey: "card",
    color: "hsl(var(--chart-2))",
    transactions: [],
  },
  {
    id: "3",
    name: "PayPal",
    balance: 600,
    currency: "USD",
    iconKey: "digital",
    color: "hsl(var(--chart-3))",
    transactions: [],
  },
];

// ─── context types ─────────────────────────────────────────────────────────────

interface AddTransactionPayload {
  walletId: string;
  type: TransactionType;
  description: string;
  amount: number;
  date: string;
  category: string;
  toWalletId?: string; // only for transfers
}

interface EditTransactionPayload {
  walletId: string;
  txId: string;
  type: TransactionType;
  description: string;
  amount: number;
  date: string;
  category: string;
  toWalletId?: string; // only relevant when new type is "transfer"
}

export interface FlatTransaction extends WalletTransaction {
  walletId: string;
  walletName: string;
}

interface WalletContextType {
  wallets: WalletItem[];
  allTransactions: FlatTransaction[];
  addWallet: (name: string, balance: number, currency: string, iconKey: IconKey) => void;
  editWallet: (id: string, name: string, currency: string) => void;
  deleteWallet: (id: string) => void;
  addTransaction: (payload: AddTransactionPayload) => void;
  editTransaction: (payload: EditTransactionPayload) => void;
  deleteTransaction: (walletId: string, txId: string) => void;
}

// ─── context ──────────────────────────────────────────────────────────────────

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [wallets, setWallets] = useState<WalletItem[]>(defaultWallets);

  // Derived: flat list of ALL transactions across all wallets (newest first)
  const allTransactions: FlatTransaction[] = wallets
    .flatMap((w) =>
      w.transactions.map((tx) => ({
        ...tx,
        walletId: w.id,
        walletName: w.name,
      }))
    )
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // ── wallet CRUD ────────────────────────────────────────────────────────────

  const addWallet = (
    name: string,
    balance: number,
    currency: string,
    iconKey: IconKey
  ) => {
    setWallets((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        name,
        balance,
        currency,
        iconKey,
        color: `hsl(var(--chart-${(prev.length % 5) + 1}))`,
        transactions: [],
      },
    ]);
  };

  const editWallet = (id: string, name: string, currency: string) => {
    setWallets((prev) =>
      prev.map((w) => (w.id === id ? { ...w, name, currency } : w))
    );
  };

  const deleteWallet = (id: string) => {
    setWallets((prev) => prev.filter((w) => w.id !== id));
  };

  // ── transaction CRUD ───────────────────────────────────────────────────────

  const addTransaction = ({
    walletId,
    type,
    description,
    amount,
    date,
    category,
    toWalletId,
  }: AddTransactionPayload) => {
    const sourceId = Date.now().toString();
    const destId = (Date.now() + 1).toString();

    setWallets((prev) =>
      prev.map((w) => {
        if (w.id === walletId) {
          const tx: WalletTransaction = {
            id: sourceId,
            type,
            transferDirection: type === "transfer" ? "out" : undefined,
            description:
              type === "transfer"
                ? `Transfer to ${prev.find((x) => x.id === toWalletId)?.name ?? "wallet"}`
                : description,
            amount,
            date,
            category,
            relatedWalletId: type === "transfer" ? toWalletId : undefined,
            linkedTxId: type === "transfer" ? destId : undefined,
          };
          return {
            ...w,
            balance: w.balance + balanceDelta(tx),
            transactions: [tx, ...w.transactions],
          };
        }

        if (type === "transfer" && w.id === toWalletId) {
          const mirrorTx: WalletTransaction = {
            id: destId,
            type: "transfer",
            transferDirection: "in",
            description: `Transfer from ${prev.find((x) => x.id === walletId)?.name ?? "wallet"}`,
            amount,
            date,
            category: "Transfer",
            relatedWalletId: walletId,
            linkedTxId: sourceId,
          };
          return {
            ...w,
            balance: w.balance + amount,
            transactions: [mirrorTx, ...w.transactions],
          };
        }

        return w;
      })
    );
  };

  const editTransaction = ({
    walletId,
    txId,
    type,
    description,
    amount,
    date,
    category,
    toWalletId,
  }: EditTransactionPayload) => {
    setWallets((prev) => {
      // Find the old transaction to determine what to reverse
      const sourceWallet = prev.find((w) => w.id === walletId);
      const oldTx = sourceWallet?.transactions.find((t) => t.id === txId);
      if (!oldTx) return prev;

      const oldLinkedTxId = oldTx.linkedTxId;
      const oldRelatedWalletId = oldTx.relatedWalletId;
      const oldDelta = balanceDelta(oldTx);

      // Build updated tx
      const updatedTx: WalletTransaction = {
        ...oldTx,
        type,
        transferDirection: type === "transfer" ? "out" : undefined,
        description:
          type === "transfer"
            ? `Transfer to ${prev.find((x) => x.id === toWalletId)?.name ?? "wallet"}`
            : description,
        amount,
        date,
        category,
        relatedWalletId: type === "transfer" ? toWalletId : undefined,
        linkedTxId: oldLinkedTxId, // keep same if transfer stays transfer
      };
      const newDelta = balanceDelta(updatedTx);

      return prev.map((w) => {
        // ── Source wallet: reverse old delta, apply new delta ──
        if (w.id === walletId) {
          return {
            ...w,
            balance: w.balance - oldDelta + newDelta,
            transactions: w.transactions.map((t) =>
              t.id === txId ? updatedTx : t
            ),
          };
        }

        // ── Old destination wallet (if old tx was a transfer out) ──
        if (
          oldTx.type === "transfer" &&
          oldTx.transferDirection !== "in" &&
          w.id === oldRelatedWalletId
        ) {
          // Remove old mirror tx and reverse that wallet's balance
          const mirrorTx = w.transactions.find((t) => t.id === oldLinkedTxId);
          const mirrorDelta = mirrorTx ? balanceDelta(mirrorTx) : 0;

          if (type === "transfer" && w.id === toWalletId) {
            // Same destination wallet - update mirror tx
            const updatedMirror: WalletTransaction = {
              ...mirrorTx!,
              description: `Transfer from ${sourceWallet?.name ?? "wallet"}`,
              amount,
              date,
            };
            return {
              ...w,
              balance: w.balance - mirrorDelta + amount,
              transactions: w.transactions.map((t) =>
                t.id === oldLinkedTxId ? updatedMirror : t
              ),
            };
          } else {
            // No longer a transfer to this wallet - remove mirror tx
            return {
              ...w,
              balance: w.balance - mirrorDelta,
              transactions: w.transactions.filter(
                (t) => t.id !== oldLinkedTxId
              ),
            };
          }
        }

        // ── New destination wallet (if different from old) ──
        if (
          type === "transfer" &&
          w.id === toWalletId &&
          w.id !== oldRelatedWalletId
        ) {
          const newMirrorTx: WalletTransaction = {
            id: oldLinkedTxId ?? Date.now().toString(),
            type: "transfer",
            transferDirection: "in",
            description: `Transfer from ${sourceWallet?.name ?? "wallet"}`,
            amount,
            date,
            category: "Transfer",
            relatedWalletId: walletId,
            linkedTxId: txId,
          };
          return {
            ...w,
            balance: w.balance + amount,
            transactions: [newMirrorTx, ...w.transactions],
          };
        }

        return w;
      });
    });
  };

  const deleteTransaction = (walletId: string, txId: string) => {
    setWallets((prev) => {
      const sourceWallet = prev.find((w) => w.id === walletId);
      const tx = sourceWallet?.transactions.find((t) => t.id === txId);
      if (!tx) return prev;

      const delta = balanceDelta(tx);

      return prev.map((w) => {
        // Remove from source wallet & reverse balance
        if (w.id === walletId) {
          return {
            ...w,
            balance: w.balance - delta,
            transactions: w.transactions.filter((t) => t.id !== txId),
          };
        }

        // If it was a transfer out, also clean up the mirror tx in destination
        if (
          tx.type === "transfer" &&
          tx.transferDirection !== "in" &&
          w.id === tx.relatedWalletId &&
          tx.linkedTxId
        ) {
          const mirrorTx = w.transactions.find((t) => t.id === tx.linkedTxId);
          const mirrorDelta = mirrorTx ? balanceDelta(mirrorTx) : 0;
          return {
            ...w,
            balance: w.balance - mirrorDelta,
            transactions: w.transactions.filter((t) => t.id !== tx.linkedTxId),
          };
        }

        return w;
      });
    });
  };

  return (
    <WalletContext.Provider
      value={{
        wallets,
        allTransactions,
        addWallet,
        editWallet,
        deleteWallet,
        addTransaction,
        editTransaction,
        deleteTransaction,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallets() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallets must be used within WalletProvider");
  return ctx;
}
