'use client';

import { useState } from 'react';
import { ScenarioConfig, MonthlyOps, MonthlyFinancials, MONTHS, CountryId } from '@/lib/types';
import { COUNTRY_LABELS } from '@/lib/defaults';
import { formatEuro } from '@/lib/calculations';
import { generateExcelExport } from '@/lib/excel-export';
import { generateGlobalExcelExport } from '@/lib/excel-export-global';
import { getMonthlyMachines } from '@/lib/calculations';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { FileSpreadsheet, Download, LayoutGrid, FileText, Info, Globe, MapPin } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import ExcelFinanceView from './excel-finance-view';

interface FinancialSummaryProps {
  config: ScenarioConfig;
  financials: MonthlyFinancials[];
  opsAnd: MonthlyOps[];
  opsResto: MonthlyOps[];
  regionFilter?: 'total' | 'andalusia' | 'resto';
  activeCountry?: CountryId;
}

const ML = ['Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

export default function FinancialSummary({ config, financials, opsAnd, opsResto, regionFilter = 'total', activeCountry = 'spain' }: FinancialSummaryProps) {
  const [viewMode, setViewMode] = useState<'abacus' | 'excel'>('abacus');
  const regionView = regionFilter;
  const sumField = (field: keyof MonthlyFinancials) =>
    (financials ?? [])?.reduce?.((s: number, f: any) => s + ((f as any)?.[field] ?? 0), 0) ?? 0;

  const c = config ?? {} as ScenarioConfig;

  type RowDef = { label: string; field?: keyof MonthlyFinancials; isHeader?: boolean; isTotal?: boolean; indent?: number; className?: string; tip?: string };
  const rows: RowDef[] = [
    { label: 'GASTO TOTAL', isHeader: true, field: 'totalCosts', className: 'bg-red-50 dark:bg-red-950/20 font-bold', tip: 'Suma de todos los gastos operativos' },
    { label: '1. Personal', isHeader: true, className: 'bg-muted/50 font-semibold', tip: 'Sueldos, comisiones y cargas sociales' },
    { label: 'Sueldos comerciales', field: 'salaryCommercials', indent: 1, tip: `${c.baseSalaryCommercial ?? 0}€/mes × nº comerciales activos` },
    { label: 'Sueldos técnicos propios', field: 'salaryTechnicians', indent: 1, tip: `${c.baseSalaryTechnician ?? 0}€/mes × nº técnicos activos` },
    { label: 'Comisiones comerciales', field: 'commissionCommercials', indent: 1, tip: `${c.commissionCommercialPct ?? 0}% sobre valor contractual` },
    { label: 'Comisiones técnicas', field: 'commissionTechnicians', indent: 1, tip: 'Comisión individual por técnico (activable por persona)' },
    { label: 'Bonos técnicos', field: 'techBonusCosts', indent: 1, tip: 'Bonos por escalas de máquinas acumuladas' },
    { label: 'Cargas sociales', field: 'socialCharges', indent: 1, tip: `${c.socialChargesPctDefault ?? 33}% por defecto (personalizable por persona)` },
    { label: '2. Viajes Apertura', isHeader: true, className: 'bg-muted/50 font-semibold', tip: 'Costos de apertura de ciudades (propias vs tercerizadas)' },
    { label: 'Vuelos aperturas', field: 'flights', indent: 1, tip: 'Propias + tercerizadas con costos diferenciados' },
    { label: 'Alquiler auto aperturas', field: 'carRentals', indent: 1 },
    { label: 'Taxi/Hotel/Otros', field: 'taxiHotelOther', indent: 1 },
    { label: '3. Vehículos', isHeader: true, className: 'bg-muted/50 font-semibold' },
    { label: 'Adquisición autos', field: 'acquisitionCars', indent: 1, tip: `Vehículos nuevos × ${formatEuro(c.carPurchasePrice ?? 0)}` },
    { label: 'Adquisición furgonetas', field: 'acquisitionVans', indent: 1, tip: `Vehículos nuevos × ${formatEuro(c.vanPurchasePrice ?? 0)}` },
    { label: 'Mantenimiento total', field: 'maintenanceVehicles', indent: 1 },
    { label: 'Combustible', field: 'fuelVehicles', indent: 1 },
    { label: 'Peajes', field: 'tollVehicles', indent: 1 },
    { label: 'Parking', field: 'parkingVehicles', indent: 1 },
    { label: '4. Instalaciones', isHeader: true, className: 'bg-muted/50 font-semibold' },
    { label: 'Alquileres', field: 'facilityCosts', indent: 1 },
    { label: 'Suministros', field: 'facilityUtilities', indent: 1 },
    { label: 'Vivienda', field: 'housingCosts', indent: 1 },
    { label: '5. Costos Técnicos', isHeader: true, className: 'bg-muted/50 font-semibold' },
    { label: 'Formación', field: 'trainingCosts', indent: 1 },
    { label: 'Instalación', field: 'installationCosts', indent: 1 },
    { label: 'Mtto. tercerizado', field: 'outsourcedMaintenanceCosts', indent: 1 },
    { label: 'Km tercerizados', field: 'outsourcedKmCosts', indent: 1, tip: 'Km por instalación/servicio × costo/km' },
    { label: 'Consumibles técnicos', field: 'consumablesCosts', indent: 1, tip: 'Blem, franela, papel, bombas, corchos, cinta según desgaste' },
    { label: '6. Extras Empleados', isHeader: true, className: 'bg-muted/50 font-semibold' },
    { label: 'Herramientas', field: 'toolsCosts', indent: 1, tip: 'Kit nuevo + renovación semestral' },
    { label: 'Ropa de trabajo', field: 'clothingCosts', indent: 1 },
    { label: '7. Viajes Personal', isHeader: true, className: 'bg-muted/50 font-semibold' },
    { label: 'Viajes personal', field: 'personnelTravelCosts', indent: 1 },
    { label: 'Viajes Fran', field: 'franTravelCosts', indent: 1, tip: 'Hotel+comida+transporte+auto alquiler+peajes+gasolina+parking' },
    { label: 'Autocaravana', field: 'motorhomeCosts', indent: 1 },
    { label: '8. Revenue', isHeader: true, className: 'bg-emerald-50 dark:bg-emerald-950/20 font-semibold' },
    { label: 'Ventas (one-time)', field: 'revenueSales', indent: 1, className: 'text-emerald-700 dark:text-emerald-400' },
    { label: 'Ingreso mensual recurrente', field: 'revenueMonthly', indent: 1, className: 'text-emerald-700 dark:text-emerald-400 font-semibold' },
    { label: 'Valor contractual', field: 'contractValue', indent: 1, className: 'text-emerald-600 dark:text-emerald-400' },
    { label: 'Máq. vendidas', field: 'machinesSold', indent: 1 },
    { label: 'Máq. renta', field: 'machinesRented', indent: 1 },
    { label: 'Base renta acumulada', field: 'cumulativeRentalMachines', indent: 1 },
    { label: '9. Margen', isHeader: true, className: 'bg-blue-50 dark:bg-blue-950/20 font-semibold' },
    { label: 'Margen neto', field: 'margin', indent: 1 },
    { label: 'Margen %', field: 'marginPct', indent: 1 },
  ];

  const handleExport = () => { generateExcelExport(config, financials, opsAnd, opsResto); };
  const handleExportGlobal = () => {
    const machines = getMonthlyMachines(config);
    generateGlobalExcelExport(config, financials, opsAnd, opsResto, machines.andalusia, machines.resto);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <FileSpreadsheet className="w-7 h-7 text-primary" />
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight">Resumen Financiero</h2>
            <p className="text-sm text-muted-foreground">Presupuesto Chill It España 2026 – Abril a Diciembre</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {/* Region filter now controlled globally from KPI header */}
          <div className="flex bg-muted rounded-lg p-0.5">
            <button onClick={() => setViewMode('abacus')} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${viewMode === 'abacus' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
              <LayoutGrid className="w-3.5 h-3.5" /> Abacus
            </button>
            <button onClick={() => setViewMode('excel')} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${viewMode === 'excel' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
              <FileText className="w-3.5 h-3.5" /> Excel
            </button>
          </div>
          <Button variant="outline" size="sm" onClick={handleExport} className="gap-1.5"><Download className="w-4 h-4" /> Exportar</Button>
          <Button variant="outline" size="sm" onClick={handleExportGlobal} className="gap-1.5 border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-400 dark:hover:bg-violet-950/30"><FileSpreadsheet className="w-4 h-4" /> Formato Global</Button>
        </div>
      </div>

      {/* Region summary cards (point 18) */}
      {regionView !== 'total' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className={`border-l-4 ${regionView === 'andalusia' ? 'border-l-emerald-400' : 'border-l-blue-400'}`}>
            <CardContent className="pt-4">
              <p className="text-xs text-muted-foreground">Costos {regionView === 'andalusia' ? 'Andalucía' : 'Resto'}</p>
              <p className="text-lg font-bold font-mono text-red-600 dark:text-red-400">{formatEuro(sumField(regionView === 'andalusia' ? 'costsAndalusia' : 'costsResto'))}</p>
            </CardContent>
          </Card>
          <Card className={`border-l-4 ${regionView === 'andalusia' ? 'border-l-emerald-400' : 'border-l-blue-400'}`}>
            <CardContent className="pt-4">
              <p className="text-xs text-muted-foreground">Revenue {regionView === 'andalusia' ? 'Andalucía' : 'Resto'}</p>
              <p className="text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400">{formatEuro(sumField(regionView === 'andalusia' ? 'revenueAndalusia' : 'revenueResto'))}</p>
            </CardContent>
          </Card>
          <Card className={`border-l-4 ${regionView === 'andalusia' ? 'border-l-emerald-400' : 'border-l-blue-400'}`}>
            <CardContent className="pt-4">
              <p className="text-xs text-muted-foreground">Margen {regionView === 'andalusia' ? 'Andalucía' : 'Resto'}</p>
              {(() => {
                const rev = sumField(regionView === 'andalusia' ? 'revenueAndalusia' : 'revenueResto');
                const cost = sumField(regionView === 'andalusia' ? 'costsAndalusia' : 'costsResto');
                const m = rev - cost;
                return <p className={`text-lg font-bold font-mono ${m >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>{formatEuro(m)}</p>;
              })()}
            </CardContent>
          </Card>
        </div>
      )}

      {viewMode === 'excel' ? (
        <ExcelFinanceView config={config} financials={financials} opsAnd={opsAnd} opsResto={opsResto} />
      ) : (
      <TooltipProvider delayDuration={150}>
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="sticky left-0 bg-card z-10 min-w-[220px]">Concepto</TableHead>
                  {ML?.map?.((m: string) => (
                    <TableHead key={m} className="text-center text-xs font-semibold min-w-[90px]">{m}</TableHead>
                  )) ?? []}
                  <TableHead className="text-center text-xs font-bold bg-muted min-w-[100px]">TOTAL</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows?.map?.((row: RowDef, ri: number) => {
                  const values = row?.field
                    ? (financials ?? [])?.map?.((f: any) => (f as any)?.[row?.field as string] ?? 0) ?? []
                    : [];
                  const total = row?.field ? sumField(row.field) : 0;
                  const isPct = row?.field === 'marginPct';
                  const isCount = row?.field === 'machinesSold' || row?.field === 'machinesRented' || row?.field === 'cumulativeRentalMachines';

                  return (
                    <TableRow key={ri} className={row?.className ?? ''}>
                      <TableCell className={`sticky left-0 bg-card z-10 text-xs ${row?.isHeader && !row?.field ? 'font-bold' : ''}`}
                        style={{ paddingLeft: `${((row?.indent ?? 0) * 16) + 12}px` }}>
                        {row?.tip ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="cursor-help border-b border-dashed border-muted-foreground/30 hover:border-primary/60 transition-colors inline-flex items-center gap-1">
                                {row?.label ?? ''}
                                <Info className="w-3 h-3 text-muted-foreground/40" />
                              </span>
                            </TooltipTrigger>
                            <TooltipContent side="right" className="max-w-xs">
                              <p className="text-xs">{row?.tip}</p>
                            </TooltipContent>
                          </Tooltip>
                        ) : (
                          <span>{row?.label ?? ''}</span>
                        )}
                      </TableCell>
                      {row?.field ? (
                        <>
                          {values?.map?.((v: number, i: number) => (
                            <TableCell key={i} className={`text-center text-xs font-mono ${(v ?? 0) < 0 ? 'text-red-500' : ''}`}>
                              {isPct ? `${(v ?? 0)?.toFixed?.(1) ?? '0.0'}%` : isCount ? Math.round(v ?? 0).toLocaleString('es-ES') : formatEuro(v ?? 0)}
                            </TableCell>
                          )) ?? []}
                          <TableCell className={`text-center text-xs font-mono font-bold bg-muted/50 ${(total ?? 0) < 0 ? 'text-red-500' : ''}`}>
                            {isPct ? `${(financials ?? [])?.length > 0 ? ((sumField('margin') / (sumField('revenueMonthly') || 1)) * 100)?.toFixed?.(1) ?? '0.0' : '0.0'}%` : isCount ? Math.round(total).toLocaleString('es-ES') : formatEuro(total)}
                          </TableCell>
                        </>
                      ) : (
                        <>
                          {ML?.map?.((m: string) => <TableCell key={m} />)}
                          <TableCell />
                        </>
                      )}
                    </TableRow>
                  );
                }) ?? []}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      </TooltipProvider>
      )}
    </div>
  );
}