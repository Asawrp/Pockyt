import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Wallet, CreditCard, Smartphone, MoreHorizontal } from "lucide-react";

const initialWallets = [
  { id: "1", name: "Cash", balance: 450, icon: Wallet, color: "hsl(var(--chart-1))" },
  { id: "2", name: "Bank Account", balance: 3200, icon: CreditCard, color: "hsl(var(--chart-2))" },
  { id: "3", name: "PayPal", balance: 600, icon: Smartphone, color: "hsl(var(--chart-3))" },
];

export default function Wallets() {
  const [wallets, setWallets] = useState(initialWallets);
  const [newName, setNewName] = useState("");
  const [newBalance, setNewBalance] = useState("");
  const [open, setOpen] = useState(false);

  const totalBalance = wallets.reduce((sum, w) => sum + w.balance, 0);

  const addWallet = () => {
    if (!newName.trim()) return;
    setWallets([...wallets, {
      id: Date.now().toString(),
      name: newName,
      balance: parseFloat(newBalance) || 0,
      icon: Wallet,
      color: `hsl(var(--chart-${(wallets.length % 5) + 1}))`,
    }]);
    setNewName("");
    setNewBalance("");
    setOpen(false);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Wallets</h1>
          <p className="text-muted-foreground">Manage your money across accounts</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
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
              <Button onClick={addWallet} className="w-full">Create Wallet</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="glass glass-dark">
        <CardContent className="p-6">
          <p className="text-sm text-muted-foreground">Total Balance</p>
          <p className="text-3xl font-bold text-foreground">${totalBalance.toFixed(2)}</p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {wallets.map((wallet) => (
          <Card key={wallet.id} className="glass glass-dark hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="h-10 w-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: wallet.color + "20" }}>
                  <wallet.icon className="h-5 w-5" style={{ color: wallet.color }} />
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">{wallet.name}</p>
              <p className="text-xl font-bold text-foreground">${wallet.balance.toFixed(2)}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
