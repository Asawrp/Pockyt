import { useState, useRef, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Bot, Send, User, Sparkles, RefreshCw } from "lucide-react";
import { useAppData } from "@/contexts/AppDataContext";
import { useCurrency, formatCurrency } from "@/contexts/CurrencyContext";

// ─── Context Builder ──────────────────────────────────────────────────────────

function buildFinancialContext(data: ReturnType<typeof useAppData>, currency: string, format: (n: number) => string) {
  const {
    wallets, allTransactions, totalBalance,
    currentMonthIncome, currentMonthExpenses, currentMonthLeftover,
    lastMonthIncome, lastMonthExpenses,
    savingsRate, recurring, budgets, getBudgetSpent, goals, savingsPots,
  } = data;

  const thisMonth = new Date().toISOString().slice(0, 7);

  // Spending by category this month
  const spendingByCategory: Record<string, number> = {};
  allTransactions
    .filter((t) => t.type === "expense" && t.date.startsWith(thisMonth))
    .forEach((t) => {
      spendingByCategory[t.category] = (spendingByCategory[t.category] || 0) + t.amount;
    });

  const topCategories = Object.entries(spendingByCategory)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  // Recurring summaries
  const activeExpenseRecurring = recurring.filter((r) => r.active && (r.type === "expense" || !r.type));
  const activeIncomeRecurring  = recurring.filter((r) => r.active && r.type === "income");
  const recurringExpenseTotal  = activeExpenseRecurring.reduce((s, r) => s + r.amount * (r.frequency === "weekly" ? 4 : 1), 0);
  const recurringIncomeTotal   = activeIncomeRecurring.reduce((s, r) => s + r.amount * (r.frequency === "weekly" ? 4 : 1), 0);

  // Budget health
  const budgetAlerts = budgets.map((b) => {
    const spent = getBudgetSpent(b.category);
    const pct = b.limit > 0 ? (spent / b.limit) * 100 : 0;
    return { name: b.name, category: b.category, limit: b.limit, spent, pct };
  });
  const overBudget = budgetAlerts.filter((b) => b.pct >= 100);
  const nearBudget = budgetAlerts.filter((b) => b.pct >= 75 && b.pct < 100);

  // Goals
  const goalSummaries = goals.map((g) => {
    const saved = g.contributions.reduce((s, c) => s + c.amount, 0);
    const pct = g.target > 0 ? (saved / g.target) * 100 : 0;
    return { name: g.name, target: g.target, saved, pct, remaining: g.target - saved, deadline: g.deadline };
  });

  // Savings pots
  const savingsTotalBalance = savingsPots.reduce((s, p) => s + p.balance, 0);

  return {
    wallets, totalBalance, currentMonthIncome, currentMonthExpenses,
    currentMonthLeftover, lastMonthIncome, lastMonthExpenses,
    savingsRate, topCategories, spendingByCategory,
    recurringExpenseTotal, recurringIncomeTotal,
    activeExpenseRecurring, activeIncomeRecurring,
    budgetAlerts, overBudget, nearBudget,
    goalSummaries, savingsPots, savingsTotalBalance,
    format, currency,
  };
}


// ─── Response Generator ───────────────────────────────────────────────────────

type CtxType = ReturnType<typeof buildFinancialContext>;

