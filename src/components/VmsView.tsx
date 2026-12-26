import { FormEvent, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  CheckCircle2,
  Loader2,
  Play,
  Plus,
  RotateCw,
  Search,
  Square,
  Trash2,
} from 'lucide-react';
import { SYSTEM_PARAMETERS, getOsImageById } from '@lib/config/systemParameters';
import { nimbusApi } from '@/lib/api';
import type {
  HostUtilizationDto,
  TenantInfo,
  UserProfile,
  VirtualMachineDto,
} from '@/types/nimbus';

interface VmsViewProps {
  profile: UserProfile;
  vms: VirtualMachineDto[];
  hosts: HostUtilizationDto[];
  tenants: TenantInfo[];
  allocationPolicy: string;
  onRefresh: () => Promise<void>;
}

export function VmsView({
  profile,
  vms,
  hosts,
  tenants,
  allocationPolicy,
  onRefresh,
}: VmsViewProps) {
  const [name, setName] = useState('');
  const [tenantId, setTenantId] = useState(profile.tenant_id || tenants[0]?.id || '');
  const [vcpu, setVcpu] = useState(2);
  const [ramGb, setRamGb] = useState(4);
  const [osImage, setOsImage] = useState<string>(SYSTEM_PARAMETERS.OS_IMAGES[0].id);
  const [submitting, setSubmitting] = useState(false);
  const [busyVmId, setBusyVmId] = useState<string | null>(null);
  const [confirmTerminateId, setConfirmTerminateId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState<'ALL' | 'Running' | 'Stopped' | 'Terminated'>(
    'ALL'
  );

  const [migrateVm, setMigrateVm] = useState<VirtualMachineDto | null>(null);
  const [targetHostId, setTargetHostId] = useState('');

  const estimatedHourlyRate =
    Number(vcpu || 0) * SYSTEM_PARAMETERS.BILLING.CPU_RATE_PER_VCPU_HOUR +
    Number(ramGb || 0) * SYSTEM_PARAMETERS.BILLING.RAM_RATE_PER_GB_HOUR;

  const filteredVms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vms.filter((vm) => {
      if (stateFilter !== 'ALL' && vm.state !== stateFilter) return false;
      if (!q) return true;
      return (
        vm.name.toLowerCase().includes(q) ||
        (vm.tenants?.name || '').toLowerCase().includes(q) ||
        (vm.hosts?.name || vm.host_id).toLowerCase().includes(q) ||
        vm.os_image.toLowerCase().includes(q)
      );
    });
  }, [vms, search, stateFilter]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      const effectiveTenantId =
        profile.role === 'admin' ? tenantId || tenants[0]?.id : profile.tenant_id || undefined;
      const res = await nimbusApi.createVm({
        name: name.trim(),
        tenantId: effectiveTenantId,
        vcpu: Number(vcpu),
        ramGb: Number(ramGb),
        osImage,
      });
      setSuccess(res.explanation || `Created VM ${res.vm.name}.`);
      setName('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create VM.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAction(vmId: string, action: 'start' | 'stop' | 'restart' | 'terminate') {
    setError(null);
    setSuccess(null);
    setConfirmTerminateId(null);
    setBusyVmId(vmId);
    try {
      const res = await nimbusApi.transitionVm(vmId, action);
      const migratedMsg = res.auto_migrated ? ' (auto-migrated to a host with capacity)' : '';
      setSuccess(`VM ${res.vm.name} → ${res.vm.state}${migratedMsg}.`);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to ${action} VM.`);
    } finally {
      setBusyVmId(null);
    }
  }

  async function handleMigrate(e: FormEvent) {
    e.preventDefault();
    if (!migrateVm || !targetHostId) return;
    setError(null);
    setSuccess(null);
    setBusyVmId(migrateVm.id);
    try {
      const res = await nimbusApi.migrateVm(migrateVm.id, targetHostId);
      setSuccess(
        `Live migrated ${res.vm.name} from ${res.source_host_id} to ${res.destination_host_id}.`
      );
      setMigrateVm(null);
      setTargetHostId('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Migration failed.');
    } finally {
      setBusyVmId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="label-xs text-teal-400">Workload Lifecycle</p>
        <h1 className="text-2xl font-bold tracking-tight text-white mt-0.5">Compute VMs</h1>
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

      <form onSubmit={handleCreate} className="panel panel-corner p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
          <div>
            <h2 className="text-sm font-semibold text-white">Deploy Virtual Machine</h2>
            <p className="text-xs text-slate-400">
              Scheduler: <span className="font-mono text-teal-300">{allocationPolicy}</span>
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-[3px] border border-teal-400/30 bg-teal-400/10 font-mono text-[11px] text-teal-200 tabular-nums">
            Est. ₹{estimatedHourlyRate.toFixed(2)} / hr
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="label-xs block mb-1">VM Name</label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={64}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="compute-node-a"
              className="input-field px-3 py-2"
            />
          </div>

          <div>
            <label className="label-xs block mb-1">Tenant</label>
            {profile.role === 'admin' ? (
              <select
                value={tenantId || tenants[0]?.id || ''}
                onChange={(e) => setTenantId(e.target.value)}
                className="input-field px-3 py-2"
              >
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                disabled
                value={tenants.find((t) => t.id === profile.tenant_id)?.name || 'My Tenant'}
                className="input-field px-3 py-2 opacity-60"
              />
            )}
          </div>

          <div>
            <label className="label-xs block mb-1">vCPU (1–24)</label>
            <input
              type="number"
              step={1}
              required
              min={SYSTEM_PARAMETERS.VM_LIMITS.MIN_VCPU}
              max={SYSTEM_PARAMETERS.VM_LIMITS.MAX_VCPU}
              value={vcpu}
              onChange={(e) => setVcpu(Number(e.target.value))}
              className="input-field px-3 py-2 font-mono tabular-nums"
            />
          </div>

          <div>
            <label className="label-xs block mb-1">RAM GB (1–32)</label>
            <input
              type="number"
              step={1}
              required
              min={SYSTEM_PARAMETERS.VM_LIMITS.MIN_RAM_GB}
              max={SYSTEM_PARAMETERS.VM_LIMITS.MAX_RAM_GB}
              value={ramGb}
              onChange={(e) => setRamGb(Number(e.target.value))}
              className="input-field px-3 py-2 font-mono tabular-nums"
            />
          </div>

          <div>
            <label className="label-xs block mb-1">OS Image</label>
            <select
              value={osImage}
              onChange={(e) => setOsImage(e.target.value)}
              className="input-field px-3 py-2"
            >
              {SYSTEM_PARAMETERS.OS_IMAGES.map((img) => (
                <option key={img.id} value={img.id}>
                  {img.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap gap-2 text-[10px] font-mono text-slate-400">
            {hosts.map((h) => (
              <span
                key={h.id}
                className="px-2 py-0.5 rounded-[2px] border border-slate-800 bg-[#0b0e14] tabular-nums"
              >
                {h.id}:{' '}
                {h.status === 'Online'
                  ? `${h.freeCpu}v / ${h.freeRamGb}G free`
                  : h.status}
              </span>
            ))}
          </div>
          <button type="submit" disabled={submitting} className="btn-primary px-4 py-2">
            {submitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            {submitting ? 'Allocating...' : 'Deploy VM'}
          </button>
        </div>
      </form>

      <div className="panel overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-white">
            Instances ({filteredVms.length} / {vms.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-500 absolute left-2.5 top-2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter VM, host, OS..."
                className="input-field pl-8 pr-3 py-1.5 text-xs w-48"
              />
            </div>
            <select
              value={stateFilter}
              onChange={(e) =>
                setStateFilter(e.target.value as 'ALL' | 'Running' | 'Stopped' | 'Terminated')
              }
              className="input-field px-2.5 py-1.5 text-xs font-mono w-32"
            >
              <option value="ALL">All States</option>
              <option value="Running">Running</option>
              <option value="Stopped">Stopped</option>
              <option value="Terminated">Terminated</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0b0e14] font-mono text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Instance</th>
                <th className="px-4 py-3">Tenant</th>
                <th className="px-4 py-3">Host</th>
                <th className="px-4 py-3">Spec</th>
                <th className="px-4 py-3">OS Image</th>
                <th className="px-4 py-3">State</th>
                <th className="px-4 py-3 text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredVms.map((vm) => {
                const isBusy = busyVmId === vm.id;
                const osLabel = getOsImageById(vm.os_image)?.name || vm.os_image;
                return (
                  <tr key={vm.id} className="hover:bg-slate-800/20">
                    <td className="px-4 py-3 font-mono font-semibold text-white">{vm.name}</td>
                    <td className="px-4 py-3 text-slate-300">
                      {vm.tenants?.name || vm.tenant_id.slice(0, 8)}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-300">
                      {vm.hosts?.name || vm.host_id}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-300 tabular-nums">
                      {vm.vcpu} vCPU · {vm.ram_gb} GB
                    </td>
                    <td className="px-4 py-3 text-slate-400">{osLabel}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-[2px] font-mono text-[10px] uppercase border ${
                          vm.state === 'Running'
                            ? 'bg-teal-400/10 text-teal-300 border-teal-400/30'
                            : vm.state === 'Stopped'
                              ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                              : 'bg-slate-800/60 text-slate-500 border-slate-700'
                        }`}
                      >
                        {vm.state}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {vm.state === 'Stopped' && (
                          <button
                            disabled={isBusy}
                            onClick={() => handleAction(vm.id, 'start')}
                            title="Start VM"
                            className="btn-ghost p-1.5 text-teal-300"
                          >
                            <Play className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {vm.state === 'Running' && (
                          <button
                            disabled={isBusy}
                            onClick={() => handleAction(vm.id, 'stop')}
                            title="Stop VM"
                            className="btn-ghost p-1.5 text-amber-300"
                          >
                            <Square className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {vm.state !== 'Terminated' && (
                          <button
                            disabled={isBusy}
                            onClick={() => handleAction(vm.id, 'restart')}
                            title="Restart VM"
                            className="btn-ghost p-1.5"
                          >
                            <RotateCw className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {profile.role === 'admin' && vm.state === 'Running' && (
                          <button
                            disabled={isBusy}
                            onClick={() => {
                              setMigrateVm(vm);
                              const alt = hosts.find(
                                (h) => h.id !== vm.host_id && h.status === 'Online'
                              );
                              setTargetHostId(
                                alt?.id || hosts.find((h) => h.id !== vm.host_id)?.id || ''
                              );
                            }}
                            title="Live Migrate VM"
                            className="btn-ghost p-1.5 text-sky-300"
                          >
                            <ArrowRightLeft className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {vm.state !== 'Terminated' &&
                          (confirmTerminateId === vm.id ? (
                            <button
                              disabled={isBusy}
                              onClick={() => handleAction(vm.id, 'terminate')}
                              className="px-2 py-1 rounded-[3px] bg-rose-500 hover:bg-rose-400 text-[10px] font-mono font-bold text-white"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              disabled={isBusy}
                              onClick={() => {
                                setConfirmTerminateId(vm.id);
                                window.setTimeout(() => {
                                  setConfirmTerminateId((cur) => (cur === vm.id ? null : cur));
                                }, 4000);
                              }}
                              title="Terminate VM"
                              className="btn-ghost p-1.5 text-rose-400 hover:border-rose-500/45"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredVms.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    No matching virtual machines found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {migrateVm && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleMigrate} className="w-full max-w-md panel panel-corner p-6 space-y-4">
            <div>
              <p className="label-xs text-teal-400">Transactional Action</p>
              <h3 className="text-base font-bold text-white mt-0.5">Live Migrate Instance</h3>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Moving <span className="text-white font-mono">{migrateVm.name}</span> (
              {migrateVm.vcpu} vCPU, {migrateVm.ram_gb} GB) from{' '}
              <span className="font-mono text-teal-300">{migrateVm.host_id}</span>.
            </p>
            <div>
              <label className="label-xs block mb-1.5">Destination Physical Host</label>
              <select
                required
                value={targetHostId}
                onChange={(e) => setTargetHostId(e.target.value)}
                className="input-field px-3 py-2"
              >
                {hosts
                  .filter((h) => h.id !== migrateVm.host_id)
                  .map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} [{h.status}] ({h.freeCpu} free vCPU, {h.freeRamGb} GB free RAM)
                    </option>
                  ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMigrateVm(null)}
                className="btn-ghost px-3.5 py-2"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyVmId === migrateVm.id}
                className="btn-primary px-4 py-2"
              >
                {busyVmId === migrateVm.id ? 'Migrating...' : 'Confirm Migration'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
