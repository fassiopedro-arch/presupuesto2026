'use client';

import { useMemo } from 'react';
import { ScenarioConfig, MonthlyOps, Technician, MONTHS, City, CountryId } from '@/lib/types';
import { getActiveTechnicians, getActiveCities, formatNumber } from '@/lib/calculations';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Wrench, AlertTriangle, CheckCircle, Calendar } from 'lucide-react';

interface Props {
  config: ScenarioConfig;
  opsAnd: MonthlyOps[];
  opsResto: MonthlyOps[];
  machines: { andalusia: number[]; resto: number[] };
  regionFilter?: 'total' | 'andalusia' | 'resto';
  activeCountry?: CountryId;
}

export default function TechEvaluationView({ config, opsAnd, opsResto, machines, regionFilter = 'total' }: Props) {
  const c = config ?? {} as ScenarioConfig;
  const mpt = c?.machinesPerTechnician ?? 60;

  const data = useMemo(() => {
    let cumulAnd = 0;
    let cumulResto = 0;
    return MONTHS.map((month, idx) => {
      cumulAnd += machines?.andalusia?.[idx] ?? 0;
      cumulResto += machines?.resto?.[idx] ?? 0;
      const cumulTotal = cumulAnd + cumulResto;

      const techsAnd = getActiveTechnicians(c, idx, 'andalusia');
      const techsResto = getActiveTechnicians(c, idx, 'resto');
      const allTechs = [...techsAnd, ...techsResto];

      const techRequired = mpt > 0 ? Math.ceil(cumulTotal / mpt) : 0;
      const techAvailable = allTechs.length;
      const deficit = Math.max(0, techRequired - techAvailable);
      const avgMachinesPerTech = techAvailable > 0 ? Math.round(cumulTotal / techAvailable) : 0;
      const utilization = mpt > 0 && techAvailable > 0 ? Math.round((cumulTotal / (techAvailable * mpt)) * 100) : 0;

      const newInstallations = (machines?.andalusia?.[idx] ?? 0) + (machines?.resto?.[idx] ?? 0);
      const visitsPerTechPerMonth = techAvailable > 0 ? Math.round((cumulTotal * 0.1 + newInstallations) / techAvailable) : 0;

      return {
        month, idx,
        cumulAnd, cumulResto, cumulTotal,
        newInstallations,
        techsAnd: techsAnd.length,
        techsResto: techsResto.length,
        techAvailable,
        techRequired,
        deficit,
        avgMachinesPerTech,
        utilization,
        visitsPerTechPerMonth,
        techs: allTechs,
      };
    });
  }, [c, machines, mpt]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Wrench className="w-7 h-7 text-emerald-500" />
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">Evaluaci\u00f3n T\u00e9cnica</h2>
          <p className="text-sm text-muted-foreground">Carga de trabajo por t\u00e9cnico: visitas, m\u00e1quinas acumuladas e instalaciones mensuales</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[{
          label: 'M\u00e1q/T\u00e9cnico (capacidad)',
          value: `${mpt}`,
          color: 'text-blue-600 dark:text-blue-400',
          bg: 'bg-blue-50 dark:bg-blue-950/20',
        }, {
          label: 'T\u00e9cnicos activos (Dic)',
          value: `${data[8]?.techAvailable ?? 0}`,
          color: 'text-emerald-600 dark:text-emerald-400',
          bg: 'bg-emerald-50 dark:bg-emerald-950/20',
        }, {
          label: 'M\u00e1q. acumuladas (Dic)',
          value: formatNumber(data[8]?.cumulTotal ?? 0),
          color: 'text-primary',
          bg: 'bg-primary/5',
        }, {
          label: 'D\u00e9ficit t\u00e9cnicos (Dic)',
          value: `${data[8]?.deficit ?? 0}`,
          color: (data[8]?.deficit ?? 0) > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400',
          bg: (data[8]?.deficit ?? 0) > 0 ? 'bg-red-50 dark:bg-red-950/20' : 'bg-emerald-50 dark:bg-emerald-950/20',
        }].map((kpi, i) => (
          <Card key={i} className={`${kpi.bg} border-0`}>
            <CardContent className="pt-4 pb-3">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{kpi.label}</p>
              <p className={`text-2xl font-bold font-mono ${kpi.color}`}>{kpi.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Evoluci\u00f3n mensual</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-2 text-xs text-muted-foreground">Mes</th>
                  <th className="text-center py-2 px-2 text-xs text-muted-foreground">Nuevas</th>
                  <th className="text-center py-2 px-2 text-xs text-muted-foreground">Acum. And</th>
                  <th className="text-center py-2 px-2 text-xs text-muted-foreground">Acum. Resto</th>
                  <th className="text-center py-2 px-2 text-xs text-muted-foreground font-bold">Total</th>
                  <th className="text-center py-2 px-2 text-xs text-emerald-600">T. And</th>
                  <th className="text-center py-2 px-2 text-xs text-blue-600">T. Resto</th>
                  <th className="text-center py-2 px-2 text-xs font-bold">Necesarios</th>
                  <th className="text-center py-2 px-2 text-xs">D\u00e9ficit</th>
                  <th className="text-center py-2 px-2 text-xs">M\u00e1q/T\u00e9c</th>
                  <th className="text-center py-2 px-2 text-xs">Uso %</th>
                  <th className="text-center py-2 px-2 text-xs">Visitas/T</th>
                </tr>
              </thead>
              <tbody>
                {data.map((row, i) => (
                  <tr key={i} className={`border-b last:border-0 hover:bg-muted/30 ${row.deficit > 0 ? 'bg-red-50/50 dark:bg-red-950/10' : ''}`}>
                    <td className="py-2 px-2 font-medium text-xs">{row.month}</td>
                    <td className="text-center py-2 px-2 font-mono text-xs">{row.newInstallations}</td>
                    <td className="text-center py-2 px-2 font-mono text-xs text-emerald-600 dark:text-emerald-400">{row.cumulAnd}</td>
                    <td className="text-center py-2 px-2 font-mono text-xs text-blue-600 dark:text-blue-400">{row.cumulResto}</td>
                    <td className="text-center py-2 px-2 font-mono text-xs font-bold">{row.cumulTotal}</td>
                    <td className="text-center py-2 px-2 font-mono text-xs">{row.techsAnd}</td>
                    <td className="text-center py-2 px-2 font-mono text-xs">{row.techsResto}</td>
                    <td className="text-center py-2 px-2 font-mono text-xs font-bold">{row.techRequired}</td>
                    <td className="text-center py-2 px-2">
                      {row.deficit > 0 ? (
                        <span className="text-xs font-bold text-red-600 dark:text-red-400 flex items-center justify-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> {row.deficit}
                        </span>
                      ) : (
                        <span className="text-xs text-emerald-600 dark:text-emerald-400">
                          <CheckCircle className="w-3 h-3 inline" /> 0
                        </span>
                      )}
                    </td>
                    <td className="text-center py-2 px-2 font-mono text-xs">{row.avgMachinesPerTech}</td>
                    <td className="text-center py-2 px-2">
                      <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${row.utilization > 90 ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300' : row.utilization > 70 ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300' : 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300'}`}>
                        {row.utilization}%
                      </span>
                    </td>
                    <td className="text-center py-2 px-2 font-mono text-xs">{row.visitsPerTechPerMonth}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Detalle por T\u00e9cnico</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {(c?.technicians ?? [])?.filter?.((t: Technician) => t?.active && (t?.startMonth ?? -1) >= 0)?.map?.((tech: Technician) => {
              const techCities = tech?.cityIds ?? (tech?.cityId ? [tech.cityId] : []);
              const city = (c?.cities ?? [])?.find?.((ci: City) => techCities.includes(ci?.id));
              const startIdx = tech?.startMonth ?? 0;
              const monthsActive = Math.max(0, 9 - startIdx);
              const isOwn = tech?.isOwn ?? true;
              const instPerDay = tech?.installVisitsPerDay ?? 3;
              const servPerDay = tech?.serviceVisitsPerDay ?? 6;
              const wdPerMonth = tech?.workingDaysPerMonth ?? 22;
              const monthlyInstallCap = instPerDay * wdPerMonth;
              const monthlyServiceCap = servPerDay * wdPerMonth;
              return (
                <div key={tech?.id} className={`rounded-lg p-3 space-y-1 ${isOwn ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800' : 'bg-orange-50/40 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{tech?.name}</span>
                    <div className="flex items-center gap-1">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${isOwn ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300' : 'bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300'}`}>
                        {isOwn ? '🟢 Propio' : '🔶 Tercerizado'}
                      </span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${city?.region === 'andalusia' ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' : 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'}`}>
                        {city?.name ?? 'Sin ciudad'}
                      </span>
                    </div>
                  </div>
                  <div className="text-[10px] text-muted-foreground space-y-0.5">
                    <p>Inicio: {MONTHS[startIdx] ?? '?'} — {monthsActive} meses activo</p>
                    <p>Sueldo: {tech?.salary ? `${tech.salary}€` : `${c?.baseSalaryTechnician ?? 1400}€ (global)`} | CS: {tech?.socialChargesPct ?? c?.socialChargesPctDefault ?? 33}%
                      {isOwn && tech?.commissionEnabled && <span className="text-primary"> | Com: {tech?.commissionPct}%</span>}
                    </p>
                    <p>📋 {instPerDay} inst/día × {wdPerMonth} días = <span className="font-bold">{monthlyInstallCap} inst/mes</span></p>
                    <p>🔧 {servPerDay} serv/día × {wdPerMonth} días = <span className="font-bold">{monthlyServiceCap} serv/mes</span></p>
                    <p>Viaje: {tech?.travelDaysPerMonth ?? 0} d/mes</p>
                  </div>
                </div>
              );
            }) ?? []}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}