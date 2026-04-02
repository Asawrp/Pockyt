import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Plus } from "lucide-react";

const initialBudgets = [
  { id: "1", name: "Food & Groceries", limit: 500, spent: 320, color: "hsl(var(--chart-1))" },
  { id: "2", name: "Transport", limit: 200, spent: 150, color: "hsl(var(--chart-2))" },
  { id: "3", name: "Entertainment", limit: 150, spent: 89, color: "hsl(var(--chart-3))" },
  { id: "4", name: "Bills & Utilities", limit: 400, spent: 380, color: "hsl(var(--chart-4))" },
  { id: "5", name: "Shopping", limit: 200, spent: 45, color: "hsl(var(--chart-5))" },
];

export default function Budgets() {
  const [budgets, setBudgets] = useState(initialBudgets);
  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newLimit, setNewLimit] = useState("");

  const addBudget = () => {
    if (!newName.trim()) return;
    setBudgets([...budgets, {
      id: Date.now().toString(),
      name: newName,
      limit: parseFloat(newLimit) || 0,
      spent: 0,
      color: `hsl(var(--chart-${(budgets.length % 5) + 1}))`,
    }]);
    setNewName("");
    setNewLimit("");
    setOpen(false);
  };

  const totalBudget = budgets.reduce((s, b) => s + b.limit, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Budgets</h1>
          <p className="text-muted-foreground">Set spending limits by category</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-2" />Add Budget</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create Budget Envelope</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div><Label>Category Name</Label><Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Food" /></div>
              <div><Label>Monthly Limit</Label><Input type="number" value={newLimit} onChange={(e) => setNewLimit(e.target.value)} placeholder="500" /></div>
              <Button onClick={addBudget} className="w-full">Create Budget</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="glass glass-dark">
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Total Budget</p>
            <p className="text-2xl font-bold text-foreground">${totalBudget.toFixed(2)}</p>
          </CardContent>
        </Card>
        <Card className="glass glass-dark">
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Total Spent</p>
            <p className="text-2xl font-bold text-foreground">${totalSpent.toFixed(2)}</p>
            <p className="text-xs text-muted-foreground mt-1">{((totalSpent / totalBudget) * 100).toFixed(0)}% of total budget</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {budgets.map((budget) => {
          const pct = Math.min((budget.spent / budget.limit) * 100, 100);
          const isOver = budget.spent > budget.limit;
          return (
            <Card key={budget.id} className="glass glass-dark">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-foreground">{budget.name}</span>
                  <span className={`text-sm font-semibold ${isOver ? "text-destructive" : "text-muted-foreground"}`}>
                    ${budget.spent} / ${budget.limit}
                  </span>
                </div>
                <Progress value={pct} className={`h-2 ${isOver ? "[&>div]:bg-destructive" : ""}`} />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{pct.toFixed(0)}% used</span>
                  <span>${Math.max(budget.limit - budget.spent, 0)} remaining</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