function generateResponse(input: string, ctx: CtxType): string {
  const q = input.toLowerCase();
  const {
    totalBalance, currentMonthIncome, currentMonthExpenses, currentMonthLeftover,
    lastMonthIncome, lastMonthExpenses, savingsRate,
    topCategories, recurringExpenseTotal, recurringIncomeTotal,
    activeExpenseRecurring, activeIncomeRecurring,
    budgetAlerts, overBudget, nearBudget,
    goalSummaries, wallets, savingsTotalBalance, savingsPots, format,
  } = ctx;

  // ── Wallets / Balance ──
  if (/balance|wallet|account/.test(q)) {
    if (wallets.length === 0) return "You don't have any wallets yet. Head over to the **Wallets** tab to create one!";
    const walletList = wallets.map((w) => `• **${w.name}**: ${formatCurrency(w.balance, w.currency)}`).join("\n");
    return `💰 **Your Wallet Balances**\n\n${walletList}\n\n📊 **Total Balance**: ${format(totalBalance)}\n\n${totalBalance <= 0 ? "⚠️ Your total balance is zero. Consider adding your income first." : "You're looking good overall!"}`;
  }

  // ── Spending / Expenses ──
  if (/spend|spent|expense|categor/.test(q)) {
    if (topCategories.length === 0)
      return "📭 No expenses recorded this month yet. Start adding transactions to see your spending breakdown!";

    const catList = topCategories
      .map(([cat, amt], i) => `${i + 1}. **${cat}**: ${format(amt)}`)
      .join("\n");
    const topCat = topCategories[0];
    const tip =
      topCat[0] === "Food"         ? "💡 Food is your top expense. Consider meal prepping to cut costs." :
      topCat[0] === "Transport"    ? "💡 Transport is your top expense. Consider a commuter pass or carpooling." :
      topCat[0] === "Entertainment"? "💡 Entertainment is your top spend. Set a monthly entertainment budget." :
      topCat[0] === "Shopping"     ? "💡 Shopping is your top expense. Try using a wishlist — wait 48h before buying." :
                                     `💡 **${topCat[0]}** is your biggest spend this month.`;

    const vsLastMonth = lastMonthExpenses > 0
      ? `\n\n📈 **vs Last Month**: ${currentMonthExpenses > lastMonthExpenses ? "+" : ""}${format(currentMonthExpenses - lastMonthExpenses)} (${lastMonthExpenses > 0 ? ((currentMonthExpenses / lastMonthExpenses - 1) * 100).toFixed(0) : 0}%)`
      : "";

    return `📊 **Spending Breakdown — This Month**\n\n${catList}${vsLastMonth}\n\n**Total Expenses**: ${format(currentMonthExpenses)}\n\n${tip}`;
  }

  // ── Income ──
  if (/income|earn|salary|revenue/.test(q)) {
    const change = lastMonthIncome > 0 ? currentMonthIncome - lastMonthIncome : null;
    const changeTxt = change !== null
      ? `\n📈 **vs Last Month**: ${change >= 0 ? "+" : ""}${format(change)}`
      : "";
    return `💚 **Income Summary**\n\n• **This Month**: ${format(currentMonthIncome)}${changeTxt}\n• **Last Month**: ${format(lastMonthIncome)}\n\n${recurringIncomeTotal > 0 ? `🔁 **Recurring Income** (monthly): ${format(recurringIncomeTotal)}\nSources:\n${activeIncomeRecurring.map((r) => `  • ${r.description}: ${format(r.amount)}/${r.frequency}`).join("\n")}` : "💡 No recurring income set up. You can add them in the **Recurring** tab."}`;
  }

  // ── Savings ──
  if (/saving|save|pot/.test(q)) {
    if (savingsPots.length === 0)
      return "🐷 You don't have any savings pots yet.\n\nHead to the **Savings** tab to create one — you can set a name, target amount, and linked wallet!";

    const potList = savingsPots.map((p) => {
      const pct = p.targetAmount ? Math.min((p.balance / p.targetAmount) * 100, 100).toFixed(0) : null;
      return `• **${p.name}**: ${format(p.balance)}${p.targetAmount ? ` / ${format(p.targetAmount)} (${pct}%)` : ""}`;
    }).join("\n");

    return `🐷 **Savings Overview**\n\n${potList}\n\n📊 **Total in all pots**: ${format(savingsTotalBalance)}\n💡 **Savings Rate this month**: ${savingsRate}%\n\n${currentMonthLeftover > 0 ? `✅ You have **${format(currentMonthLeftover)}** left over this month — consider depositing some into a pot!` : "⚠️ No leftover this month. Focus on reducing expenses to start saving."}`;
  }

  // ── Recurring ──
  if (/recurring|subscri|bill|regular|repeat/.test(q)) {
    if (activeExpenseRecurring.length === 0 && activeIncomeRecurring.length === 0)
      return "🔁 No active recurring items yet. Go to the **Recurring** tab to add bills, subscriptions, or regular income.";

    const expenseList = activeExpenseRecurring.map((r) => `  • ${r.description}: ${format(r.amount)}/${r.frequency}`).join("\n");
    const incomeList  = activeIncomeRecurring.map((r) => `  • ${r.description}: ${format(r.amount)}/${r.frequency}`).join("\n");

    return `🔁 **Recurring Summary**\n\n${activeExpenseRecurring.length > 0 ? `📤 **Expenses** (≈ ${format(recurringExpenseTotal)}/mo)\n${expenseList}\n\n` : ""}${activeIncomeRecurring.length > 0 ? `📥 **Income** (≈ ${format(recurringIncomeTotal)}/mo)\n${incomeList}\n\n` : ""}**Net Recurring**: ${format(recurringIncomeTotal - recurringExpenseTotal)}/mo`;
  }

  // ── Budget ──
  if (/budget|limit/.test(q)) {
    if (budgetAlerts.length === 0)
      return "📋 You haven't set up any budgets yet. Go to **Budgets** to set spending limits by category.";

    const budgetLines = budgetAlerts.map((b) => {
      const bar = b.pct >= 100 ? "🔴" : b.pct >= 75 ? "🟡" : "🟢";
      return `${bar} **${b.name}** (${b.category}): ${format(b.spent)} / ${format(b.limit)} (${b.pct.toFixed(0)}%)`;
    }).join("\n");

    const alerts = overBudget.length > 0
      ? `\n\n⚠️ **Over budget**: ${overBudget.map((b) => b.name).join(", ")}`
      : nearBudget.length > 0
      ? `\n\n⚡ **Near limit**: ${nearBudget.map((b) => b.name).join(", ")}`
      : "\n\n✅ All budgets are under control!";

    return `📋 **Budget Status**\n\n${budgetLines}${alerts}`;
  }

  // ── Goals ──
  if (/goal|target|dream|plan/.test(q)) {
    if (goalSummaries.length === 0)
      return "🎯 No goals set yet. Go to **Goals** to create financial goals and track your progress!";

    const goalLines = goalSummaries.map((g) => {
      const bar = g.pct >= 100 ? "✅" : g.pct >= 50 ? "🔵" : "⬜";
      return `${bar} **${g.name}**: ${format(g.saved)} / ${format(g.target)} (${g.pct.toFixed(0)}%)${g.pct < 100 ? ` — ${format(g.remaining)} to go` : " — Complete!"}`;
    }).join("\n");

    return `🎯 **Goals Progress**\n\n${goalLines}\n\n💡 Keep contributing regularly — even small amounts add up!`;
  }

  // ── Tip / Summary (default) ──
  const healthScore =
    (savingsRate >= 20 ? 25 : Math.round(savingsRate * 1.25)) +
    (overBudget.length === 0 ? 25 : Math.max(0, 25 - overBudget.length * 8)) +
    (currentMonthIncome > currentMonthExpenses ? 25 : 0) +
    (totalBalance > 0 ? 25 : 0);

  const healthLabel = healthScore >= 75 ? "🟢 Great" : healthScore >= 50 ? "🟡 Fair" : "🔴 Needs attention";

  return `👋 **Your Financial Health Summary**

**Score**: ${healthLabel} (${healthScore}/100)

💰 **Total Balance**: ${format(totalBalance)}
📅 **This Month**:
  • Income: ${format(currentMonthIncome)}
  • Expenses: ${format(currentMonthExpenses)}
  • Leftover: ${currentMonthLeftover >= 0 ? "+" : ""}${format(currentMonthLeftover)}

📊 **Savings Rate**: ${savingsRate}%
🔁 **Recurring Costs**: ${format(recurringExpenseTotal)}/mo

${overBudget.length > 0 ? `⚠️ **Over Budget**: ${overBudget.map((b) => b.name).join(", ")}\n` : ""}${topCategories.length > 0 ? `🏆 **Top Spend**: ${topCategories[0][0]} (${format(topCategories[0][1])})` : ""}

💬 Ask me about: *spending*, *income*, *savings*, *recurring*, *budgets*, or *goals*!`;
}

