import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import { CurrencyProvider, useCurrency } from "@/contexts/CurrencyContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { AppDataProvider } from "@/contexts/AppDataContext";
import { AppLayout } from "@/components/AppLayout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Wallets from "./pages/Wallets";
import Transactions from "./pages/Transactions";
import Budgets from "./pages/Budgets";
import Recurring from "./pages/Recurring";
import Savings from "./pages/Savings";
import Goals from "./pages/Goals";
import Advisor from "./pages/Advisor";
import SettingsPage from "./pages/Settings";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

// Inner component that can access useAuth
function AppContent() {
  const { user } = useAuth();
  const { currency } = useCurrency();

  if (!user) return <Login />;

  return (
    // key={user.id} ensures AppDataProvider re-mounts fresh for each user
    <AppDataProvider key={user.id} userId={user.id} defaultCurrency={currency}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <AppLayout>
              <Routes>
                <Route path="/"            element={<Dashboard />} />
                <Route path="/wallets"     element={<Wallets />} />
                <Route path="/transactions"element={<Transactions />} />
                <Route path="/budgets"     element={<Budgets />} />
                <Route path="/recurring"   element={<Recurring />} />
                <Route path="/savings"     element={<Savings />} />
                <Route path="/goals"       element={<Goals />} />
                <Route path="/advisor"     element={<Advisor />} />
                <Route path="/settings"    element={<SettingsPage />} />
                <Route path="*"            element={<NotFound />} />
              </Routes>
            </AppLayout>
          </BrowserRouter>
        </TooltipProvider>
      </QueryClientProvider>
    </AppDataProvider>
  );
}

const App = () => (
  <ThemeProvider>
    <CurrencyProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </CurrencyProvider>
  </ThemeProvider>
);

export default App;
