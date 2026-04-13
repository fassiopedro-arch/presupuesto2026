'use client';

import { useState } from 'react';
import { ScenarioConfig, MonthlyOps, MonthlyFinancials, CountryId } from '@/lib/types';
import BlockTabs from './block-tabs';
import ChartsView from './charts-view';
import ExecutiveSummary from './executive-summary';
import ConsolidatedDashboard from './consolidated-dashboard';

interface Props {
  config: ScenarioConfig;
  financials: MonthlyFinancials[];
  opsAnd: MonthlyOps[];
  opsResto: MonthlyOps[];
  machines: { andalusia: number[]; resto: number[] };
  regionFilter: 'total' | 'andalusia' | 'resto';
  activeCountry: CountryId;
  allCountryData: Record<CountryId, { config: ScenarioConfig; machines: { andalusia: number[]; resto: number[] }; financials: MonthlyFinancials[] }>;
}

const TABS = [
  { id: 'charts', label: 'Gráficos', icon: '📊' },
  { id: 'executive', label: 'Ejecutivo', icon: '📋' },
  { id: 'consolidated', label: 'CEO Global', icon: '🌍' },
];

export default function DashboardBlock({ config, financials, opsAnd, opsResto, machines, regionFilter, activeCountry, allCountryData }: Props) {
  const [subTab, setSubTab] = useState('charts');

  return (
    <div className="space-y-4">
      <BlockTabs
        tabs={TABS}
        activeTab={subTab}
        onTabChange={setSubTab}
        title="Dashboard"
        titleIcon="📊"
        subtitle="Visión general del presupuesto"
      />
      {subTab === 'charts' && (
        <ChartsView config={config} financials={financials} opsAnd={opsAnd} opsResto={opsResto} machines={machines} />
      )}
      {subTab === 'executive' && (
        <ExecutiveSummary config={config} financials={financials} opsAnd={opsAnd} opsResto={opsResto} machines={machines} activeCountry={activeCountry} />
      )}
      {subTab === 'consolidated' && (
        <ConsolidatedDashboard allCountryData={allCountryData} />
      )}
    </div>
  );
}
