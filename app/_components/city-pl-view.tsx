'use client';

import { useMemo } from 'react';
import { ScenarioConfig, MonthlyFinancials, MonthlyOps, City, Commercial, Technician } from '@/lib/types';
import { getActiveCities, getActiveCommercials, getActiveTechnicians, formatEuro } from '@/lib/calculations';
import { Card, CardContent } from '@/components/ui/card';
import { TrendingUp } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface CityPLViewProps {
  config: ScenarioConfig;
  financials: MonthlyFinancials[];
  regionFilter?: 'total' | 'andalusia' | 'resto';
}

// Point 25: Include ALL recurring costs (tech salary, van costs, etc.)
export default function CityPLView({ config, financials, regionFilter = 'total' }: CityPLViewProps) {
  const cityPL = useMemo(() => {
    const results: { city: City; revenue: number; facilityCost: number; personnelCost: number; vehicleCost: number; otherCost: number; totalCosts: number; contribution: number; activeMonths: number; detail: string }[] = [];
    const c = config ?? {} as ScenarioConfig;
    const defaultSocial = (c?.socialChargesPctDefault ?? 33) / 100;
    const amortMonths = (c?.amortizationMonths ?? 0) || 1;

    for (const city of (c?.cities ?? [])) {
      if ((city?.openMonth ?? -1) < 0) continue;
      let revenue = 0;
      let facilityCost = 0;
      let personnelCost = 0;
      let vehicleCost = 0;
      let otherCost = 0;
      let activeMonths = 0;

      for (let m = 0; m < 9; m++) {
        if (m < (city?.openMonth ?? 99)) continue;
        activeMonths++;
        const region = city?.region ?? 'andalusia';

        // Facility costs
        const fac = city?.isPrincipal
          ? (city?.warehouses ?? 0) * (city?.warehouseCost ?? 0)
          : (city?.depositos ?? 0) * (city?.depositoCost ?? 0);
        facilityCost += fac + (city?.internetCost ?? 0) + (city?.electricityCost ?? 0) + (city?.apartmentEnabled ? (city?.apartmentCost ?? 0) : 0);

        // Personnel assigned to this city
        const comsHere = (c?.commercials ?? [])?.filter?.((co: Commercial) =>
          co?.active && (co?.startMonth ?? 99) <= m && (co?.cityIds ?? (co?.cityId ? [co.cityId] : [])).includes(city?.id)
        ) ?? [];
        const techsHere = (c?.technicians ?? [])?.filter?.((t: Technician) =>
          t?.active && (t?.startMonth ?? 99) <= m && (t?.cityIds ?? (t?.cityId ? [t.cityId] : [])).includes(city?.id)
        ) ?? [];

        // Salaries + social charges
        const comSalaries = comsHere.length * (c?.baseSalaryCommercial ?? 0);
        const techSalaries = techsHere.length * (c?.baseSalaryTechnician ?? 0);
        const socialCom = comsHere?.reduce?.((s: number, co: Commercial) => s + (c?.baseSalaryCommercial ?? 0) * ((co?.socialChargesPct ?? c?.socialChargesPctDefault ?? 33) / 100), 0) ?? 0;
        const socialTech = techsHere?.reduce?.((s: number, t: Technician) => s + (c?.baseSalaryTechnician ?? 0) * ((t?.socialChargesPct ?? c?.socialChargesPctDefault ?? 33) / 100), 0) ?? 0;
        personnelCost += comSalaries + techSalaries + socialCom + socialTech;

        // Vehicle costs for this city
        const cars = city?.carsAssigned ?? 0;
        const vans = city?.vansAssigned ?? 0;
        const carAmort = (c?.amortizationMonths ?? 0) > 0 ? cars * (c?.carPurchasePrice ?? 0) / amortMonths : 0;
        const vanAmort = (c?.amortizationMonths ?? 0) > 0 ? vans * (c?.vanPurchasePrice ?? 0) / amortMonths : 0;
        const carOps = cars * ((c?.fuelMonthlyCar ?? 0) + (c?.tollMonthlyCar ?? 0) + (c?.parkingMonthlyCar ?? 0));
        const vanOps = vans * ((c?.fuelMonthlyVan ?? 0) + (c?.tollMonthlyVan ?? 0) + (c?.parkingMonthlyVan ?? 0));
        vehicleCost += carAmort + vanAmort + carOps + vanOps;

        // Revenue attribution
        const activeCities = getActiveCities(c, m, region);
        const totalWeight = activeCities?.reduce?.((s: number, ct: City) => s + (ct?.weight ?? 1), 0) ?? 0;
        const cityPct = totalWeight > 0 ? (city?.weight ?? 1) / totalWeight : 0;
        const regionRevenue = region === 'andalusia'
          ? ((financials ?? [])?.[m]?.revenueMonthly ?? 0) * ((c?.andalusiaPercent ?? 30) / 100)
          : ((financials ?? [])?.[m]?.revenueMonthly ?? 0) * (1 - (c?.andalusiaPercent ?? 30) / 100);
        revenue += regionRevenue * cityPct;
      }

      const totalCosts = facilityCost + personnelCost + vehicleCost + otherCost;
      const contribution = revenue - totalCosts;

      results.push({
        city,
        revenue: Math.round(revenue),
        facilityCost: Math.round(facilityCost),
        personnelCost: Math.round(personnelCost),
        vehicleCost: Math.round(vehicleCost),
        otherCost: Math.round(otherCost),
        totalCosts: Math.round(totalCosts),
        contribution: Math.round(contribution),
        activeMonths,
        detail: `Personal: ${formatEuro(personnelCost)} | Instalaciones: ${formatEuro(facilityCost)} | Vehículos: ${formatEuro(vehicleCost)}`,
      });
    }
    return results?.sort?.((a: any, b: any) => (b?.contribution ?? 0) - (a?.contribution ?? 0)) ?? [];
  }, [config, financials]);

  const totalRev = cityPL?.reduce?.((s: number, c: any) => s + (c?.revenue ?? 0), 0) ?? 0;
  const totalCost = cityPL?.reduce?.((s: number, c: any) => s + (c?.totalCosts ?? 0), 0) ?? 0;
  const totalContrib = cityPL?.reduce?.((s: number, c: any) => s + (c?.contribution ?? 0), 0) ?? 0;

  return (
    <TooltipProvider delayDuration={150}>
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <TrendingUp className="w-7 h-7 text-primary" />
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">P&L por Ciudad</h2>
          <p className="text-sm text-muted-foreground">Revenue ponderado vs <strong>todos</strong> los costos directos: personal + vehículos + instalaciones</p>
        </div>
      </div>

      {cityPL?.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No hay ciudades activas. Activa ciudades en Configuración.</CardContent></Card>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-3 text-xs text-muted-foreground">Ciudad</th>
                    <th className="text-center py-2 px-3 text-xs text-muted-foreground">Región</th>
                    <th className="text-center py-2 px-3 text-xs text-muted-foreground">Meses</th>
                    <th className="text-right py-2 px-3 text-xs text-emerald-600 dark:text-emerald-400">Revenue</th>
                    <th className="text-right py-2 px-3 text-xs text-red-600 dark:text-red-400">Personal</th>
                    <th className="text-right py-2 px-3 text-xs text-red-600 dark:text-red-400">Instal.</th>
                    <th className="text-right py-2 px-3 text-xs text-red-600 dark:text-red-400">Vehículos</th>
                    <th className="text-right py-2 px-3 text-xs text-red-600 dark:text-red-400 font-bold">Total</th>
                    <th className="text-right py-2 px-3 text-xs text-muted-foreground font-bold">Contribución</th>
                    <th className="text-center py-2 px-3 text-xs text-muted-foreground">Margen</th>
                  </tr>
                </thead>
                <tbody>
                  {cityPL?.map?.((row: any) => {
                    const marginPct = (row?.revenue ?? 0) > 0 ? ((row?.contribution ?? 0) / (row?.revenue ?? 1) * 100) : 0;
                    return (
                      <tr key={row?.city?.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-3 font-medium">
                          {row?.city?.name ?? ''}
                          {row?.city?.isTercerizada && <span className="ml-1 text-[9px] text-orange-500">🔶 3º</span>}
                        </td>
                        <td className="text-center py-3 px-3">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full ${row?.city?.region === 'andalusia' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-blue-500/10 text-blue-700 dark:text-blue-300'}`}>
                            {row?.city?.region === 'andalusia' ? 'And.' : 'Resto'}
                          </span>
                        </td>
                        <td className="text-center py-3 px-3 font-mono text-xs">{row?.activeMonths ?? 0}</td>
                        <td className="text-right py-3 px-3 font-mono text-xs text-emerald-600 dark:text-emerald-400">{formatEuro(row?.revenue ?? 0)}</td>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <td className="text-right py-3 px-3 font-mono text-xs text-red-600 dark:text-red-400 cursor-help">{formatEuro(row?.personnelCost ?? 0)}</td>
                          </TooltipTrigger>
                          <TooltipContent><p className="text-xs">Sueldos + cargas sociales del personal asignado a esta ciudad</p></TooltipContent>
                        </Tooltip>
                        <td className="text-right py-3 px-3 font-mono text-xs text-red-600 dark:text-red-400">{formatEuro(row?.facilityCost ?? 0)}</td>
                        <td className="text-right py-3 px-3 font-mono text-xs text-red-600 dark:text-red-400">{formatEuro(row?.vehicleCost ?? 0)}</td>
                        <td className="text-right py-3 px-3 font-mono text-xs text-red-600 dark:text-red-400 font-bold">{formatEuro(row?.totalCosts ?? 0)}</td>
                        <td className={`text-right py-3 px-3 font-mono text-xs font-bold ${(row?.contribution ?? 0) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                          {formatEuro(row?.contribution ?? 0)}
                        </td>
                        <td className="text-center py-3 px-3">
                          <span className={`font-mono text-[10px] px-2 py-0.5 rounded-full ${marginPct >= 0 ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-red-500/10 text-red-700 dark:text-red-300'}`}>
                            {marginPct?.toFixed?.(0) ?? '0'}%
                          </span>
                        </td>
                      </tr>
                    );
                  }) ?? []}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 font-bold">
                    <td className="py-3 px-3" colSpan={3}>Total</td>
                    <td className="text-right py-3 px-3 font-mono text-xs text-emerald-600 dark:text-emerald-400">{formatEuro(totalRev)}</td>
                    <td className="text-right py-3 px-3 font-mono text-xs text-red-600 dark:text-red-400">{formatEuro(cityPL?.reduce?.((s: number, r: any) => s + (r?.personnelCost ?? 0), 0) ?? 0)}</td>
                    <td className="text-right py-3 px-3 font-mono text-xs text-red-600 dark:text-red-400">{formatEuro(cityPL?.reduce?.((s: number, r: any) => s + (r?.facilityCost ?? 0), 0) ?? 0)}</td>
                    <td className="text-right py-3 px-3 font-mono text-xs text-red-600 dark:text-red-400">{formatEuro(cityPL?.reduce?.((s: number, r: any) => s + (r?.vehicleCost ?? 0), 0) ?? 0)}</td>
                    <td className="text-right py-3 px-3 font-mono text-xs text-red-600 dark:text-red-400 font-bold">{formatEuro(totalCost)}</td>
                    <td className={`text-right py-3 px-3 font-mono text-xs ${totalContrib >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>{formatEuro(totalContrib)}</td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
            <p className="text-[10px] text-muted-foreground mt-4">
              * Revenue = ingreso regional × (peso ciudad / suma pesos activos). Costos incluyen: personal (sueldo+CS), instalaciones (almacén/depósito+servicios+vivienda), vehículos (amortización+combustible+peajes+parking).
            </p>
          </CardContent>
        </Card>
      )}
    </div>
    </TooltipProvider>
  );
}