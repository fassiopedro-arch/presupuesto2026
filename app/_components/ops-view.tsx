'use client';

import { useState } from 'react';
import { ScenarioConfig, MonthlyOps, MONTHS, CountryId } from '@/lib/types';
import { COUNTRY_LABELS } from '@/lib/defaults';
import { formatEuro, formatNumber, getActiveCities, generateOpsReasoningMonth } from '@/lib/calculations';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MapPin, Users, Wrench, Car, Target, TrendingUp, AlertTriangle, HelpCircle, X, Info } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface OpsViewProps {
  region: 'andalusia' | 'resto';
  config: ScenarioConfig;
  ops: MonthlyOps[];
  machines: number[];
  activeCountry?: CountryId;
}

const ML = ['Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

export default function OpsView({ region, config, ops, machines, activeCountry = 'spain' }: OpsViewProps) {
  const isSpain = activeCountry === 'spain';
  const isAnd = region === 'andalusia';
  const cl = COUNTRY_LABELS[activeCountry];
  const themeColor = isSpain ? (isAnd ? 'emerald' : 'blue') : 'emerald';
  const title = isSpain ? (isAnd ? 'Operaciones Andalucía' : 'Operaciones Resto de España') : `Operaciones ${cl.flag} ${cl.name}`;
  const icon = isSpain ? (isAnd ? '🇲🇦' : '🇪🇸') : cl.flag;
  const [reasoningMonth, setReasoningMonth] = useState<number | null>(null);

  const c = config ?? {} as ScenarioConfig;
  const totalMachines = (machines ?? [])?.reduce?.((a: number, b: number) => a + (b ?? 0), 0) ?? 0;

  const rows = [
    { label: 'Objetivo máquinas', key: 'machineTarget', icon: Target, format: 'num', tip: `Objetivo mensual de la región según distribución del ${c.annualTarget ?? 0} anual (${isAnd ? c.andalusiaPercent : 100 - (c.andalusiaPercent ?? 0)}%)` },
    { label: 'Ciudades activas', key: 'citiesActive', icon: MapPin, format: 'num', tip: 'Nº de ciudades cuya fecha de apertura ya ha pasado ese mes' },
    { label: 'Máquinas/ciudad', key: 'machinesPerCity', icon: MapPin, format: 'num', tip: 'Objetivo mensual ÷ ciudades activas ese mes' },
    { label: 'Clientes a cerrar', key: 'clientsToClose', icon: Users, format: 'num', tip: `Objetivo máquinas ÷ close rate (${c.closeRate ?? 0}%)` },
    { label: 'Visitas requeridas', key: 'visitsRequired', icon: Users, format: 'num', tip: `Clientes a cerrar × visitas necesarias por cierre (${c.visitsPerDay ?? 0}/día × días)` },
    { label: 'Demos requeridas', key: 'demosRequired', icon: Users, format: 'num', tip: 'Visitas que se convierten en demos según tasa de conversión' },
    { label: 'Comerciales asignados', key: 'commercialsAssigned', icon: Users, format: 'num', highlight: true, tip: 'Comerciales con fecha de inicio activa para esta región en ese mes' },
    { label: 'Comerciales necesarios (ref)', key: 'commercialsNeeded', icon: Users, format: 'num', tip: `Visitas requeridas ÷ (${c.visitsPerDay ?? 0} visitas/día × días laborales)` },
    { label: 'Capacidad comercial', key: 'commercialCapacity', icon: TrendingUp, format: 'num', tip: `Comerciales asignados × ${c.machinesPerCommercial ?? 0} máq/comercial — capacidad teórica de la fuerza de ventas` },
    ...((isAnd || !isSpain) ? [{ label: 'Técnicos propios activos', key: 'techOwn', icon: Wrench, format: 'num' as const, highlight: true, tip: `Técnicos propios con fecha de inicio activa para ${isSpain ? 'Andalucía' : cl.name}` }] : []),
    { label: 'Técnicos requeridos total', key: 'techRequired', icon: Wrench, format: 'num', tip: `Máquinas acumuladas ÷ ${c.machinesPerTechnician ?? 0} máq/técnico` },
    { label: 'Técnicos tercerizados', key: 'techOutsourced', icon: Wrench, format: 'num', tip: 'Técnicos requeridos − técnicos propios = técnicos a externalizar' },
    { label: 'Vehículos comerciales', key: 'vehiclesCommercial', icon: Car, format: 'num', tip: 'Suma de autos asignados a ciudades activas de esta región' },
    ...((isAnd || !isSpain) ? [{ label: 'Furgonetas técnicas', key: 'vansRequired', icon: Car, format: 'num' as const, tip: `Suma de furgonetas asignadas a ciudades activas de ${isSpain ? 'Andalucía' : cl.name}` }] : []),
    { label: 'Valor contractual generado', key: 'contractValueGenerated', icon: TrendingUp, format: 'euro', tip: 'Máquinas nuevas del mes × precio neto mensual × meses contrato' },
  ];

  const reasoningLines = reasoningMonth !== null
    ? generateOpsReasoningMonth(config, ops, machines, region, reasoningMonth)
    : [];

  return (
    <TooltipProvider delayDuration={150}>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <span className="text-3xl">{icon}</span>
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight">{title}</h2>
            <p className="text-sm text-muted-foreground">Total planificado: {formatNumber(totalMachines)} máquinas • <span className="text-primary">ℹ️ Hover sobre indicadores para explicaciones</span></p>
          </div>
        </div>

        {/* Reasoning popup */}
        {reasoningMonth !== null && (
          <Card className="border-2 border-blue-300 shadow-xl animate-in fade-in slide-in-from-top-2 duration-200">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-blue-500" />
                Análisis detallado – {MONTHS[reasoningMonth]}
              </CardTitle>
              <button
                onClick={() => setReasoningMonth(null)}
                className="p-1 rounded-lg hover:bg-muted transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-4 max-h-[400px] overflow-y-auto">
                {reasoningLines.map((line, i) => (
                  <p key={i} className={`text-sm ${
                    line.startsWith('📅') ? 'font-bold text-base mb-1' :
                    line.startsWith('🎯') || line.startsWith('👥') || line.startsWith('🔧') || line.startsWith('💰') || line.startsWith('📍') ? 'font-semibold mt-3 mb-1' :
                    line.startsWith('⚠️') ? 'text-amber-600 font-medium bg-amber-50 dark:bg-amber-900/20 px-2 py-1 rounded mt-1' :
                    line.startsWith('✅') ? 'text-emerald-600 font-medium bg-emerald-50 dark:bg-emerald-900/20 px-2 py-1 rounded mt-1' :
                    line.startsWith('→') ? 'text-muted-foreground ml-4' :
                    line.startsWith('  •') ? 'text-muted-foreground ml-6' :
                    line === '' ? 'h-2' :
                    'text-foreground'
                  }`}>
                    {line || ' '}
                  </p>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="sticky left-0 bg-card z-10 min-w-[200px]">Indicador</TableHead>
                    {ML?.map?.((m: string, mi: number) => (
                      <TableHead key={m} className="text-center text-xs font-semibold min-w-[80px]">
                        <div className="flex items-center justify-center gap-1">
                          {m}
                          <button
                            onClick={() => setReasoningMonth(reasoningMonth === mi ? null : mi)}
                            className={`p-0.5 rounded-full transition-colors ${reasoningMonth === mi ? 'bg-blue-100 text-blue-600' : 'hover:bg-muted text-muted-foreground hover:text-foreground'}`}
                            title={`Ver análisis de ${m}`}
                          >
                            <HelpCircle className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </TableHead>
                    )) ?? []}
                    <TableHead className="text-center text-xs font-bold bg-muted min-w-[80px]">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows?.map?.((row: any) => {
                    const Icon = row?.icon;
                    const values = (ops ?? [])?.map?.((o: any) => (o as any)?.[row?.key] ?? 0) ?? [];
                    const total = values?.reduce?.((a: number, b: number) => a + (b ?? 0), 0) ?? 0;

                    return (
                      <TableRow key={row?.key} className={row?.highlight ? `bg-${themeColor}-50/50` : ''}>
                        <TableCell className="sticky left-0 bg-card z-10">
                          {row?.tip ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <div className="flex items-center gap-2 cursor-help">
                                  {Icon && <Icon className={`w-4 h-4 text-${themeColor}-500`} />}
                                  <span className="text-xs font-medium border-b border-dashed border-muted-foreground/30 hover:border-primary/60 transition-colors">{row?.label ?? ''}</span>
                                  <Info className="w-3 h-3 text-muted-foreground/40 flex-shrink-0" />
                                </div>
                              </TooltipTrigger>
                              <TooltipContent side="right" className="max-w-xs">
                                <p className="text-xs font-medium mb-1">{row?.label}</p>
                                <p className="text-xs text-muted-foreground">{row?.tip}</p>
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            <div className="flex items-center gap-2">
                              {Icon && <Icon className={`w-4 h-4 text-${themeColor}-500`} />}
                              <span className="text-xs font-medium">{row?.label ?? ''}</span>
                            </div>
                          )}
                        </TableCell>
                        {values?.map?.((v: number, i: number) => {
                          const prevVal = i > 0 ? (values?.[i - 1] ?? 0) : 0;
                          const jumped = row?.highlight && v > prevVal && i > 0;
                          return (
                            <TableCell key={i} className={`text-center ${reasoningMonth === i ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''} cursor-help`}
                              title={row?.tip ? `${row.label}: ${row.tip}` : undefined}>
                              <div className="flex items-center justify-center gap-1">
                                <span className={`text-xs font-mono ${row?.highlight ? 'font-bold' : ''}`}>
                                  {row?.format === 'euro' ? formatEuro(v ?? 0) : formatNumber(v ?? 0)}
                                </span>
                                {jumped && (
                                  <Tooltip>
                                    <TooltipTrigger>
                                      <AlertTriangle className="w-3 h-3 text-amber-500" />
                                    </TooltipTrigger>
                                    <TooltipContent><p className="text-xs">Nueva contratación necesaria</p></TooltipContent>
                                  </Tooltip>
                                )}
                              </div>
                            </TableCell>
                          );
                        }) ?? []}
                        <TableCell className="text-center bg-muted/50 cursor-help"
                          title={row?.tip ? `TOTAL ${row.label}: ${row.tip}` : undefined}>
                          <span className="text-xs font-mono font-bold">
                            {row?.format === 'euro' ? formatEuro(total) : formatNumber(row?.key?.includes?.('Active') || row?.key?.includes?.('Needed') || row?.key?.includes?.('Required') ? Math.max(...(values ?? [0])) : total)}
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  }) ?? []}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* City detail */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <MapPin className={`w-5 h-5 text-${themeColor}-500`} /> Detalle por Ciudades
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="sticky left-0 bg-card z-10">Ciudad</TableHead>
                    <TableHead title="Mes en que la ciudad comienza a operar">Apertura</TableHead>
                    <TableHead title="Coste fijo mensual de la ciudad: almacén/depósito + internet + electricidad + vivienda (si aplica)">Costo/mes</TableHead>
                    {ML?.map?.((m: string) => (
                      <TableHead key={m} className="text-center text-xs">{m}</TableHead>
                    )) ?? []}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(config?.cities ?? [])?.filter?.((ct: any) => ct?.region === region)?.map?.((city: any) => (
                    <TableRow key={city?.id}>
                      <TableCell className="sticky left-0 bg-card z-10 font-medium text-sm">{city?.name ?? ''}</TableCell>
                      <TableCell className="text-xs">{(city?.openMonth ?? -1) >= 0 ? ML?.[city?.openMonth] ?? '-' : 'Inactiva'}</TableCell>
                      <TableCell className="text-xs font-mono cursor-help" title={`Desglose: ${city?.isPrincipal ? `Almacén ${formatEuro((city?.warehouses ?? 0) * (city?.warehouseCost ?? 0))}` : `Depósito ${formatEuro((city?.depositos ?? 0) * (city?.depositoCost ?? 0))}`} + Internet ${formatEuro(city?.internetCost ?? 0)} + Luz ${formatEuro(city?.electricityCost ?? 0)}${city?.apartmentEnabled ? ` + Piso ${formatEuro(city?.apartmentCost ?? 0)}` : ''}`}>{formatEuro(
                        (city?.isPrincipal ? (city?.warehouses ?? 0) * (city?.warehouseCost ?? 0) : (city?.depositos ?? 0) * (city?.depositoCost ?? 0))
                        + (city?.internetCost ?? 0) + (city?.electricityCost ?? 0)
                        + (city?.apartmentEnabled ? (city?.apartmentCost ?? 0) : 0)
                      )}</TableCell>
                      {ML?.map?.((_: string, i: number) => (
                        <TableCell key={i} className="text-center">
                          {(city?.openMonth ?? -1) >= 0 && (city?.openMonth ?? -1) <= i ? (
                            <span className={`inline-block w-5 h-5 rounded-full bg-${themeColor}-100 text-${themeColor}-700 text-[10px] leading-5 font-bold`}>✓</span>
                          ) : (
                            <span className="text-gray-300">–</span>
                          )}
                        </TableCell>
                      )) ?? []}
                    </TableRow>
                  )) ?? []}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </TooltipProvider>
  );
}
