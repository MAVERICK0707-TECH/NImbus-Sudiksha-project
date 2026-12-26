import { FormEvent, useState } from 'react';
import { AlertCircle, Cpu, HardDrive, Loader2, Lock, Mail, Server, ShieldCheck } from 'lucide-react';
import { SYSTEM_PARAMETERS } from '@lib/config/systemParameters';
import { isSupabaseConfigured, supabase } from '@/lib/supabaseClient';
import { AmbientGrid } from '@/components/AmbientGrid';
import { BrandMark } from '@/components/BrandMark';
import { TestCredentialsMenu, type DemoAccount } from '@/components/TestCredentialsMenu';

export function LoginView() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleSelectDemo(account: DemoAccount) {
    setEmail(account.email);
    setPassword(account.password);
    setError(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!supabase) {
      setError(
        'Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.'
      );
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const { error: authErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authErr) setError(authErr.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  }

  const totalVcpu = SYSTEM_PARAMETERS.PHYSICAL_HOST_COUNT * SYSTEM_PARAMETERS.VIRTUAL_CPU_PER_HOST;
  const totalRam = SYSTEM_PARAMETERS.PHYSICAL_HOST_COUNT * SYSTEM_PARAMETERS.PHYSICAL_RAM_GB_PER_HOST;

  return (
    <div className="min-h-screen bg-[#090b0f] text-slate-100 relative overflow-hidden flex flex-col">
      <AmbientGrid />

      <header className="relative z-20 h-16 px-6 md:px-10 flex items-center justify-between border-b border-slate-800/70 bg-[#090b0f]/80 backdrop-blur-md">
        <BrandMark />
        <div className="flex items-center gap-4">
          <span className="hidden md:inline font-mono text-[10px] tracking-[0.18em] uppercase text-slate-500">
            25VA302 · Problem 01 · Mini-IaaS
          </span>
          <TestCredentialsMenu onSelectAccount={handleSelectDemo} />
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-6 md:px-10 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        {/* Left: Architectural Cluster Blueprint */}
        <section className="lg:col-span-7 space-y-7">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-[3px] border border-teal-400/25 bg-teal-400/10 font-mono text-[10px] uppercase tracking-[0.14em] text-teal-300">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
              Cloud Hackathon 2026
            </span>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.08]">
              Deterministic Mini-IaaS
              <br />
              <span className="text-teal-400">Compute Control Plane</span>
            </h1>
            <p className="text-sm sm:text-base text-slate-400 max-w-xl leading-relaxed">
              Multi-tenant virtual machine scheduling across {SYSTEM_PARAMETERS.PHYSICAL_HOST_COUNT}{' '}
              physical nodes with Best-Fit / First-Fit placement, atomic live migration, and
              event-interval metering backed by PostgreSQL RLS.
            </p>
          </div>

          {/* 4-node schematic */}
          <div className="panel panel-corner p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
              <span className="label-xs text-teal-400">Cluster Topology Preview</span>
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                {totalVcpu} vCPU · {totalRam} GB RAM
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {Array.from({ length: SYSTEM_PARAMETERS.PHYSICAL_HOST_COUNT }, (_, i) => (
                <div
                  key={i}
                  className="rounded-[3px] border border-slate-800 bg-[#0b0e14] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <Server className="h-3.5 w-3.5 text-teal-400" />
                    <span className="h-1.5 w-1.5 rounded-full bg-teal-400/80" />
                  </div>
                  <div className="font-mono text-[11px] font-semibold text-slate-200">
                    node-0{i + 1}
                  </div>
                  <div className="space-y-1 font-mono text-[10px] text-slate-500">
                    <div className="flex items-center gap-1">
                      <Cpu className="h-3 w-3 text-slate-600" />
                      {SYSTEM_PARAMETERS.VIRTUAL_CPU_PER_HOST} vCPU
                    </div>
                    <div className="flex items-center gap-1">
                      <HardDrive className="h-3 w-3 text-slate-600" />
                      {SYSTEM_PARAMETERS.PHYSICAL_RAM_GB_PER_HOST} GB
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-3 pt-1 font-mono text-[11px]">
              <div className="rounded-[3px] bg-[#0b0e14] border border-slate-800/70 px-3 py-2">
                <span className="block text-[9px] uppercase tracking-wider text-slate-500">
                  Overcommit
                </span>
                <span className="text-slate-100 font-semibold">
                  {SYSTEM_PARAMETERS.CPU_OVERCOMMIT_RATIO}x CPU / 1.0x RAM
                </span>
              </div>
              <div className="rounded-[3px] bg-[#0b0e14] border border-slate-800/70 px-3 py-2">
                <span className="block text-[9px] uppercase tracking-wider text-slate-500">
                  CPU Rate
                </span>
                <span className="text-teal-300 font-semibold">
                  ₹{SYSTEM_PARAMETERS.BILLING.CPU_RATE_PER_VCPU_HOUR}/vCPU-hr
                </span>
              </div>
              <div className="rounded-[3px] bg-[#0b0e14] border border-slate-800/70 px-3 py-2">
                <span className="block text-[9px] uppercase tracking-wider text-slate-500">
                  RAM Rate
                </span>
                <span className="text-teal-300 font-semibold">
                  ₹{SYSTEM_PARAMETERS.BILLING.RAM_RATE_PER_GB_HOUR.toFixed(2)}/GB-hr
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Sign-In Card */}
        <section className="lg:col-span-5 w-full max-w-md mx-auto lg:ml-auto lg:mr-0">
          <div className="panel panel-corner p-7 sm:p-8 space-y-6">
            <div>
              <p className="label-xs text-teal-400">Operator Console</p>
              <h2 className="text-xl font-bold text-white mt-1">Sign in to workspace</h2>
              <p className="text-xs text-slate-400 mt-1">
                Use your assigned Admin or Tenant credentials.
              </p>
            </div>

            {!isSupabaseConfigured && (
              <div className="flex items-start gap-2.5 rounded-[4px] border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-100 leading-relaxed">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-amber-400" />
                <span>
                  Environment variables missing. Add{' '}
                  <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                  <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> to{' '}
                  <code className="font-mono">.env</code> to enable login.
                </span>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2.5 rounded-[4px] border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-200">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label-xs block mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="user@nimbuslab.local"
                    className="input-field pl-9 pr-3 py-2.5"
                  />
                </div>
              </div>

              <div>
                <label className="label-xs block mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••"
                    className="input-field pl-9 pr-3 py-2.5"
                  />
                </div>
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full py-2.5 mt-1">
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? 'Verifying Session...' : 'Open Console'}
              </button>
            </form>

            <div className="pt-4 border-t border-slate-800/80 flex items-center gap-2 text-[11px] font-mono text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-400 shrink-0" />
              <span>PostgreSQL Row Level Security · FOR UPDATE locks</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
