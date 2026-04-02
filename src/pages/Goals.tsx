import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Plus, Target, Calendar } from "lucide-react";

const initialGoals = [
  { id: "1", name: "Emergency Fund", target: 1000, saved: 650, deadline: "Jun 2024" },
  { id: "2", name: "New Laptop", target: 1500, saved: 420, deadline: "Sep 2024" },
  { id: "3", name: "Summer Trip", target: 800, saved: 800, deadline: "Jul 2024" },
  { id: "4", name: "Textbooks Next Semester", target: 300, saved: 120, deadline: "Aug 2024" },
];

export default function Goals() {
  const [goals, setGoals] = useState(initialGoals);
  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newTarget, setNewTarget] = useState("");
  const [newDeadline, setNewDeadline] = useState("");

  const addGoal = () => {
    if (!newName.trim()) return;
    setGoals([...goals, {
      id: Date.now().toString(),
      name: newName,
      target: parseFloat(newTarget) || 0,
      saved: 0,
      deadline: newDeadline || "TBD",
    }]);
    setNewName("");
    setNewTarget("");
    setNewDeadline("");
    setOpen(false);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Goals</h1>
          <p className="text-muted-foreground">Track your financial goals</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-2" />Add Goal</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create Financial Goal</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div><Label>Goal Name</Label><Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Emergency Fund" /></div>
              <div><Label>Target Amount</Label><Input type="number" value={newTarget} onChange={(e) => setNewTarget(e.target.value)} placeholder="1000" /></div>
              <div><Label>Deadline</Label><Input value={newDeadline} onChange={(e) => setNewDeadline(e.target.value)} placeholder="e.g. Jun 2024" /></div>
              <Button onClick={addGoal} className="w-full">Create Goal</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {goals.map((goal) => {
          const pct = Math.min((goal.saved / goal.target) * 100, 100);
          const completed = goal.saved >= goal.target;
          return (
            <Card key={goal.id} className={`glass glass-dark ${completed ? "border-success/30" : ""}`}>
              <CardContent className="p-5 space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${completed ? "bg-success/10" : "bg-primary/10"}`}>
                      <Target className={`h-5 w-5 ${completed ? "text-success" : "text-primary"}`} />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">{goal.name}</p>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        <span>{goal.deadline}</span>
                      </div>
                    </div>
                  </div>
                  {completed && (
                    <span className="text-xs font-medium text-success bg-success/10 px-2 py-1 rounded-full">Completed!</span>
                  )}
                </div>

                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-muted-foreground">${goal.saved} saved</span>
                    <span className="font-medium text-foreground">${goal.target}</span>
                  </div>
                  <Progress value={pct} className={`h-2 ${completed ? "[&>div]:bg-success" : ""}`} />
                  <p className="text-xs text-muted-foreground mt-1">{pct.toFixed(0)}% complete • ${(goal.target - goal.saved).toFixed(2)} to go</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
