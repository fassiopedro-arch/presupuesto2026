'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { ScenarioConfig, Scenario, MONTHS, CountryId, ChangeLogEntry } from '@/lib/types';
import { DEFAULT_CONFIG, DEFAULT_CONFIGS } from '@/lib/defaults';
import { getMonthlyMachines, computeOps, computeFinancials } from '@/lib/calculations';
import { loadScenarios, saveScenarios, getActiveScenarioId, setActiveScenarioId, createScenario, loadCountryConfig, saveCountryConfig, getActiveCountry, setActiveCountry as persistActiveCountry } from '@/lib/scenarios';
import Sidebar from './sidebar';
import KpiHeader from './kpi-header';
import InputPanel from './input-panel';
import DashboardBlock from './dashboard-block';
import TerritoryBlock from './territory-block';
import OperationsBlock from './operations-block';
import FinancialBlock from './financial-block';
import ScenarioManager from './scenario-manager';
import { Menu } from 'lucide-react';

type RegionFilter = 'total' | 'andalusia' | 'resto';

export default function DashboardClient() {
  const [activeCountry, setActiveCountryState] = useState<CountryId>('spain');
  const [configs, setConfigs] = useState<Record<CountryId, ScenarioConfig>>({
    spain: DEFAULT_CONFIG,
    uruguay: DEFAULT_CONFIGS.uruguay,
    mexico: DEFAULT_CONFIGS.mexico,
  });
  const [activeTab, setActiveTab] = useState('dashboard');
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('total');
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [activeScenarioId, setActiveId] = useState('default');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const config = configs[activeCountry];

  useEffect(() => {
    setMounted(true);
    const savedCountry = getActiveCountry();
    setActiveCountryState(savedCountry);

    // Load configs per country
    const loadedConfigs: Record<CountryId, ScenarioConfig> = {
      spain: DEFAULT_CONFIG,
      uruguay: DEFAULT_CONFIGS.uruguay,
      mexico: DEFAULT_CONFIGS.mexico,
    };
    (['spain', 'uruguay', 'mexico'] as CountryId[]).forEach(cid => {
      const saved = loadCountryConfig(cid);
      if (saved) loadedConfigs[cid] = saved;
    });
    setConfigs(loadedConfigs);

    // Load scenarios for initial country
    const loaded = loadScenarios(savedCountry);
    setScenarios(loaded);
    const activeId = getActiveScenarioId();
    setActiveId(activeId);
    const found = loaded?.find?.((s: Scenario) => s?.id === activeId);
    if (found?.config) {
      loadedConfigs[savedCountry] = { ...(DEFAULT_CONFIGS[savedCountry] ?? DEFAULT_CONFIG), ...(found.config ?? {}) };
      setConfigs({ ...loadedConfigs });
    }
  }, []);

  const handleCountryChange = useCallback((country: CountryId) => {
    // Save current country config
    saveCountryConfig(activeCountry, configs[activeCountry]);
    setActiveCountryState(country);
    persistActiveCountry(country);
    // Reset region filter for non-Spain countries
    if (country !== 'spain') setRegionFilter('total');
    // Load scenarios for new country
    const loaded = loadScenarios(country);
    setScenarios(loaded);
  }, [activeCountry, configs]);

  const updateConfig = useCallback((updates: Partial<ScenarioConfig>) => {
    setConfigs(prev => {
      const current = prev[activeCountry] ?? DEFAULT_CONFIG;
      const next = { ...current, ...updates } as ScenarioConfig;
      saveCountryConfig(activeCountry, next);
      // Also update scenario if active
      setScenarios(prevScenarios => {
        const updated = (prevScenarios ?? [])?.map?.((s: Scenario) =>
          s?.id === activeScenarioId ? { ...(s ?? {}), config: next } : s
        ) ?? [];
        saveScenarios(updated);
        return updated;
      });
      return { ...prev, [activeCountry]: next };
    });
  }, [activeCountry, activeScenarioId]);

  // Changelog helper
  const addChangeLog = useCallback((action: string, details: string) => {
    const entry: ChangeLogEntry = {
      id: `cl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      country: activeCountry,
      action,
      details,
    };
    updateConfig({ changelog: [...(config?.changelog ?? []), entry] });
  }, [activeCountry, config, updateConfig]);

  const machines = useMemo(() => getMonthlyMachines(config), [config]);
  const opsAnd = useMemo(() => computeOps(config, machines?.andalusia ?? [], 'andalusia'), [config, machines]);
  const opsResto = useMemo(() => computeOps(config, machines?.resto ?? [], 'resto'), [config, machines]);
  const financials = useMemo(() => computeFinancials(config, opsAnd, opsResto, machines?.andalusia ?? [], machines?.resto ?? []), [config, opsAnd, opsResto, machines]);

  // All-country computed data for consolidated dashboard
  const allCountryData = useMemo(() => {
    const result: Record<CountryId, { config: ScenarioConfig; machines: { andalusia: number[]; resto: number[] }; financials: import('@/lib/types').MonthlyFinancials[] }> = {} as any;
    (['spain', 'uruguay', 'mexico'] as CountryId[]).forEach(cid => {
      const c = configs[cid];
      const m = getMonthlyMachines(c);
      const oA = computeOps(c, m.andalusia, 'andalusia');
      const oR = computeOps(c, m.resto, 'resto');
      const f = computeFinancials(c, oA, oR, m.andalusia, m.resto);
      result[cid] = { config: c, machines: m, financials: f };
    });
    return result;
  }, [configs]);

  const handleSaveScenario = useCallback((name: string) => {
    const newScenario = createScenario(name, config, activeCountry);
    setScenarios((prev: Scenario[]) => {
      const updated = [...(prev ?? []), newScenario];
      saveScenarios(updated);
      return updated;
    });
    setActiveId(newScenario?.id ?? 'default');
    setActiveScenarioId(newScenario?.id ?? 'default');
    addChangeLog('Escenario guardado', `"${name}"`);
  }, [config, activeCountry, addChangeLog]);

  const handleLoadScenario = useCallback((id: string) => {
    const found = scenarios?.find?.((s: Scenario) => s?.id === id);
    if (found?.config) {
      const loaded = { ...(DEFAULT_CONFIGS[activeCountry] ?? DEFAULT_CONFIG), ...(found.config ?? {}) };
      setConfigs(prev => ({ ...prev, [activeCountry]: loaded }));
      saveCountryConfig(activeCountry, loaded);
      setActiveId(id);
      setActiveScenarioId(id);
    }
  }, [scenarios, activeCountry]);

  const handleDeleteScenario = useCallback((id: string) => {
    setScenarios((prev: Scenario[]) => {
      const updated = (prev ?? [])?.filter?.((s: Scenario) => s?.id !== id) ?? [];
      saveScenarios(updated);
      return updated;
    });
  }, []);

  const handleResetDefaults = useCallback(() => {
    const def = DEFAULT_CONFIGS[activeCountry] ?? DEFAULT_CONFIG;
    setConfigs(prev => ({ ...prev, [activeCountry]: def }));
    saveCountryConfig(activeCountry, def);
    addChangeLog('Reset', 'Config restaurada a valores por defecto');
  }, [activeCountry, addChangeLog]);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground text-lg">Cargando dashboard...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex">
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <div className={`fixed lg:sticky top-0 left-0 h-screen z-50 lg:z-auto transition-transform duration-300 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`}>
        <Sidebar
          activeTab={activeTab}
          onTabChange={(tab: string) => { setActiveTab(tab); setSidebarOpen(false); }}
          activeCountry={activeCountry}
          onCountryChange={handleCountryChange}
        />
      </div>

      <div className="flex-1 min-w-0 flex flex-col">
        <div className="lg:hidden sticky top-0 z-30 bg-background/80 backdrop-blur-xl border-b px-4 py-3 flex items-center gap-3">
          <button onClick={() => setSidebarOpen(true)} className="p-2 rounded-xl hover:bg-muted transition-colors">
            <Menu className="w-5 h-5" />
          </button>
          <h1 className="font-display font-semibold text-[17px] tracking-tight">Chill It – Presupuesto 2026</h1>
        </div>

        <KpiHeader
          config={config}
          financials={financials}
          opsAnd={opsAnd}
          opsResto={opsResto}
          machines={machines}
          regionFilter={regionFilter}
          onRegionFilterChange={setRegionFilter}
          activeCountry={activeCountry}
        />

        <main className="flex-1 p-4 lg:p-6 overflow-auto">
          {activeTab === 'dashboard' && (
            <DashboardBlock config={config} financials={financials} opsAnd={opsAnd} opsResto={opsResto} machines={machines} regionFilter={regionFilter} activeCountry={activeCountry} allCountryData={allCountryData} />
          )}
          {activeTab === 'config' && (
            <InputPanel config={config} updateConfig={updateConfig} activeCountry={activeCountry} />
          )}
          {activeTab === 'territory' && (
            <TerritoryBlock config={config} updateConfig={updateConfig} financials={financials} opsAnd={opsAnd} opsResto={opsResto} machines={machines} regionFilter={regionFilter} activeCountry={activeCountry} addChangeLog={addChangeLog} />
          )}
          {activeTab === 'operations' && (
            <OperationsBlock config={config} updateConfig={updateConfig} opsAnd={opsAnd} opsResto={opsResto} machines={machines} regionFilter={regionFilter} activeCountry={activeCountry} />
          )}
          {activeTab === 'financial' && (
            <FinancialBlock config={config} financials={financials} opsAnd={opsAnd} opsResto={opsResto} regionFilter={regionFilter} activeCountry={activeCountry} />
          )}
          {activeTab === 'scenarios' && (
            <ScenarioManager
              scenarios={scenarios}
              activeScenarioId={activeScenarioId}
              config={config}
              onSave={handleSaveScenario}
              onLoad={handleLoadScenario}
              onDelete={handleDeleteScenario}
              onReset={handleResetDefaults}
              onApplyConfig={(newConfig: ScenarioConfig) => {
                const merged = { ...(DEFAULT_CONFIGS[activeCountry] ?? DEFAULT_CONFIG), ...(newConfig ?? {}) };
                setConfigs(prev => ({ ...prev, [activeCountry]: merged }));
                saveCountryConfig(activeCountry, merged);
                setScenarios((prev: Scenario[]) => {
                  const updated = (prev ?? [])?.map?.((s: Scenario) =>
                    s?.id === activeScenarioId ? { ...(s ?? {}), config: merged } : s
                  ) ?? [];
                  saveScenarios(updated);
                  return updated;
                });
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
