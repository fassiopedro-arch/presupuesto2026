'use client';

import { ScenarioConfig, MonthlyOps, MonthlyFinancials } from '@/lib/types';
import { formatEuro, formatNumber, getActiveCities } from '@/lib/calculations';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, ResponsiveContainer, Tooltip as RTooltip, Legend,
  AreaChart, Area, ComposedChart, ReferenceLine
} from 'recharts';
import { AlertTriangle, AlertCircle, Info } from 'lucide-react';

interface ChartsViewProps {
  config: ScenarioConfig;
  financials: MonthlyFinancials[];
  opsAnd: MonthlyOps[];
  opsResto: MonthlyOps[];
  machines: { andalusia: number[]; resto: number[] };
}

const ML = ['Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const COLORS_PIE = ['#0891b2', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16', '#a855f7', '#14b8a6', '#f97316', '#6366f1'];

export default function ChartsView({ config, financials, opsAnd, opsResto, machines }: ChartsViewProps) {
  // Machine deployment data
  const machineData = ML?.map?.((m: string, i: number) => ({
    month: m,
    'Andalucía': (machines?.andalusia ?? [])?.[i] ?? 0,
    'Resto España': (machines?.resto ?? [])?.[i] ?? 0,
  })) ?? [];

  // Revenue vs Costs
  const revCostData = ML?.map?.((m: string, i: number) => ({
    month: m,
    Ingresos: Math.round((financials ?? [])?.[i]?.revenueMonthly ?? 0),
    Gastos: Math.round((financials ?? [])?.[i]?.totalCosts ?? 0),
    Margen: Math.round((financials ?? [])?.[i]?.margin ?? 0),
  })) ?? [];

  // Headcount evolution
  const headcountData = ML?.map?.((m: string, i: number) => ({
    month: m,
    Comerciales: ((opsAnd ?? [])?.[i]?.commercialsNeeded ?? 0) + ((opsResto ?? [])?.[i]?.commercialsNeeded ?? 0),
    'Técnicos propios': (opsAnd ?? [])?.[i]?.techOwn ?? 0,
    'Técnicos terc.': ((opsAnd ?? [])?.[i]?.techOutsourced ?? 0) + ((opsResto ?? [])?.[i]?.techOutsourced ?? 0),
  })) ?? [];

  // Cost breakdown pie - EXPANDED with all categories
  const totalSalary = (financials ?? [])?.reduce?.((s: number, f: any) => s + (f?.salaryCommercials ?? 0) + (f?.salaryTechnicians ?? 0) + (f?.socialCharges ?? 0), 0) ?? 0;
  const totalCommissions = (financials ?? [])?.reduce?.((s: number, f: any) => s + (f?.commissionCommercials ?? 0) + (f?.commissionTechnicians ?? 0), 0) ?? 0;
  const totalTravel = (financials ?? [])?.reduce?.((s: number, f: any) => s + (f?.flights ?? 0) + (f?.carRentals ?? 0) + (f?.fuelOperative ?? 0) + (f?.taxiHotelOther ?? 0), 0) ?? 0;
  const totalVehicles = (financials ?? [])?.reduce?.((s: number, f: any) => s + (f?.acquisitionCars ?? 0) + (f?.acquisitionVans ?? 0) + (f?.maintenanceVehicles ?? 0) + (f?.fuelVehicles ?? 0) + (f?.tollVehicles ?? 0) + (f?.parkingVehicles ?? 0), 0) ?? 0;
  const totalFacilities = (financials ?? [])?.reduce?.((s: number, f: any) => s + (f?.facilityCosts ?? 0), 0) ?? 0;
  const totalUtilities = (financials ?? [])?.reduce?.((s: number, f: any) => s + (f?.facilityUtilities ?? 0), 0) ?? 0;
  const totalHousing = (financials ?? [])?.reduce?.((s: number, f: any) => s + (f?.housingCosts ?? 0), 0) ?? 0;
  const totalTechnical = (financials ?? [])?.reduce?.((s: number, f: any) => s + (f?.trainingCosts ?? 0) + (f?.installationCosts ?? 0), 0) ?? 0;
  const totalOutsourced = (financials ?? [])?.reduce?.((s: number, f: any) => s + (f?.outsourcedMaintenanceCosts ?? 0), 0) ?? 0;
  const totalPersonnelTravel = (financials ?? [])?.reduce?.((s: number, f: any) => s + (f?.personnelTravelCosts ?? 0), 0) ?? 0;
  const totalFranTravel = (financials ?? [])?.reduce?.((s: number, f: any) => s + (f?.franTravelCosts ?? 0), 0) ?? 0;
  const totalMotorhome = (financials ?? [])?.reduce?.((s: number, f: any) => s + (f?.motorhomeCosts ?? 0), 0) ?? 0;
  const totalTools = (financials ?? [])?.reduce?.((s: number, f: any) => s + (f?.toolsCosts ?? 0), 0) ?? 0;
  const totalClothing = (financials ?? [])?.reduce?.((s: number, f: any) => s + (f?.clothingCosts ?? 0), 0) ?? 0;

  const costPieData = [
    { name: 'Salarios+SS', value: Math.round(totalSalary) },
    { name: 'Comisiones', value: Math.round(totalCommissions) },
    { name: 'Travel apertura', value: Math.round(totalTravel) },
    { name: 'Vehículos', value: Math.round(totalVehicles) },
    { name: 'Almacenes/Depósitos', value: Math.round(totalFacilities) },
    { name: 'Utilities', value: Math.round(totalUtilities) },
    { name: 'Vivienda', value: Math.round(totalHousing) },
    { name: 'Técnicos form./inst.', value: Math.round(totalTechnical) },
    { name: 'Tercerización mant.', value: Math.round(totalOutsourced) },
    { name: 'Dietas personal', value: Math.round(totalPersonnelTravel) },
    { name: 'Viajes Fran', value: Math.round(totalFranTravel) },
    { name: 'Autocaravana', value: Math.round(totalMotorhome) },
    { name: 'Herramientas', value: Math.round(totalTools) },
    { name: 'Ropa trabajo', value: Math.round(totalClothing) },
  ]?.filter?.((d: any) => (d?.value ?? 0) > 0) ?? [];

  // Margin % by month
  const marginData = ML?.map?.((m: string, i: number) => ({
    month: m,
    'Margen %': parseFloat(((financials ?? [])?.[i]?.marginPct ?? 0)?.toFixed?.(1) ?? '0'),
  })) ?? [];

  // Cumulative machines
  let cumAnd = 0;
  let cumResto = 0;
  const cumulativeData = ML?.map?.((m: string, i: number) => {
    cumAnd += (machines?.andalusia ?? [])?.[i] ?? 0;
    cumResto += (machines?.resto ?? [])?.[i] ?? 0;
    return { month: m, 'Andalucía': cumAnd, 'Resto España': cumResto, Total: cumAnd + cumResto };
  }) ?? [];

  // Cash Flow Acumulado
  let cumRev = 0;
  let cumCost = 0;
  const cashFlowData = ML?.map?.((m: string, i: number) => {
    cumRev += (financials ?? [])?.[i]?.revenueMonthly ?? 0;
    cumCost += (financials ?? [])?.[i]?.totalCosts ?? 0;
    return {
      month: m,
      'Ingresos acum.': Math.round(cumRev),
      'Gastos acum.': Math.round(cumCost),
      'Cash Flow': Math.round(cumRev - cumCost),
    };
  }) ?? [];
  const minCF = Math.min(...cashFlowData?.map?.((d: any) => d?.['Cash Flow'] ?? 0) ?? [0]);
  const breakEvenIdx = cashFlowData?.findIndex?.((d: any) => (d?.['Cash Flow'] ?? -1) >= 0) ?? -1;
  const needsCapital = minCF < 0 ? Math.abs(minCF) : 0;

  const euroFormatter = (v: any) => {
    const num = typeof v === 'number' ? v : 0;
    if (Math.abs(num) >= 1000) return `${(num / 1000)?.toFixed?.(0) ?? '0'}k€`;
    return `${num}€`;
  };

  // Smart Alerts
  const alerts: { type: 'danger' | 'warning' | 'info'; msg: string }[] = [];
  if ((config?.closeRate ?? 0) <= 0) alerts.push({ type: 'danger', msg: 'Close rate en 0% — no se generarán cierres' });
  for (let i = 0; i < 9; i++) {
    if (((machines?.andalusia ?? [])?.[i] ?? 0) > 0 && (getActiveCities?.(config, i, 'andalusia')?.length ?? 0) === 0)
      alerts.push({ type: 'danger', msg: `${ML[i]}: Objetivo ${(machines?.andalusia ?? [])?.[i]} máq. Andalucía pero 0 ciudades activas` });
    if (((machines?.resto ?? [])?.[i] ?? 0) > 0 && (getActiveCities?.(config, i, 'resto')?.length ?? 0) === 0)
      alerts.push({ type: 'danger', msg: `${ML[i]}: Objetivo ${(machines?.resto ?? [])?.[i]} máq. Resto pero 0 ciudades activas` });
  }
  const maxDeficit = Math.max(0, ...((opsAnd ?? [])?.map?.((o: any, i: number) => {
    const needed = (o?.commercialsNeeded ?? 0) + ((opsResto ?? [])?.[i]?.commercialsNeeded ?? 0);
    return needed;
  }) ?? [0]));
  if (maxDeficit > 6) alerts.push({ type: 'warning', msg: `Pico de ${maxDeficit} comerciales necesarios — revisa capacidad` });
  if (breakEvenIdx === -1) alerts.push({ type: 'warning', msg: 'Break-even acumulado NO se alcanza en los 9 meses' });
  if (needsCapital > 0) alerts.push({ type: 'info', msg: `Necesidad de capital: ${formatEuro(needsCapital)} (punto más bajo del cash flow)` });

  const alertClasses: Record<string, string> = {
    danger: 'bg-red-500/10 text-red-700 dark:text-red-300 border border-red-500/20',
    warning: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20',
    info: 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20',
  };
  const AlertIcon = ({ type }: { type: string }) =>
    type === 'danger' ? <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /> :
    type === 'warning' ? <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" /> :
    <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />;

  return (
    <div className="space-y-6">
      <h2 className="font-display text-2xl font-bold tracking-tight">Dashboard Ejecutivo</h2>

      {/* Smart Alerts */}
      {alerts?.length > 0 && (
        <div className="space-y-2">
          {alerts?.map?.((a: any, i: number) => (
            <div key={i} className={`flex items-start gap-3 px-4 py-3 rounded-xl text-sm ${alertClasses?.[a?.type] ?? ''}`}>
              <AlertIcon type={a?.type ?? 'info'} />
              <span>{a?.msg ?? ''}</span>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cash Flow Acumulado - full width */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Cash Flow Acumulado (Abr–Dic)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={cashFlowData} margin={{ top: 5, right: 10, left: 10, bottom: 20 }}>
                  <defs>
                    <linearGradient id="gradCF" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0891b2" stopOpacity={0.25} />
                      <stop offset="100%" stopColor="#0891b2" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="month" tickLine={false} tick={{ fontSize: 10 }} />
                  <YAxis tickLine={false} tick={{ fontSize: 10 }} tickFormatter={euroFormatter} />
                  <RTooltip contentStyle={{ fontSize: 11 }} formatter={(v: any) => formatEuro(v ?? 0)} />
                  <Legend verticalAlign="top" wrapperStyle={{ fontSize: 11 }} />
                  <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="5 5" strokeWidth={1} />
                  <Area type="monotone" dataKey="Ingresos acum." stroke="#10b981" fill="none" strokeWidth={2} strokeDasharray="4 2" />
                  <Area type="monotone" dataKey="Gastos acum." stroke="#ef4444" fill="none" strokeWidth={2} strokeDasharray="4 2" />
                  <Area type="monotone" dataKey="Cash Flow" stroke="#0891b2" fill="url(#gradCF)" strokeWidth={2.5} dot={{ r: 4, fill: '#0891b2' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap gap-4 mt-2 text-xs">
              {breakEvenIdx >= 0 && <span className="text-emerald-600 dark:text-emerald-400 font-semibold">✓ Break-even acumulado: {ML[breakEvenIdx]}</span>}
              {needsCapital > 0 && <span className="text-red-600 dark:text-red-400 font-semibold">↓ Necesidad de capital: {formatEuro(needsCapital)}</span>}
              <span className="text-muted-foreground">CF final: {formatEuro(cashFlowData?.[8]?.['Cash Flow'] ?? 0)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Machine Deployment */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Despliegue Mensual de Máquinas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={machineData} margin={{ top: 5, right: 10, left: 10, bottom: 20 }}>
                  <XAxis dataKey="month" tickLine={false} tick={{ fontSize: 10 }} />
                  <YAxis tickLine={false} tick={{ fontSize: 10 }} />
                  <RTooltip contentStyle={{ fontSize: 11 }} />
                  <Legend verticalAlign="top" wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Andalucía" fill="#10b981" stackId="a" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Resto España" fill="#0891b2" stackId="a" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Revenue vs Costs */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Ingresos vs Gastos Mensuales</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={revCostData} margin={{ top: 5, right: 10, left: 10, bottom: 20 }}>
                  <XAxis dataKey="month" tickLine={false} tick={{ fontSize: 10 }} />
                  <YAxis tickLine={false} tick={{ fontSize: 10 }} tickFormatter={euroFormatter} />
                  <RTooltip contentStyle={{ fontSize: 11 }} formatter={(v: any) => formatEuro(v ?? 0)} />
                  <Legend verticalAlign="top" wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Ingresos" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Gastos" fill="#ef4444" radius={[4, 4, 0, 0]} opacity={0.7} />
                  <Line dataKey="Margen" stroke="#0891b2" strokeWidth={2} dot={{ r: 3 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Headcount */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Evolución del Equipo</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={headcountData} margin={{ top: 5, right: 10, left: 10, bottom: 20 }}>
                  <XAxis dataKey="month" tickLine={false} tick={{ fontSize: 10 }} />
                  <YAxis tickLine={false} tick={{ fontSize: 10 }} />
                  <RTooltip contentStyle={{ fontSize: 11 }} />
                  <Legend verticalAlign="top" wrapperStyle={{ fontSize: 11 }} />
                  <Area type="monotone" dataKey="Comerciales" fill="#0891b2" stroke="#0891b2" fillOpacity={0.3} />
                  <Area type="monotone" dataKey="Técnicos propios" fill="#10b981" stroke="#10b981" fillOpacity={0.3} />
                  <Area type="monotone" dataKey="Técnicos terc." fill="#f59e0b" stroke="#f59e0b" fillOpacity={0.3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Cost Breakdown */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Distribución de Costos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={costPieData}
                    cx="50%"
                    cy="55%"
                    innerRadius={45}
                    outerRadius={85}
                    paddingAngle={2}
                    dataKey="value"
                    label={({ name, percent }: any) => `${name ?? ''} ${((percent ?? 0) * 100)?.toFixed?.(0) ?? '0'}%`}
                    labelLine={{ strokeWidth: 1 }}
                  >
                    {costPieData?.map?.((_: any, idx: number) => (
                      <Cell key={idx} fill={COLORS_PIE?.[idx % (COLORS_PIE?.length ?? 12)] ?? '#999'} />
                    )) ?? []}
                  </Pie>
                  <RTooltip contentStyle={{ fontSize: 11 }} formatter={(v: any) => formatEuro(v ?? 0)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Margin % */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Margen % por Mes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={marginData} margin={{ top: 5, right: 10, left: 10, bottom: 20 }}>
                  <XAxis dataKey="month" tickLine={false} tick={{ fontSize: 10 }} />
                  <YAxis tickLine={false} tick={{ fontSize: 10 }} tickFormatter={(v: any) => `${v ?? 0}%`} />
                  <RTooltip contentStyle={{ fontSize: 11 }} formatter={(v: any) => `${v ?? 0}%`} />
                  <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="3 3" />
                  <Legend verticalAlign="top" wrapperStyle={{ fontSize: 11 }} />
                  <Line dataKey="Margen %" stroke="#8b5cf6" strokeWidth={2} dot={{ r: 4, fill: '#8b5cf6' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Cumulative machines */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Máquinas Acumuladas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={cumulativeData} margin={{ top: 5, right: 10, left: 10, bottom: 20 }}>
                  <XAxis dataKey="month" tickLine={false} tick={{ fontSize: 10 }} />
                  <YAxis tickLine={false} tick={{ fontSize: 10 }} />
                  <RTooltip contentStyle={{ fontSize: 11 }} />
                  <Legend verticalAlign="top" wrapperStyle={{ fontSize: 11 }} />
                  <Area type="monotone" dataKey="Total" fill="#e2e8f0" stroke="#64748b" strokeWidth={2} fillOpacity={0.3} />
                  <Area type="monotone" dataKey="Andalucía" fill="#10b981" stroke="#10b981" fillOpacity={0.2} />
                  <Area type="monotone" dataKey="Resto España" fill="#0891b2" stroke="#0891b2" fillOpacity={0.2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
