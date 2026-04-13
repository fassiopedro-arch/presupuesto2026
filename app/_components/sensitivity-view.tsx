'use client';

import { useMemo } from 'react';
import { ScenarioConfig, MonthlyFinancials } from '@/lib/types';
import { getMonthlyMachines, computeOps, computeFinancials, formatEuro } from '@/lib/calculations';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Activity } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface SensitivityViewProps {
  config: ScenarioConfig;
  financials: MonthlyFinancials[];
}

interface SensParam {
  label: string;
  field: keyof ScenarioConfig;
  delta: number;
  suffix: string;
  desc: string;
  tip: string;
}

// Point 24: All in € and "máquinas" instead of USD
const PARAMS: SensParam[] = [
  { label: 'Close rate', field: 'closeRate', delta: 5, suffix: '%', desc: 'Tasa de cierre', tip: '% de visitas comerciales que se convierten en contratos firmados. Impacta directamente en el nº de máquinas desplegadas.' },
  { label: 'Precio alquiler', field: 'baseRentalPrice', delta: 10, suffix: ' €', desc: 'Precio mensual renta', tip: 'Precio mensual que paga el cliente por cada máquina en renta. Afecta ingresos recurrentes y valor contractual.' },
  { label: 'Objetivo anual', field: 'annualTarget', delta: 100, suffix: ' máq', desc: 'Máquinas objetivo', tip: 'Total de máquinas a desplegar en el año. Define el ritmo mensual de toda la operación.' },
  { label: 'Descuento', field: 'discountPct', delta: 5, suffix: '%', desc: 'Descuento medio', tip: 'Descuento medio aplicado al precio de renta/venta. Reduce el ingreso neto por máquina.' },
  { label: 'Máq./comercial', field: 'machinesPerCommercial', delta: 5, suffix: ' máq', desc: 'Capacidad comercial', tip: 'Cuántas máquinas puede colocar un comercial al mes. Determina cuántos comerciales se necesitan.' },
  { label: 'Máq./técnico', field: 'machinesPerTechnician', delta: 10, suffix: ' máq', desc: 'Capacidad técnica', tip: 'Cuántas máquinas puede mantener un técnico. Define la necesidad de técnicos propios y tercerizados.' },
  { label: 'Sueldo comercial', field: 'baseSalaryCommercial', delta: 200, suffix: ' €', desc: 'Base mensual', tip: 'Sueldo base mensual de cada comercial. Impacta directamente en costos de personal + cargas sociales.' },
  { label: 'Sueldo técnico', field: 'baseSalaryTechnician', delta: 200, suffix: ' €', desc: 'Base mensual', tip: 'Sueldo base mensual de cada técnico propio.' },
  { label: 'Cargas sociales', field: 'socialChargesPctDefault', delta: 5, suffix: '%', desc: '% sobre sueldo', tip: 'Porcentaje de cargas sociales aplicado sobre sueldos brutos.' },
];

function computeMargin(config: ScenarioConfig): number {
  const machines = getMonthlyMachines(config);
  const opsAnd = computeOps(config, machines?.andalusia ?? [], 'andalusia');
  const opsResto = computeOps(config, machines?.resto ?? [], 'resto');
  const financials = computeFinancials(config, opsAnd, opsResto, machines?.andalusia ?? [], machines?.resto ?? []);
  return (financials ?? [])?.reduce?.((s: number, f: any) => s + (f?.margin ?? 0), 0) ?? 0;
}

