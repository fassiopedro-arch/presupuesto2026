'use client';

import { useMemo } from 'react';
import { ScenarioConfig, MonthlyFinancials, CountryId, MONTHS } from '@/lib/types';
import { COUNTRY_LABELS } from '@/lib/defaults';
import { formatEuro, formatPct, formatNumber, getMonthlyMachines, computeOps, computeFinancials } from '@/lib/calculations';
import { Card, CardContent } from '@/components/ui/card';
import { TrendingUp, TrendingDown, Globe, Target, Users, Cpu } from 'lucide-react';

interface Props {
  allCountryData: Record<CountryId, {
    config: ScenarioConfig;
    machines: { andalusia: number[]; resto: number[] };
    financials: MonthlyFinancials[];
  }>;
}

export default function ConsolidatedDashboard({ allCountryData }: Props) {
  const countries: CountryId[] = ['spain', 'uruguay', 'mexico'];

  const countryMetrics = useMemo(() => {
    return countries.map(cid => {
      const data = allCountryData[cid];
      if (!data) return null;
      const { config: c, machines: m, financials: f } = data;
      const totalRevenue = f.reduce((s, fi) => s + (fi?.revenueMonthly ?? 0), 0);
      const totalCosts = f.reduce((s, fi) => s + (fi?.totalCosts ?? 0), 0);
      const totalMargin = totalRevenue - totalCosts;
      const marginPct = totalRevenue > 0 ? (totalMargin / totalRevenue) * 100 : 0;
      const totalMachines = (m.andalusia ?? []).reduce((a, b) => a + b, 0) + (m.resto ?? []).reduce((a, b) => a + b, 0);
      const activeCities = (c.cities ?? []).filter(city => (city.openMonth ?? -1) >= 0).length;
      const totalTechs = (c.technicians ?? []).filter(t => t.active !== false && (t.startMonth ?? -1) >= 0).length;
      const breakEvenMonth = f.findIndex(fi => (fi?.margin ?? 0) > 0);
      const contractValue = f.reduce((s, fi) => s + (fi?.contractValue ?? 0), 0);

      return {
        id: cid,
        ...COUNTRY_LABELS[cid],
        totalRevenue,
        totalCosts,
        totalMargin,
        marginPct,
        totalMachines,
        activeCities,
        totalTechs,
        breakEvenMonth,
        contractValue,
        monthlyRevenue: f.map(fi => fi?.revenueMonthly ?? 0),
        monthlyCosts: f.map(fi => fi?.totalCosts ?? 0),
      };
    }).filter(Boolean) as any[];
  }, [allCountryData]);

  const globalTotals = useMemo(() => {
    const totalRevenue = countryMetrics.reduce((s, c) => s + c.totalRevenue, 0);
    const totalCosts = countryMetrics.reduce((s, c) => s + c.totalCosts, 0);
    const totalMachines = countryMetrics.reduce((s, c) => s + c.totalMachines, 0);
    const totalCities = countryMetrics.reduce((s, c) => s + c.activeCities, 0);
    const totalContract = countryMetrics.reduce((s, c) => s + c.contractValue, 0);
    return { totalRevenue, totalCosts, totalMargin: totalRevenue - totalCosts, totalMachines, totalCities, totalContract };
  }, [countryMetrics]);

  return (
    <div className="space-y-6">
      <h2 className="font-display text-2xl font-bold tracking-tight flex items-center gap-2">
        <Globe className="w-6 h-6" /> Dashboard CEO – Visión Global
      </h2>

      {/* Global KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Ingresos Globales', value: formatEuro(globalTotals.totalRevenue), icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Gastos Globales', value: formatEuro(globalTotals.totalCosts), icon: TrendingDown, color: 'text-red-500', bg: 'bg-red-50' },
          { label: 'Margen Global', value: formatEuro(globalTotals.totalMargin), icon: Target, color: globalTotals.totalMargin >= 0 ? 'text-emerald-600' : 'text-red-500', bg: globalTotals.totalMargin >= 0 ? 'bg-emerald-50' : 'bg-red-50' },
          { label: 'Valor Contractual', value: formatEuro(globalTotals.totalContract), icon: TrendingUp, color: 'text-violet-600', bg: 'bg-violet-50' },
          { label: 'Máquinas Totales', value: formatNumber(globalTotals.totalMachines), icon: Cpu, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Ciudades Activas', value: formatNumber(globalTotals.totalCities), icon: Globe, color: 'text-teal-600', bg: 'bg-teal-50' },
        ].map((kpi, i) => {
          const Icon = kpi.icon;
          return (
            <Card key={i}>
              <CardContent className="p-3">
                <div className={`w-8 h-8 rounded-lg ${kpi.bg} flex items-center justify-center mb-2`}>
                  <Icon className={`w-4 h-4 ${kpi.color}`} />
                </div>
                <p className="font-mono font-bold text-sm">{kpi.value}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">{kpi.label}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Country comparison table */}
      <Card>
        <CardContent className="p-4">
          <h3 className="font-semibold text-sm mb-3">Comparativa por País</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-2">País</th>
                  <th className="text-right py-2 px-2">Máquinas</th>
                  <th className="text-right py-2 px-2">Ciudades</th>
                  <th className="text-right py-2 px-2">Técnicos</th>
                  <th className="text-right py-2 px-2">Ingresos</th>
                  <th className="text-right py-2 px-2">Gastos</th>
                  <th className="text-right py-2 px-2">Margen</th>
                  <th className="text-right py-2 px-2">Break-even</th>
                </tr>
              </thead>
              <tbody>
                {countryMetrics.map((cm: any) => (
                  <tr key={cm.id} className="border-b hover:bg-muted/30 transition-colors">
                    <td className="py-2 px-2 font-semibold">
                      <span className="mr-1">{cm.flag}</span>{cm.name}
                    </td>
                    <td className="py-2 px-2 text-right font-mono">{formatNumber(cm.totalMachines)}</td>
                    <td className="py-2 px-2 text-right font-mono">{cm.activeCities}</td>
                    <td className="py-2 px-2 text-right font-mono">{cm.totalTechs}</td>
                    <td className="py-2 px-2 text-right font-mono text-emerald-600">{formatEuro(cm.totalRevenue)}</td>
                    <td className="py-2 px-2 text-right font-mono text-red-500">{formatEuro(cm.totalCosts)}</td>
                    <td className={`py-2 px-2 text-right font-mono font-bold ${cm.totalMargin >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                      {formatEuro(cm.totalMargin)} ({formatPct(cm.marginPct)})
                    </td>
                    <td className="py-2 px-2 text-right font-mono">
                      {cm.breakEvenMonth >= 0 ? ['Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'][cm.breakEvenMonth] : 'N/A'}
                    </td>
                  </tr>
                ))}
                {/* Total row */}
                <tr className="font-bold bg-muted/50">
                  <td className="py-2 px-2">🌍 Total</td>
                  <td className="py-2 px-2 text-right font-mono">{formatNumber(globalTotals.totalMachines)}</td>
                  <td className="py-2 px-2 text-right font-mono">{globalTotals.totalCities}</td>
                  <td className="py-2 px-2 text-right font-mono">{countryMetrics.reduce((s: number, c: any) => s + c.totalTechs, 0)}</td>
                  <td className="py-2 px-2 text-right font-mono text-emerald-600">{formatEuro(globalTotals.totalRevenue)}</td>
                  <td className="py-2 px-2 text-right font-mono text-red-500">{formatEuro(globalTotals.totalCosts)}</td>
                  <td className={`py-2 px-2 text-right font-mono ${globalTotals.totalMargin >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                    {formatEuro(globalTotals.totalMargin)}
                  </td>
                  <td className="py-2 px-2 text-right">-</td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Monthly evolution comparison */}
      <Card>
        <CardContent className="p-4">
          <h3 className="font-semibold text-sm mb-3">Evolución Mensual de Ingresos por País</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-[10px] font-mono">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-1 px-1">País</th>
                  {MONTHS.map(m => <th key={m} className="text-right py-1 px-1">{m.slice(0, 3)}</th>)}
                  <th className="text-right py-1 px-1 font-bold">Total</th>
                </tr>
              </thead>
              <tbody>
                {countryMetrics.map((cm: any) => (
                  <tr key={cm.id} className="border-b hover:bg-muted/30">
                    <td className="py-1 px-1 font-semibold text-xs">{cm.flag} {cm.name}</td>
                    {(cm.monthlyRevenue ?? []).map((r: number, i: number) => (
                      <td key={i} className="py-1 px-1 text-right">{formatEuro(r)}</td>
                    ))}
                    <td className="py-1 px-1 text-right font-bold text-emerald-600">{formatEuro(cm.totalRevenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
