import { useMemo, useState } from 'react';
import { ScrollText, Search } from 'lucide-react';
import type { VmEventDto } from '@/types/nimbus';

interface EventsViewProps {
  events: VmEventDto[];
}

function summarizeDetails(details: Record<string, unknown> | null | undefined): string {
  if (!details) return '—';
  if (typeof details.explanation === 'string') return details.explanation;
  if (typeof details.reason === 'string') return details.reason;
  if (typeof details.estimated_watts_saved === 'number') {
    return `${details.moved_count ?? 0} moved · ~${details.estimated_watts_saved} W saved`;
  }
  if (typeof details.new_policy === 'string') {
    return `${details.previous_policy ?? '—'} → ${details.new_policy}`;
  }
  if (typeof details.target_host_name === 'string') {
    return `Target: ${details.target_host_name}`;
  }
  if (details.in_place === true) return 'In-place restart';
  if (typeof details.released_vcpu === 'number') {
    return `Released ${details.released_vcpu} vCPU, ${details.released_ram_gb ?? 0} GB RAM`;
  }
  return '—';
}

export function EventsView({ events }: EventsViewProps) {
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const eventTypes = ['ALL', ...Array.from(new Set(events.map((e) => e.event_type)))];
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((e) => {
      if (filter !== 'ALL' && e.event_type !== filter) return false;
      if (!q) return true;
      return (
        e.event_type.toLowerCase().includes(q) ||
        (e.virtual_machines?.name || '').toLowerCase().includes(q) ||
        (e.tenants?.name || '').toLowerCase().includes(q) ||
        (e.source_host_id || '').toLowerCase().includes(q) ||
        (e.destination_host_id || '').toLowerCase().includes(q) ||
        summarizeDetails(e.details).toLowerCase().includes(q)
      );
    });
  }, [events, filter, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-xs text-teal-400">Immutable Audit Trail</p>
          <h1 className="text-2xl font-bold tracking-tight text-white mt-0.5 flex items-center gap-2.5">
            <ScrollText className="h-5 w-5 text-teal-400" />
            Event Log ({filtered.length})
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-500 absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter VM, host, details..."
              className="input-field pl-8 pr-3 py-2 text-xs w-52"
            />
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="input-field px-3 py-2 text-xs font-mono w-44"
          >
            {eventTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0b0e14] font-mono text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Event Type</th>
                <th className="px-4 py-3">VM</th>
                <th className="px-4 py-3">Tenant</th>
                <th className="px-4 py-3">State</th>
                <th className="px-4 py-3">Host Path</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-800/20">
                  <td className="px-4 py-3 font-mono text-slate-400 whitespace-nowrap tabular-nums">
                    {new Date(ev.occurred_at).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="px-2 py-0.5 rounded-[2px] border border-teal-400/25 bg-teal-400/10 font-mono text-[10px] font-semibold text-teal-300">
                      {ev.event_type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-100 font-mono">
                    {ev.virtual_machines?.name || (ev.vm_id ? ev.vm_id.slice(0, 8) : '—')}
                  </td>
                  <td className="px-4 py-3 text-slate-300">
                    {ev.tenants?.name || (ev.tenant_id ? ev.tenant_id.slice(0, 8) : 'System')}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-300 whitespace-nowrap">
                    {ev.previous_state || '—'} → {ev.new_state || '—'}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-400 whitespace-nowrap">
                    {ev.source_host_id || '—'} → {ev.destination_host_id || '—'}
                  </td>
                  <td
                    className="px-4 py-3 text-slate-400 max-w-xs truncate"
                    title={summarizeDetails(ev.details)}
                  >
                    {summarizeDetails(ev.details)}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    No events found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