export default function SensitivityView({ config, financials }: SensitivityViewProps) {
  const baseMargin = useMemo(() => (financials ?? [])?.reduce?.((s: number, f: any) => s + (f?.margin ?? 0), 0) ?? 0, [financials]);

  const analysis = useMemo(() => {
    return PARAMS?.map?.((param: SensParam) => {
      const currentValue = ((config ?? {}) as any)?.[param?.field] as number ?? 0;
      const configUp = { ...(config ?? {}), [param?.field]: currentValue + param?.delta } as ScenarioConfig;
      const configDown = { ...(config ?? {}), [param?.field]: Math.max(0, currentValue - param?.delta) } as ScenarioConfig;
      const marginUp = computeMargin(configUp);
      const marginDown = computeMargin(configDown);
      return {
        ...param,
        currentValue,
        valueUp: currentValue + param?.delta,
        valueDown: Math.max(0, currentValue - param?.delta),
        marginUp,
        marginDown,
        deltaUp: marginUp - baseMargin,
        deltaDown: marginDown - baseMargin,
      };
    }) ?? [];
  }, [config, baseMargin]);

  const maxRange = Math.max(...(analysis?.map?.((r: any) => Math.abs((r?.deltaUp ?? 0) - (r?.deltaDown ?? 0))) ?? [1]), 1);

  return (
    <TooltipProvider delayDuration={150}>
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Activity className="w-7 h-7 text-primary" />
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">Análisis de Sensibilidad</h2>
          <p className="text-sm text-muted-foreground">¿Qué pasa si cambian los parámetros clave? • Todo en <span className="font-bold text-primary">€</span> y <span className="font-bold text-primary">máquinas</span></p>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Margen base (9 meses): <span className={baseMargin >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>{formatEuro(baseMargin)}</span></CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-3 text-xs text-muted-foreground">Parámetro</th>
                  <th className="text-center py-2 px-3 text-xs text-muted-foreground">Actual</th>
                  <th className="text-center py-2 px-3 text-xs text-red-500 dark:text-red-400">▼ Bajo</th>
                  <th className="text-center py-2 px-3 text-xs text-emerald-500 dark:text-emerald-400">▲ Alto</th>
                  <th className="text-center py-2 px-3 text-xs text-muted-foreground">Impacto ▼ (€)</th>
                  <th className="text-center py-2 px-3 text-xs text-muted-foreground">Impacto ▲ (€)</th>
                </tr>
              </thead>
              <tbody>
                {analysis?.map?.((row: any, i: number) => (
                  <tr key={i} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-3">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className="cursor-help">
                            <p className="font-medium text-xs border-b border-dashed border-muted-foreground/30 inline">{row?.label ?? ''}</p>
                            <p className="text-[10px] text-muted-foreground">{row?.desc ?? ''}</p>
                          </div>
                        </TooltipTrigger>
                        <TooltipContent side="right" className="max-w-xs">
                          <p className="text-xs">{row?.tip ?? ''}</p>
                        </TooltipContent>
                      </Tooltip>
                    </td>
                    <td className="text-center py-3 px-3 font-mono text-xs font-bold">{row?.currentValue ?? 0}{row?.suffix ?? ''}</td>
                    <td className="text-center py-3 px-3 font-mono text-xs text-red-600 dark:text-red-400">{row?.valueDown ?? 0}{row?.suffix ?? ''}</td>
                    <td className="text-center py-3 px-3 font-mono text-xs text-emerald-600 dark:text-emerald-400">{row?.valueUp ?? 0}{row?.suffix ?? ''}</td>
                    <td className={`text-center py-3 px-3 font-mono text-xs font-bold ${(row?.deltaDown ?? 0) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                      {(row?.deltaDown ?? 0) >= 0 ? '+' : ''}{formatEuro(row?.deltaDown ?? 0)}
                    </td>
                    <td className={`text-center py-3 px-3 font-mono text-xs font-bold ${(row?.deltaUp ?? 0) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                      {(row?.deltaUp ?? 0) >= 0 ? '+' : ''}{formatEuro(row?.deltaUp ?? 0)}
                    </td>
                  </tr>
                )) ?? []}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Tornado */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">🌪️ Tornado de Sensibilidad (impacto en margen €)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...(analysis ?? [])]
              ?.sort?.((a: any, b: any) => Math.abs((b?.deltaUp ?? 0) - (b?.deltaDown ?? 0)) - Math.abs((a?.deltaUp ?? 0) - (a?.deltaDown ?? 0)))
              ?.map?.((row: any, i: number) => {
                const downPct = Math.min(100, (Math.abs(row?.deltaDown ?? 0) / (maxRange / 2 || 1)) * 50);
                const upPct = Math.min(100, (Math.abs(row?.deltaUp ?? 0) / (maxRange / 2 || 1)) * 50);
                return (
                  <div key={i} className="flex items-center gap-3" title={row?.tip ?? ''}>
                    <span className="text-xs text-muted-foreground w-28 text-right flex-shrink-0 truncate">{row?.label ?? ''}</span>
                    <div className="flex-1 flex items-center gap-0 h-7">
                      <div className="flex-1 flex justify-end">
                        <div className="h-6 bg-red-400/60 dark:bg-red-500/40 rounded-l-md transition-all" style={{ width: `${downPct}%`, minWidth: (row?.deltaDown ?? 0) !== 0 ? 4 : 0 }} />
                      </div>
                      <div className="w-px h-6 bg-gray-400 dark:bg-gray-500" />
                      <div className="flex-1">
                        <div className="h-6 bg-emerald-400/60 dark:bg-emerald-500/40 rounded-r-md transition-all" style={{ width: `${upPct}%`, minWidth: (row?.deltaUp ?? 0) !== 0 ? 4 : 0 }} />
                      </div>
                    </div>
                    <span className="text-[10px] text-muted-foreground w-20 text-left font-mono">
                      {formatEuro(Math.abs((row?.deltaUp ?? 0) - (row?.deltaDown ?? 0)))}
                    </span>
                  </div>
                );
              }) ?? []}
            <div className="flex justify-center gap-6 text-[10px] text-muted-foreground pt-2">
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-400/60" /> Escenario bajo (€)</span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-400/60" /> Escenario alto (€)</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
    </TooltipProvider>
  );
}
