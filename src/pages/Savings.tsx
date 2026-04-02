import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PiggyBank, Check, X, TrendingUp } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from "recharts";

const savingsHistory = [
  { month: "Nov", amount: 180 },
  { month: "Dec", amount: 220 },
  { month: "Jan", amount: 150 },
  { month: "Feb", amount: 300 },
  { month: "Mar", amount: 250 },
];

export default function Savings() {
  const [savingsBalance, setSavingsBalance] = useState(1100);
  const [showPrompt, setShowPrompt] = useState(true);
  const [savingsPercent, setSavingsPercent] = useState([100]);

  // Mock: leftover this month
  const monthlyIncome = 3000;
  const monthlyExpenses = 2400;
  const leftover = monthlyIncome - monthlyExpenses;
  const savingsAmount = (leftover * savingsPercent[0]) / 100;

  const confirmSavings = () => {
    setSavingsBalance(prev => prev + savingsAmount);
    setShowPrompt(false);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Savings</h1>
        <p className="text-muted-foreground">Auto-save at the end of each month</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="glass glass-dark">
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-2">
              <PiggyBank className="h-5 w-5 text-primary" />
              <span className="text-sm text-muted-foreground">Total Savings</span>
            </div>
            <p className="text-2xl font-bold text-foreground">${savingsBalance.toFixed(2)}</p>
          </CardContent>
        </Card>
        <Card className="glass glass-dark">
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">This Month's Leftover</p>
            <p className="text-2xl font-bold text-success">${leftover.toFixed(2)}</p>
          </CardContent>
        </Card>
        <Card className="glass glass-dark">
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Avg Monthly Savings</p>
            <p className="text-2xl font-bold text-foreground">${(savingsHistory.reduce((s, h) => s + h.amount, 0) / savingsHistory.length).toFixed(2)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Auto-save prompt */}
      {showPrompt && (
        <Card className="border-primary/30 glass glass-dark">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="font-semibold text-foreground">End of Month Savings</p>
                <p className="text-sm text-muted-foreground">You have ${leftover.toFixed(2)} leftover this month</p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <Label>Save {savingsPercent[0]}% of leftover</Label>
                <span className="font-semibold text-primary">${savingsAmount.toFixed(2)}</span>
              </div>
              <Slider value={savingsPercent} onValueChange={setSavingsPercent} max={100} min={10} step={5} />
              <p className="text-xs text-muted-foreground">Drag to adjust the percentage, or save the full leftover</p>
            </div>

            <div className="flex gap-3">
              <Button onClick={confirmSavings} className="flex-1">
                <Check className="h-4 w-4 mr-2" />Save ${savingsAmount.toFixed(2)}
              </Button>
              <Button variant="outline" onClick={() => setShowPrompt(false)}>
                <X className="h-4 w-4 mr-2" />Skip
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Savings History Chart */}
      <Card className="glass glass-dark">
        <CardHeader><CardTitle className="text-lg">Savings History</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={savingsHistory}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
              <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", color: "hsl(var(--foreground))" }} />
              <Bar dataKey="amount" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} name="Saved" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
