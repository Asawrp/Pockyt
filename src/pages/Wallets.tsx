import { useState, Fragment } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Plus,
  MoreHorizontal,
  Pencil,
  Trash2,
  ArrowUpRight,
  ArrowDownRight,
  ArrowRightLeft,
  ChevronRight,
} from "lucide-react";
import {
  useAppData as useWallets,
  iconMap,
  WalletItem,
  WalletTransaction,
  TransactionType,
  IconKey,
} from "@/contexts/AppDataContext";
import {
  useCurrency,
  currencies as allCurrencies,
  convertCurrency,
  formatCurrency,
} from "@/contexts/CurrencyContext";
import { CurrencyInput, parseRawAmount } from "@/components/CurrencyInput";
import { toast } from "sonner";

const CATEGORIES = [
  "Food",
  "Transport",
  "Entertainment",
  "Bills",
  "Shopping",
  "Education",
  "Health",
  "Income",
  "Transfer",
  "Other",
];

// ─── helpers ──────────────────────────────────────────────────────────────────

function TxIcon({ type, dir }: { type: TransactionType; dir?: string }) {
  if (type === "income")
    return (
      <span className="h-8 w-8 rounded-xl flex items-center justify-center bg-emerald-500/10">
        <ArrowUpRight className="h-4 w-4 text-emerald-500" />
      </span>
    );
  if (type === "transfer")
    return (
      <span
        className={`h-8 w-8 rounded-xl flex items-center justify-center ${
          dir === "in" ? "bg-blue-500/10" : "bg-violet-500/10"
        }`}
      >
        <ArrowRightLeft
          className={`h-4 w-4 ${dir === "in" ? "text-blue-500" : "text-violet-500"}`}
        />
      </span>
    );
  return (
    <span className="h-8 w-8 rounded-xl flex items-center justify-center bg-rose-500/10">
      <ArrowDownRight className="h-4 w-4 text-rose-500" />
    </span>
  );
}

function txAmountColor(tx: WalletTransaction) {
  if (tx.type === "income") return "text-emerald-500";
  if (tx.type === "transfer") return tx.transferDirection === "in" ? "text-blue-500" : "text-violet-500";
  return "text-rose-500";
}

function txSign(tx: WalletTransaction) {
  if (tx.type === "income") return "+";
  if (tx.type === "transfer") return tx.transferDirection === "in" ? "+" : "-";
  return "-";
}

