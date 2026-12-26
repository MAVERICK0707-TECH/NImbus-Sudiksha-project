import {
  Activity,
  ArrowRight,
  Cpu,
  HardDrive,
  IndianRupee,
  Play,
  Server,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  HostUtilizationDto,
  TenantBillDto,
  VirtualMachineDto,
  VmEventDto,
} from '@/types/nimbus';

interface OverviewViewProps {
  hosts: HostUtilizationDto[];
  vms: VirtualMachineDto[];
  events: VmEventDto[];
  totalBillingInr: number;
  bills: TenantBillDto[];
  allocationPolicy: string;
  onNavigate?: (tab: 'overview' | 'vms' | 'hosts' | 'tenants' | 'billing' | 'events' | 'settings') => void;
}

export function OverviewView({
  hosts,
  vms,
  events,
  totalBillingInr,
  allocationPolicy,
  onNavigate,
}: OverviewViewProps) {
  const activeVms = vms.filter((v) => v.state !== 'Terminated');
  const runningVms = vms.filter((v) => v.state === 'Running');
  const stoppedVms = vms.filter((v) => v.state === 'Stopped');
  const onlineHosts = hosts.filter((h) => h.status === 'Online').length;

  const totalVcpuCap = hosts.reduce((s, h) => s + h.virtualCpuCapacity, 0);
  const usedVcpu = hosts.reduce((s, h) => s + h.usedCpu, 0);
  const cpuPct = totalVcpuCap > 0 ? Math.round((usedVcpu / totalVcpuCap) * 1000) / 10 : 0;

  const totalRamCap = hosts.reduce((s, h) => s + h.physicalRamGb, 0);
  const usedRam = hosts.reduce((s, h) => s + h.usedRamGb, 0);
  const ramPct = totalRamCap > 0 ? Math.round((usedRam / totalRamCap) * 1000) / 10 : 0;

  const chartData = hosts.map((h) => ({
    node: h.id.toUpperCase(),
    'CPU %': h.cpuUtilizationPct,
    'RAM %': h.ramUtilizationPct,
  }));

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-xs text-teal-400">Cluster Telemetry</p>
          <h1 className="text-2xl font-bold tracking-tight text-white mt-0.5">
            Infrastructure Overview
          </h1>
        </div>
        {onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate('vms')}
            className="btn-primary px-3.5 py-2"
          >
            Deploy VM
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Compact 4-column primary KPI band */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="panel panel-corner p-4">
          <div className="flex items-center justify-between">
            <span className="label-xs">Online Nodes</span>
            <Server className="h-3.5 w-3.5 text-teal-400" />
          </div>
          <div className="mt-2.5 text-2xl font-mono font-bold text-white tabular-nums">
            {onlineHosts}
            <span className="text-sm text-slate-500 font-normal"> / {hosts.length}</span>
          </div>
          <p className="mt-1 text-[11px] font-mono text-slate-500">policy: {allocationPolicy}</p>
        </div>

        <div className="panel p-4">
          <div className="flex items-center justify-between">
            <span className="label-xs">vCPU Pool (1.5x)</span>
            <Cpu className="h-3.5 w-3.5 text-teal-400" />
          </div>
          <div className="mt-2.5 text-2xl font-mono font-bold text-white tabular-nums">
            {cpuPct}%
          </div>
          <p className="mt-1 text-[11px] font-mono text-slate-500 tabular-nums">
            {usedVcpu} / {totalVcpuCap} vCPU allocated
          </p>
        </div>

        <div className="panel p-4">
          <div className="flex items-center justify-between">
            <span className="label-xs">Memory (1.0x Cap)</span>
            <HardDrive className="h-3.5 w-3.5 text-sky-400" />
          </div>
          <div className="mt-2.5 text-2xl font-mono font-bold text-white tabular-nums">
            {ramPct}%
          </div>
          <p className="mt-1 text-[11px] font-mono text-slate-500 tabular-nums">
            {usedRam} / {totalRamCap} GB used
          </p>
        </div>

        <div className="panel p-4">
          <div className="flex items-center justify-between">
            <span className="label-xs">Accrued Billing</span>
            <IndianRupee className="h-3.5 w-3.5 text-teal-400" />
          </div>
          <div className="mt-2.5 text-2xl font-mono font-bold text-teal-300 tabular-nums">
            ₹{totalBillingInr.toFixed(2)}
          </div>
          <p className="mt-1 text-[11px] font-mono text-slate-500 tabular-nums">
            {runningVms.length} running · {stoppedVms.length} stopped
          </p>
        </div>
      </div>

      {/* Middle split: Chart + Event Rail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 panel p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-white">Node Utilization Profile</h2>
              <p className="text-xs text-slate-500">Live vCPU vs physical RAM share per host</p>
            </div>
            <div className="flex items-center gap-4 font-mono text-[10px] uppercase tracking-wider text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-[2px] bg-teal-400" /> CPU %
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-[2px] bg-sky-400" /> RAM %
              </span>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="cpuGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#2dd4bf" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="ramGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="2 4" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="node" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} unit="%" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0b0e14',
                    borderColor: 'rgba(148,163,184,0.2)',
                    borderRadius: '4px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="CPU %"
                  stroke="#2dd4bf"
                  strokeWidth={2}
                  fill="url(#cpuGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="RAM %"
                  stroke="#38bdf8"
                  strokeWidth={2}
                  fill="url(#ramGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 panel p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold text-white">Event Stream</h2>
              <p className="text-xs text-slate-500">Latest audit entries</p>
            </div>
            <Activity className="h-4 w-4 text-teal-400" />
          </div>

          <div className="space-y-2.5 flex-1 max-h-64 overflow-y-auto pr-1">
            {events.slice(0, 7).map((ev) => (
              <div
                key={ev.id}
                className="relative pl-4 border-l border-slate-800 pb-1 last:pb-0"
              >
                <span className="absolute -left-[3.5px] top-1.5 h-1.5 w-1.5 rounded-full bg-teal-400" />
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="text-teal-300 font-semibold truncate">{ev.event_type}</span>
                  <span className="text-slate-600 shrink-0 tabular-nums">
                    {new Date(ev.occurred_at).toLocaleTimeString()}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5 truncate">
                  {ev.virtual_machines?.name || 'System'}
                  {ev.destination_host_id ? ` → ${ev.destination_host_id}` : ''}
                </p>
              </div>
            ))}
            {events.length === 0 && (
              <p className="text-xs text-slate-500 py-10 text-center">No events recorded yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom: Compact Node Matrix Table */}
      <div className="panel overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800/80 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white">Host Capacity Snapshot</h2>
            <p className="text-xs text-slate-500">
              {activeVms.length} active VM(s) across {hosts.length} simulated physical nodes
            </p>
          </div>
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('hosts')}
              className="font-mono text-[11px] text-teal-400 hover:text-teal-200 transition"
            >
              Manage hosts →
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0b0e14] font-mono text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-2.5">Host</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">vCPU Used</th>
                <th className="px-4 py-2.5">RAM Used</th>
                <th className="px-4 py-2.5">VMs</th>
                <th className="px-5 py-2.5 text-right">Avg Util</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {hosts.map((h) => (
                <tr key={h.id} className="hover:bg-slate-800/20">
                  <td className="px-5 py-3">
                    <div className="font-mono font-semibold text-slate-100">{h.name}</div>
                    <div className="font-mono text-[10px] text-slate-500">{h.id}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[2px] font-mono text-[10px] uppercase border ${
                        h.status === 'Online'
                          ? 'bg-teal-400/10 text-teal-300 border-teal-400/25'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      <Play className="h-2.5 w-2.5 fill-current" />
                      {h.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 min-w-[150px]">
                    <div className="flex items-center justify-between font-mono text-[11px] tabular-nums mb-1">
                      <span className="text-slate-300">
                        {h.usedCpu}/{h.virtualCpuCapacity}
                      </span>
                      <span className="text-teal-300">{h.cpuUtilizationPct}%</span>
                    </div>
                    <div className="h-1.5 rounded-[1px] bg-slate-800/90 overflow-hidden">
                      <div
                        className="h-full bg-teal-400 transition-all"
                        style={{ width: `${Math.min(100, h.cpuUtilizationPct)}%` }}
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3 min-w-[150px]">
                    <div className="flex items-center justify-between font-mono text-[11px] tabular-nums mb-1">
                      <span className="text-slate-300">
                        {h.usedRamGb}/{h.physicalRamGb} GB
                      </span>
                      <span className="text-sky-300">{h.ramUtilizationPct}%</span>
                    </div>
                    <div className="h-1.5 rounded-[1px] bg-slate-800/90 overflow-hidden">
                      <div
                        className="h-full bg-sky-400 transition-all"
                        style={{ width: `${Math.min(100, h.ramUtilizationPct)}%` }}
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-300 tabular-nums">
                    {h.runningVmCount}R / {h.stoppedVmCount}S
                  </td>
                  <td className="px-5 py-3 text-right font-mono font-semibold text-white tabular-nums">
                    {h.overallUtilizationPct}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
