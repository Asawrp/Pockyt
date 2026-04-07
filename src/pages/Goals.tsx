import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Plus, Target, Calendar, Pencil, Trash2, PlusCircle } from "lucide-react";
import { useAppData, GoalItem } from "@/contexts/AppDataContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { CurrencyInput, parseRawAmount } from "@/components/CurrencyInput";
import { toast } from "sonner";

export default function Goals() {
  const { format, currency } = useCurrency();
  const { goals, wallets, addGoal, editGoal, deleteGoal, contributeToGoal } = useAppData();

  // Add dialog
  const [addOpen, setAddOpen]       = useState(false);
  const [newName, setNewName]       = useState("");
  const [newTarget, setNewTarget]   = useState("");
  const [newDeadline, setNewDeadline] = useState("");

  // Edit dialog
  const [editOpen, setEditOpen]         = useState(false);
  const [editingGoal, setEditingGoal]   = useState<GoalItem | null>(null);
  const [eName, setEName]               = useState("");
  const [eTarget, setETarget]           = useState("");
  const [eDeadline, setEDeadline]       = useState("");

  // Contribute dialog
  const [contribOpen, setContribOpen]   = useState(false);
  const [contribGoal, setContribGoal]   = useState<GoalItem | null>(null);
  const [contribAmount, setContribAmount] = useState("");
  const [contribWallet, setContribWallet] = useState("");

  const handleAdd = () => {
    if (!newName.trim() || !newTarget) return;
    addGoal(newName.trim(), parseRawAmount(newTarget), newDeadline || "TBD");
    setNewName(""); setNewTarget(""); setNewDeadline("");
    setAddOpen(false);
    toast.success("Goal created!");
  };

  const openEdit = (g: GoalItem) => {
    setEditingGoal(g);
    setEName(g.name); setETarget(g.target.toString()); setEDeadline(g.deadline === "TBD" ? "" : g.deadline);
    setEditOpen(true);
  };

  const handleEdit = () => {
    if (!editingGoal || !eName.trim() || !eTarget) return;
    editGoal(editingGoal.id, eName.trim(), parseRawAmount(eTarget), eDeadline || "TBD");
    setEditOpen(false);
    toast.success("Goal updated!");
  };

  const openContrib = (g: GoalItem) => {
    setContribGoal(g); setContribAmount(""); setContribWallet("");
    setContribOpen(true);
  };

  const handleContrib = () => {
    if (!contribGoal) return;
    const amt = parseRawAmount(contribAmount);
    if (!amt || amt <= 0 || !contribWallet) return;
    const wallet = wallets.find((w) => w.id === contribWallet);
    if (!wallet) return;
    if (wallet.balance < amt) { toast.error("Insufficient wallet balance!"); return; }
    contributeToGoal(contribGoal.id, amt, contribWallet);
    setContribOpen(false);
    toast.success(`${format(amt)} contributed to "${contribGoal.name}"!`);
  };

  const totalGoals     = goals.length;
  const completedGoals = goals.filter((g) => g.contributions.reduce((s, c) => s + c.amount, 0) >= g.target).length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Goals</h1>
          <p className="text-muted-foreground">Track your financial goals</p>
        </div>
        <Button onClick={() => { setNewName(""); setNewTarget(""); setNewDeadline(""); setAddOpen(true); }}>
          <Plus className="h-4 w-4 mr-2" />Add Goal
        </Button>
      </div>

      {/* Summary */}
      {goals.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <Card className="glass glass-dark">
            <CardContent className="p-5">
              <p className="text-sm text-muted-foreground">Total Goals</p>
              <p className="text-2xl font-bold text-foreground">{totalGoals}</p>
            </CardContent>
          </Card>
          <Card className="glass glass-dark">
            <CardContent className="p-5">
              <p className="text-sm text-muted-foreground">Completed</p>
              <p className="text-2xl font-bold text-emerald-500">{completedGoals}</p>
            </CardContent>
          </Card>
          <Card className="glass glass-dark col-span-2 sm:col-span-1">
            <CardContent className="p-5">
              <p className="text-sm text-muted-foreground">Total Saved Toward Goals</p>
              <p className="text-2xl font-bold text-foreground">
                {format(goals.reduce((s, g) => s + g.contributions.reduce((cs, c) => cs + c.amount, 0), 0))}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Goal Cards */}
      {goals.length === 0 ? (
        <Card className="glass glass-dark">
          <CardContent className="py-16 text-center">
            <Target className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="font-medium text-foreground">No goals yet</p>
            <p className="text-sm text-muted-foreground mt-1">Create a goal and start saving toward it.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {goals.map((goal) => {
            const saved     = goal.contributions.reduce((s, c) => s + c.amount, 0);
            const pct       = goal.target > 0 ? Math.min((saved / goal.target) * 100, 100) : 0;
            const completed = saved >= goal.target;
            return (
              <Card key={goal.id} className={`glass glass-dark group ${completed ? "border-emerald-500/30" : ""}`}>
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${completed ? "bg-emerald-500/10" : "bg-primary/10"}`}>
                        <Target className={`h-5 w-5 ${completed ? "text-emerald-500" : "text-primary"}`} />
                      </div>
                      <div>
                        <p className="font-semibold text-foreground">{goal.name}</p>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Calendar className="h-3 w-3" />
                          <span>{goal.deadline}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {completed && (
                        <span className="text-xs font-medium text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-full mr-1">
                          ✓ Done
                        </span>
                      )}
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(goal)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => { deleteGoal(goal.id); toast.success("Goal deleted!"); }}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    {!completed && (
                      <div className="opacity-0 group-hover:opacity-0"> </div>
                    )}
                  </div>

                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-muted-foreground">{format(saved)} saved</span>
                      <span className="font-medium text-foreground">{format(goal.target)}</span>
                    </div>
                    <Progress value={pct} className={`h-2 ${completed ? "[&>div]:bg-emerald-500" : ""}`} />
                    <p className="text-xs text-muted-foreground mt-1.5">
                      {pct.toFixed(0)}% complete
                      {!completed && ` • ${format(goal.target - saved)} to go`}
                    </p>
                  </div>

                  {!completed && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full border-primary/30 hover:bg-primary/10 hover:border-primary"
                      onClick={() => openContrib(goal)}
                    >
                      <PlusCircle className="h-4 w-4 mr-2" />Add Funds
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Financial Goal</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Goal Name</Label><Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Emergency Fund" /></div>
            <div><Label>Target Amount</Label>
              <CurrencyInput value={newTarget} onChange={setNewTarget} currencyCode={currency} placeholder="1000000" />
            </div>
            <div><Label>Deadline (optional)</Label><Input type="date" value={newDeadline} onChange={(e) => setNewDeadline(e.target.value)} /></div>
            <Button onClick={handleAdd} className="w-full" disabled={!newName.trim() || !newTarget}>Create Goal</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Goal</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Goal Name</Label><Input value={eName} onChange={(e) => setEName(e.target.value)} /></div>
            <div><Label>Target Amount</Label>
              <CurrencyInput value={eTarget} onChange={setETarget} currencyCode={currency} placeholder="1000000" />
            </div>
            <div><Label>Deadline</Label><Input type="date" value={eDeadline} onChange={(e) => setEDeadline(e.target.value)} /></div>
            <Button onClick={handleEdit} className="w-full" disabled={!eName.trim() || !eTarget}>Save Changes</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Contribute Dialog */}
      <Dialog open={contribOpen} onOpenChange={setContribOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Funds to "{contribGoal?.name}"</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div><Label>Amount</Label>
              <CurrencyInput value={contribAmount} onChange={setContribAmount} currencyCode={currency} placeholder="0" />
            </div>
            <div>
              <Label>Deduct from Wallet</Label>
              <Select value={contribWallet} onValueChange={setContribWallet}>
                <SelectTrigger><SelectValue placeholder="Select wallet" /></SelectTrigger>
                <SelectContent>
                  {wallets.map((w) => (
                    <SelectItem key={w.id} value={w.id}>{w.name} ({format(w.balance)})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleContrib} className="w-full" disabled={!contribAmount || !contribWallet}>
              Add Funds
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
