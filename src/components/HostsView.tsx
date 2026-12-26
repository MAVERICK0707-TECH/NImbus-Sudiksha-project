import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  HardDrive,
  Loader2,
  Minimize2,
  Power,
  Server,
  Zap,
} from 'lucide-react';
import { SYSTEM_PARAMETERS } from '@lib/config/systemParameters';
import { nimbusApi } from '@/lib/api';
import type {
  ConsolidationResultDto,
  HostUtilizationDto,
  UserProfile,
  UtilizationSnapshotDto,
} from '@/types/nimbus';

interface HostsViewProps {
  profile: UserProfile;
  hosts: HostUtilizationDto[];
  snapshots: UtilizationSnapshotDto[];
  allocationPolicy: string;
  onRefresh: () => Promise<void>;
}

function heatLevel(pct: number): 0 | 1 | 2 | 3 | 4 {
  if (pct <= 0) return 0;
  if (pct < 25) return 1;
  if (pct < 50) return 2;
  if (pct < 75) return 3;
  return 4;
}

export function HostsView({
  profile,
  hosts,
  snapshots,
  allocationPolicy,
  onRefresh,
}: HostsViewProps) {
  const [consolidating, setConsolidating] = useState(false);
  const [powerBusyHost, setPowerBusyHost] = useState<string | null>(null);
  const [result, setResult] = useState<ConsolidationResultDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const poweredOffCount = hosts.filter((h) => h.status === 'Powered Off').length;
  const idleWattsSaved = poweredOffCount * SYSTEM_PARAMETERS.ENERGY.IDLE_WATTS_PER_HOST;

  const heatmapByHost = useMemo(() => {
    const map = new Map<string, UtilizationSnapshotDto[]>();
    for (const h of hosts) map.set(h.id, []);
    for (const snap of snapshots) {
      const arr = map.get(snap.host_id);
      if (arr) arr.push(snap);
    }
    return map;
  }, [hosts, snapshots]);

  async function handleConsolidate() {
    setError(null);
    setSuccess(null);
    setConsolidating(true);
    try {
      const res = await nimbusApi.consolidateHosts();
      setResult(res);
      setSuccess(
        `Consolidated cluster: ${res.active_hosts_before} → ${res.active_hosts_after} active host(s), ${res.moved_vms.length} VM(s) migrated, ~${res.estimated_watts_saved} W saved (${res.estimated_kwh_per_day_saved} kWh/day).`
      );
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Host consolidation failed.');
    } finally {
      setConsolidating(false);
    }
  }

  async function handlePowerToggle(host: HostUtilizationDto) {
    setError(null);
    setSuccess(null);
    setPowerBusyHost(host.id);
    const nextStatus = host.status === 'Online' ? 'Powered Off' : 'Online';
    try {
      await nimbusApi.setHostPower(host.id, nextStatus);
      setSuccess(`${host.name} is now ${nextStatus}.`);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update host power state.');
    } finally {
      setPowerBusyHost(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-xs text-teal-400">Bare-Metal Pool</p>
          <h1 className="text-2xl font-bold tracking-tight text-white mt-0.5">Physical Hosts</h1>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            {SYSTEM_PARAMETERS.PHYSICAL_CPU_PER_HOST} cores →{' '}
            {SYSTEM_PARAMETERS.VIRTUAL_CPU_PER_HOST} vCPU (
            {SYSTEM_PARAMETERS.CPU_OVERCOMMIT_RATIO}x) ·{' '}
            {SYSTEM_PARAMETERS.PHYSICAL_RAM_GB_PER_HOST} GB strict RAM cap · {allocationPolicy}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1.5 rounded-[4px] border border-slate-800 bg-[#10141c] px-3 py-2 font-mono text-[11px] text-slate-300 tabular-nums">
            <Zap className="h-3.5 w-3.5 text-teal-400" />
            Saved: <span className="text-teal-300 font-bold">{idleWattsSaved} W</span> (
            {((idleWattsSaved * 24) / 1000).toFixed(2)} kWh/d)
          </div>

          {profile.role === 'admin' && (
            <button
              type="button"
              disabled={consolidating}
              onClick={handleConsolidate}
              className="btn-primary px-4 py-2"
            >
              {consolidating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Minimize2 className="h-3.5 w-3.5" />
              )}
              {consolidating ? 'Consolidating...' : 'Consolidate Nodes'}
            </button>
          )}
        </div>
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

      {result && result.moved_vms.length > 0 && (
        <div className="panel p-4 space-y-2">
          <p className="label-xs text-teal-400">Latest Consolidation Plan Applied</p>
          <div className="flex flex-wrap gap-2">
            {result.moved_vms.map((m) => (
              <span
                key={m.vm_id}
                className="px-2.5 py-1 rounded-[3px] border border-slate-800 bg-[#0b0e14] font-mono text-[11px] text-slate-300"
              >
                {m.vm_name}: {m.from_host} → <span className="text-teal-300">{m.to_host}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {hosts.map((host) => {
          const isBusy = powerBusyHost === host.id;
          return (
            <div key={host.id} className="panel panel-corner p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-[4px] bg-[#0b0e14] border border-slate-800 flex items-center justify-center text-teal-400">
                    <Server className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-white font-mono">{host.name}</h2>
                      <span className="text-[11px] font-mono text-slate-500">{host.id}</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {host.allocatedVmCount} assigned · {host.runningVmCount} running ·{' '}
                      {host.stoppedVmCount} stopped
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-[2px] text-[10px] font-mono uppercase tracking-wider border ${
                      host.status === 'Online'
                        ? 'bg-teal-400/10 text-teal-300 border-teal-400/30'
                        : 'bg-slate-800/80 text-slate-400 border-slate-700'
                    }`}
                  >
                    {host.status}
                  </span>
                  {profile.role === 'admin' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handlePowerToggle(host)}
                      title={
                        host.status === 'Online'
                          ? 'Power off empty host'
                          : 'Power host back online'
                      }
                      className="btn-ghost p-1.5"
                    >
                      {isBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-400" />
                      ) : (
                        <Power className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 divide-x divide-slate-800/80 rounded-[3px] border border-slate-800 bg-[#0b0e14] py-2.5 text-center font-mono">
                <div>
                  <span className="block text-[9px] uppercase tracking-wider text-slate-500">
                    Phys CPU
                  </span>
                  <span className="text-xs font-semibold text-white">{host.physicalCpu}c</span>
                </div>
                <div>
                  <span className="block text-[9px] uppercase tracking-wider text-slate-500">
                    vCPU Cap
                  </span>
                  <span className="text-xs font-semibold text-teal-300">
                    {host.virtualCpuCapacity} vCPU
                  </span>
                </div>
                <div>
                  <span className="block text-[9px] uppercase tracking-wider text-slate-500">
                    Avg Util
                  </span>
                  <span className="text-xs font-semibold text-white tabular-nums">
                    {host.overallUtilizationPct}%
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5 font-mono tabular-nums">
                    <span className="flex items-center gap-1.5 text-slate-300">
                      <Cpu className="h-3.5 w-3.5 text-teal-400" />
                      {host.usedCpu} used · {host.freeCpu} free / {host.virtualCpuCapacity} vCPU
                    </span>
                    <span className="text-teal-300">{host.cpuUtilizationPct}%</span>
                  </div>
                  <div className="h-2 rounded-[1px] bg-[#0b0e14] border border-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-teal-400 transition-all duration-300"
                      style={{ width: `${Math.min(100, host.cpuUtilizationPct)}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5 font-mono tabular-nums">
                    <span className="flex items-center gap-1.5 text-slate-300">
                      <HardDrive className="h-3.5 w-3.5 text-sky-400" />
                      {host.usedRamGb} used · {host.freeRamGb} free / {host.physicalRamGb} GB
                    </span>
                    <span className="text-sky-300">{host.ramUtilizationPct}%</span>
                  </div>
                  <div className="h-2 rounded-[1px] bg-[#0b0e14] border border-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-sky-400 transition-all duration-300"
                      style={{ width: `${Math.min(100, host.ramUtilizationPct)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bonus 2: Utilization Heatmap */}
      <div className="panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="label-xs text-teal-400">Bonus · Time-Series Telemetry</p>
            <h2 className="text-sm font-semibold text-white mt-0.5">
              Utilization Heatmap Over Time
            </h2>
          </div>
          <div className="flex items-center gap-1.5 font-mono text-[10px] text-slate-500">
            <span>0%</span>
            {[0, 1, 2, 3, 4].map((lvl) => (
              <div key={lvl} className="heat-cell" data-level={lvl} />
            ))}
            <span>100%</span>
          </div>
        </div>

        <div className="space-y-2.5 overflow-x-auto">
          {hosts.map((host) => {
            const list = (heatmapByHost.get(host.id) ?? []).slice(-36);
            return (
              <div key={`hm-${host.id}`} className="flex items-center gap-3 min-w-[380px]">
                <span className="w-32 shrink-0 font-mono text-xs text-slate-300 truncate">
                  {host.name}
                </span>
                <div className="flex items-center gap-[3px] flex-1">
                  {list.map((snap) => (
                    <div
                      key={snap.id}
                      className="heat-cell"
                      data-level={heatLevel(Number(snap.overall_pct))}
                      title={`${host.name} · ${new Date(snap.recorded_at).toLocaleString()} · CPU ${snap.cpu_pct}% (${snap.used_vcpu} vCPU) · RAM ${snap.ram_pct}% (${snap.used_ram_gb} GB) · ${snap.host_status}`}
                    />
                  ))}
                  {list.length === 0 && (
                    <span className="text-[11px] font-mono text-slate-500">
                      No snapshots recorded yet.
                    </span>
                  )}
                </div>
                <span className="w-12 text-right font-mono text-[11px] text-slate-500 tabular-nums">
                  {list.length} pts
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
