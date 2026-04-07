import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";

export default function Login() {
  const { login, signup } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    
    // Call the appropriate auth method based on the current mode
    const result = await (mode === "login" 
      ? login(email, password)
      : signup("Student", email, password)
    );

    if (!result.success) {
      setError(result.error ?? "An unknown error occurred.");
    }
  };

  return (
    <div className="flex w-full h-screen justify-center items-center bg-background p-4">
      <div className="w-full max-w-md p-8 border rounded-xl shadow-sm bg-card">
        <h1 className="text-2xl font-bold text-center mb-6">
          {mode === "login" ? "Welcome Back" : "Create Account"}
        </h1>
        
        {error && (
          <div className="p-3 mb-4 text-sm text-red-500 bg-red-500/10 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Email</label>
            <input 
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-2 border rounded-md bg-background"
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Password</label>
            <input 
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-2 border rounded-md bg-background"
              required
            />
          </div>

          <button 
            type="submit"
            className="w-full py-2 bg-primary text-primary-foreground rounded-md hover:opacity-90 transition-opacity"
          >
            {mode === "login" ? "Sign In" : "Sign Up"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button 
            onClick={() => setMode(mode === "login" ? "signup" : "login")}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            {mode === "login" ? "Need an account? Sign up" : "Already have an account? Sign in"}
          </button>
        </div>
      </div>
    </div>
  );
}
