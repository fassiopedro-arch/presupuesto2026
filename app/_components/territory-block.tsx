'use client';

import { useState } from 'react';
import { ScenarioConfig, MonthlyOps, MonthlyFinancials, CountryId } from '@/lib/types';
import BlockTabs from './block-tabs';
import ExpansionMap from './expansion-map';
import ExpansionPlanView from './expansion-plan-view';
import CityPLView from './city-pl-view';
import CityComparisonView from './city-comparison-view';
import TimelineGantt from './timeline-gantt';
import ChangelogView from './changelog-view';

interface Props {
  config: ScenarioConfig;
  updateConfig: (updates: Partial<ScenarioConfig>) => void;
  financials: MonthlyFinancials[];
  opsAnd: MonthlyOps[];
  opsResto: MonthlyOps[];
  machines: { andalusia: number[]; resto: number[] };
  regionFilter: 'total' | 'andalusia' | 'resto';
  activeCountry: CountryId;
  addChangeLog: (action: string, details: string) => void;
}

const TABS = [
  { id: 'map', label: 'Mapa', icon: '🗺️' },
  { id: 'gantt', label: 'Timeline', icon: '📅' },
  { id: 'timeline', label: 'Cronograma', icon: '📊' },
  { id: 'pl', label: 'P&L', icon: '💰' },
  { id: 'model', label: 'Modelo', icon: '⚖️' },
  { id: 'changelog', label: 'Historial', icon: '📝' },
];

export default function TerritoryBlock({ config, updateConfig, financials, opsAnd, opsResto, machines, regionFilter, activeCountry, addChangeLog }: Props) {
  const [subTab, setSubTab] = useState('map');

  return (
    <div className="space-y-4">
      <BlockTabs
        tabs={TABS}
        activeTab={subTab}
        onTabChange={setSubTab}
        title="Territorio"
        titleIcon="🗺️"
        subtitle="Plan geográfico y análisis por ciudad"
      />
      {subTab === 'map' && (
        <ExpansionMap config={config} updateConfig={updateConfig} regionFilter={regionFilter} activeCountry={activeCountry} addChangeLog={addChangeLog} />
      )}
      {subTab === 'gantt' && (
        <TimelineGantt config={config} regionFilter={regionFilter} activeCountry={activeCountry} />
      )}
      {subTab === 'timeline' && (
        <ExpansionPlanView config={config} opsAnd={opsAnd} opsResto={opsResto} financials={financials} machines={machines} regionFilter={regionFilter} />
      )}
      {subTab === 'pl' && (
        <CityPLView config={config} financials={financials} regionFilter={regionFilter} />
      )}
      {subTab === 'model' && (
        <CityComparisonView config={config} regionFilter={regionFilter} />
      )}
      {subTab === 'changelog' && (
        <ChangelogView config={config} activeCountry={activeCountry} />
      )}
    </div>
  );
}
