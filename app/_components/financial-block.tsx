'use client';

import { useState } from 'react';
import { ScenarioConfig, MonthlyOps, MonthlyFinancials, CountryId } from '@/lib/types';
import { COUNTRY_LABELS } from '@/lib/defaults';
import BlockTabs from './block-tabs';
import FinancialSummary from './financial-summary';
import SensitivityView from './sensitivity-view';

interface Props {
  config: ScenarioConfig;
  financials: MonthlyFinancials[];
  opsAnd: MonthlyOps[];
  opsResto: MonthlyOps[];
  regionFilter: 'total' | 'andalusia' | 'resto';
  activeCountry: CountryId;
}

const TABS = [
  { id: 'budget', label: 'Presupuesto', icon: '💰' },
  { id: 'sensitivity', label: 'Sensibilidad', icon: '🎚️' },
];

export default function FinancialBlock({ config, financials, opsAnd, opsResto, regionFilter, activeCountry }: Props) {
  const [subTab, setSubTab] = useState('budget');
  const cl = COUNTRY_LABELS[activeCountry];
  const isSpain = activeCountry === 'spain';

  return (
    <div className="space-y-4">
      <BlockTabs
        tabs={TABS}
        activeTab={subTab}
        onTabChange={setSubTab}
        title={`Financiero ${cl.flag} ${cl.name}`}
        titleIcon="💰"
        subtitle={isSpain ? 'Presupuesto detallado y análisis de sensibilidad' : `Presupuesto ${cl.name}`}
      />
      {subTab === 'budget' && (
        <FinancialSummary config={config} financials={financials} opsAnd={opsAnd} opsResto={opsResto} regionFilter={isSpain ? regionFilter : 'total'} activeCountry={activeCountry} />
      )}
      {subTab === 'sensitivity' && (
        <SensitivityView config={config} financials={financials} />
      )}
    </div>
  );
}
