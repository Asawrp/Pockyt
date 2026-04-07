import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Plus, Pencil, Trash2, TrendingUp, AlertTriangle } from "lucide-react";
import { useAppData, BudgetItem } from "@/contexts/AppDataContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { CurrencyInput, parseRawAmount } from "@/components/CurrencyInput";
import { toast } from "sonner";

const CATEGORIES = [
  "Food", "Transport", "Entertainment", "Bills", "Shopping",
  "Education", "Health", "Goals", "Savings", "Other",
];

export default function Budgets() {
  const { format, currency } = useCurrency();
  const { budgets, getBudgetSpent, addBudget, editBudget, deleteBudget } = useAppData();

  const [addOpen, setAddOpen]     = useState(false);
  const [newName, setNewName]     = useState("");
  const [newCat, setNewCat]       = useState("Food");
  const [newLimit, setNewLimit]   = useState("");  // raw digit string

  // Edit dialog
  const [editOpen, setEditOpen]         = useState(false);
  const [editingBudget, setEditingBudget] = useState<BudgetItem | null>(null);
  const [eName, setEName]               = useState("");
  const [eCat, setECat]                 = useState("Food");
  const [eLimit, setELimit]             = useState("");  // raw digit string

  const handleAdd = () => {
    if (!newName.trim() || !newLimit) return;
    addBudget(newName.trim(), newCat, parseRawAmount(newLimit));
    setNewName(""); setNewCat("Food"); setNewLimit("");
    setAddOpen(false);
    toast.success("Budget created!");
  };

  const openEdit = (b: BudgetItem) => {
    setEditingBudget(b);
    setEName(b.name); setECat(b.category); setELimit(b.limit.toString());
    setEditOpen(true);
  };

  const handleEdit = () => {
    if (!editingBudget || !eName.trim() || !eLimit) return;
    editBudget(editingBudget.id, eName.trim(), eCat, parseRawAmount(eLimit));
    setEditOpen(false);
    toast.success("Budget updated!");
  };

  const handleDelete = (id: string) => {
    deleteBudget(id);
    toast.success("Budget deleted!");
  };

  const totalBudget = budgets.reduce((s, b) => s + b.limit, 0);
  const totalSpent  = budgets.reduce((s, b) => s + getBudgetSpent(b.category), 0);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Budgets</h1>
          <p className="text-muted-foreground">Set spending limits by category</p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />Add Budget
        </Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="glass glass-dark">
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="h-4 w-4 text-primary" />
              <p className="text-sm text-muted-foreground">Total Budget</p>
            </div>
            <p className="text-2xl font-bold text-foreground">{format(totalBudget)}</p>
          </CardContent>
        </Card>
        <Card className="glass glass-dark">
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-1">
              {totalSpent > totalBudget && <AlertTriangle className="h-4 w-4 text-destructive" />}
              <p className="text-sm text-muted-foreground">Total Spent</p>
            </div>
            <p className={`text-2xl font-bold ${totalSpent > totalBudget ? "text-destructive" : "text-foreground"}`}>
              {format(totalSpent)}
            </p>
            {totalBudget > 0 && (
              <p className="text-xs text-muted-foreground mt-1">
                {((totalSpent / totalBudget) * 100).toFixed(0)}% of total budget
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Budget Cards */}
      {budgets.length === 0 ? (
        <Card className="glass glass-dark">
          <CardContent className="py-16 text-center">
            <TrendingUp className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="font-medium text-foreground">No budgets yet</p>
            <p className="text-sm text-muted-foreground mt-1">Create a budget to track your spending limits.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {budgets.map((budget) => {
            const spent  = getBudgetSpent(budget.category);
            const pct    = budget.limit > 0 ? Math.min((spent / budget.limit) * 100, 100) : 0;
            const isOver = spent > budget.limit;
            return (
              <Card key={budget.id} className={`glass glass-dark group ${isOver ? "border-destructive/30" : ""}`}>
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-medium text-foreground">{budget.name}</span>
                      <p className="text-xs text-muted-foreground mt-0.5">{budget.category}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className={`text-sm font-semibold mr-2 ${isOver ? "text-destructive" : "text-muted-foreground"}`}>
                        {format(spent)} / {format(budget.limit)}
                      </span>
                      <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => openEdit(budget)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(budget.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                  <Progress value={pct} className={`h-2 ${isOver ? "[&>div]:bg-destructive" : ""}`} />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{pct.toFixed(0)}% used</span>
                    <span className={isOver ? "text-destructive font-medium" : ""}>
                      {isOver ? `${format(spent - budget.limit)} over limit` : `${format(budget.limit - spent)} remaining`}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Budget Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Budget</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Budget Name</Label><Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Food & Groceries" /></div>
            <div>
              <Label>Category (matches transaction category)</Label>
              <Select value={newCat} onValueChange={setNewCat}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Monthly Limit</Label>
              <CurrencyInput value={newLimit} onChange={setNewLimit} currencyCode={currency} placeholder="500000" />
            </div>
            <Button onClick={handleAdd} className="w-full" disabled={!newName.trim() || !newLimit}>Create Budget</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Budget Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Budget</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Budget Name</Label><Input value={eName} onChange={(e) => setEName(e.target.value)} /></div>
            <div>
              <Label>Category</Label>
              <Select value={eCat} onValueChange={setECat}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Monthly Limit</Label>
              <CurrencyInput value={eLimit} onChange={setELimit} currencyCode={currency} placeholder="500000" />
            </div>
            <Button onClick={handleEdit} className="w-full" disabled={!eName.trim() || !eLimit}>Save Changes</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
