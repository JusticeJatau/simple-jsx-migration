import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Auth() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const handle = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (tab === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Signed in");
        navigate("/admin");
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin + "/admin" },
        });
        if (error) throw error;
        toast.success("Account created. You may need to confirm your email.");
        navigate("/admin");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-12">
      {/* Desktop charcoal brand side */}
      <div className="hidden flex-col justify-between bg-charcoal p-12 text-charcoal-foreground lg:col-span-5 lg:flex">
        <Link to="/" className="inline-flex items-center gap-3">
          <img
            src="/logo.png"
            alt=""
            className="h-9 w-9 rounded-full object-cover ring-1 ring-white/15"
          />
          <span className="font-display text-2xl font-bold tracking-[-0.025em]">
            Tradish
          </span>
        </Link>

        <div className="max-w-sm">
          <p className="text-sm font-semibold text-primary">Kitchen operations</p>
          <h2 className="mt-2 font-display text-3xl font-extrabold leading-tight tracking-[-0.025em]">
            Manage incoming orders, menu items, and delivery zones.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-charcoal-muted">
            Sign in with your authorized staff account to access the Tradish dashboard.
          </p>
        </div>

        <p className="text-xs text-charcoal-muted">
          Damaturu, Yobe State
        </p>
      </div>

      {/* Form side */}
      <div className="flex flex-col items-center justify-center px-5 py-12 sm:px-8 lg:col-span-7">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-8 flex items-center justify-center gap-2.5 lg:hidden">
            <img src="/logo.png" alt="" className="h-9 w-9 rounded-full object-cover shadow-sm" />
            <span className="font-display text-2xl font-bold tracking-[-0.025em] text-foreground">
              Tradish
            </span>
          </Link>

          <div className="rounded-2xl bg-card p-7 shadow-card sm:p-9">
            <h1 className="font-display text-2xl font-extrabold tracking-[-0.025em] text-foreground">
              Staff portal
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Sign in or create an account to manage the restaurant.
            </p>

            <Tabs value={tab} onValueChange={setTab} className="mt-6">
              <TabsList className="grid w-full grid-cols-2 rounded-full p-1">
                <TabsTrigger value="signin" className="rounded-full">Sign in</TabsTrigger>
                <TabsTrigger value="signup" className="rounded-full">Create account</TabsTrigger>
              </TabsList>
            </Tabs>

            <form onSubmit={handle} className="mt-6 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  className="h-11 rounded-lg bg-background"
                  required
                  autoComplete="email"
                  placeholder="staff@tradish.example"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  className="h-11 rounded-lg bg-background"
                  required
                  autoComplete={tab === "signin" ? "current-password" : "new-password"}
                  minLength={6}
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                disabled={busy}
                className="mt-2 h-11 w-full rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 active:scale-[0.98]"
              >
                {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {tab === "signin" ? "Sign in" : "Create account"}
              </Button>
            </form>
          </div>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            <Link to="/" className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Tradish
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}