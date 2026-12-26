import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Boxes,
  Building2,
  IndianRupee,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  RefreshCw,
  ScrollText,
  Server,
  Sliders,
  X,
} from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { AllocationPolicy, SYSTEM_PARAMETERS } from '@lib/config/systemParameters';
import { supabase } from '@/lib/supabaseClient';
import { nimbusApi } from '@/lib/api';
import type {
  HostUtilizationDto,
  TenantBillDto,
  TenantInfo,
  UserProfile,
  UtilizationSnapshotDto,
  VirtualMachineDto,
  VmEventDto,
} from '@/types/nimbus';
import { AmbientGrid } from '@/components/AmbientGrid';
import { BrandMark } from '@/components/BrandMark';
import { LoginView } from '@/components/LoginView';
import { OverviewView } from '@/components/OverviewView';
import { VmsView } from '@/components/VmsView';
import { HostsView } from '@/components/HostsView';
import { TenantsView } from '@/components/TenantsView';
import { BillingView } from '@/components/BillingView';
import { EventsView } from '@/components/EventsView';
import { SettingsView } from '@/components/SettingsView';

type NavTab = 'overview' | 'vms' | 'hosts' | 'tenants' | 'billing' | 'events' | 'settings';

interface NavGroup {
  heading: string;
  items: { id: NavTab; label: string; icon: typeof LayoutDashboard }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    heading: 'Infrastructure',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'vms', label: 'Compute VMs', icon: Boxes },
      { id: 'hosts', label: 'Physical Hosts', icon: Server },
      { id: 'tenants', label: 'Tenants', icon: Building2 },
    ],
  },
  {
    heading: 'FinOps & Audit',
    items: [
      { id: 'billing', label: 'Billing', icon: IndianRupee },
      { id: 'events', label: 'Event Log', icon: ScrollText },
    ],
  },
  {
    heading: 'System',
    items: [{ id: 'settings', label: 'Settings', icon: Sliders }],
  },
];

