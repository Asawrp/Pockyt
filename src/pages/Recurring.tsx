import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Plus, Repeat, Trash2, Pencil, ArrowUpRight, ArrowDownRight,
} from "lucide-react";
import { useAppData, RecurringItem } from "@/contexts/AppDataContext";
import { useCurrency, currencies as allCurrencies, convertCurrency } from "@/contexts/CurrencyContext";
import { CurrencyInput, parseRawAmount } from "@/components/CurrencyInput";
import { toast } from "sonner";

const EXPENSE_CATEGORIES = ["Food", "Transport", "Entertainment", "Bills", "Shopping", "Education", "Health", "Other"];
const INCOME_CATEGORIES  = ["Salary", "Allowance", "Freelance", "Rental", "Business", "Other"];
const FREQUENCIES = ["weekly", "monthly", "yearly"] as const;

// ─── Form is OUTSIDE the component to prevent remount on every render ─────────

interface RecurringFormProps {
  form: Omit<RecurringItem, "id">;
  setForm: React.Dispatch<React.SetStateAction<Omit<RecurringItem, "id">>>;
  wallets: { id: string; name: string; currency: string }[];
  currency: string;
  allCurrencies: { code: string; label: string }[];
}

function RecurringForm({ form, setForm, wallets, currency, allCurrencies }: RecurringFormProps) {
  const categories = form.type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const currentWallet = wallets.find(w => w.id === form.walletId);
  const targetCurrency = form.txCurrency || currentWallet?.currency || currency;

  return (
    <div className="space-y-4">
      {/* Type */}
      <div>
        <Label>Type</Label>
        <div className="grid grid-cols-2 gap-2 mt-1">
          <Button
            type="button"
            variant={form.type === "expense" ? "default" : "outline"}
            className={`flex items-center gap-2 ${form.type === "expense" ? "bg-rose-500 hover:bg-rose-600 border-rose-500" : "border-rose-500/30 text-rose-500 hover:bg-rose-500/10"}`}
            onClick={() => setForm((f) => ({ ...f, type: "expense", category: EXPENSE_CATEGORIES[0] }))}
          >
            <ArrowDownRight className="h-4 w-4" /> Expense
          </Button>
          <Button
            type="button"
            variant={form.type === "income" ? "default" : "outline"}
            className={`flex items-center gap-2 ${form.type === "income" ? "bg-emerald-500 hover:bg-emerald-600 border-emerald-500" : "border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/10"}`}
            onClick={() => setForm((f) => ({ ...f, type: "income", category: INCOME_CATEGORIES[0] }))}
          >
            <ArrowUpRight className="h-4 w-4" /> Income
          </Button>
        </div>
      </div>

      {/* Description */}
      <div>
        <Label>Description</Label>
        <Input
          value={form.description}
          onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          placeholder={form.type === "income" ? "e.g. Monthly Salary" : "e.g. Netflix"}
        />
      </div>

      {/* Amount and Currency */}
      <div className="grid grid-cols-5 gap-2">
        <div className="col-span-3">
          <Label>Amount</Label>
          <CurrencyInput
            value={(form.originalAmount || form.amount) > 0 ? (form.originalAmount || form.amount).toString() : ""}
            onChange={(raw) => {
              const val = parseRawAmount(raw);
              setForm((f) => ({ ...f, amount: val, originalAmount: val }));
            }}
            currencyCode={targetCurrency}
            placeholder="0"
          />
        </div>
        <div className="col-span-2">
          <Label>Currency</Label>
          <Select
            value={targetCurrency}
            onValueChange={(v) => setForm(f => ({ ...f, txCurrency: v }))}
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

      {/* Frequency */}
      <div>
        <Label>Frequency</Label>
        <Select value={form.frequency} onValueChange={(v) => setForm((f) => ({ ...f, frequency: v as "weekly" | "monthly" }))}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {FREQUENCIES.map((freq) => (
              <SelectItem key={freq} value={freq}>{freq.charAt(0).toUpperCase() + freq.slice(1)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Category */}
      <div>
        <Label>Category</Label>
        <Select
          value={categories.includes(form.category) ? form.category : categories[0]}
          onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}
        >
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Wallet */}
      <div>
        <Label>Wallet</Label>
        <Select value={form.walletId} onValueChange={(v) => setForm((f) => ({ ...f, walletId: v }))}>
          <SelectTrigger><SelectValue placeholder="Select wallet" /></SelectTrigger>
          <SelectContent>
            {wallets.length === 0
              ? <SelectItem value="_none" disabled>No wallets yet</SelectItem>
              : wallets.map((w) => <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>)
            }
          </SelectContent>
        </Select>
      </div>

      {/* Next Date */}
      <div>
        <Label>Next Date</Label>
        <Input
          type="date"
          value={form.nextDate}
          onChange={(e) => setForm((f) => ({ ...f, nextDate: e.target.value }))}
        />
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

function blankForm(): Omit<RecurringItem, "id"> {
  return {
    type: "expense",
    description: "", amount: 0, frequency: "monthly",
    category: "Bills", walletId: "", active: true,
    nextDate: new Date().toISOString().split("T")[0],
  };
}

export default function Recurring() {
  const { format, currency } = useCurrency();
  const { recurring, wallets, addRecurring, editRecurring, deleteRecurring, toggleRecurring } = useAppData();

  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState<Omit<RecurringItem, "id">>(blankForm());

  const [editOpen, setEditOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Omit<RecurringItem, "id">>(blankForm());

  const activeItems = recurring.filter((i) => i.active);

  const totalMonthlyExpenses = activeItems
    .filter((i) => i.type === "expense" || !i.type)
    .reduce((s, i) => s + i.amount * (i.frequency === "weekly" ? 4 : i.frequency === "yearly" ? 1/12 : 1), 0);

  const totalMonthlyIncome = activeItems
    .filter((i) => i.type === "income")
    .reduce((s, i) => s + i.amount * (i.frequency === "weekly" ? 4 : i.frequency === "yearly" ? 1/12 : 1), 0);

  const handleAdd = () => {
    if (!addForm.description.trim() || !addForm.amount || !addForm.walletId) return;
    const wallet = wallets.find(w => w.id === addForm.walletId);
    let finalPayload = { ...addForm };
    
    if (wallet && addForm.txCurrency && addForm.txCurrency !== wallet.currency) {
      finalPayload.originalAmount = addForm.amount;
      finalPayload.amount = convertCurrency(addForm.amount, addForm.txCurrency, wallet.currency);
    } else {
      finalPayload.txCurrency = undefined;
      finalPayload.originalAmount = undefined;
    }

    addRecurring(finalPayload);
    setAddForm(blankForm());
    setAddOpen(false);
    toast.success("Recurring item added!");
  };

  const openEdit = (item: RecurringItem) => {
    setEditingId(item.id);
    setEditForm({
      type: item.type ?? "expense",
      description: item.description,
      amount: item.originalAmount || item.amount,
      originalAmount: item.originalAmount,
      txCurrency: item.txCurrency,
      frequency: item.frequency,
      category: item.category,
      walletId: item.walletId,
      active: item.active,
      nextDate: item.nextDate,
    });
    setEditOpen(true);
  };

  const handleEdit = () => {
    if (!editingId || !editForm.description.trim() || !editForm.amount || !editForm.walletId) return;
    const wallet = wallets.find(w => w.id === editForm.walletId);
    
    let finalPayload = { ...editForm };
    if (wallet && editForm.txCurrency && editForm.txCurrency !== wallet.currency) {
      finalPayload.originalAmount = editForm.amount;
      finalPayload.amount = convertCurrency(editForm.amount, editForm.txCurrency, wallet.currency);
    } else {
      finalPayload.txCurrency = undefined;
      finalPayload.originalAmount = undefined;
    }

    editRecurring(editingId, finalPayload);
    setEditOpen(false);
    toast.success("Recurring item updated!");
  };

  const handleDelete = (id: string) => {
    deleteRecurring(id);
    toast.success("Recurring item deleted!");
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Recurring</h1>
          <p className="text-muted-foreground">Manage repeating transactions</p>
        </div>
        <Button onClick={() => { setAddForm(blankForm()); setAddOpen(true); }}>
          <Plus className="h-4 w-4 mr-2" />Add Recurring
        </Button>
      </div>

      {/* Summary — two cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="glass glass-dark border-rose-500/20">
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-1">
              <ArrowDownRight className="h-4 w-4 text-rose-500" />
              <p className="text-sm text-muted-foreground">Est. Monthly Expenses</p>
            </div>
            <p className="text-2xl font-bold text-rose-500">{format(totalMonthlyExpenses)}</p>
            <p className="text-xs text-muted-foreground mt-1">Active items only</p>
          </CardContent>
        </Card>
        <Card className="glass glass-dark border-emerald-500/20">
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-1">
              <ArrowUpRight className="h-4 w-4 text-emerald-500" />
              <p className="text-sm text-muted-foreground">Est. Monthly Income</p>
            </div>
            <p className="text-2xl font-bold text-emerald-500">{format(totalMonthlyIncome)}</p>
            <p className="text-xs text-muted-foreground mt-1">Active items only</p>
          </CardContent>
        </Card>
      </div>

      {/* List */}
      {recurring.length === 0 ? (
        <Card className="glass glass-dark">
          <CardContent className="py-16 text-center">
            <Repeat className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="font-medium text-foreground">No recurring items</p>
            <p className="text-sm text-muted-foreground mt-1">Add subscriptions, bills, or regular income.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {recurring.map((item) => {
            const wallet = wallets.find((w) => w.id === item.walletId);
            const isIncome = item.type === "income";
            return (
              <Card key={item.id} className={`glass glass-dark group ${!item.active ? "opacity-60" : ""}`}>
                <CardContent className="p-4 flex items-center gap-4">
                  <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${isIncome ? "bg-emerald-500/10" : "bg-rose-500/10"}`}>
                    {isIncome
                      ? <ArrowUpRight className="h-5 w-5 text-emerald-500" />
                      : <ArrowDownRight className="h-5 w-5 text-rose-500" />
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground">{item.description}</p>
                    <div className="flex items-center gap-2 flex-wrap text-xs text-muted-foreground mt-0.5">
                      <Badge variant="secondary" className={`text-xs ${isIncome ? "text-emerald-500" : "text-rose-500"}`}>
                        {isIncome ? "Income" : "Expense"}
                      </Badge>
                      <Badge variant="outline" className="text-xs">{item.frequency}</Badge>
                      <Badge variant="outline" className="text-xs">{item.category}</Badge>
                      <span>Next: {item.nextDate}</span>
                      {wallet && <span>• {wallet.name}</span>}
                    </div>
                  </div>
                  <span className={`font-semibold shrink-0 ${isIncome ? "text-emerald-500" : "text-rose-500"}`}>
                    {isIncome ? "+" : "-"}{format(item.amount)}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <Switch checked={item.active} onCheckedChange={() => toggleRecurring(item.id)} />
                    <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => openEdit(item)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(item.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Recurring Transaction</DialogTitle></DialogHeader>
          <RecurringForm form={addForm} setForm={setAddForm} wallets={wallets} currency={currency} allCurrencies={allCurrencies} />
          <Button
            onClick={handleAdd}
            className="w-full mt-2"
            disabled={!addForm.description.trim() || !addForm.amount || !addForm.walletId}
          >
            Add Recurring
          </Button>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Recurring</DialogTitle></DialogHeader>
          <RecurringForm form={editForm} setForm={setEditForm} wallets={wallets} currency={currency} allCurrencies={allCurrencies} />
          <Button
            onClick={handleEdit}
            className="w-full mt-2"
            disabled={!editForm.description.trim() || !editForm.amount || !editForm.walletId}
          >
            Save Changes
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
