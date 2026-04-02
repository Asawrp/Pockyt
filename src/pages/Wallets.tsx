import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Wallet, CreditCard, Smartphone, MoreHorizontal, Pencil, Trash2, ArrowUpRight, ArrowDownRight, ArrowRightLeft } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useCurrency, currencies as allCurrencies } from "@/contexts/CurrencyContext";
import { toast } from "sonner";

interface WalletTransaction {
  id: string;
  type: "income" | "expense" | "transfer";
  description: string;
  amount: number;
  date: string;
  toWallet?: string;
}

interface WalletItem {
  id: string;
  name: string;
  balance: number;
  currency: string;
  icon: typeof Wallet;
  color: string;
  transactions: WalletTransaction[];
}

const iconOptions = [
  { icon: Wallet, label: "Wallet" },
  { icon: CreditCard, label: "Card" },
  { icon: Smartphone, label: "Digital" },
];

export default function Wallets() {
  const { currency, format, convert } = useCurrency();

  const [wallets, setWallets] = useState<WalletItem[]>([
    { id: "1", name: "Cash", balance: 450, currency: "USD", icon: Wallet, color: "hsl(var(--chart-1))", transactions: [] },
    { id: "2", name: "Bank Account", balance: 3200, currency: "USD", icon: CreditCard, color: "hsl(var(--chart-2))", transactions: [] },
    { id: "3", name: "PayPal", balance: 600, currency: "USD", icon: Smartphone, color: "hsl(var(--chart-3))", transactions: [] },
  ]);

  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedWallet, setSelectedWallet] = useState<WalletItem | null>(null);

  // Add wallet form
  const [newName, setNewName] = useState("");
  const [newBalance, setNewBalance] = useState("");
  const [newWalletCurrency, setNewWalletCurrency] = useState(currency);

  // Edit wallet form
  const [editName, setEditName] = useState("");
  const [editCurrency, setEditCurrency] = useState("");

  // Transaction form inside wallet detail
  const [txType, setTxType] = useState<"income" | "expense" | "transfer">("income");
  const [txAmount, setTxAmount] = useState("");
  const [txDesc, setTxDesc] = useState("");
  const [txToWallet, setTxToWallet] = useState("");

  const totalBalance = wallets.reduce((sum, w) => sum + convert(w.balance, w.currency), 0);

  const addWallet = () => {
    if (!newName.trim()) return;
    setWallets([...wallets, {
      id: Date.now().toString(),
      name: newName,
      balance: parseFloat(newBalance) || 0,
      currency: newWalletCurrency,
      icon: Wallet,
      color: `hsl(var(--chart-${(wallets.length % 5) + 1}))`,
      transactions: [],
    }]);
    setNewName("");
    setNewBalance("");
    setNewWalletCurrency(currency);
    setAddOpen(false);
    toast.success("Wallet created!");
  };

  const openEdit = (wallet: WalletItem) => {
    setSelectedWallet(wallet);
    setEditName(wallet.name);
    setEditCurrency(wallet.currency);
    setEditOpen(true);
  };

  const saveEdit = () => {
    if (!selectedWallet || !editName.trim()) return;
    setWallets(wallets.map(w =>
      w.id === selectedWallet.id ? { ...w, name: editName, currency: editCurrency } : w
    ));
    setEditOpen(false);
    toast.success("Wallet updated!");
  };

  const deleteWallet = (id: string) => {
    setWallets(wallets.filter(w => w.id !== id));
    toast.success("Wallet deleted!");
  };

  const openDetail = (wallet: WalletItem) => {
    setSelectedWallet(wallet);
    setTxType("income");
    setTxAmount("");
    setTxDesc("");
    setTxToWallet("");
    setDetailOpen(true);
  };

  const addTransaction = () => {
    if (!selectedWallet || !txAmount) return;
    const amount = parseFloat(txAmount);
    if (isNaN(amount) || amount <= 0) return;

    const tx: WalletTransaction = {
      id: Date.now().toString(),
      type: txType,
      description: txDesc || (txType === "transfer" ? `Transfer to ${wallets.find(w => w.id === txToWallet)?.name}` : txType === "income" ? "Income" : "Expense"),
      amount,
      date: new Date().toISOString().split("T")[0],
      toWallet: txType === "transfer" ? txToWallet : undefined,
    };

    setWallets(prev => prev.map(w => {
      if (w.id === selectedWallet.id) {
        const newBal = txType === "income" ? w.balance + amount : w.balance - amount;
        return { ...w, balance: newBal, transactions: [tx, ...w.transactions] };
      }
      if (txType === "transfer" && w.id === txToWallet) {
        return { ...w, balance: w.balance + amount };
      }
      return w;
    }));

    setSelectedWallet(prev => prev ? {
      ...prev,
      balance: txType === "income" ? prev.balance + amount : prev.balance - amount,
      transactions: [tx, ...prev.transactions],
    } : null);

    setTxAmount("");
    setTxDesc("");
    toast.success(txType === "transfer" ? "Funds transferred!" : `${txType === "income" ? "Income" : "Expense"} added!`);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Wallets</h1>
          <p className="text-muted-foreground">Manage your money across accounts</p>
        </div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" />Add Wallet</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add New Wallet</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Wallet Name</Label>
                <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Savings Account" />
              </div>
              <div>
                <Label>Initial Balance</Label>
                <Input type="number" value={newBalance} onChange={(e) => setNewBalance(e.target.value)} placeholder="0.00" />
              </div>
              <div>
                <Label>Currency</Label>
                <Select value={newWalletCurrency} onValueChange={setNewWalletCurrency}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {allCurrencies.map(c => <SelectItem key={c.code} value={c.code}>{c.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={addWallet} className="w-full">Create Wallet</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="glass glass-dark">
        <CardContent className="p-6">
          <p className="text-sm text-muted-foreground">Total Balance (in {currency})</p>
          <p className="text-3xl font-bold text-foreground">{format(totalBalance)}</p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {wallets.map((wallet) => (
          <Card
            key={wallet.id}
            className="glass glass-dark hover:shadow-md transition-shadow cursor-pointer"
            onClick={() => openDetail(wallet)}
          >
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="h-10 w-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: wallet.color + "20" }}>
                  <wallet.icon className="h-5 w-5" style={{ color: wallet.color }} />
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenuItem onClick={() => openEdit(wallet)}>
                      <Pencil className="h-4 w-4 mr-2" />Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-destructive" onClick={() => deleteWallet(wallet.id)}>
                      <Trash2 className="h-4 w-4 mr-2" />Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <p className="text-sm text-muted-foreground">{wallet.name}</p>
              <p className="text-xl font-bold text-foreground">
                {format(wallet.balance, wallet.currency)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">{wallet.currency} wallet</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Edit Wallet Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Wallet</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Wallet Name</Label>
              <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
            </div>
            <div>
              <Label>Currency</Label>
              <Select value={editCurrency} onValueChange={setEditCurrency}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {allCurrencies.map(c => <SelectItem key={c.code} value={c.code}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={saveEdit} className="w-full">Save Changes</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Wallet Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedWallet && <selectedWallet.icon className="h-5 w-5" style={{ color: selectedWallet.color }} />}
              {selectedWallet?.name}
            </DialogTitle>
          </DialogHeader>
          {selectedWallet && (
            <div className="space-y-4">
              <div className="text-center p-4 rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground">Balance</p>
                <p className="text-2xl font-bold text-foreground">
                  {format(selectedWallet.balance, selectedWallet.currency)}
                </p>
                <p className="text-xs text-muted-foreground">{selectedWallet.currency}</p>
              </div>

              {/* Quick Actions */}
              <div className="space-y-3">
                <div className="flex gap-2">
                  <Button
                    variant={txType === "income" ? "default" : "outline"}
                    size="sm"
                    className="flex-1"
                    onClick={() => setTxType("income")}
                  >
                    <ArrowUpRight className="h-4 w-4 mr-1" />Income
                  </Button>
                  <Button
                    variant={txType === "expense" ? "default" : "outline"}
                    size="sm"
                    className="flex-1"
                    onClick={() => setTxType("expense")}
                  >
                    <ArrowDownRight className="h-4 w-4 mr-1" />Expense
                  </Button>
                  <Button
                    variant={txType === "transfer" ? "default" : "outline"}
                    size="sm"
                    className="flex-1"
                    onClick={() => setTxType("transfer")}
                  >
                    <ArrowRightLeft className="h-4 w-4 mr-1" />Transfer
                  </Button>
                </div>

                <div className="flex gap-2">
                  <Input
                    type="number"
                    placeholder="Amount"
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    className="flex-1"
                  />
                  <Input
                    placeholder="Description (optional)"
                    value={txDesc}
                    onChange={(e) => setTxDesc(e.target.value)}
                    className="flex-1"
                  />
                </div>

                {txType === "transfer" && (
                  <Select value={txToWallet} onValueChange={setTxToWallet}>
                    <SelectTrigger><SelectValue placeholder="Transfer to..." /></SelectTrigger>
                    <SelectContent>
                      {wallets.filter(w => w.id !== selectedWallet.id).map(w => (
                        <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                <Button onClick={addTransaction} className="w-full" disabled={!txAmount || (txType === "transfer" && !txToWallet)}>
                  {txType === "transfer" ? "Transfer Funds" : txType === "income" ? "Add Income" : "Add Expense"}
                </Button>
              </div>

              {/* Transaction History */}
              {selectedWallet.transactions.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-foreground mb-2">Recent Activity</p>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {selectedWallet.transactions.map(tx => (
                      <div key={tx.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                        <div className="flex items-center gap-2">
                          <div className={`h-6 w-6 rounded-md flex items-center justify-center ${
                            tx.type === "income" ? "bg-success/10" : tx.type === "transfer" ? "bg-primary/10" : "bg-destructive/10"
                          }`}>
                            {tx.type === "income" ? <ArrowUpRight className="h-3 w-3 text-success" /> :
                             tx.type === "transfer" ? <ArrowRightLeft className="h-3 w-3 text-primary" /> :
                             <ArrowDownRight className="h-3 w-3 text-destructive" />}
                          </div>
                          <div>
                            <p className="text-sm font-medium">{tx.description}</p>
                            <p className="text-xs text-muted-foreground">{tx.date}</p>
                          </div>
                        </div>
                        <span className={`text-sm font-semibold ${
                          tx.type === "income" ? "text-success" : "text-destructive"
                        }`}>
                          {tx.type === "income" ? "+" : "-"}{format(tx.amount, selectedWallet.currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