function calculateNextDate(dateStr: string, freq: "weekly" | "monthly" | "yearly"): string {
  const d = new Date(dateStr);
  if (freq === "weekly") d.setDate(d.getDate() + 7);
  else if (freq === "monthly") d.setMonth(d.getMonth() + 1);
  else d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().split("T")[0];
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function Wallets() {
  const { currency, format, convert } = useCurrency();
  const {
    wallets,
    addWallet,
    editWallet,
    deleteWallet,
    addTransaction,
    editTransaction,
    deleteTransaction,
    addRecurring,
  } = useWallets();

  // ── wallet dialogs
  const [addWalletOpen, setAddWalletOpen] = useState(false);
  const [editWalletOpen, setEditWalletOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<WalletItem | null>(null);

  // ── add-wallet form
  const [newName, setNewName] = useState("");
  const [newBalanceRaw, setNewBalanceRaw] = useState("");
  const [newCurrency, setNewCurrency] = useState("DEFAULT");
  const [newIconKey, setNewIconKey] = useState<IconKey>("wallet");

  // ── edit-wallet form
  const [ewName, setEwName] = useState("");
  const [ewCurrency, setEwCurrency] = useState("");

  // ── wallet detail sheet
  const [sheetWalletId, setSheetWalletId] = useState<string | null>(null);
  const sheetWallet = wallets.find((w) => w.id === sheetWalletId) ?? null;

  // ── add-transaction dialog
  const [addTxOpen, setAddTxOpen] = useState(false);
  const [txType, setTxType] = useState<TransactionType>("income");
  const [txAmountRaw, setTxAmountRaw] = useState("");
  const [txCurrencyCode, setTxCurrencyCode] = useState(currency);
  const [txDesc, setTxDesc] = useState("");
  const [txDate, setTxDate] = useState(new Date().toISOString().split("T")[0]);
  const [txCategory, setTxCategory] = useState("Other");
  const [txToWallet, setTxToWallet] = useState("");
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringFreq, setRecurringFreq] = useState<"weekly" | "monthly" | "yearly">("monthly");

  // ── edit-transaction dialog
  const [editTxOpen, setEditTxOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<WalletTransaction | null>(null);
  const [etType, setEtType] = useState<TransactionType>("income");
  const [etAmountRaw, setEtAmountRaw] = useState("");
  const [etCurrencyCode, setEtCurrencyCode] = useState(currency);
  const [etDesc, setEtDesc] = useState("");
  const [etDate, setEtDate] = useState("");
  const [etCategory, setEtCategory] = useState("Other");
  const [etToWallet, setEtToWallet] = useState("");

  const totalBalance = wallets.reduce(
    (sum, w) => sum + convert(w.balance, w.currency),
    0
  );

  // ── wallet actions ─────────────────────────────────────────────────────────

  const handleAddWallet = () => {
    if (!newName.trim()) return;
    const resolvedCurrency = newCurrency === "DEFAULT" ? currency : newCurrency;
    const inherits = newCurrency === "DEFAULT";
    addWallet(newName.trim(), parseRawAmount(newBalanceRaw), resolvedCurrency, newIconKey, inherits);
    setNewName(""); setNewBalanceRaw(""); setNewCurrency("DEFAULT"); setNewIconKey("wallet");
    setAddWalletOpen(false);
    toast.success("Wallet created!");
  };

  const openEditWallet = (w: WalletItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingWallet(w);
    setEwName(w.name);
    setEwCurrency(w.inheritsCurrency ? "DEFAULT" : w.currency);
    setEditWalletOpen(true);
  };

  const handleSaveWallet = () => {
    if (!editingWallet || !ewName.trim()) return;
    const resolvedCurrency = ewCurrency === "DEFAULT" ? currency : ewCurrency;
    const inherits = ewCurrency === "DEFAULT";
    editWallet(editingWallet.id, ewName.trim(), resolvedCurrency, inherits);
    setEditWalletOpen(false);
    toast.success("Wallet updated!");
  };

  const handleDeleteWallet = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (sheetWalletId === id) setSheetWalletId(null);
    deleteWallet(id);
    toast.success("Wallet deleted!");
  };

  // ── add transaction ────────────────────────────────────────────────────────

  const openAddTx = (type: TransactionType) => {
    setTxType(type);
    setTxAmountRaw("");
    setTxCurrencyCode(sheetWallet?.currency || currency);
    setTxDesc("");
    setTxDate(new Date().toISOString().split("T")[0]);
    setTxCategory(type === "transfer" ? "Transfer" : type === "income" ? "Income" : "Other");
    setTxToWallet("");
    setIsRecurring(false);
    setRecurringFreq("monthly");
    setAddTxOpen(true);
  };

  const handleAddTx = () => {
    if (!sheetWallet || !txAmountRaw) return;
    const enteredAmount = parseRawAmount(txAmountRaw);
    if (enteredAmount <= 0) return;
    if (txType === "transfer" && !txToWallet) return;

    const walletCurrency = sheetWallet.currency;
    // For transfers, always use wallet currency; otherwise check if different
    const isDifferentCurrency = txType !== "transfer" && txCurrencyCode !== walletCurrency;
    const balanceAmount = isDifferentCurrency
      ? convertCurrency(enteredAmount, txCurrencyCode, walletCurrency)
      : enteredAmount;

    addTransaction({
      walletId: sheetWallet.id,
      type: txType,
      description: txDesc.trim() || (txType === "income" ? "Income" : txType === "expense" ? "Expense" : "Transfer"),
      amount: balanceAmount,
      originalAmount: isDifferentCurrency ? enteredAmount : undefined,
      txCurrency: isDifferentCurrency ? txCurrencyCode : undefined,
      date: txDate,
      category: txCategory,
      toWalletId: txType === "transfer" ? txToWallet : undefined,
    });

    if (isRecurring && txType !== "transfer") {
      const nextDateStr = calculateNextDate(txDate, recurringFreq);
      addRecurring({
        description: txDesc.trim() || (txType === "income" ? "Income" : "Expense"),
        amount: Math.abs(balanceAmount),
        walletId: sheetWallet.id,
        type: txType,
        frequency: recurringFreq,
        nextDate: nextDateStr,
        active: true,
        category: txCategory,
      });
    }

    setAddTxOpen(false);
    toast.success(
      txType === "transfer"
        ? "Funds transferred!"
        : txType === "income"
        ? "Income added!"
        : "Expense added!"
    );
  };

  // ── edit transaction ───────────────────────────────────────────────────────

  const openEditTx = (tx: WalletTransaction) => {
    setEditingTx(tx);
    setEtType(tx.type);
    // Show the original entered amount if it exists, otherwise the wallet-currency amount
    setEtAmountRaw((tx.originalAmount ?? tx.amount).toString());
    setEtCurrencyCode(tx.txCurrency || sheetWallet?.currency || currency);
    setEtDesc(tx.description);
    setEtDate(tx.date);
    setEtCategory(tx.category);
    setEtToWallet(tx.relatedWalletId ?? "");
    setEditTxOpen(true);
  };

  const handleSaveTx = () => {
    if (!sheetWallet || !editingTx) return;
    const enteredAmount = parseRawAmount(etAmountRaw);
    if (enteredAmount <= 0) return;
    if (etType === "transfer" && !etToWallet) return;

    const walletCurrency = sheetWallet.currency;
    const isDifferentCurrency = etType !== "transfer" && etCurrencyCode !== walletCurrency;
    const balanceAmount = isDifferentCurrency
      ? convertCurrency(enteredAmount, etCurrencyCode, walletCurrency)
      : enteredAmount;

    editTransaction({
      walletId: sheetWallet.id,
      txId: editingTx.id,
      type: etType,
      description: etDesc.trim() || etType,
      amount: balanceAmount,
      originalAmount: isDifferentCurrency ? enteredAmount : undefined,
      txCurrency: isDifferentCurrency ? etCurrencyCode : undefined,
      date: etDate,
      category: etCategory,
      toWalletId: etType === "transfer" ? etToWallet : undefined,
    });

    setEditTxOpen(false);
    toast.success("Transaction updated!");
  };

  // ── delete transaction ──────────────────────────────────────────────────────

  const handleDeleteTx = (tx: WalletTransaction) => {
    if (!sheetWallet) return;
    if (tx.type === "transfer" && tx.transferDirection === "in") {
      toast.error("Delete the original transfer from the source wallet.");
      return;
    }
    deleteTransaction(sheetWallet.id, tx.id);
    toast.success("Transaction deleted!");
  };

  // ── transaction amount display ─────────────────────────────────────────────

  /**
   * Returns the JSX for the transaction amount in the wallet sheet.
   * - If the tx had a different currency: show original amount + the wallet-currency equivalent
   * - Otherwise: show the amount formatted in the wallet's own currency (no cross-currency conversion)
   */
  function TxAmountDisplay({ tx, wallet }: { tx: WalletTransaction; wallet: WalletItem }) {
    const sign = txSign(tx);
    const colorClass = txAmountColor(tx);

    if (tx.txCurrency && tx.originalAmount !== undefined) {
      // e.g. "+$100  ≈ Rp1,575,000"
      const originalFormatted = formatCurrency(tx.originalAmount, tx.txCurrency);
      const walletFormatted = formatCurrency(tx.amount, wallet.currency);
      return (
        <span className={`text-sm font-semibold ${colorClass} flex flex-col items-end`}>
          <span>{sign}{originalFormatted}</span>
          <span className="text-[11px] text-muted-foreground font-normal">
            ≈ {sign}{walletFormatted}
          </span>
        </span>
      );
    }

    // Same currency: just show the stored amount formatted in the wallet's currency
    return (
      <span className={`text-sm font-semibold ${colorClass}`}>
        {sign}{formatCurrency(tx.amount, wallet.currency)}
      </span>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Wallets</h1>
          <p className="text-muted-foreground">Manage your money across accounts</p>
        </div>
        <Button onClick={() => setAddWalletOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Wallet
        </Button>
      </div>

      {/* Total balance card */}
      <Card className="glass glass-dark">
        <CardContent className="p-6">
          <p className="text-sm text-muted-foreground">Total Balance (in {currency})</p>
          <p className="text-3xl font-bold text-foreground">{format(totalBalance)}</p>
        </CardContent>
      </Card>

      {/* Wallet grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {wallets.map((wallet) => {
          const Icon = iconMap[wallet.iconKey];
          return (
            <Card
              key={wallet.id}
              className="glass glass-dark hover:shadow-lg transition-all cursor-pointer group border hover:border-primary/40"
              onClick={() => setSheetWalletId(wallet.id)}
            >
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <div
                    className="h-10 w-10 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: wallet.color + "20" }}
                  >
                    <Icon className="h-5 w-5" style={{ color: wallet.color }} />
                  </div>
                  <div className="flex items-center gap-1">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                        <DropdownMenuItem onClick={(e) => openEditWallet(wallet, e)}>
                          <Pencil className="h-4 w-4 mr-2" />Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={(e) => handleDeleteWallet(wallet.id, e)}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">{wallet.name}</p>
                <p className="text-xl font-bold text-foreground">
                  {format(wallet.balance, wallet.currency)}
                </p>
                <div className="flex items-center justify-between mt-2">
                  <p className="text-xs text-muted-foreground">{wallet.currency} wallet</p>
                  <p className="text-xs text-muted-foreground">
                    {wallet.transactions.length} transaction{wallet.transactions.length !== 1 ? "s" : ""}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* ── Wallet Detail Sheet ─────────────────────────────────────────────── */}
      <Sheet open={!!sheetWalletId} onOpenChange={(o) => !o && setSheetWalletId(null)}>
        <SheetContent className="w-full sm:max-w-xl flex flex-col p-0" side="right">
          {sheetWallet && (() => {
            const Icon = iconMap[sheetWallet.iconKey];
            return (
              <>
                {/* Sheet header */}
                <SheetHeader className="p-6 pb-0">
                  <SheetTitle className="flex items-center gap-3">
                    <span
                      className="h-9 w-9 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: sheetWallet.color + "20" }}
                    >
                      <Icon className="h-5 w-5" style={{ color: sheetWallet.color }} />
                    </span>
                    {sheetWallet.name}
                  </SheetTitle>
                </SheetHeader>

                {/* Balance */}
                <div className="px-6 pt-4">
                  <div className="rounded-2xl bg-muted/50 p-5 text-center mb-5">
                    <p className="text-xs text-muted-foreground uppercase tracking-widest mb-1">
                      Current Balance
                    </p>
                    <p className="text-4xl font-bold text-foreground">
                      {formatCurrency(sheetWallet.balance, sheetWallet.currency)}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">{sheetWallet.currency}</p>
                  </div>

                  {/* Action buttons */}
                  <div className="grid grid-cols-3 gap-2 mb-5">
                    <Button
                      variant="outline"
                      className="flex-col h-16 gap-1 border-emerald-500/30 hover:bg-emerald-500/10 hover:text-emerald-600 hover:border-emerald-500"
                      onClick={() => openAddTx("income")}
                    >
                      <ArrowUpRight className="h-5 w-5 text-emerald-500" />
                      <span className="text-xs font-medium">Income</span>
                    </Button>
                    <Button
                      variant="outline"
                      className="flex-col h-16 gap-1 border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-600 hover:border-rose-500"
                      onClick={() => openAddTx("expense")}
                    >
                      <ArrowDownRight className="h-5 w-5 text-rose-500" />
                      <span className="text-xs font-medium">Expense</span>
                    </Button>
                    <Button
                      variant="outline"
                      className="flex-col h-16 gap-1 border-violet-500/30 hover:bg-violet-500/10 hover:text-violet-600 hover:border-violet-500"
                      onClick={() => openAddTx("transfer")}
                    >
                      <ArrowRightLeft className="h-5 w-5 text-violet-500" />
                      <span className="text-xs font-medium">Transfer</span>
                    </Button>
                  </div>

                  <p className="text-sm font-semibold text-foreground mb-2">
                    Transaction History
                    <span className="ml-2 text-xs text-muted-foreground font-normal">
                      ({sheetWallet.transactions.length})
                    </span>
                  </p>
                </div>

                {/* Transaction list */}
                <ScrollArea className="flex-1 px-6 pb-6">
                  {sheetWallet.transactions.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                      <div className="h-14 w-14 rounded-2xl bg-muted flex items-center justify-center mb-3">
                        <ArrowRightLeft className="h-6 w-6 text-muted-foreground" />
                      </div>
                      <p className="text-sm font-medium text-foreground">No transactions yet</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Add income, expenses, or transfers above
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {sheetWallet.transactions.map((tx, index) => {
                        const monthKey = tx.date.substring(0, 7);
                        const prevMonthKey = index > 0 ? sheetWallet.transactions[index - 1].date.substring(0, 7) : null;
                        const dateObj = new Date(tx.date);
                        const monthLabel = dateObj.toLocaleDateString("en-US", { month: "long", year: "numeric" });
                        const showDivider = monthKey !== prevMonthKey;

                        return (
                          <Fragment key={`txg-${tx.id}`}>
                            {showDivider && (
                              <div className="sticky top-0 z-10 py-1 pt-2 backdrop-blur-md bg-background/80">
                                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider pl-2">
                                  {monthLabel}
                                </p>
                              </div>
                            )}
                            <div
                              key={tx.id}
                              className="flex items-center justify-between p-3 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors group/tx"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                            <TxIcon type={tx.type} dir={tx.transferDirection} />
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-foreground truncate">
                                {tx.description}
                              </p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <p className="text-xs text-muted-foreground">{tx.date}</p>
                                <Badge variant="secondary" className="text-[10px] h-4 px-1">
                                  {tx.category}
                                </Badge>
                                {tx.type === "transfer" && (
                                  <Badge
                                    variant="outline"
                                    className={`text-[10px] h-4 px-1 ${
                                      tx.transferDirection === "in"
                                        ? "border-blue-500/30 text-blue-600"
                                        : "border-violet-500/30 text-violet-600"
                                    }`}
                                  >
                                    {tx.transferDirection === "in" ? "Received" : "Sent"}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 ml-2 shrink-0">
                            <TxAmountDisplay tx={tx} wallet={sheetWallet} />
                            {!(tx.type === "transfer" && tx.transferDirection === "in") && (
                              <div className="opacity-0 group-hover/tx:opacity-100 transition-opacity flex gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() => openEditTx(tx)}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                                  onClick={() => handleDeleteTx(tx)}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      </Fragment>
                    );
                  })}
                </div>
              )}
                </ScrollArea>
              </>
            );
          })()}
        </SheetContent>
      </Sheet>

      {/* ── Add Wallet Dialog ───────────────────────────────────────────────── */}
      <Dialog open={addWalletOpen} onOpenChange={setAddWalletOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add New Wallet</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Wallet Name</Label>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Savings Account"
              />
            </div>
            <div>
              <Label>Initial Balance</Label>
              <CurrencyInput
                value={newBalanceRaw}
                onChange={setNewBalanceRaw}
                currencyCode={newCurrency}
                placeholder="0"
              />
            </div>
            <div>
              <Label>Currency</Label>
              <Select value={newCurrency} onValueChange={setNewCurrency}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="DEFAULT">Default ({currency})</SelectItem>
                  {allCurrencies.map((c) => (
                    <SelectItem key={c.code} value={c.code}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Icon</Label>
              <Select value={newIconKey} onValueChange={(v) => setNewIconKey(v as IconKey)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="wallet">Wallet</SelectItem>
                  <SelectItem value="card">Card</SelectItem>
                  <SelectItem value="digital">Digital</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleAddWallet} className="w-full">Create Wallet</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Edit Wallet Dialog ──────────────────────────────────────────────── */}
      <Dialog open={editWalletOpen} onOpenChange={setEditWalletOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Wallet</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Wallet Name</Label>
              <Input value={ewName} onChange={(e) => setEwName(e.target.value)} />
            </div>
            <div>
              <Label>Currency</Label>
              <Select value={ewCurrency} onValueChange={setEwCurrency}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="DEFAULT">Default ({currency})</SelectItem>
                  {allCurrencies.map((c) => (
                    <SelectItem key={c.code} value={c.code}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleSaveWallet} className="w-full">Save Changes</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Add Transaction Dialog ──────────────────────────────────────────── */}
      <Dialog open={addTxOpen} onOpenChange={setAddTxOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {txType === "income" && <ArrowUpRight className="h-5 w-5 text-emerald-500" />}
              {txType === "expense" && <ArrowDownRight className="h-5 w-5 text-rose-500" />}
              {txType === "transfer" && <ArrowRightLeft className="h-5 w-5 text-violet-500" />}
              {txType === "income" ? "Add Income" : txType === "expense" ? "Add Expense" : "Transfer Funds"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Amount + Currency side by side */}
            <div className="grid grid-cols-5 gap-2">
              <div className="col-span-3">
                <Label>Amount</Label>
                <CurrencyInput
                  value={txAmountRaw}
                  onChange={setTxAmountRaw}
                  currencyCode={txCurrencyCode}
                  placeholder="0"
                />
              </div>
              <div className="col-span-2">
                <Label>Currency</Label>
                <Select
                  value={txCurrencyCode}
                  onValueChange={setTxCurrencyCode}
                  disabled={txType === "transfer"}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {allCurrencies.map((c) => (
                      <SelectItem key={c.code} value={c.code}>{c.code}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Conversion hint */}
            {txType !== "transfer" && txCurrencyCode !== sheetWallet?.currency && txAmountRaw && parseRawAmount(txAmountRaw) > 0 && (
              <p className="text-xs text-muted-foreground bg-muted/40 rounded-lg p-2">
                {parseRawAmount(txAmountRaw).toLocaleString()} {txCurrencyCode} ≈{" "}
                <strong>
                  {formatCurrency(
                    convertCurrency(parseRawAmount(txAmountRaw), txCurrencyCode, sheetWallet?.currency || currency),
                    sheetWallet?.currency || currency
                  )}
                </strong>{" "}
                will be added to your wallet balance.
              </p>
            )}

            <div>
              <Label>Description</Label>
              <Input
                placeholder="What was this for?"
                value={txDesc}
                onChange={(e) => setTxDesc(e.target.value)}
              />
            </div>
            <div>
              <Label>Date</Label>
              <Input
                type="date"
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
              />
            </div>
            {txType !== "transfer" && (
              <div>
                <Label>Category</Label>
                <Select value={txCategory} onValueChange={setTxCategory}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.filter((c) => c !== "Transfer").map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {txType === "transfer" && (
              <div>
                <Label>Transfer To</Label>
                <Select value={txToWallet} onValueChange={setTxToWallet}>
                  <SelectTrigger><SelectValue placeholder="Select destination wallet" /></SelectTrigger>
                  <SelectContent>
                    {wallets
                      .filter((w) => w.id !== sheetWalletId)
                      .map((w) => (
                        <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {txType !== "transfer" && (
              <>
                <div className="flex items-center gap-2 pt-2 pb-1 border-t mt-4">
                  <Checkbox
                    id="make-recurring"
                    checked={isRecurring}
                    onCheckedChange={(checked) => setIsRecurring(checked === true)}
                  />
                  <Label htmlFor="make-recurring" className="font-normal">
                    Make this a recurring transaction
                  </Label>
                </div>
                {isRecurring && (
                  <div className="animate-in fade-in slide-in-from-top-2">
                    <Label>Frequency</Label>
                    <Select value={recurringFreq} onValueChange={(v: any) => setRecurringFreq(v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                        <SelectItem value="yearly">Yearly</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground mt-2">
                      The next transaction will automatically apply on <strong>{calculateNextDate(txDate, recurringFreq)}</strong>.
                    </p>
                  </div>
                )}
              </>
            )}
            <Button
              onClick={handleAddTx}
              className="w-full"
              disabled={!txAmountRaw || (txType === "transfer" && !txToWallet)}
            >
              {txType === "income" ? "Add Income" : txType === "expense" ? "Add Expense" : "Transfer Funds"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Edit Transaction Dialog ─────────────────────────────────────────── */}
      <Dialog open={editTxOpen} onOpenChange={setEditTxOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Transaction</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Type</Label>
              <Select value={etType} onValueChange={(v) => setEtType(v as TransactionType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="income">Income</SelectItem>
                  <SelectItem value="expense">Expense</SelectItem>
                  <SelectItem value="transfer">Transfer</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Amount + Currency side by side */}
            <div className="grid grid-cols-5 gap-2">
              <div className="col-span-3">
                <Label>Amount</Label>
                <CurrencyInput
                  value={etAmountRaw}
                  onChange={setEtAmountRaw}
                  currencyCode={etCurrencyCode}
                  placeholder="0"
                />
              </div>
              <div className="col-span-2">
                <Label>Currency</Label>
                <Select
                  value={etCurrencyCode}
                  onValueChange={setEtCurrencyCode}
                  disabled={etType === "transfer"}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {allCurrencies.map((c) => (
                      <SelectItem key={c.code} value={c.code}>{c.code}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Conversion hint */}
            {etType !== "transfer" && etCurrencyCode !== sheetWallet?.currency && etAmountRaw && parseRawAmount(etAmountRaw) > 0 && (
              <p className="text-xs text-muted-foreground bg-muted/40 rounded-lg p-2">
                {parseRawAmount(etAmountRaw).toLocaleString()} {etCurrencyCode} ≈{" "}
                <strong>
                  {formatCurrency(
                    convertCurrency(parseRawAmount(etAmountRaw), etCurrencyCode, sheetWallet?.currency || currency),
                    sheetWallet?.currency || currency
                  )}
                </strong>{" "}
                will be applied to your wallet balance.
              </p>
            )}

            <div>
              <Label>Description</Label>
              <Input
                value={etDesc}
                onChange={(e) => setEtDesc(e.target.value)}
              />
            </div>
            <div>
              <Label>Date</Label>
              <Input
                type="date"
                value={etDate}
                onChange={(e) => setEtDate(e.target.value)}
              />
            </div>
            {etType !== "transfer" && (
              <div>
                <Label>Category</Label>
                <Select value={etCategory} onValueChange={setEtCategory}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.filter((c) => c !== "Transfer").map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {etType === "transfer" && (
              <div>
                <Label>Transfer To</Label>
                <Select value={etToWallet} onValueChange={setEtToWallet}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select destination wallet" />
                  </SelectTrigger>
                  <SelectContent>
                    {wallets
                      .filter((w) => w.id !== sheetWalletId)
                      .map((w) => (
                        <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <Button
              onClick={handleSaveTx}
              className="w-full"
              disabled={!etAmountRaw || (etType === "transfer" && !etToWallet)}
            >
              Save Changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