// ─── Component ────────────────────────────────────────────────────────────────

type Message = { role: "user" | "assistant"; content: string };

export default function Advisor() {
  const appData = useAppData();
  const { currency, format } = useCurrency();

  const getWelcome = useCallback((): Message => ({
    role: "assistant",
    content: generateResponse("summary", buildFinancialContext(appData, currency, format)),
  }), []); // eslint-disable-line react-hooks/exhaustive-deps

  const [messages, setMessages] = useState<Message[]>(() => [getWelcome()]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = () => {
    if (!input.trim() || isLoading) return;
    const userMsg: Message = { role: "user", content: input };
    const userInput = input;
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    // Small delay so it feels responsive
    setTimeout(() => {
      const ctx = buildFinancialContext(appData, currency, format);
      const response = generateResponse(userInput, ctx);
      setMessages((prev) => [...prev, { role: "assistant", content: response }]);
      setIsLoading(false);
    }, 600);
  };

  const reset = () => {
    setMessages([getWelcome()]);
  };

  // Render markdown-like bold (**text**) with basic formatting
  function renderContent(content: string) {
    return content.split("\n").map((line, i) => {
      const parts = line.split(/\*\*(.*?)\*\*/g);
      return (
        <p key={i} className={line === "" ? "h-2" : "leading-relaxed"}>
          {parts.map((part, j) =>
            j % 2 === 1 ? <strong key={j}>{part}</strong> : part
          )}
        </p>
      );
    });
  }

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col animate-fade-in">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-primary" />AI Advisor
          </h1>
          <p className="text-muted-foreground">Personalized insights from your live account data</p>
        </div>
        <Button variant="ghost" size="icon" onClick={reset} title="Refresh summary">
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>

      <Card className="flex-1 flex flex-col glass glass-dark overflow-hidden">
        <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : ""}`}>
              {msg.role === "assistant" && (
                <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Bot className="h-4 w-4 text-primary" />
                </div>
              )}
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm space-y-0.5 ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-secondary-foreground"
                }`}
              >
                {renderContent(msg.content)}
              </div>
              {msg.role === "user" && (
                <div className="h-8 w-8 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                  <User className="h-4 w-4 text-secondary-foreground" />
                </div>
              )}
            </div>
          ))}
          {isLoading && (
            <div className="flex gap-3">
              <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Bot className="h-4 w-4 text-primary" />
              </div>
              <div className="bg-secondary rounded-2xl px-4 py-3">
                <div className="flex gap-1">
                  <span className="h-2 w-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: "0s" }} />
                  <span className="h-2 w-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: "0.15s" }} />
                  <span className="h-2 w-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: "0.3s" }} />
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </CardContent>

        <div className="p-4 border-t border-border">
          <p className="text-xs text-muted-foreground mb-2">
            Ask about: <span className="font-medium">balance · spending · income · savings · recurring · budgets · goals</span>
          </p>
          <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. How's my spending this month?"
              className="flex-1"
            />
            <Button type="submit" size="icon" disabled={isLoading || !input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}
