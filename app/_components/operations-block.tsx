'use client';

import { useState } from 'react';
import { ScenarioConfig, MonthlyOps, CountryId } from '@/lib/types';
import { COUNTRY_LABELS } from '@/lib/defaults';
import BlockTabs from './block-tabs';
import OpsView from './ops-view';
import TechEvaluationView from './tech-evaluation-view';
import OrgChartView from './org-chart-view';

interface Props {
  config: ScenarioConfig;
  updateConfig: (updates: Partial<ScenarioConfig>) => void;
  opsAnd: MonthlyOps[];
  opsResto: MonthlyOps[];
  machines: { andalusia: number[]; resto: number[] };
  regionFilter: 'total' | 'andalusia' | 'resto';
  activeCountry: CountryId;
}

const TABS = [
  { id: 'indicators', label: 'Indicadores', icon: '📈' },
  { id: 'team', label: 'Equipo', icon: '🔧' },
  { id: 'orgchart', label: 'Organigrama', icon: '👥' },
];

export default function OperationsBlock({ config, updateConfig, opsAnd, opsResto, machines, regionFilter, activeCountry }: Props) {
  const [subTab, setSubTab] = useState('indicators');
  const cl = COUNTRY_LABELS[activeCountry];
  const isSpain = activeCountry === 'spain';

  return (
    <div className="space-y-4">
      <BlockTabs
        tabs={TABS}
        activeTab={subTab}
        onTabChange={setSubTab}
        title={`Operaciones ${cl.flag} ${cl.name}`}
        titleIcon="📈"
        subtitle={isSpain ? 'Indicadores operativos, equipo y estructura' : `Operaciones de ${cl.name}`}
      />
      {subTab === 'indicators' && (
        <div className="space-y-6">
          {isSpain ? (
            <>
              {(regionFilter === 'total' || regionFilter === 'andalusia') && (
                <OpsView region="andalusia" config={config} ops={opsAnd} machines={machines?.andalusia ?? []} activeCountry={activeCountry} />
              )}
              {(regionFilter === 'total' || regionFilter === 'resto') && (
                <OpsView region="resto" config={config} ops={opsResto} machines={machines?.resto ?? []} activeCountry={activeCountry} />
              )}
            </>
          ) : (
            <OpsView region="andalusia" config={config} ops={opsAnd} machines={machines?.andalusia ?? []} activeCountry={activeCountry} />
          )}
        </div>
      )}
      {subTab === 'team' && (
        <TechEvaluationView config={config} opsAnd={opsAnd} opsResto={opsResto} machines={machines} regionFilter={isSpain ? regionFilter : 'total'} activeCountry={activeCountry} />
      )}
      {subTab === 'orgchart' && (
        <OrgChartView config={config} updateConfig={updateConfig} opsAnd={opsAnd} opsResto={opsResto} machines={machines} activeCountry={activeCountry} />
      )}
    </div>
  );
}
