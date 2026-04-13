'use client';

import { ScenarioConfig, City } from '@/lib/types';
import { computeCityComparison, formatEuro, formatNumber, getMonthlyMachines, getActiveCities } from '@/lib/calculations';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Info, Scale, Users, Wrench, AlertTriangle, Cpu, Activity } from 'lucide-react';
import { useState, useMemo } from 'react';

function TipIcon({ tip }: { tip: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Info className="w-3.5 h-3.5 text-muted-foreground/50 cursor-help inline ml-1" />
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-xs"><p className="text-xs">{tip}</p></TooltipContent>
    </Tooltip>
  );
}

interface Props {
  config: ScenarioConfig;
  regionFilter?: 'total' | 'andalusia' | 'resto';
}

export default function CityComparisonView({ config, regionFilter = 'total' }: Props) {
  const c = config ?? ({} as ScenarioConfig);
  const activeCities = (c?.cities ?? []).filter((city: City) => (city?.openMonth ?? -1) >= 0);
  const [machinesInput, setMachinesInput] = useState(10);
  const [operativeMachines, setOperativeMachines] = useState(60);
  const [maintenancePct, setMaintenancePct] = useState(c?.outsourcedMaintenancePct ?? 10);
  const [selectedCityId, setSelectedCityId] = useState<string>(activeCities?.[0]?.id ?? '');

  const selectedCity = activeCities.find(ci => ci.id === selectedCityId);

  // Derived calculations based on inputs
  const derivedStats = useMemo(() => {
    const hrsPerVisit = c?.hoursPerServiceVisit ?? 1;
    const failingMachines = Math.ceil(operativeMachines * maintenancePct / 100);
    const serviceHoursMonth = failingMachines * hrsPerVisit;
    // Own tech: how many working days consumed by service (at serviceVisitsPerDay)
    const avgServicePerDay = 6; // default tech capacity
    const serviceDaysNeeded = failingMachines / avgServicePerDay;
    // Own tech: how many working days consumed by installations
    const avgInstallPerDay = 3;
    const installDaysNeeded = machinesInput / avgInstallPerDay;
    const totalDaysNeeded = serviceDaysNeeded + installDaysNeeded;
    // Outsourced cost
    const outsourcedServiceCost = serviceHoursMonth * (c?.outsourcedHourlyRate ?? 60);
    const outsourcedInstallCost = machinesInput * (c?.installationCostPerMachine ?? 45);
    return {
      failingMachines,
      serviceHoursMonth,
      serviceDaysNeeded: Math.round(serviceDaysNeeded * 10) / 10,
      installDaysNeeded: Math.round(installDaysNeeded * 10) / 10,
      totalDaysNeeded: Math.round(totalDaysNeeded * 10) / 10,
      outsourcedServiceCost,
      outsourcedInstallCost,
    };
  }, [c, machinesInput, operativeMachines, maintenancePct]);

  const comparison = selectedCityId
    ? computeCityComparison(c, selectedCityId, machinesInput)
    : { own: {} as Record<string, number>, outsourced: {} as Record<string, number> };

  const ownTotal = Object.values(comparison.own).reduce((s, v) => s + (v ?? 0), 0);
  const outsTotal = Object.values(comparison.outsourced).reduce((s, v) => s + (v ?? 0), 0);
  const diff = ownTotal - outsTotal;
  const cityName = selectedCity?.name ?? '—';

  return (
    <TooltipProvider delayDuration={150}>
    <div className="space-y-6">
      <h2 className="font-display text-2xl font-bold tracking-tight flex items-center gap-2">
        <Scale className="w-6 h-6 text-violet-500" /> Comparativa Propio vs Tercerizado
        <TipIcon tip="Compara el costo mensual estimado de operar una ciudad con técnico propio vs tercerizado, incluyendo máquinas operativas y % de falla" />
      </h2>

      {/* Controls */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <label className="text-xs text-muted-foreground block mb-1">Ciudad</label>
              <select
                value={selectedCityId}
                onChange={(e) => setSelectedCityId(e.target.value)}
                className="text-sm border rounded px-3 py-2 bg-background min-w-[160px]"
              >
                {activeCities.length === 0 && <option value="">No hay ciudades activas</option>}
                {activeCities.map((city: City) => (
                  <option key={city.id} value={city.id}>{city.name} {city.isTercerizada ? '🔶' : '🟢'}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">🆕 Máq. nuevas/mes<TipIcon tip="Máquinas nuevas a instalar este mes en esta ciudad" /></label>
              <input
                type="number" value={machinesInput} min={1} max={200}
                onChange={(e) => setMachinesInput(parseInt(e.target.value) || 10)}
                className="text-sm border rounded px-3 py-2 bg-background w-24 font-mono"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">⚙️ Máq. operativas<TipIcon tip="Total de máquinas ya instaladas y funcionando en esta ciudad (acumulado)" /></label>
              <input
                type="number" value={operativeMachines} min={0} max={5000}
                onChange={(e) => setOperativeMachines(parseInt(e.target.value) || 60)}
                className="text-sm border rounded px-3 py-2 bg-background w-24 font-mono"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">🔧 % mantenimiento<TipIcon tip="% de máquinas operativas que necesitan atención/servicio cada mes. Esto calcula las horas de técnico propio o el costo tercerizado." /></label>
              <input
                type="number" value={maintenancePct} min={0} max={100} step={1}
                onChange={(e) => setMaintenancePct(parseFloat(e.target.value) || 10)}
                className="text-sm border rounded px-3 py-2 bg-background w-24 font-mono"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Machine & Hours Stats Banner */}
      {selectedCityId && (
        <>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 dark:from-emerald-950/30 dark:to-emerald-900/20 border-emerald-200 dark:border-emerald-800">
            <CardContent className="p-4 text-center">
              <Activity className="w-5 h-5 text-emerald-500 mx-auto mb-1" />
              <p className="text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-300">{machinesInput}</p>
              <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">Máq. nuevas/mes</p>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100/50 dark:from-blue-950/30 dark:to-blue-900/20 border-blue-200 dark:border-blue-800">
            <CardContent className="p-4 text-center">
              <Cpu className="w-5 h-5 text-blue-500 mx-auto mb-1" />
              <p className="text-2xl font-bold font-mono text-blue-700 dark:text-blue-300">{formatNumber(operativeMachines)}</p>
              <p className="text-[10px] text-blue-600 dark:text-blue-400 font-medium">Máq. operativas</p>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-amber-50 to-amber-100/50 dark:from-amber-950/30 dark:to-amber-900/20 border-amber-200 dark:border-amber-800">
            <CardContent className="p-4 text-center">
              <AlertTriangle className="w-5 h-5 text-amber-500 mx-auto mb-1" />
              <p className="text-2xl font-bold font-mono text-amber-700 dark:text-amber-300">{maintenancePct}%</p>
              <p className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">% mantenimiento</p>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-red-50 to-red-100/50 dark:from-red-950/30 dark:to-red-900/20 border-red-200 dark:border-red-800">
            <CardContent className="p-4 text-center">
              <Wrench className="w-5 h-5 text-red-500 mx-auto mb-1" />
              <p className="text-2xl font-bold font-mono text-red-700 dark:text-red-300">{formatNumber(derivedStats.failingMachines)}</p>
              <p className="text-[10px] text-red-600 dark:text-red-400 font-medium">Visitas servicio/mes</p>
            </CardContent>
          </Card>
        </div>

        {/* Hours calculation detail */}
        <Card className="border-l-4 border-l-violet-400 bg-violet-50/30 dark:bg-violet-950/20">
          <CardContent className="pt-4 pb-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="font-semibold text-violet-700 dark:text-violet-300 mb-2 flex items-center gap-1.5">
                  <Users className="w-4 h-4" /> Si es PROPIO → Días de trabajo del técnico
                </p>
                <div className="space-y-1 text-xs text-muted-foreground">
                  <div className="flex justify-between"><span>📋 Instalaciones ({machinesInput} máq ÷ 3/día)</span><span className="font-mono font-semibold">{derivedStats.installDaysNeeded} días</span></div>
                  <div className="flex justify-between"><span>🔧 Servicio ({derivedStats.failingMachines} visitas ÷ 6/día)</span><span className="font-mono font-semibold">{derivedStats.serviceDaysNeeded} días</span></div>
                  <div className="border-t pt-1 flex justify-between font-semibold text-violet-700 dark:text-violet-300">
                    <span>Total días laborables necesarios</span>
                    <span className="font-mono">{derivedStats.totalDaysNeeded} días/mes</span>
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    {derivedStats.totalDaysNeeded > 22 ? '⚠️ Excede capacidad de 1 técnico (22 días/mes) → necesitás más personal' : '✅ Dentro de capacidad de 1 técnico (22 días/mes)'}
                  </p>
                </div>
              </div>
              <div>
                <p className="font-semibold text-orange-600 dark:text-orange-300 mb-2 flex items-center gap-1.5">
                  <Wrench className="w-4 h-4" /> Si es TERCERIZADO → Costo mensual
                </p>
                <div className="space-y-1 text-xs text-muted-foreground">
                  <div className="flex justify-between"><span>📋 Instalación ({machinesInput} × {formatEuro(c?.installationCostPerMachine ?? 45)})</span><span className="font-mono font-semibold">{formatEuro(derivedStats.outsourcedInstallCost)}</span></div>
                  <div className="flex justify-between"><span>🔧 Servicio ({derivedStats.serviceHoursMonth}h × {formatEuro(c?.outsourcedHourlyRate ?? 60)}/h)</span><span className="font-mono font-semibold">{formatEuro(derivedStats.outsourcedServiceCost)}</span></div>
                  <div className="border-t pt-1 flex justify-between font-semibold text-orange-600 dark:text-orange-300">
                    <span>Total tercerizado (sin km)</span>
                    <span className="font-mono">{formatEuro(derivedStats.outsourcedInstallCost + derivedStats.outsourcedServiceCost)}</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        </>
      )}

      {selectedCityId && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Own column */}
          <Card className="border-l-4 border-l-emerald-400">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="w-5 h-5 text-emerald-500" />
                Técnico Propio — {cityName}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {Object.entries(comparison.own).map(([label, val]) => (
                  <div key={label} className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">{label}</span>
                    <span className="font-mono font-semibold">{formatEuro(val ?? 0)}</span>
                  </div>
                ))}
                <div className="border-t pt-2 flex justify-between items-center text-sm font-bold">
                  <span className="text-emerald-600 dark:text-emerald-400">Total mensual propio</span>
                  <span className="font-mono text-lg text-emerald-600 dark:text-emerald-400">{formatEuro(ownTotal)}</span>
                </div>
                {operativeMachines > 0 && (
                  <p className="text-[10px] text-muted-foreground text-right">
                    Costo/máquina operativa: {formatEuro(ownTotal / operativeMachines)}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Outsourced column */}
          <Card className="border-l-4 border-l-orange-400">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Wrench className="w-5 h-5 text-orange-500" />
                Tercerizado — {cityName}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {Object.entries(comparison.outsourced).map(([label, val]) => (
                  <div key={label} className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">{label}</span>
                    <span className="font-mono font-semibold">{formatEuro(val ?? 0)}</span>
                  </div>
                ))}
                <div className="border-t pt-2 flex justify-between items-center text-sm font-bold">
                  <span className="text-orange-600 dark:text-orange-400">Total mensual tercerizado</span>
                  <span className="font-mono text-lg text-orange-600 dark:text-orange-400">{formatEuro(outsTotal)}</span>
                </div>
                {operativeMachines > 0 && (
                  <p className="text-[10px] text-muted-foreground text-right">
                    Costo/máquina operativa: {formatEuro(outsTotal / operativeMachines)}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Verdict */}
      {selectedCityId && (
        <Card className={`border-l-4 ${diff > 0 ? 'border-l-orange-400 bg-orange-50/30 dark:bg-orange-950/20' : 'border-l-emerald-400 bg-emerald-50/30 dark:bg-emerald-950/20'}`}>
          <CardContent className="pt-6">
            <div className="text-center space-y-2">
              <p className="text-lg font-bold">
                {diff > 0
                  ? `🔶 Tercerizado ahorra ${formatEuro(Math.abs(diff))}/mes en ${cityName}`
                  : `🟢 Propio ahorra ${formatEuro(Math.abs(diff))}/mes en ${cityName}`
                }
              </p>
              <p className="text-sm text-muted-foreground">
                Propio: {formatEuro(ownTotal)}/mes vs Tercerizado: {formatEuro(outsTotal)}/mes
                {' | '}
                Diferencia: {diff > 0 ? '+' : ''}{formatEuro(diff)} ({ownTotal > 0 ? ((diff / ownTotal) * 100).toFixed(1) : '0'}%)
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                📊 Con {formatNumber(operativeMachines)} máq. operativas y {maintenancePct}% mantenimiento → {formatNumber(derivedStats.failingMachines)} visitas servicio/mes
              </p>
              <p className="text-xs text-muted-foreground">
                💡 El costo tercerizado escala con el volumen de máquinas. A mayor volumen, la brecha puede cambiar.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
    </TooltipProvider>
  );
}