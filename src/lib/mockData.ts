import { AppData, WalletTransaction } from "@/contexts/AppDataContext";

export function getIDRMockData(): AppData {
  const today = new Date();
  const formatYMD = (date: Date) => date.toISOString().split("T")[0];

  const w1Id = "m_wallet_1"; // BCA Bank
  const w2Id = "m_wallet_2"; // Gopay
  const w3Id = "m_wallet_3"; // Cash

  const txs: WalletTransaction[] = [];
  const addTx = (
    type: "income" | "expense" | "transfer",
    walletId: string,
    amount: number,
    description: string,
    category: string,
    daysOffset: number,
    toWalletId?: string
  ) => {
    const date = new Date(today.getTime() + daysOffset * 24 * 60 * 60 * 1000);
    const txId = "tx_" + Date.now().toString() + Math.random().toString(36).substr(2, 5);

    if (type !== "transfer") {
      txs.push({
        id: txId,
        type,
        amount,
        description,
        category,
        date: formatYMD(date),
        relatedWalletId: walletId,
      });
    } else {
      // Transfer logic simplifies just by creating both legs directly into the array later via reducer
      txs.push({
        id: txId,
        type: "transfer",
        transferDirection: "out",
        amount,
        description,
        category: "Transfer",
        date: formatYMD(date),
        relatedWalletId: walletId,
        linkedTxId: txId + "_in",
      });
      txs.push({
        id: txId + "_in",
        type: "transfer",
        transferDirection: "in",
        amount,
        description,
        category: "Transfer",
        date: formatYMD(date),
        relatedWalletId: toWalletId!,
        linkedTxId: txId,
      });
    }
  };

  // Seed salaries (1st of the month for last 2 months)
  const daysSinceFirstOfMonth = today.getDate() - 1;
  addTx("income", w1Id, 15000000, "Salary", "Salary", -daysSinceFirstOfMonth);
  addTx("income", w1Id, 15000000, "Salary", "Salary", -daysSinceFirstOfMonth - 30);

  // Seed Freelance
  addTx("income", w2Id, 3500000, "Upwork Freelance", "Freelance", -15);
  addTx("income", w2Id, 2000000, "Fiverr Logo Design", "Freelance", -45);

  // Seed routine expenses over 60 days
  for (let i = -60; i <= 0; i++) {
    // Daily food via Gopay
    if (i % 2 !== 0) addTx("expense", w2Id, 50000 + Math.random() * 50000, "GrabFood / GoFood", "Food", i);
    // Transport via Gopay
    if (i % 3 === 0) addTx("expense", w2Id, 25000 + Math.random() * 20000, "GoRide", "Transport", i);
    // Coffee via Cash
    if (i % 4 === 0) addTx("expense", w3Id, 30000 + Math.random() * 20000, "Coffee Shop", "Food", i);
    
    // Topups to E-Wallet from Bank
    if (i % 14 === 0) {
      addTx("transfer", w1Id, 1000000, "Top Up Gopay", "Transfer", i, w2Id);
    }
    // ATM Cash Withdrawals
    if (i % 20 === 0) {
      addTx("expense", w1Id, 500000, "ATM Withdrawal", "Expense", i);
    }
  }

  // Monthly Subscriptions (Expense directly)
  addTx("expense", w1Id, 186000, "Netflix Premium", "Entertainment", -5);
  addTx("expense", w1Id, 186000, "Netflix Premium", "Entertainment", -35);
  addTx("expense", w1Id, 450000, "Gym Membership", "Health", -10);
  addTx("expense", w1Id, 450000, "Gym Membership", "Health", -40);
  addTx("expense", w1Id, 3500000, "Apartment Rent", "Bills", -1);
  addTx("expense", w1Id, 3500000, "Apartment Rent", "Bills", -31);

  // Separate transactions into their respective wallets
  const getWalletTxs = (id: string, isIncomingTransferTarget: boolean = false) => {
    return txs
      .filter((t) => (t.relatedWalletId === id) || (isIncomingTransferTarget && t.transferDirection === "in" && t.relatedWalletId === id))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  const bcaTxs = getWalletTxs(w1Id, true);
  const gopayTxs = getWalletTxs(w2Id, true);
  const cashTxs = getWalletTxs(w3Id, true);

  const calculateBalance = (tList: WalletTransaction[]) => {
    return tList.reduce((acc, t) => {
      if (t.type === "income") return acc + t.amount;
      if (t.type === "expense") return acc - t.amount;
      if (t.type === "transfer" && t.transferDirection === "in") return acc + t.amount;
      if (t.type === "transfer" && t.transferDirection === "out") return acc - t.amount;
      return acc;
    }, 0);
  };

  return {
    wallets: [
      { id: w1Id, name: "BCA Account", balance: calculateBalance(bcaTxs), currency: "IDR", inheritsCurrency: true, iconKey: "card", color: "hsl(var(--chart-1))", transactions: bcaTxs },
      { id: w2Id, name: "Gopay", balance: calculateBalance(gopayTxs), currency: "IDR", inheritsCurrency: true, iconKey: "digital", color: "hsl(var(--chart-2))", transactions: gopayTxs },
      { id: w3Id, name: "Cash", balance: calculateBalance(cashTxs), currency: "IDR", inheritsCurrency: true, iconKey: "wallet", color: "hsl(var(--chart-3))", transactions: cashTxs },
    ],
    budgets: [
      { id: "b1", name: "Food & Dining", category: "Food", limit: 3000000, color: "hsl(var(--chart-1))" },
      { id: "b2", name: "Transportation", category: "Transport", limit: 1000000, color: "hsl(var(--chart-2))" },
      { id: "b3", name: "Entertainment", category: "Entertainment", limit: 1500000, color: "hsl(var(--chart-3))" },
    ],
    recurring: [
      { id: "r1", type: "expense", description: "Netflix Premium", amount: 186000, frequency: "monthly", category: "Entertainment", walletId: w1Id, active: true, nextDate: formatYMD(new Date(today.getTime() + 25 * 24 * 60 * 60 * 1000)) },
      { id: "r2", type: "expense", description: "Gym Membership", amount: 450000, frequency: "monthly", category: "Health", walletId: w1Id, active: true, nextDate: formatYMD(new Date(today.getTime() + 20 * 24 * 60 * 60 * 1000)) },
      { id: "r3", type: "expense", description: "Apartment Rent", amount: 3500000, frequency: "monthly", category: "Bills", walletId: w1Id, active: true, nextDate: formatYMD(new Date(today.getTime() + 29 * 24 * 60 * 60 * 1000)) }
    ],
    savings: { autoSavePct: 20 },
    savingsPots: [
      { id: "sp1", name: "Emergency Fund", walletId: w1Id, balance: 15000000, targetAmount: 50000000, color: "hsl(var(--chart-4))" }
    ],
    goals: [
      {
        id: "g1",
        name: "MacBook Pro M3",
        target: 30000000,
        deadline: formatYMD(new Date(today.getTime() + 180 * 24 * 60 * 60 * 1000)),
        contributions: [
          { id: "gc1", amount: 5000000, date: formatYMD(new Date(today.getTime() - 40 * 24 * 60 * 60 * 1000)), walletId: w1Id },
          { id: "gc2", amount: 5000000, date: formatYMD(new Date(today.getTime() - 10 * 24 * 60 * 60 * 1000)), walletId: w1Id }
        ]
      }
    ]
  };
}
