'use client';

import { useMemo, useCallback, useState } from 'react';
import { ScenarioConfig, MonthlyOps, MonthlyFinancials } from '@/lib/types';
import { formatEuro, getActiveCities } from '@/lib/calculations';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, Copy, TrendingUp, TrendingDown, Target, DollarSign, Users, BarChart3, Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { CountryId } from '@/lib/types';

interface ExecutiveSummaryProps {
  config: ScenarioConfig;
  financials: MonthlyFinancials[];
  opsAnd: MonthlyOps[];
  opsResto: MonthlyOps[];
  machines: { andalusia: number[]; resto: number[] };
  activeCountry?: CountryId;
}

const ML = ['Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

export default function ExecutiveSummary({ config, financials, opsAnd, opsResto, machines, activeCountry = 'spain' }: ExecutiveSummaryProps) {
  const data = useMemo(() => {
    const c = config ?? {} as ScenarioConfig;
    const totalRev = (financials ?? [])?.reduce?.((s: number, f: any) => s + (f?.revenueMonthly ?? 0), 0) ?? 0;
    const totalCost = (financials ?? [])?.reduce?.((s: number, f: any) => s + (f?.totalCosts ?? 0), 0) ?? 0;
    const totalMargin = totalRev - totalCost;
    const marginPct = totalRev > 0 ? (totalMargin / totalRev * 100) : 0;

    const totalMachines = ((machines?.andalusia ?? [])?.reduce?.((a: number, b: number) => a + (b ?? 0), 0) ?? 0) + ((machines?.resto ?? [])?.reduce?.((a: number, b: number) => a + (b ?? 0), 0) ?? 0);

    let cumRev = 0;
    let cumCost = 0;
    let minCF = 0;
    let breakEvenMonth = -1;
    for (let i = 0; i < 9; i++) {
      cumRev += (financials ?? [])?.[i]?.revenueMonthly ?? 0;
      cumCost += (financials ?? [])?.[i]?.totalCosts ?? 0;
      const cf = cumRev - cumCost;
      if (cf < minCF) minCF = cf;
      if (breakEvenMonth === -1 && cf >= 0) breakEvenMonth = i;
    }

    const peakComm = Math.max(0, ...((opsAnd ?? [])?.map?.((o: any, i: number) => (o?.commercialsNeeded ?? 0) + ((opsResto ?? [])?.[i]?.commercialsNeeded ?? 0)) ?? [0]));
    const peakTech = Math.max(0, ...((opsAnd ?? [])?.map?.((o: any) => o?.techOwn ?? 0) ?? [0]));

    const activeCitiesAnd = (c?.cities ?? [])?.filter?.((ct: any) => ct?.region === 'andalusia' && (ct?.openMonth ?? -1) >= 0)?.length ?? 0;
    const activeCitiesResto = (c?.cities ?? [])?.filter?.((ct: any) => ct?.region === 'resto' && (ct?.openMonth ?? -1) >= 0)?.length ?? 0;

    const costPerMachine = totalMachines > 0 ? totalCost / totalMachines : 0;
    const revenuePerMachine = totalMachines > 0 ? totalRev / totalMachines : 0;

    // Best and worst months by margin
    let bestMonth = 0;
    let worstMonth = 0;
    for (let i = 1; i < (financials ?? [])?.length; i++) {
      if (((financials ?? [])?.[i]?.margin ?? 0) > ((financials ?? [])?.[bestMonth]?.margin ?? 0)) bestMonth = i;
      if (((financials ?? [])?.[i]?.margin ?? 0) < ((financials ?? [])?.[worstMonth]?.margin ?? 0)) worstMonth = i;
    }

    return { totalRev, totalCost, totalMargin, marginPct, totalMachines, minCF, breakEvenMonth, peakComm, peakTech, activeCitiesAnd, activeCitiesResto, costPerMachine, revenuePerMachine, bestMonth, worstMonth };
  }, [config, financials, opsAnd, opsResto, machines]);

  const insights = useMemo(() => {
    const list: string[] = [];
    const d = data;
    if (d?.breakEvenMonth >= 0) {
      list.push(`El break-even acumulado se alcanza en ${ML[d.breakEvenMonth]} — a partir de ahí el proyecto genera caja positiva.`);
    } else {
      list.push('⚠ El break-even acumulado NO se alcanza en los 9 meses. Se necesita más volumen o menos costos.');
    }
    if (d?.minCF < 0) {
      list.push(`La necesidad máxima de capital es ${formatEuro(Math.abs(d.minCF))}. Asegúrate de tener esta liquidez disponible.`);
    }
    list.push(`Se despliegan ${d?.totalMachines ?? 0} máquinas de las ${config?.annualTarget ?? 0} objetivo (${(config?.annualTarget ?? 0) > 0 ? ((d?.totalMachines ?? 0) / (config?.annualTarget ?? 1) * 100).toFixed(0) : 0}%).`);
    list.push(`Costo medio por máquina desplegada: ${formatEuro(d?.costPerMachine ?? 0)}. Revenue medio: ${formatEuro(d?.revenuePerMachine ?? 0)}.`);
    list.push(`Equipo pico: ${d?.peakComm ?? 0} comerciales + ${d?.peakTech ?? 0} técnicos propios.`);
    list.push(`Mejor mes: ${ML[d?.bestMonth ?? 0]} (margen ${formatEuro((financials ?? [])?.[d?.bestMonth ?? 0]?.margin ?? 0)}). Peor: ${ML[d?.worstMonth ?? 0]} (${formatEuro((financials ?? [])?.[d?.worstMonth ?? 0]?.margin ?? 0)}).`);
    list.push(`Cobertura: ${d?.activeCitiesAnd ?? 0} ciudades Andalucía + ${d?.activeCitiesResto ?? 0} ciudades Resto España.`);
    return list;
  }, [data, config, financials]);

  const handleCopy = useCallback(() => {
    const d = data;
    const text = [
      '=== CHILL IT — RESUMEN EJECUTIVO ===',
      `Periodo: Abril – Diciembre 2026`,
      '',
      `Revenue total: ${formatEuro(d?.totalRev ?? 0)}`,
      `Gastos totales: ${formatEuro(d?.totalCost ?? 0)}`,
      `Margen: ${formatEuro(d?.totalMargin ?? 0)} (${(d?.marginPct ?? 0).toFixed(1)}%)`,
      `Máquinas: ${d?.totalMachines ?? 0}`,
      `Break-even: ${(d?.breakEvenMonth ?? -1) >= 0 ? ML[d.breakEvenMonth] : 'No alcanzado'}`,
      `Necesidad capital: ${formatEuro(Math.abs(d?.minCF ?? 0))}`,
      '',
      '--- Insights ---',
      ...insights?.map?.((ins: string, i: number) => `${i + 1}. ${ins}`) ?? [],
    ].join('\n');
    navigator?.clipboard?.writeText?.(text)?.then?.(() => toast?.success?.('Copiado al portapapeles'))?.catch?.(() => toast?.error?.('Error al copiar'));
  }, [data, insights]);

  const [pdfLoading, setPdfLoading] = useState(false);

  const handleExportPdf = useCallback(async () => {
    setPdfLoading(true);
    try {
      const res = await fetch('/api/generate-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ country: activeCountry, config, financials, opsAnd, opsResto, machines }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Error desconocido' }));
        throw new Error(err.error || 'Error generando PDF');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ChillIt_Ejecutivo_${activeCountry}_${new Date().toISOString().slice(0, 10)}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('PDF descargado correctamente');
    } catch (err: any) {
      toast.error(err.message || 'Error generando PDF');
    } finally {
      setPdfLoading(false);
    }
  }, [activeCountry, config, financials, opsAnd, opsResto, machines]);

  const d = data;
  const kpis = [
    { label: 'Revenue Total', value: formatEuro(d?.totalRev ?? 0), icon: TrendingUp, color: 'text-emerald-600 dark:text-emerald-400' },
    { label: 'Gastos Totales', value: formatEuro(d?.totalCost ?? 0), icon: TrendingDown, color: 'text-red-600 dark:text-red-400' },
    { label: 'Margen', value: `${formatEuro(d?.totalMargin ?? 0)} (${(d?.marginPct ?? 0).toFixed(1)}%)`, icon: DollarSign, color: (d?.totalMargin ?? 0) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400' },
    { label: 'Máquinas Desplegadas', value: `${d?.totalMachines ?? 0}`, icon: Target, color: 'text-blue-600 dark:text-blue-400' },
    { label: 'Break-even', value: (d?.breakEvenMonth ?? -1) >= 0 ? ML[d.breakEvenMonth] : 'N/A', icon: BarChart3, color: (d?.breakEvenMonth ?? -1) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400' },
    { label: 'Necesidad Capital', value: formatEuro(Math.abs(d?.minCF ?? 0)), icon: DollarSign, color: 'text-amber-600 dark:text-amber-400' },
    { label: 'Equipo Pico', value: `${(d?.peakComm ?? 0) + (d?.peakTech ?? 0)} personas`, icon: Users, color: 'text-purple-600 dark:text-purple-400' },
    { label: 'Ciudades Activas', value: `${(d?.activeCitiesAnd ?? 0) + (d?.activeCitiesResto ?? 0)}`, icon: Target, color: 'text-teal-600 dark:text-teal-400' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <FileText className="w-7 h-7 text-primary" />
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight">Resumen Ejecutivo</h2>
            <p className="text-sm text-muted-foreground">Chill It España — Abr a Dic 2026</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleExportPdf} disabled={pdfLoading} className="gap-2">
            {pdfLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {pdfLoading ? 'Generando...' : 'Exportar PDF'}
          </Button>
          <Button variant="outline" onClick={handleCopy} className="gap-2">
            <Copy className="w-4 h-4" /> Copiar
          </Button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpis?.map?.((kpi: any, i: number) => {
          const Icon = kpi?.icon;
          return (
            <Card key={i}>
              <CardContent className="pt-5 pb-4">
                <div className="flex items-center gap-2 mb-2">
                  {Icon && <Icon className={`w-4 h-4 ${kpi?.color ?? ''}`} />}
                  <span className="text-[11px] text-muted-foreground font-medium">{kpi?.label ?? ''}</span>
                </div>
                <p className={`font-mono text-lg font-bold ${kpi?.color ?? ''}`}>{kpi?.value ?? ''}</p>
              </CardContent>
            </Card>
          );
        }) ?? []}
      </div>

      {/* Insights */}
      <Card>
        <CardContent className="pt-6">
          <h3 className="font-display font-bold text-base mb-4">Conclusiones Clave</h3>
          <div className="space-y-3">
            {insights?.map?.((insight: string, i: number) => (
              <div key={i} className="flex items-start gap-3">
                <span className="text-xs font-bold text-primary bg-primary/10 rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
                <p className="text-sm text-foreground leading-relaxed">{insight}</p>
              </div>
            )) ?? []}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
