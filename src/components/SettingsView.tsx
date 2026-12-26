import { useState } from 'react';
import { AlertCircle, CheckCircle2, Disc, Sliders } from 'lucide-react';
import { AllocationPolicy, SYSTEM_PARAMETERS } from '@lib/config/systemParameters';
import { nimbusApi } from '@/lib/api';
import type { UserProfile } from '@/types/nimbus';

interface SettingsViewProps {
  profile: UserProfile;
  allocationPolicy: AllocationPolicy;
  onRefresh: () => Promise<void>;
}

export function SettingsView({ profile, allocationPolicy, onRefresh }: SettingsViewProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handlePolicySwitch(next: AllocationPolicy) {
    if (next === allocationPolicy) return;
    setError(null);
    setSuccess(null);
    setSaving(true);
    try {
      await nimbusApi.updatePolicy(next);
      setSuccess(`Active placement algorithm switched to ${next}.`);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update placement policy.');
    } finally {
      setSaving(false);
    }
  }

  const params = [
    ['Physical Hosts', String(SYSTEM_PARAMETERS.PHYSICAL_HOST_COUNT)],
    ['Physical CPU / Host', `${SYSTEM_PARAMETERS.PHYSICAL_CPU_PER_HOST} cores`],
    ['CPU Overcommit Ratio', `${SYSTEM_PARAMETERS.CPU_OVERCOMMIT_RATIO}x`],
    ['Virtual CPU / Host', `${SYSTEM_PARAMETERS.VIRTUAL_CPU_PER_HOST} vCPU`],
    ['Physical RAM / Host', `${SYSTEM_PARAMETERS.PHYSICAL_RAM_GB_PER_HOST} GB`],
    ['RAM Overcommit', SYSTEM_PARAMETERS.ALLOW_RAM_OVERCOMMIT ? 'Allowed' : 'NOT ALLOWED'],
    ['CPU Billing Rate', `₹${SYSTEM_PARAMETERS.BILLING.CPU_RATE_PER_VCPU_HOUR} / vCPU-hr`],
    ['RAM Billing Rate', `₹${SYSTEM_PARAMETERS.BILLING.RAM_RATE_PER_GB_HOUR.toFixed(2)} / GB-hr`],
    ['Idle Host Power', `${SYSTEM_PARAMETERS.ENERGY.IDLE_WATTS_PER_HOST} W / node`],
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="label-xs text-teal-400">Control Plane Configuration</p>
        <h1 className="text-2xl font-bold tracking-tight text-white mt-0.5">Settings</h1>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-[4px] border border-rose-500/35 bg-rose-500/10 p-3.5 text-sm text-rose-200">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-start gap-2.5 rounded-[4px] border border-teal-400/35 bg-teal-400/10 p-3.5 text-sm text-teal-100">
          <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-teal-400" />
          <span>{success}</span>
        </div>
      )}

      <div className="panel panel-corner p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Sliders className="h-4 w-4 text-teal-400" />
          <h2 className="text-sm font-semibold text-white">VM Placement Policy</h2>
        </div>
        <p className="text-xs text-slate-400">
          Administrators can toggle between Best-Fit (tightest fit) and First-Fit (deterministic
          node order).
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl">
          {SYSTEM_PARAMETERS.SUPPORTED_ALLOCATION_POLICIES.map((pol) => {
            const active = pol === allocationPolicy;
            return (
              <button
                key={pol}
                disabled={saving || profile.role !== 'admin'}
                onClick={() => handlePolicySwitch(pol)}
                className={`text-left p-4 rounded-[4px] border transition disabled:opacity-60 ${
                  active
                    ? 'bg-teal-400/10 border-teal-400 text-teal-200'
                    : 'bg-[#0b0e14] border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-xs font-bold">
                  <span>{pol}</span>
                  {active && (
                    <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-[2px] bg-teal-400/20 text-teal-300">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  {pol === 'Best-Fit'
                    ? 'Selects the eligible node leaving the smallest remaining slack.'
                    : 'Scans hosts sequentially (host-1 → host-4) for first eligible fit.'}
                </p>
              </button>
            );
          })}
        </div>
        {profile.role !== 'admin' && (
          <p className="text-[11px] text-slate-500">Only administrators can switch policies.</p>
        )}
      </div>

      <div className="panel p-6 space-y-4">
        <div>
          <p className="label-xs text-teal-400">Centralized Parameters</p>
          <p className="text-xs font-mono text-slate-500 mt-1">lib/config/systemParameters.ts</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {params.map(([k, v]) => (
            <div
              key={k}
              className="rounded-[3px] border border-slate-800/80 bg-[#0b0e14] px-4 py-3"
            >
              <p className="text-[11px] text-slate-500">{k}</p>
              <p className="mt-1 text-sm font-mono font-semibold text-white tabular-nums">{v}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="panel p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Disc className="h-4 w-4 text-teal-400" />
          <h2 className="text-sm font-semibold text-white">
            OS Image Catalogue ({SYSTEM_PARAMETERS.OS_IMAGES.length})
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {SYSTEM_PARAMETERS.OS_IMAGES.map((img) => (
            <div
              key={img.id}
              className="rounded-[3px] border border-slate-800/80 bg-[#0b0e14] p-3.5 flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-sm font-medium text-white">{img.name}</p>
                <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {img.id} · {img.family} {img.version}
                </p>
              </div>
              <span className="text-[10px] font-mono text-teal-300 border border-teal-400/25 bg-teal-400/10 px-2 py-0.5 rounded-[2px] whitespace-nowrap">
                min {img.minVcpu}v / {img.minRamGb}G
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
