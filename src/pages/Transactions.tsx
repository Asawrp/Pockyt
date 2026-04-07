import { useState, useEffect, Fragment } from "react";
import { useSearchParams } from "react-router-dom";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Search,
  ArrowUpRight,
  ArrowDownRight,
  ArrowRightLeft,
  MoreHorizontal,
  Pencil,
  Trash2,
  Wallet,
  Plus,
} from "lucide-react";
import {
  useAppData as useWallets,
  FlatTransaction,
  TransactionType,
} from "@/contexts/AppDataContext";
import { useCurrency, currencies as allCurrencies, convertCurrency, formatCurrency } from "@/contexts/CurrencyContext";
import { CurrencyInput, parseRawAmount } from "@/components/CurrencyInput";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";

const CATEGORIES = [
  "All",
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

const TYPE_FILTERS = ["All", "income", "expense", "transfer"];

// ─── helpers ──────────────────────────────────────────────────────────────────

function TxTypeIcon({ type, dir }: { type: TransactionType; dir?: string }) {
  if (type === "income")
    return (
      <span className="h-8 w-8 rounded-lg flex items-center justify-center bg-emerald-500/10">
        <ArrowUpRight className="h-4 w-4 text-emerald-500" />
      </span>
    );
  if (type === "transfer")
    return (
      <span
        className={`h-8 w-8 rounded-lg flex items-center justify-center ${
          dir === "in" ? "bg-blue-500/10" : "bg-violet-500/10"
        }`}
      >
        <ArrowRightLeft
          className={`h-4 w-4 ${dir === "in" ? "text-blue-500" : "text-violet-500"}`}
        />
      </span>
    );
  return (
    <span className="h-8 w-8 rounded-lg flex items-center justify-center bg-rose-500/10">
      <ArrowDownRight className="h-4 w-4 text-rose-500" />
    </span>
  );
}

function amountColor(tx: FlatTransaction) {
  if (tx.type === "income") return "text-emerald-500";
  if (tx.type === "transfer")
    return tx.transferDirection === "in" ? "text-blue-500" : "text-violet-500";
  return "text-rose-500";
}

function amountSign(tx: FlatTransaction) {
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

// ─── main component ───────────────────────────────────────────────────────────

export default function Transactions() {
  const { format, currency } = useCurrency();
  const { wallets, allTransactions, editTransaction, deleteTransaction, addTransaction, addRecurring } =
    useWallets();

  // ── filters
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [walletFilter, setWalletFilter] = useState("All");
  const [yearFilter, setYearFilter] = useState("All");
  const [monthFilter, setMonthFilter] = useState("All");

  // ── unique years and dynamic months
  const uniqueYears = Array.from(
    new Set(allTransactions.map((t) => t.date.substring(0, 4)))
  ).sort((a, b) => b.localeCompare(a));

  const uniqueMonthsInYear = Array.from(
    new Set(
      allTransactions
        .filter((t) => yearFilter === "All" || t.date.startsWith(yearFilter))
        .map((t) => t.date.substring(5, 7))
    )
  ).sort((a, b) => b.localeCompare(a));

  // ── edit dialog
  const [editOpen, setEditOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<FlatTransaction | null>(null);
  const [etType, setEtType] = useState<TransactionType>("income");
  const [etAmountRaw, setEtAmountRaw] = useState("");
  const [etCurrencyCode, setEtCurrencyCode] = useState(currency);
  const [etDesc, setEtDesc] = useState("");
  const [etDate, setEtDate] = useState("");
  const [etCategory, setEtCategory] = useState("Other");
  const [etToWallet, setEtToWallet] = useState("");

  const [searchParams] = useSearchParams();

  useEffect(() => {
    const monthTarget = searchParams.get("month");
    if (monthTarget) {
      setTimeout(() => {
        const el = document.getElementById(`month-${monthTarget}`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 300);
    }
  }, [searchParams]);

  // ── add tx dialog
  const [addTxOpen, setAddTxOpen] = useState(false);
  const [txType, setTxType] = useState<TransactionType>("income");
  const [txAmountRaw, setTxAmountRaw] = useState("");
  const [txCurrencyCode, setTxCurrencyCode] = useState(currency);
  const [txDesc, setTxDesc] = useState("");
  const [txDate, setTxDate] = useState(new Date().toISOString().split("T")[0]);
  const [txCategory, setTxCategory] = useState("Other");
  const [txToWallet, setTxToWallet] = useState("");
  const [txWalletId, setTxWalletId] = useState("");
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringFreq, setRecurringFreq] = useState<"weekly" | "monthly" | "yearly">("monthly");

  // ── filtered list (exclude "transfer in" globally UNLESS a specific wallet is targeted)
  const filtered = allTransactions.filter((t) => {
    if (walletFilter === "All" && t.type === "transfer" && t.transferDirection === "in") return false; 
    const matchSearch =
      t.description.toLowerCase().includes(search.toLowerCase()) ||
      t.walletName.toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter === "All" || t.type === typeFilter;
    const matchCat = categoryFilter === "All" || t.category === categoryFilter;
    const matchWallet = walletFilter === "All" || t.walletId === walletFilter;
    const matchYear = yearFilter === "All" || t.date.startsWith(yearFilter);
    const matchMonth = monthFilter === "All" || t.date.substring(5, 7) === monthFilter;
    return matchSearch && matchType && matchCat && matchWallet && matchYear && matchMonth;
  });

  // ── precise summary stats ──
  const statsPool = allTransactions.filter((t) => {
    const matchSearch = t.description.toLowerCase().includes(search.toLowerCase()) || t.walletName.toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter === "All" || t.type === typeFilter;
    const matchCat = categoryFilter === "All" || t.category === categoryFilter;
    const matchWallet = walletFilter === "All" || t.walletId === walletFilter;
    const matchYear = yearFilter === "All" || t.date.startsWith(yearFilter);
    const matchMonth = monthFilter === "All" || t.date.substring(5, 7) === monthFilter;
    return matchSearch && matchType && matchCat && matchWallet && matchYear && matchMonth;
  });

  const matchedIncome = statsPool.filter((t) => t.type === "income" || (t.type === "transfer" && t.transferDirection === "in")).reduce((s, t) => s + t.amount, 0);
  const matchedExpenses = statsPool.filter((t) => t.type === "expense" || (t.type === "transfer" && t.transferDirection === "out")).reduce((s, t) => s + t.amount, 0);
  const matchedNet = matchedIncome - matchedExpenses;

  // ── add handlers
  const openAddTx = (type: TransactionType) => {
    setTxType(type);
    setTxAmountRaw("");
    setTxCurrencyCode(currency);
    setTxDesc("");
    setTxDate(new Date().toISOString().split("T")[0]);
    setTxCategory(type === "transfer" ? "Transfer" : type === "income" ? "Income" : "Other");
    setTxToWallet("");
    setTxWalletId(wallets[0]?.id || "");
    setIsRecurring(false);
    setRecurringFreq("monthly");
    setAddTxOpen(true);
  };

  const handleAddTx = () => {
    if (!txWalletId || !txAmountRaw) return;
    const sheetWallet = wallets.find(w => w.id === txWalletId);
    if (!sheetWallet) return;
    const enteredAmount = parseRawAmount(txAmountRaw);
    if (enteredAmount <= 0) return;
    if (txType === "transfer" && !txToWallet) return;

    const walletCurrency = sheetWallet.currency;
    const isDifferentCurrency = txType !== "transfer" && txCurrencyCode !== walletCurrency;
    const balanceAmount = isDifferentCurrency
      ? convertCurrency(enteredAmount, txCurrencyCode, walletCurrency)
      : enteredAmount;

    addTransaction({
      walletId: txWalletId,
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
        walletId: txWalletId,
        type: txType,
        frequency: recurringFreq,
        nextDate: nextDateStr,
        active: true,
        category: txCategory,
      });
    }

    setAddTxOpen(false);
    toast.success("Transaction added!");
  };

  // ── edit handlers
  const openEdit = (tx: FlatTransaction) => {
    setEditingTx(tx);
    setEtType(tx.type);
    setEtAmountRaw((tx.originalAmount ?? tx.amount).toString());
    setEtCurrencyCode(tx.txCurrency || wallets.find(w => w.id === tx.walletId)?.currency || currency);
    setEtDesc(tx.description);
    setEtDate(tx.date);
    setEtCategory(tx.category);
    setEtToWallet(tx.relatedWalletId ?? "");
    setEditOpen(true);
  };

  const handleSave = () => {
    if (!editingTx) return;
    const amount = parseRawAmount(etAmountRaw);
    if (amount <= 0) return;
    if (etType === "transfer" && !etToWallet) return;
    const wallet = wallets.find(w => w.id === editingTx.walletId);
    if (!wallet) return;

    const isDifferentCurrency = etType !== "transfer" && etCurrencyCode !== wallet.currency;
    const balanceAmount = isDifferentCurrency
      ? convertCurrency(amount, etCurrencyCode, wallet.currency)
      : amount;

    editTransaction({
      walletId: editingTx.walletId,
      txId: editingTx.id,
      type: etType,
      description: etDesc.trim() || etType,
      amount: balanceAmount,
      originalAmount: isDifferentCurrency ? amount : undefined,
      txCurrency: isDifferentCurrency ? etCurrencyCode : undefined,
      date: etDate,
      category: etCategory,
      toWalletId: etType === "transfer" ? etToWallet : undefined,
    });

    setEditOpen(false);
    toast.success("Transaction updated!");
  };

  const handleDelete = (tx: FlatTransaction) => {
    if (tx.type === "transfer" && tx.transferDirection === "in") {
      toast.error("Delete from the source wallet.");
      return;
    }
    deleteTransaction(tx.walletId, tx.id);
    toast.success("Transaction deleted!");
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Transactions</h1>
          <p className="text-muted-foreground">All transactions across your wallets</p>
        </div>
        <Button onClick={() => openAddTx("expense")}>
          <Plus className="h-4 w-4 mr-2" />
          Add Transaction
        </Button>
      </div>

      {/* Legacy summary removed */}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-10"
            placeholder="Search transactions or wallet name…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            {TYPE_FILTERS.map((t) => (
              <SelectItem key={t} value={t}>
                {t === "All" ? "All Types" : t.charAt(0).toUpperCase() + t.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>
                {c === "All" ? "All Categories" : c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={walletFilter} onValueChange={setWalletFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Wallet" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Wallets</SelectItem>
            {wallets.map((w) => (
              <SelectItem key={w.id} value={w.id}>
                {w.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select 
          value={yearFilter} 
          onValueChange={(val) => {
            setYearFilter(val);
            setMonthFilter("All");
          }}
        >
          <SelectTrigger className="w-[120px]">
            <SelectValue placeholder="Year" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Years</SelectItem>
            {uniqueYears.map((y) => (
              <SelectItem key={y} value={y}>{y}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={monthFilter} onValueChange={setMonthFilter}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Month" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Months</SelectItem>
            {uniqueMonthsInYear.map((m) => {
              const d = new Date(`2000-${m}-02`); 
              const label = d.toLocaleDateString("en-US", { month: "long" });
              return (
                <SelectItem key={m} value={m}>
                  {label}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </div>

      <Card className="glass glass-dark p-6 space-y-4 shadow-lg border-primary/20 bg-background/40">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/20 flex items-center justify-center">
            <span className="text-xl">📊</span>
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground capitalize tracking-wide">
              {categoryFilter === "All" ? "Global Overview" : `${categoryFilter} Summary`}
            </h2>
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
              Filters applied
            </p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-6 pt-2">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Income</p>
            <p className="text-2xl font-black text-emerald-500 tracking-tight">+{formatCurrency(matchedIncome, currency)}</p>
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Expenses</p>
            <p className="text-2xl font-black text-rose-500 tracking-tight">-{formatCurrency(matchedExpenses, currency)}</p>
          </div>
          <div className={`space-y-1 pl-6 border-l border-border/50`}>
            <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Net Difference</p>
            <p className={`text-2xl font-black tracking-tight ${matchedNet >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
              {matchedNet >= 0 ? "+" : ""}{formatCurrency(matchedNet, currency)}
            </p>
          </div>
        </div>
      </Card>

      {/* Table */}
      <Card className="glass glass-dark">
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="h-14 w-14 rounded-2xl bg-muted flex items-center justify-center mb-3">
                <Wallet className="h-6 w-6 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground">No transactions found</p>
              <p className="text-xs text-muted-foreground mt-1">
                {allTransactions.length === 0
                  ? "Add transactions via the Wallets page."
                  : "Try adjusting your filters."}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Description</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Wallet</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((tx, index) => {
                  const monthKey = tx.date.substring(0, 7);
                  const prevMonthKey = index > 0 ? filtered[index - 1].date.substring(0, 7) : null;
                  const dateObj = new Date(tx.date);
                  const monthLabel = dateObj.toLocaleDateString("en-US", { month: "long", year: "numeric" });
                  const showDivider = monthKey !== prevMonthKey;

                  return (
                    <Fragment key={`txg-${tx.id}`}>
                      {showDivider && (
                        <TableRow id={`month-${monthKey}`} className="hover:bg-transparent bg-muted/20">
                          <TableCell colSpan={6} className="py-2 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                            {monthLabel}
                          </TableCell>
                        </TableRow>
                      )}
                      <TableRow key={tx.id} className="group">
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <TxTypeIcon type={tx.type} dir={tx.transferDirection} />
                            <div>
                              <span className="font-medium text-foreground">
                                {tx.description}
                              </span>
                              {tx.type === "transfer" && (
                                <p className="text-xs text-muted-foreground">
                                  {tx.transferDirection === "in" ? "↙ Received" : "↗ Sent"}
                                </p>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-xs">
                            {tx.category}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {tx.walletName}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {tx.date}
                        </TableCell>
                        <TableCell
                          className={`text-right font-semibold text-sm ${amountColor(tx)}`}
                        >
                          {amountSign(tx)}{format(tx.amount)}
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end pr-2">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="h-8 w-8 p-0 border border-border/40 hover:bg-muted/50 rounded-lg">
                                  <span className="sr-only">Open menu</span>
                                  <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-[160px] glass glass-dark">
                                <DropdownMenuItem className="cursor-pointer" onClick={() => openEdit(tx)}>
                                  <Pencil className="mr-2 h-4 w-4" /> Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="text-destructive focus:text-destructive cursor-pointer"
                                  onClick={() => handleDelete(tx)}
                                >
                                  <Trash2 className="mr-2 h-4 w-4" /> Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    </Fragment>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* ── Edit Transaction Dialog ─────────────────────────────────────────── */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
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
                    {CATEGORIES.filter((c) => c !== "All" && c !== "Transfer").map((c) => (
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
                      .filter((w) => w.id !== editingTx?.walletId)
                      .map((w) => (
                        <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <Button
              onClick={handleSave}
              className="w-full"
              disabled={!etAmountRaw || (etType === "transfer" && !etToWallet)}
            >
              Save Changes
            </Button>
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
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Type</Label>
                <Select value={txType} onValueChange={(v) => setTxType(v as TransactionType)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="income">Income</SelectItem>
                    <SelectItem value="expense">Expense</SelectItem>
                    <SelectItem value="transfer">Transfer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Source Wallet</Label>
                <Select value={txWalletId} onValueChange={setTxWalletId}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {wallets.map((w) => (
                      <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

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
                    {CATEGORIES.filter((c) => c !== "All" && c !== "Transfer").map((c) => (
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
                      .filter((w) => w.id !== txWalletId)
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
                    id="make-recurring-tx"
                    checked={isRecurring}
                    onCheckedChange={(checked) => setIsRecurring(checked === true)}
                  />
                  <Label htmlFor="make-recurring-tx" className="font-normal">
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
              disabled={!txAmountRaw || (txType === "transfer" && !txToWallet) || !txWalletId}
            >
              Add {txType === "income" ? "Income" : txType === "expense" ? "Expense" : "Transfer"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
