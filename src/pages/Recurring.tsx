import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Plus, Repeat, Pause, Play, Trash2 } from "lucide-react";

const initialRecurring = [
  { id: "1", description: "Rent", amount: -800, frequency: "monthly", wallet: "Bank", category: "Bills", active: true, nextDate: "Apr 1" },
  { id: "2", description: "Netflix", amount: -15.99, frequency: "monthly", wallet: "Bank", category: "Entertainment", active: true, nextDate: "Apr 5" },
  { id: "3", description: "Gym Membership", amount: -30, frequency: "monthly", wallet: "Bank", category: "Health", active: true, nextDate: "Apr 10" },
  { id: "4", description: "Weekly Groceries", amount: -60, frequency: "weekly", wallet: "Cash", category: "Food", active: false, nextDate: "Apr 7" },
];

export default function Recurring() {
  const [items, setItems] = useState(initialRecurring);
  const [open, setOpen] = useState(false);

  const toggleActive = (id: string) => {
    setItems(items.map(i => i.id === id ? { ...i, active: !i.active } : i));
  };

  const removeItem = (id: string) => {
    setItems(items.filter(i => i.id !== id));
  };

  const totalMonthly = items.filter(i => i.active).reduce((s, i) => s + Math.abs(i.amount) * (i.frequency === "weekly" ? 4 : 1), 0);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Recurring</h1>
          <p className="text-muted-foreground">Manage repeating transactions</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-2" />Add Recurring</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Recurring Transaction</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div><Label>Description</Label><Input placeholder="e.g. Rent" /></div>
              <div><Label>Amount</Label><Input type="number" placeholder="800" /></div>
              <div><Label>Frequency</Label>
                <Select><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full" onClick={() => setOpen(false)}>Add Recurring</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="glass glass-dark">
        <CardContent className="p-5">
          <p className="text-sm text-muted-foreground">Estimated Monthly Cost</p>
          <p className="text-2xl font-bold text-foreground">${totalMonthly.toFixed(2)}</p>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {items.map((item) => (
          <Card key={item.id} className={`glass glass-dark ${!item.active ? "opacity-60" : ""}`}>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Repeat className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-foreground">{item.description}</p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant="secondary" className="text-xs">{item.frequency}</Badge>
                  <span>Next: {item.nextDate}</span>
                  <span>•</span>
                  <span>{item.wallet}</span>
                </div>
              </div>
              <span className="font-semibold text-destructive">${Math.abs(item.amount).toFixed(2)}</span>
              <div className="flex items-center gap-2">
                <Switch checked={item.active} onCheckedChange={() => toggleActive(item.id)} />
                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => removeItem(item.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
