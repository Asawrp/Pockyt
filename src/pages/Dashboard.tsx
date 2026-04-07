import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowUpRight, ArrowDownRight, Wallet, TrendingUp } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  PieChart, Pie, Cell,
} from "recharts";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useAppData } from "@/contexts/AppDataContext";
import { useCurrency } from "@/contexts/CurrencyContext";

const CHART_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

function pctChange(current: number, previous: number): { label: string; up: boolean } {
  if (previous === 0) return { label: current === 0 ? "—" : "+100%", up: true };
  const pct = ((current - previous) / previous) * 100;
  return { label: `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`, up: pct >= 0 };
}

function getLast6Months() {
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: d.toLocaleString("default", { month: "short" }),
    });
  }
  return months;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { format } = useCurrency();
  const {
    totalBalance,
    currentMonthIncome,
    currentMonthExpenses,
    lastMonthIncome,
    lastMonthExpenses,
    savingsRate,
    allTransactions,
  } = useAppData();

  // Cash flow — last 6 months from real transactions
  const cashFlowData = getLast6Months().map(({ key, label }) => ({
    fullKey: key,
    month: label,
    Income:   allTransactions.filter((t) => t.type === "income"  && t.date.startsWith(key)).reduce((s, t) => s + t.amount, 0),
    Expenses: allTransactions.filter((t) => t.type === "expense" && t.date.startsWith(key)).reduce((s, t) => s + t.amount, 0),
  }));

  // Spending by category from real expense transactions
  const catMap: Record<string, number> = {};
  allTransactions.filter((t) => t.type === "expense").forEach((t) => {
    catMap[t.category] = (catMap[t.category] || 0) + t.amount;
  });
  const categoryData = Object.entries(catMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, value], i) => ({ name, value, color: CHART_COLORS[i % CHART_COLORS.length] }));

  // Recent transactions — last 5
  const recentTransactions = allTransactions
    .filter((t) => !(t.type === "transfer" && t.transferDirection === "in"))
    .slice(0, 5);

  // % changes
  const incomeChange   = pctChange(currentMonthIncome,   lastMonthIncome);
  const expensesChange = pctChange(currentMonthExpenses, lastMonthExpenses);
  const lastSavingsRate =
    lastMonthIncome > 0
      ? Math.max(0, Math.round(((lastMonthIncome - lastMonthExpenses) / lastMonthIncome) * 100))
      : 0;
  const savingsRateChange = pctChange(savingsRate, lastSavingsRate);

  const summaryCards = [
    {
      title: "Total Balance",
      value: format(totalBalance),
      change: "All wallets combined",
      up: true,
      icon: Wallet,
      route: "/wallets",
      accent: "text-primary",
    },
    {
      title: "Monthly Income",
      value: format(currentMonthIncome),
      change: `${incomeChange.label} vs last month`,
      up: incomeChange.up,
      icon: ArrowUpRight,
      route: "/transactions",
      accent: "text-emerald-500",
    },
    {
      title: "Monthly Expenses",
      value: format(currentMonthExpenses),
      change: `${expensesChange.label} vs last month`,
      up: !expensesChange.up,   // for expenses, "down" is good
      icon: ArrowDownRight,
      route: "/transactions",
      accent: "text-rose-500",
    },
    {
      title: "Savings Rate",
      value: `${savingsRate}%`,
      change: `${savingsRateChange.label} vs last month`,
      up: savingsRateChange.up,
      icon: TrendingUp,
      route: null,
      accent: "text-violet-500",
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground">Your financial overview at a glance</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((card) => (
          <Card
            key={card.title}
            className={`glass glass-dark transition-all ${
              card.route
                ? "cursor-pointer hover:shadow-lg hover:border-primary/30 hover:-translate-y-0.5"
                : ""
            }`}
            onClick={() => card.route && navigate(card.route)}
          >
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-muted-foreground">{card.title}</span>
                <div className={`h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center`}>
                  <card.icon className={`h-4 w-4 ${card.accent}`} />
                </div>
              </div>
              <div className="text-2xl font-bold text-foreground">{card.value}</div>
              <div className="flex items-center gap-1 mt-1">
                <Badge
                  variant={card.up ? "default" : "destructive"}
                  className="text-xs px-1.5 py-0"
                >
                  {card.change.split(" ")[0]}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {card.change.split(" ").slice(1).join(" ")}
                </span>
              </div>
              {card.route && (
                <p className="text-xs text-primary/60 mt-2">Click to view →</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 glass glass-dark">
          <CardHeader>
            <CardTitle className="text-lg flex justify-between items-center">
              <span>Cash Flow</span>
              <span className="text-xs font-normal text-muted-foreground">Click a month to view details</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {cashFlowData.every((d) => d.Income === 0 && d.Expenses === 0) ? (
              <div className="h-[280px] flex items-center justify-center text-muted-foreground text-sm">
                No transactions yet. Add income & expenses to see your cash flow.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart 
                  data={cashFlowData} 
                  onClick={(data) => {
                    if (data?.activePayload?.length) {
                      navigate('/transactions?month=' + data.activePayload[0].payload.fullKey);
                    }
                  }}
                  style={{ cursor: "pointer" }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickFormatter={(v) => `$${v}`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", color: "hsl(var(--foreground))" }}
                    formatter={(v: number) => [`$${v.toFixed(2)}`, undefined]}
                    cursor={{ fill: "var(--primary)", opacity: 0.1 }}
                  />
                  <Legend />
                  <Bar dataKey="Income"   fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Expenses" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="glass glass-dark">
          <CardHeader>
            <CardTitle className="text-lg">Spending by Category</CardTitle>
          </CardHeader>
          <CardContent>
            {categoryData.length === 0 ? (
              <div className="h-[200px] flex items-center justify-center text-muted-foreground text-sm text-center">
                No expense transactions yet.
              </div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={categoryData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" paddingAngle={4}>
                      {categoryData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", color: "hsl(var(--foreground))" }}
                      formatter={(v: number) => [`$${v.toFixed(2)}`, undefined]}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {categoryData.map((c) => (
                    <div key={c.name} className="flex items-center gap-2 text-xs">
                      <div className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                      <span className="text-muted-foreground truncate">{c.name}</span>
                      <span className="ml-auto font-medium text-foreground">{format(c.value)}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Transactions */}
      <Card className="glass glass-dark">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Recent Transactions</CardTitle>
            <button
              onClick={() => navigate("/transactions")}
              className="text-xs text-primary hover:underline"
            >
              View all →
            </button>
          </div>
        </CardHeader>
        <CardContent>
          {recentTransactions.length === 0 ? (
            <p className="text-muted-foreground text-sm text-center py-8">
              No transactions yet. Add some from the Wallets tab.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Description</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Wallet</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentTransactions.map((t) => {
                  const isPos = t.type === "income" || (t.type === "transfer" && t.transferDirection === "in");
                  return (
                    <TableRow key={`${t.walletId}-${t.id}`}>
                      <TableCell className="font-medium">{t.description}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-xs">{t.category}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{t.walletName}</TableCell>
                      <TableCell className="text-muted-foreground">{t.date}</TableCell>
                      <TableCell className={`text-right font-medium ${isPos ? "text-emerald-500" : "text-rose-500"}`}>
                        {isPos ? "+" : "-"}{format(t.amount)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
