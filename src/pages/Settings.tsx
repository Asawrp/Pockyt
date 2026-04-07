import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useTheme } from "next-themes";
import { Moon, Sun, User, Globe, Bell, Trash2 } from "lucide-react";
import { useCurrency, currencies } from "@/contexts/CurrencyContext";
import { useAppData } from "@/contexts/AppDataContext";
import { toast } from "sonner";
import { getIDRMockData } from "@/lib/mockData";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { currency, setCurrency } = useCurrency();
  const { resetData, updateInheritedCurrencies, overrideData } = useAppData();
  const [notifications, setNotifications] = useState(true);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleCurrencyChange = (newCur: string) => {
    setCurrency(newCur);
    updateInheritedCurrencies(newCur);
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    resetData();
    setConfirmReset(false);
    toast.success("App data has been reset to defaults.");
  };

  const handleInjectMockData = () => {
    overrideData(getIDRMockData());
    setCurrency("IDR"); // Force global currency to IDR alongside payload
    updateInheritedCurrencies("IDR"); // Sync visual
    toast.success("Mock Data for Ariel has been injected!");
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-muted-foreground">Manage your profile and preferences</p>
      </div>

      <Card className="glass glass-dark">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <User className="h-5 w-5" />Profile
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
              <User className="h-8 w-8 text-primary" />
            </div>
            <Button variant="outline" size="sm">Change Avatar</Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><Label>Name</Label><Input placeholder="John Doe" /></div>
            <div><Label>College</Label><Input placeholder="MIT" /></div>
            <div><Label>Year</Label>
              <Select><SelectTrigger><SelectValue placeholder="Select year" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="freshman">Freshman</SelectItem>
                  <SelectItem value="sophomore">Sophomore</SelectItem>
                  <SelectItem value="junior">Junior</SelectItem>
                  <SelectItem value="senior">Senior</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Email</Label><Input type="email" placeholder="john@college.edu" /></div>
          </div>
          <Button>Save Profile</Button>
        </CardContent>
      </Card>

      <Card className="glass glass-dark">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            {theme === "dark" ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            Appearance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-foreground">Dark Mode</p>
              <p className="text-sm text-muted-foreground">Switch between light and dark theme</p>
            </div>
            <Switch checked={theme === "dark"} onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")} />
          </div>
        </CardContent>
      </Card>

      <Card className="glass glass-dark">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Globe className="h-5 w-5" />Currency
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-foreground">Display Currency</p>
              <p className="text-sm text-muted-foreground">All balances will be converted to this currency</p>
            </div>
            <Select value={currency} onValueChange={handleCurrencyChange}>
              <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {currencies.map(c => <SelectItem key={c.code} value={c.code}>{c.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card className="glass glass-dark">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Bell className="h-5 w-5" />Notifications
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-foreground">Savings Reminders</p>
              <p className="text-sm text-muted-foreground">Get notified at end of month to save</p>
            </div>
            <Switch checked={notifications} onCheckedChange={setNotifications} />
          </div>
        </CardContent>
      </Card>
      <Card className="glass glass-dark border-destructive/30">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2 text-destructive">
            <Trash2 className="h-5 w-5" />Reset App Data
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-foreground">Clear All Wallets & Transactions</p>
              <p className="text-sm text-muted-foreground">Resets wallets to defaults using your current currency. This cannot be undone.</p>
            </div>
            <Button
              variant={confirmReset ? "destructive" : "outline"}
              className="ml-4 shrink-0"
              onClick={handleReset}
            >
              {confirmReset ? "Confirm Reset" : "Reset Data"}
            </Button>
          </div>
          {confirmReset && (
            <p className="text-xs text-destructive mt-3">
              Click "Confirm Reset" again to permanently clear all your data.
            </p>
          )}

          <div className="flex items-center justify-between pt-4 mt-6 border-t border-border/40">
            <div className="space-y-0.5">
              <Label className="text-blue-500 font-bold font-mono">Developer: Inject Mock Data</Label>
              <p className="text-sm text-muted-foreground">Force-override current board with 60 days of IDR transactions specifically generated for Ariel.</p>
            </div>
            <Button variant="outline" className="ml-4 shrink-0 border-blue-500/30 text-blue-500 hover:bg-blue-500/10" onClick={handleInjectMockData}>
              Seed Mock Data
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
