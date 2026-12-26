import { Fragment, useState } from 'react';
import { ChevronDown, ChevronRight, IndianRupee } from 'lucide-react';
import type { TenantBillDto } from '@/types/nimbus';

interface BillingViewProps {
  bills: TenantBillDto[];
}

export function BillingView({ bills }: BillingViewProps) {
  const [selectedTenantId, setSelectedTenantId] = useState<string>(bills[0]?.tenantId || '');
  const [expandedVmId, setExpandedVmId] = useState<string | null>(null);

  const activeBill = bills.find((b) => b.tenantId === selectedTenantId) || bills[0];

  if (!activeBill) {
    return (
      <div className="panel p-10 text-center text-sm text-slate-400">
        No billing records available for your account.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-xs text-teal-400">Event-Based Metering</p>
          <h1 className="text-2xl font-bold tracking-tight text-white mt-0.5">Billing &amp; Usage</h1>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            ₹3.00 / vCPU-hr · ₹0.50 / GB-hr RAM · Running intervals only
          </p>
        </div>

        {bills.length > 1 && (
          <select
            value={activeBill.tenantId}
            onChange={(e) => {
              setSelectedTenantId(e.target.value);
              setExpandedVmId(null);
            }}
            className="input-field px-3 py-2 w-auto min-w-[240px]"
          >
            {bills.map((b) => (
              <option key={b.tenantId} value={b.tenantId}>
                {b.tenant?.name || b.tenantId} (₹{b.totalCharge.toFixed(2)})
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="panel p-5">
          <p className="label-xs">CPU Usage</p>
          <p className="mt-2 text-2xl font-mono font-bold text-white tabular-nums">
            ₹{activeBill.cpuCharge.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-slate-500">₹3.00 per vCPU-hour</p>
        </div>
        <div className="panel p-5">
          <p className="label-xs">RAM Usage</p>
          <p className="mt-2 text-2xl font-mono font-bold text-white tabular-nums">
            ₹{activeBill.ramCharge.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-slate-500">₹0.50 per GB-hour</p>
        </div>
        <div className="panel panel-corner p-5">
          <p className="label-xs text-teal-400">Total Tenant Bill</p>
          <p className="mt-2 text-2xl font-mono font-bold text-teal-300 flex items-center gap-1 tabular-nums">
            <IndianRupee className="h-5 w-5" />
            {activeBill.totalCharge.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">
            {activeBill.totalRunningHours.toFixed(4)} running hours
          </p>
        </div>
      </div>

      <div className="panel overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800/80 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">
            VM-Wise Breakdown — {activeBill.tenant?.name}
          </h2>
          <span className="text-[11px] font-mono text-slate-500 tabular-nums">
            As of {new Date(activeBill.asOf).toLocaleTimeString()}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0b0e14] font-mono text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">VM</th>
                <th className="px-4 py-3">Spec</th>
                <th className="px-4 py-3">State</th>
                <th className="px-4 py-3">Running Hours</th>
                <th className="px-4 py-3">CPU (₹)</th>
                <th className="px-4 py-3">RAM (₹)</th>
                <th className="px-4 py-3 text-right">Total (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {activeBill.vms.map((vm) => {
                const isExpanded = expandedVmId === vm.vmId;
                return (
                  <Fragment key={vm.vmId}>
                    <tr
                      onClick={() => setExpandedVmId(isExpanded ? null : vm.vmId)}
                      className="hover:bg-slate-800/20 cursor-pointer"
                    >
                      <td className="px-4 py-3 font-mono font-semibold text-white flex items-center gap-2">
                        {isExpanded ? (
                          <ChevronDown className="h-3.5 w-3.5 text-teal-400" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
                        )}
                        {vm.vmName}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300 tabular-nums">
                        {vm.vcpu} vCPU · {vm.ramGb} GB
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-[2px] font-mono text-[10px] uppercase border ${
                            vm.currentState === 'Running'
                              ? 'bg-teal-400/10 text-teal-300 border-teal-400/30'
                              : vm.currentState === 'Stopped'
                                ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                                : 'bg-slate-800/60 text-slate-500 border-slate-700'
                          }`}
                        >
                          {vm.currentState}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300 tabular-nums">
                        {vm.runningHours.toFixed(4)} h
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300 tabular-nums">
                        ₹{vm.cpuCharge.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300 tabular-nums">
                        ₹{vm.ramCharge.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-teal-300 tabular-nums">
                        ₹{vm.totalCharge.toFixed(2)}
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-[#0b0e14]/90">
                        <td colSpan={7} className="px-8 py-3.5">
                          <p className="label-xs text-teal-400 mb-2">
                            Metered Intervals ({vm.intervals.length})
                          </p>
                          <div className="space-y-1.5">
                            {vm.intervals.map((iv, idx) => (
                              <div
                                key={`${vm.vmId}-iv-${idx}`}
                                className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400 border border-slate-800/80 rounded-[3px] px-3 py-1.5 bg-[#090b0f]"
                              >
                                <span>
                                  {new Date(iv.startedAt).toLocaleString()} →{' '}
                                  {iv.isActive
                                    ? 'Active (now)'
                                    : new Date(iv.endedAt).toLocaleString()}
                                </span>
                                <span className="text-slate-200 tabular-nums">
                                  {iv.durationSeconds}s ({iv.durationHours.toFixed(4)}h) · CPU ₹
                                  {iv.cpuCharge.toFixed(2)} + RAM ₹{iv.ramCharge.toFixed(2)} ={' '}
                                  <span className="text-teal-300">₹{iv.totalCharge.toFixed(2)}</span>
                                </span>
                              </div>
                            ))}
                            {vm.intervals.length === 0 && (
                              <p className="text-[11px] text-slate-500">
                                No Running intervals recorded for this VM.
                              </p>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
              {activeBill.vms.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    No VM usage recorded for this tenant yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-slate-800/80 text-[11px] text-slate-500">
          Rounding policy: {activeBill.rates.roundingPolicy}
        </div>
      </div>
    </div>
  );
}