const ALL_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [hosts, setHosts] = useState<HostUtilizationDto[]>([]);
  const [snapshots, setSnapshots] = useState<UtilizationSnapshotDto[]>([]);
  const [allocationPolicy, setAllocationPolicy] = useState<AllocationPolicy>(
    SYSTEM_PARAMETERS.DEFAULT_ALLOCATION_POLICY
  );
  const [vms, setVms] = useState<VirtualMachineDto[]>([]);
  const [tenants, setTenants] = useState<TenantInfo[]>([]);
  const [events, setEvents] = useState<VmEventDto[]>([]);
  const [bills, setBills] = useState<TenantBillDto[]>([]);

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthReady(true);
    });
    return () => subscription.unsubscribe();
  }, []);

  const loadConsoleData = useCallback(async () => {
    if (!session) return;
    setLoadingData(true);
    setDataError(null);
    try {
      const [meRes, hostsRes, snapshotsRes, vmsRes, tenantsRes, eventsRes] = await Promise.all([
        nimbusApi.getMe(),
        nimbusApi.getHosts(),
        nimbusApi.getHostSnapshots(128).catch(() => ({ snapshots: [] as UtilizationSnapshotDto[] })),
        nimbusApi.getVms(),
        nimbusApi.getTenants(),
        nimbusApi.getEvents(120),
      ]);

      const targetTenantIds =
        meRes.profile.role === 'admin'
          ? tenantsRes.tenants.map((t) => t.id)
          : meRes.profile.tenant_id
            ? [meRes.profile.tenant_id]
            : [];

      const billResults = await Promise.all(
        targetTenantIds.map((id) => nimbusApi.getTenantBill(id))
      );

      setProfile(meRes.profile);
      setHosts(hostsRes.hosts);
      setSnapshots(snapshotsRes.snapshots);
      setAllocationPolicy(hostsRes.allocationPolicy);
      setVms(vmsRes.vms);
      setTenants(tenantsRes.tenants);
      setEvents(eventsRes.events);
      setBills(billResults);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load console data.';
      if (/expired|invalid.*token|not authenticated/i.test(msg)) {
        await supabase?.auth.signOut();
        return;
      }
      setDataError(msg);
    } finally {
      setLoadingData(false);
    }
  }, [session]);

  useEffect(() => {
    if (session) {
      loadConsoleData();
    } else {
      setProfile(null);
      setHosts([]);
      setSnapshots([]);
      setVms([]);
      setTenants([]);
      setEvents([]);
      setBills([]);
    }
  }, [session, loadConsoleData]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#090b0f] flex items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-teal-400" />
      </div>
    );
  }

  if (!session) {
    return <LoginView />;
  }

  const totalBillingInr = bills.reduce((sum, b) => sum + b.totalCharge, 0);
  const onlineHosts = hosts.filter((h) => h.status === 'Online').length;
  const runningCount = vms.filter((v) => v.state === 'Running').length;
  const activeMeta = ALL_ITEMS.find((i) => i.id === activeTab) ?? ALL_ITEMS[0];

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col">
      <div className="h-14 px-4 flex items-center justify-between border-b border-slate-800/80">
        <BrandMark />
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded text-slate-400 hover:text-white"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.heading} className="space-y-1">
            <p className="label-xs px-2.5 pb-1 text-slate-500">{group.heading}</p>
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`sidebar-link ${isActive ? 'active' : ''}`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 ${isActive ? 'text-teal-400' : 'text-slate-500'}`}
                    />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'vms' && runningCount > 0 && (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-[2px] bg-teal-400/10 text-teal-300 border border-teal-400/20">
                      {runningCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-800/80 space-y-2.5">
        <div className="rounded-[4px] border border-slate-800 bg-[#0b0e14] p-3 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-slate-500 flex items-center gap-1.5">
              <Activity className="h-3 w-3 text-teal-400" />
              Cluster
            </span>
            <span className="text-teal-300 tabular-nums">
              {onlineHosts}/{hosts.length || SYSTEM_PARAMETERS.PHYSICAL_HOST_COUNT} up
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-slate-500">Scheduler</span>
            <span className="text-slate-200">{allocationPolicy}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => supabase?.auth.signOut()}
          className="btn-ghost w-full py-2 text-[11px] uppercase tracking-[0.1em]"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#090b0f] text-slate-100 relative flex">
      <AmbientGrid />

      {/* Fixed Desktop Sidebar Rail */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-[236px] z-30 bg-[#0c0f15]/95 border-r border-slate-800/80 backdrop-blur-md">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-[248px] h-full bg-[#0c0f15] border-r border-slate-800 z-10">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-[236px] min-w-0 relative z-10 flex flex-col">
        <header className="sticky top-0 z-20 h-14 px-4 sm:px-6 flex items-center justify-between gap-4 border-b border-slate-800/80 bg-[#090b0f]/90 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded-[4px] border border-slate-800 bg-[#0c0f15] text-slate-300"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 font-mono text-xs truncate">
              <span className="text-slate-500 hidden sm:inline">nimbus</span>
              <span className="text-slate-700 hidden sm:inline">/</span>
              <span className="text-slate-100 font-semibold tracking-wide">{activeMeta.label}</span>
              <span className="ml-1 hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] border border-teal-400/25 bg-teal-400/10 text-[10px] text-teal-300 uppercase tracking-wider">
                {allocationPolicy}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {profile && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[3px] border border-slate-800 bg-[#10141c] font-mono text-[10px] uppercase tracking-wider text-slate-300">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
                {profile.role}
              </span>
            )}
            <button
              type="button"
              onClick={loadConsoleData}
              disabled={loadingData}
              className="btn-ghost px-2.5 py-1.5"
              title="Sync cluster telemetry"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin text-teal-400' : ''}`}
              />
              <span className="hidden sm:inline">Sync</span>
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {dataError && (
            <div className="rounded-[4px] border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              {dataError}
            </div>
          )}

          {!profile && loadingData ? (
            <div className="panel p-14 flex items-center justify-center gap-3 text-sm text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin text-teal-400" />
              Synchronizing cluster state...
            </div>
          ) : profile ? (
            <>
              {activeTab === 'overview' && (
                <OverviewView
                  hosts={hosts}
                  vms={vms}
                  events={events}
                  totalBillingInr={totalBillingInr}
                  bills={bills}
                  allocationPolicy={allocationPolicy}
                  onNavigate={(tab) => setActiveTab(tab)}
                />
              )}
              {activeTab === 'vms' && (
                <VmsView
                  profile={profile}
                  vms={vms}
                  hosts={hosts}
                  tenants={tenants}
                  allocationPolicy={allocationPolicy}
                  onRefresh={loadConsoleData}
                />
              )}
              {activeTab === 'hosts' && (
                <HostsView
                  profile={profile}
                  hosts={hosts}
                  snapshots={snapshots}
                  allocationPolicy={allocationPolicy}
                  onRefresh={loadConsoleData}
                />
              )}
              {activeTab === 'tenants' && (
                <TenantsView
                  profile={profile}
                  tenants={tenants}
                  vms={vms}
                  onRefresh={loadConsoleData}
                />
              )}
              {activeTab === 'billing' && <BillingView bills={bills} />}
              {activeTab === 'events' && <EventsView events={events} />}
              {activeTab === 'settings' && (
                <SettingsView
                  profile={profile}
                  allocationPolicy={allocationPolicy}
                  onRefresh={loadConsoleData}
                />
              )}
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
}
