import { FormEvent, useState } from 'react';
import { AlertCircle, Building2, CheckCircle2, Plus } from 'lucide-react';
import { nimbusApi } from '@/lib/api';
import type { TenantInfo, UserProfile, VirtualMachineDto } from '@/types/nimbus';

interface TenantsViewProps {
  profile: UserProfile;
  tenants: TenantInfo[];
  vms: VirtualMachineDto[];
  onRefresh: () => Promise<void>;
}

export function TenantsView({ profile, tenants, vms, onRefresh }: TenantsViewProps) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      const res = await nimbusApi.createTenant({
        name: name.trim(),
        slug: slug.trim() || undefined,
      });
      setSuccess(`Created tenant "${res.tenant.name}" (${res.tenant.slug}).`);
      setName('');
      setSlug('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create tenant.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="label-xs text-teal-400">Multi-Tenancy</p>
        <h1 className="text-2xl font-bold tracking-tight text-white mt-0.5">Tenants</h1>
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

      {profile.role === 'admin' && (
        <form onSubmit={handleCreate} className="panel panel-corner p-5 space-y-3.5">
          <p className="label-xs text-teal-400">Register Tenant Workspace</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Systems Lab Group"
              className="input-field px-3 py-2"
            />
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="systems-lab (optional)"
              className="input-field px-3 py-2 font-mono"
            />
            <button type="submit" disabled={submitting} className="btn-primary px-4 py-2">
              <Plus className="h-3.5 w-3.5" />
              {submitting ? 'Creating...' : 'Add Tenant'}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tenants.map((tenant) => {
          const tenantVms = vms.filter((v) => v.tenant_id === tenant.id);
          const running = tenantVms.filter((v) => v.state === 'Running').length;
          return (
            <div key={tenant.id} className="panel p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-[4px] bg-[#0b0e14] border border-slate-800 flex items-center justify-center text-teal-400">
                  <Building2 className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-white truncate">{tenant.name}</h2>
                  <p className="text-xs font-mono text-slate-500 truncate">{tenant.slug}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-800/80 text-xs">
                <div>
                  <span className="label-xs block">Total VMs</span>
                  <span className="font-mono text-base font-bold text-white tabular-nums">
                    {tenantVms.length}
                  </span>
                </div>
                <div>
                  <span className="label-xs block">Running</span>
                  <span className="font-mono text-base font-bold text-teal-300 tabular-nums">
                    {running}
                  </span>
                </div>
              </div>
              <p className="text-[10px] font-mono text-slate-600 truncate">ID: {tenant.id}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
