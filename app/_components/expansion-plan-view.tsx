'use client';

import { useMemo } from 'react';
import { ScenarioConfig, MonthlyOps, MonthlyFinancials, MONTHS, City, Commercial, Technician } from '@/lib/types';
import { getActiveCities, getActiveCommercials, getActiveTechnicians, getAllActiveCities, formatEuro, formatNumber } from '@/lib/calculations';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Rocket, MapPin, Users, Wrench, Car, Building } from 'lucide-react';

interface Props {
  config: ScenarioConfig;
  opsAnd: MonthlyOps[];
  opsResto: MonthlyOps[];
  financials: MonthlyFinancials[];
  machines: { andalusia: number[]; resto: number[] };
  regionFilter?: 'total' | 'andalusia' | 'resto';
}

// Point 23: Expansion Plan - what's needed month-by-month
export default function ExpansionPlanView({ config, opsAnd, opsResto, financials, machines, regionFilter = 'total' }: Props) {
  const c = config ?? {} as ScenarioConfig;

  const plan = useMemo(() => {
    return MONTHS.map((month, idx) => {
      const citiesAnd = getActiveCities(c, idx, 'andalusia');
      const citiesResto = getActiveCities(c, idx, 'resto');
      const allCities = [...citiesAnd, ...citiesResto];
      const newCities = allCities.filter((ci: City) => (ci?.openMonth ?? -1) === idx);

      const comsAnd = getActiveCommercials(c, idx, 'andalusia');
      const comsResto = getActiveCommercials(c, idx, 'resto');
      const techsAnd = getActiveTechnicians(c, idx, 'andalusia');
      const techsResto = getActiveTechnicians(c, idx, 'resto');

      // New personnel starting this month
      const newComs = (c?.commercials ?? []).filter((co: Commercial) =>
        co?.active && co?.startMonth === idx
      );
      const newTechs = (c?.technicians ?? []).filter((t: Technician) =>
        t?.active && t?.startMonth === idx
      );

      // Vehicles
      const totalCars = allCities.reduce((s: number, ci: City) => s + (ci?.carsAssigned ?? 0), 0);
      const totalVans = allCities.reduce((s: number, ci: City) => s + (ci?.vansAssigned ?? 0), 0);

      const oA = opsAnd?.[idx] ?? {} as MonthlyOps;
      const oR = opsResto?.[idx] ?? {} as MonthlyOps;
      const f = financials?.[idx] ?? {} as MonthlyFinancials;
      const target = (oA?.machineTarget ?? 0) + (oR?.machineTarget ?? 0);

      return {
        month, idx, target,
        citiesAnd: citiesAnd.length,
        citiesResto: citiesResto.length,
        newCities,
        comsTotal: comsAnd.length + comsResto.length,
        techsTotal: techsAnd.length + techsResto.length,
        newComs,
        newTechs,
        totalCars,
        totalVans,
        costs: f?.totalCosts ?? 0,
        revenue: (f?.revenueMonthly ?? 0) + (f?.revenueSales ?? 0),
        margin: f?.margin ?? 0,
        techOutsourced: (oA?.techOutsourced ?? 0) + (oR?.techOutsourced ?? 0),
        capOk: (oA?.commercialCapacity ?? 0) + (oR?.commercialCapacity ?? 0) >= target,
      };
    });
  }, [c, opsAnd, opsResto, financials, machines]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Rocket className="w-7 h-7 text-primary" />
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">Plan de Expansión</h2>
          <p className="text-sm text-muted-foreground">Qué se necesita mes a mes para cumplir el forecast</p>
        </div>
      </div>

      {/* Timeline cards */}
      <div className="space-y-4">
        {plan.map((row, i) => (
          <Card key={i} className={`transition-all ${row.newCities.length > 0 || row.newComs.length > 0 || row.newTechs.length > 0 ? 'border-l-4 border-l-primary' : ''}`}>
            <CardContent className="pt-4 pb-3">
              <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                {/* Month header */}
                <div className="sm:w-24 flex-shrink-0">
                  <p className="text-lg font-bold">{row.month}</p>
                  <p className="text-2xl font-bold font-mono text-primary">{row.target}</p>
                  <p className="text-[10px] text-muted-foreground">máquinas</p>
                </div>

                {/* Details */}
                <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {/* Cities */}
                  <div className="space-y-1">
                    <p className="text-[10px] text-muted-foreground flex items-center gap-1"><MapPin className="w-3 h-3" /> Ciudades</p>
                    <p className="text-sm font-semibold">
                      <span className="text-emerald-600 dark:text-emerald-400">{row.citiesAnd}</span>
                      {' + '}
                      <span className="text-blue-600 dark:text-blue-400">{row.citiesResto}</span>
                    </p>
                    {row.newCities.length > 0 && (
                      <div className="space-y-0.5">
                        {row.newCities.map((ci: City) => (
                          <span key={ci.id} className="text-[9px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full block w-fit">
                            🆕 {ci.name} {ci.isTercerizada ? '(3º)' : ''}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Personnel */}
                  <div className="space-y-1">
                    <p className="text-[10px] text-muted-foreground flex items-center gap-1"><Users className="w-3 h-3" /> Personal</p>
                    <p className="text-sm font-semibold">{row.comsTotal} com + {row.techsTotal} téc</p>
                    {row.newComs.length > 0 && row.newComs.map((co: Commercial) => (
                      <span key={co.id} className="text-[9px] bg-blue-500/10 text-blue-700 dark:text-blue-300 px-1.5 py-0.5 rounded-full block w-fit">
                        🆕 {co.name}
                      </span>
                    ))}
                    {row.newTechs.length > 0 && row.newTechs.map((t: Technician) => (
                      <span key={t.id} className="text-[9px] bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded-full block w-fit">
                        🆕 {t.name}
                      </span>
                    ))}
                    {row.techOutsourced > 0 && (
                      <span className="text-[9px] text-orange-600 dark:text-orange-400">⚠️ {row.techOutsourced} outsourced</span>
                    )}
                  </div>

                  {/* Vehicles */}
                  <div className="space-y-1">
                    <p className="text-[10px] text-muted-foreground flex items-center gap-1"><Car className="w-3 h-3" /> Vehículos</p>
                    <p className="text-sm font-semibold">🚗 {row.totalCars} + 🚐 {row.totalVans}</p>
                    {!row.capOk && (
                      <span className="text-[9px] text-red-600 dark:text-red-400">⚠️ Cap. comercial insuficiente</span>
                    )}
                  </div>

                  {/* Financials */}
                  <div className="space-y-1">
                    <p className="text-[10px] text-muted-foreground flex items-center gap-1">💰 Financiero</p>
                    <p className="text-xs"><span className="text-red-600 dark:text-red-400 font-mono">{formatEuro(row.costs)}</span> costos</p>
                    <p className="text-xs"><span className="text-emerald-600 dark:text-emerald-400 font-mono">{formatEuro(row.revenue)}</span> ingreso</p>
                    <p className={`text-xs font-bold font-mono ${row.margin >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                      {formatEuro(row.margin)} margen
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
