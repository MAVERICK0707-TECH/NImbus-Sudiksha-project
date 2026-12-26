import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Copy, KeyRound, X } from 'lucide-react';

export interface DemoAccount {
  label: string;
  role: 'admin' | 'tenant';
  tenantNote: string;
  email: string;
  password: string;
}

/**
 * Configure optional demo passwords via Vite env vars (never commit real secrets).
 */
export const EVALUATOR_ACCOUNTS: readonly DemoAccount[] = [
  {
    label: 'Cluster Admin',
    role: 'admin',
    tenantNote: 'All hosts, tenants, migration & billing',
    email: 'admin@nimbuslab.local',
    password: import.meta.env.VITE_DEMO_ADMIN_PASSWORD || '',
  },
  {
    label: 'Tenant A',
    role: 'tenant',
    tenantNote: 'Lab A · isolated workspace',
    email: 'tenant-a@nimbuslab.local',
    password: import.meta.env.VITE_DEMO_TENANT_PASSWORD || '',
  },
  {
    label: 'Tenant B',
    role: 'tenant',
    tenantNote: 'Lab B · isolated workspace',
    email: 'tenant-b@nimbuslab.local',
    password: import.meta.env.VITE_DEMO_TENANT_PASSWORD || '',
  },
];

interface TestCredentialsMenuProps {
  onSelectAccount?: (account: DemoAccount) => void;
}

export function TestCredentialsMenu({ onSelectAccount }: TestCredentialsMenuProps) {
  const [open, setOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  async function handleCopy(key: string, text: string) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="btn-ghost px-3 py-1.5 text-[11px] leading-none uppercase tracking-[0.12em]"
      >
        <KeyRound className="h-3.5 w-3.5 text-teal-400" />
        <span>Demo Logins</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Demo Evaluator Logins"
          className="panel absolute right-0 mt-3 w-[320px] max-w-[calc(100vw-2rem)] p-4 shadow-2xl shadow-black/70 z-50"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <p className="label-xs text-teal-400">Sandbox Accounts</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Fill email &amp; verify RBAC / RLS isolation
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition"
              aria-label="Close demo logins"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-800/80 mt-2">
            {EVALUATOR_ACCOUNTS.map((acct) => {
              const emailKey = `${acct.label}-email`;
              const passKey = `${acct.label}-pass`;
              return (
                <div key={acct.email} className="py-3 first:pt-2 last:pb-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-100">{acct.label}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-[2px] font-mono text-[9px] uppercase tracking-wider border ${
                          acct.role === 'admin'
                            ? 'bg-teal-400/10 text-teal-300 border-teal-400/30'
                            : 'bg-slate-800/70 text-slate-300 border-slate-700'
                        }`}
                      >
                        {acct.role}
                      </span>
                    </div>
                    {onSelectAccount && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectAccount(acct);
                          setOpen(false);
                        }}
                        className="inline-flex items-center gap-0.5 font-mono text-[10px] uppercase tracking-wider text-teal-400 hover:text-teal-200 transition"
                      >
                        Fill
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">{acct.tenantNote}</p>

                  <div className="space-y-1 font-mono text-[11px]">
                    <button
                      type="button"
                      onClick={() => handleCopy(emailKey, acct.email)}
                      className="w-full flex items-center justify-between gap-2 px-2 py-1 rounded-[3px] bg-[#0b0e14] border border-slate-800/80 text-slate-300 hover:border-teal-500/40 transition"
                    >
                      <span className="truncate">{acct.email}</span>
                      {copiedKey === emailKey ? (
                        <Check className="h-3 w-3 text-teal-400 shrink-0" />
                      ) : (
                        <Copy className="h-3 w-3 text-slate-500 shrink-0" />
                      )}
                    </button>
                    {acct.password ? (
                      <button
                        type="button"
                        onClick={() => handleCopy(passKey, acct.password)}
                        className="w-full flex items-center justify-between gap-2 px-2 py-1 rounded-[3px] bg-[#0b0e14] border border-slate-800/80 text-slate-400 hover:border-teal-500/40 transition"
                      >
                        <span className="truncate">••••••••••••</span>
                        {copiedKey === passKey ? (
                          <Check className="h-3 w-3 text-teal-400 shrink-0" />
                        ) : (
                          <Copy className="h-3 w-3 text-slate-500 shrink-0" />
                        )}
                      </button>
                    ) : (
                      <p className="text-[10px] text-slate-500 px-1">
                        Set VITE_DEMO_*_PASSWORD in .env for autofill
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
