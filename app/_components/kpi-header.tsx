'use client';

import { ScenarioConfig, MonthlyOps, MonthlyFinancials, CountryId } from '@/lib/types';
import { COUNTRY_LABELS } from '@/lib/defaults';
import { formatEuro, formatPct, formatNumber } from '@/lib/calculations';
import { TrendingUp, TrendingDown, Users, Cpu, DollarSign, Flame, Target, BarChart3 } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

type RegionFilter = 'total' | 'andalusia' | 'resto';

interface KpiHeaderProps {
  config: ScenarioConfig;
  financials: MonthlyFinancials[];
  opsAnd: MonthlyOps[];
  opsResto: MonthlyOps[];
  machines: { andalusia: number[]; resto: number[] };
  regionFilter: RegionFilter;
  onRegionFilterChange: (filter: RegionFilter) => void;
  activeCountry: CountryId;
}

export default function KpiHeader({ config, financials, opsAnd, opsResto, machines, regionFilter, onRegionFilterChange, activeCountry }: KpiHeaderProps) {
  const countryInfo = COUNTRY_LABELS[activeCountry];
  const hasSubRegions = activeCountry === 'spain';

  const totalRevenue = (financials ?? [])?.reduce?.((s: number, f: any) => s + (f?.revenueMonthly ?? 0), 0) ?? 0;
  const totalCosts = (financials ?? [])?.reduce?.((s: number, f: any) => s + (f?.totalCosts ?? 0), 0) ?? 0;
  const totalContractValue = (financials ?? [])?.reduce?.((s: number, f: any) => s + (f?.contractValue ?? 0), 0) ?? 0;
  const netMargin = totalRevenue > 0 ? ((totalRevenue - totalCosts) / totalRevenue) * 100 : 0;

  const peakCommercials = Math.max(...(opsAnd ?? [])?.map?.((o: any, i: number) => (o?.commercialsNeeded ?? 0) + ((opsResto ?? [])?.[i]?.commercialsNeeded ?? 0)) ?? [0], 0);
  const peakTechnicians = Math.max(...(opsAnd ?? [])?.map?.((o: any) => o?.techOwn ?? 0) ?? [0], 0);
  const peakHeadcount = peakCommercials + peakTechnicians;

  const totalMachines = (machines?.andalusia ?? [])?.reduce?.((a: number, b: number) => a + (b ?? 0), 0) + (machines?.resto ?? [])?.reduce?.((a: number, b: number) => a + (b ?? 0), 0);
  const machinesPerEmployee = peakHeadcount > 0 ? Math.round(totalMachines / peakHeadcount) : 0;

  const avgBurnRate = (financials?.length ?? 0) > 0 ? totalCosts / (financials?.length ?? 1) : 0;

  const breakEvenMonth = (financials ?? [])?.findIndex?.((f: any) => (f?.margin ?? 0) > 0);
  const breakEvenLabel = breakEvenMonth >= 0 ? (['Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']?.[breakEvenMonth] ?? 'N/A') : 'No alcanzado';

  const kpis = [
    { label: 'Valor Contractual Total', value: formatEuro(totalContractValue), icon: DollarSign, color: 'text-emerald-600', bgColor: 'bg-emerald-50', tip: 'Suma de todos los contratos generados (12 meses × precio neto × máquinas)' },
    { label: 'Ingresos Mensuales Acum.', value: formatEuro(totalRevenue), icon: TrendingUp, color: 'text-blue-600', bgColor: 'bg-blue-50', tip: 'Suma de ingresos mensuales recurrentes acumulados' },
    { label: 'Gasto Total', value: formatEuro(totalCosts), icon: TrendingDown, color: 'text-red-500', bgColor: 'bg-red-50', tip: 'Total de gastos operativos abril-diciembre' },
    { label: 'Margen Neto', value: formatPct(netMargin), icon: BarChart3, color: netMargin >= 0 ? 'text-emerald-600' : 'text-red-500', bgColor: netMargin >= 0 ? 'bg-emerald-50' : 'bg-red-50', tip: 'Ingresos mensuales acumulados - gastos totales' },
    { label: 'Pico Equipo', value: `${peakHeadcount} personas`, icon: Users, color: 'text-violet-600', bgColor: 'bg-violet-50', tip: `${peakCommercials} comerciales + ${peakTechnicians} técnicos propios` },
    { label: 'Máquinas/Empleado', value: formatNumber(machinesPerEmployee), icon: Cpu, color: 'text-teal-600', bgColor: 'bg-teal-50', tip: 'Total máquinas planificadas / pico equipo' },
    { label: 'Burn Rate Medio', value: formatEuro(avgBurnRate) + '/mes', icon: Flame, color: 'text-orange-500', bgColor: 'bg-orange-50', tip: 'Gasto total / 9 meses' },
    { label: 'Break-even', value: breakEvenLabel, icon: Target, color: 'text-cyan-600', bgColor: 'bg-cyan-50', tip: 'Primer mes donde margen > 0' },
  ];

  return (
    <TooltipProvider>
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b px-4 lg:px-6 py-3 space-y-2">
        {/* Country indicator + Region Filter */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-lg">{countryInfo.flag}</span>
            <span className="text-sm font-bold">{countryInfo.name}</span>
            {hasSubRegions && (
              <div className="flex bg-muted rounded-xl p-1 gap-0.5 ml-2">
                {([
                  { key: 'total' as RegionFilter, label: '🟣 Total', activeClass: 'bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 shadow-sm' },
                  { key: 'andalusia' as RegionFilter, label: `🟢 ${countryInfo.regionLabels.primary}`, activeClass: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 shadow-sm' },
                  { key: 'resto' as RegionFilter, label: `🔵 ${countryInfo.regionLabels.secondary}`, activeClass: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 shadow-sm' },
                ]).map(opt => (
                  <button
                    key={opt.key}
                    onClick={() => onRegionFilterChange(opt.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      regionFilter === opt.key ? opt.activeClass : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <p className="text-[10px] text-muted-foreground hidden sm:block">
            {hasSubRegions
              ? (regionFilter === 'total' ? 'Toda España' : regionFilter === 'andalusia' ? 'Solo Andalucía' : 'Solo Resto España')
              : countryInfo.name
            }
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
          {kpis?.map?.((kpi: any, i: number) => {
            const Icon = kpi?.icon;
            return (
              <Tooltip key={i}>
                <TooltipTrigger asChild>
                  <div className="bg-card rounded-xl p-3 shadow-sm border hover:shadow-md transition-shadow cursor-help">
                    <div className="flex items-center gap-2 mb-1">
                      <div className={`w-7 h-7 rounded-lg ${kpi?.bgColor ?? 'bg-muted'} flex items-center justify-center`}>
                        {Icon && <Icon className={`w-4 h-4 ${kpi?.color ?? ''}`} />}
                      </div>
                    </div>
                    <p className="font-mono font-bold text-sm leading-tight truncate">{kpi?.value ?? '-'}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5 truncate">{kpi?.label ?? ''}</p>
                  </div>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="max-w-xs">
                  <p className="text-xs">{kpi?.tip ?? ''}</p>
                </TooltipContent>
              </Tooltip>
            );
          }) ?? []}
        </div>
      </div>
    </TooltipProvider>
  );
}
