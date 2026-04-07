import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import {
  PiggyBank, Plus, Pencil, Trash2, ArrowDownLeft, ArrowUpRight, TrendingUp,
} from "lucide-react";
import { useAppData, SavingsPot } from "@/contexts/AppDataContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { CurrencyInput, parseRawAmount } from "@/components/CurrencyInput";
import { toast } from "sonner";

const POT_ICONS = ["🐷", "🏠", "✈️", "💻", "🎓", "💍", "🚗", "⚡", "🌴", "🎯"];

function blankPot() {
  return { name: "", walletId: "", targetRaw: "" };
}

export default function Savings() {
  const { format, currency } = useCurrency();
  const {
    savingsPots, wallets, addSavingsPot, editSavingsPot, deleteSavingsPot,
    depositToPot, withdrawFromPot,
    currentMonthIncome, currentMonthExpenses, currentMonthLeftover,
    savings, updateSavings,
  } = useAppData();

  // ── Add pot dialog
  const [addOpen, setAddOpen] = useState(false);
  const [addName, setAddName] = useState("");
  const [addWalletId, setAddWalletId] = useState("");
  const [addTargetRaw, setAddTargetRaw] = useState("");

  // ── Edit pot dialog
  const [editOpen, setEditOpen] = useState(false);
  const [editingPot, setEditingPot] = useState<SavingsPot | null>(null);
  const [editName, setEditName] = useState("");
  const [editWalletId, setEditWalletId] = useState("");
  const [editTargetRaw, setEditTargetRaw] = useState("");

  // ── Deposit dialog
  const [depositOpen, setDepositOpen] = useState(false);
  const [depositPot, setDepositPot] = useState<SavingsPot | null>(null);
  const [depositAmountRaw, setDepositAmountRaw] = useState("");
  const [depositWalletId, setDepositWalletId] = useState("");

  // ── Withdraw dialog
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawPot, setWithdrawPot] = useState<SavingsPot | null>(null);
  const [withdrawAmountRaw, setWithdrawAmountRaw] = useState("");
  const [withdrawWalletId, setWithdrawWalletId] = useState("");

  const totalSaved = savingsPots.reduce((s, p) => s + p.balance, 0);

  // ── Add pot
  const handleAdd = () => {
    if (!addName.trim() || !addWalletId) return;
    const target = parseRawAmount(addTargetRaw);
    addSavingsPot(addName.trim(), addWalletId, target > 0 ? target : undefined);
    setAddName(""); setAddWalletId(""); setAddTargetRaw("");
    setAddOpen(false);
    toast.success("Savings pot created!");
  };

  // ── Edit pot
  const openEdit = (pot: SavingsPot) => {
    setEditingPot(pot);
    setEditName(pot.name);
    setEditWalletId(pot.walletId);
    setEditTargetRaw(pot.targetAmount ? pot.targetAmount.toString() : "");
    setEditOpen(true);
  };

  const handleEdit = () => {
    if (!editingPot || !editName.trim() || !editWalletId) return;
    const target = parseRawAmount(editTargetRaw);
    editSavingsPot(editingPot.id, editName.trim(), editWalletId, target > 0 ? target : undefined);
    setEditOpen(false);
    toast.success("Savings pot updated!");
  };

  // ── Deposit
  const openDeposit = (pot: SavingsPot) => {
    setDepositPot(pot);
    setDepositAmountRaw("");
    setDepositWalletId(pot.walletId);
    setDepositOpen(true);
  };

  const handleDeposit = () => {
    if (!depositPot) return;
    const amt = parseRawAmount(depositAmountRaw);
    if (amt <= 0 || !depositWalletId) return;
    const wallet = wallets.find((w) => w.id === depositWalletId);
    if (!wallet) return;
    if (wallet.balance < amt) { toast.error("Insufficient wallet balance!"); return; }
    depositToPot(depositPot.id, amt, depositWalletId);
    setDepositOpen(false);
    toast.success(`${format(amt)} deposited to "${depositPot.name}"!`);
  };

  // ── Withdraw
  const openWithdraw = (pot: SavingsPot) => {
    setWithdrawPot(pot);
    setWithdrawAmountRaw("");
    setWithdrawWalletId(pot.walletId);
    setWithdrawOpen(true);
  };

  const handleWithdraw = () => {
    if (!withdrawPot) return;
    const amt = parseRawAmount(withdrawAmountRaw);
    if (amt <= 0 || !withdrawWalletId) return;
    if (withdrawPot.balance < amt) { toast.error("Insufficient savings balance!"); return; }
    withdrawFromPot(withdrawPot.id, amt, withdrawWalletId);
    setWithdrawOpen(false);
    toast.success(`${format(amt)} withdrawn from "${withdrawPot.name}"!`);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Savings</h1>
          <p className="text-muted-foreground">Multiple savings pots — one for every goal</p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />New Pot
        </Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="glass glass-dark">
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-1">
              <PiggyBank className="h-5 w-5 text-primary" />
              <p className="text-sm text-muted-foreground">Total Saved</p>
            </div>
            <p className="text-2xl font-bold text-foreground">{format(totalSaved)}</p>
            <p className="text-xs text-muted-foreground mt-1">Across {savingsPots.length} pot{savingsPots.length !== 1 ? "s" : ""}</p>
          </CardContent>
        </Card>
        <Card className="glass glass-dark">
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">This Month's Leftover</p>
            <p className={`text-2xl font-bold mt-1 ${currentMonthLeftover >= 0 ? "text-emerald-500" : "text-rose-500"}`}>
              {currentMonthLeftover >= 0 ? "+" : ""}{format(currentMonthLeftover)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {format(currentMonthIncome)} in − {format(currentMonthExpenses)} out
            </p>
          </CardContent>
        </Card>
        <Card className="glass glass-dark">
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="h-5 w-5 text-primary" />
              <p className="text-sm text-muted-foreground">Auto-Save Rate</p>
            </div>
            <p className="text-2xl font-bold text-foreground">{savings.autoSavePct}%</p>
            <p className="text-xs text-muted-foreground mt-1">of leftover → {format(Math.max(0, (currentMonthLeftover * savings.autoSavePct) / 100))}</p>
          </CardContent>
        </Card>
      </div>

      {/* Pot grid */}
      {savingsPots.length === 0 ? (
        <Card className="glass glass-dark">
          <CardContent className="py-16 text-center">
            <PiggyBank className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="font-medium text-foreground">No savings pots yet</p>
            <p className="text-sm text-muted-foreground mt-1">Create a pot for each thing you're saving toward.</p>
            <Button className="mt-4" onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />Create Your First Pot
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {savingsPots.map((pot, idx) => {
            const wallet = wallets.find((w) => w.id === pot.walletId);
            const pct = pot.targetAmount 
              ? Math.min((pot.balance / pot.targetAmount) * 100, 100) 
              : null;
            const done = pct !== null && pct >= 100;
            const potIcon = POT_ICONS[idx % POT_ICONS.length];

            return (
              <Card
                key={pot.id}
                className={`glass glass-dark group ${done ? "border-emerald-500/30" : ""}`}
              >
                <CardContent className="p-5 space-y-4">
                  {/* Top row */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className="h-11 w-11 rounded-xl flex items-center justify-center text-xl"
                        style={{ backgroundColor: pot.color + "25" }}
                      >
                        {potIcon}
                      </div>
                      <div>
                        <p className="font-semibold text-foreground">{pot.name}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {wallet ? wallet.name : "—"}
                          {done && <span className="ml-2 text-emerald-500 font-medium">✓ Goal reached!</span>}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(pot)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost" size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => { deleteSavingsPot(pot.id); toast.success("Pot deleted!"); }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  {/* Balance + progress */}
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="font-bold text-foreground text-lg">{format(pot.balance)}</span>
                      {pot.targetAmount && (
                        <span className="text-muted-foreground">of {format(pot.targetAmount)}</span>
                      )}
                    </div>
                    {pct !== null && (
                      <>
                        <Progress
                          value={pct}
                          className={`h-2 ${done ? "[&>div]:bg-emerald-500" : ""}`}
                        />
                        <p className="text-xs text-muted-foreground mt-1.5">
                          {pct.toFixed(0)}% complete
                          {!done && ` • ${format(pot.targetAmount! - pot.balance)} to go`}
                        </p>
                      </>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      size="sm"
                      className="h-8 text-xs bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20"
                      variant="ghost"
                      onClick={() => openDeposit(pot)}
                    >
                      <ArrowDownLeft className="h-3.5 w-3.5 mr-1" />Deposit
                    </Button>
                    <Button
                      size="sm"
                      className="h-8 text-xs"
                      variant="outline"
                      onClick={() => openWithdraw(pot)}
                      disabled={pot.balance <= 0}
                    >
                      <ArrowUpRight className="h-3.5 w-3.5 mr-1" />Withdraw
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* ── Add Pot Dialog ──────────────────────────────────────────────────── */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Savings Pot</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Pot Name</Label>
              <Input
                value={addName}
                onChange={(e) => setAddName(e.target.value)}
                placeholder="e.g. Emergency Fund, New Laptop…"
              />
            </div>
            <div>
              <Label>Linked Wallet</Label>
              <Select value={addWalletId} onValueChange={setAddWalletId}>
                <SelectTrigger><SelectValue placeholder="Select wallet" /></SelectTrigger>
                <SelectContent>
                  {wallets.map((w) => (
                    <SelectItem key={w.id} value={w.id}>{w.name} ({format(w.balance)})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Target Amount (optional)</Label>
              <CurrencyInput
                value={addTargetRaw}
                onChange={setAddTargetRaw}
                currencyCode={currency}
                placeholder="Leave blank for no target"
              />
            </div>
            <Button onClick={handleAdd} className="w-full" disabled={!addName.trim() || !addWalletId}>
              Create Pot
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Edit Pot Dialog ─────────────────────────────────────────────────── */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Savings Pot</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Pot Name</Label>
              <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
            </div>
            <div>
              <Label>Linked Wallet</Label>
              <Select value={editWalletId} onValueChange={setEditWalletId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {wallets.map((w) => (
                    <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Target Amount (optional)</Label>
              <CurrencyInput
                value={editTargetRaw}
                onChange={setEditTargetRaw}
                currencyCode={currency}
                placeholder="Leave blank for no target"
              />
            </div>
            <Button onClick={handleEdit} className="w-full" disabled={!editName.trim() || !editWalletId}>
              Save Changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Deposit Dialog ──────────────────────────────────────────────────── */}
      <Dialog open={depositOpen} onOpenChange={setDepositOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deposit to "{depositPot?.name}"</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Amount</Label>
              <CurrencyInput
                value={depositAmountRaw}
                onChange={setDepositAmountRaw}
                currencyCode={currency}
                placeholder="0"
              />
            </div>
            <div>
              <Label>Deduct from Wallet</Label>
              <Select value={depositWalletId} onValueChange={setDepositWalletId}>
                <SelectTrigger><SelectValue placeholder="Select wallet" /></SelectTrigger>
                <SelectContent>
                  {wallets.map((w) => (
                    <SelectItem key={w.id} value={w.id}>{w.name} ({format(w.balance)})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleDeposit} className="w-full" disabled={!depositAmountRaw || !depositWalletId}>
              Deposit
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Withdraw Dialog ─────────────────────────────────────────────────── */}
      <Dialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Withdraw from "{withdrawPot?.name}"</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Available: <span className="font-semibold text-foreground">{format(withdrawPot?.balance ?? 0)}</span>
            </p>
            <div>
              <Label>Amount</Label>
              <CurrencyInput
                value={withdrawAmountRaw}
                onChange={setWithdrawAmountRaw}
                currencyCode={currency}
                placeholder="0"
              />
            </div>
            <div>
              <Label>Add to Wallet</Label>
              <Select value={withdrawWalletId} onValueChange={setWithdrawWalletId}>
                <SelectTrigger><SelectValue placeholder="Select wallet" /></SelectTrigger>
                <SelectContent>
                  {wallets.map((w) => (
                    <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleWithdraw} className="w-full" disabled={!withdrawAmountRaw || !withdrawWalletId}>
              Withdraw
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
