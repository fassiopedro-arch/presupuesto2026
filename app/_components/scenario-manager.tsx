'use client';

import { useState, useMemo } from 'react';
import { Scenario, ScenarioConfig } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Layers, Save, Trash2, Upload, RotateCcw, Download, CheckCircle2, ArrowRight, GitCompare } from 'lucide-react';
import { toast } from 'sonner';
import { PRESETS, applyPreset, OperationalPreset } from '@/lib/presets';
import { getMonthlyMachines, computeOps, computeFinancials, formatEuro } from '@/lib/calculations';

interface ScenarioManagerProps {
  scenarios: Scenario[];
  activeScenarioId: string;
  config: ScenarioConfig;
  onSave: (name: string) => void;
  onLoad: (id: string) => void;
  onDelete: (id: string) => void;
  onReset: () => void;
  onApplyConfig: (config: ScenarioConfig) => void;
}

function computeScenarioMetrics(c: ScenarioConfig) {
  const machines = getMonthlyMachines(c);
  const opsAnd = computeOps(c, machines?.andalusia ?? [], 'andalusia');
  const opsResto = computeOps(c, machines?.resto ?? [], 'resto');
  const financials = computeFinancials(c, opsAnd, opsResto, machines?.andalusia ?? [], machines?.resto ?? []);
  const totalCosts = (financials ?? [])?.reduce?.((s: number, f: any) => s + (f?.totalCosts ?? 0), 0) ?? 0;
  const totalRevenue = (financials ?? [])?.reduce?.((s: number, f: any) => s + (f?.revenueMonthly ?? 0), 0) ?? 0;
  const totalMargin = totalRevenue - totalCosts;
  const totalMachines = ((machines?.andalusia ?? [])?.reduce?.((a: number, b: number) => a + (b ?? 0), 0) ?? 0) + ((machines?.resto ?? [])?.reduce?.((a: number, b: number) => a + (b ?? 0), 0) ?? 0);
  const marginPct = totalRevenue > 0 ? (totalMargin / totalRevenue * 100) : 0;
  // P2: City expansion metrics
  const activeCities = (c?.cities ?? []).filter((city: any) => (city?.openMonth ?? -1) >= 0);
  const propias = activeCities.filter((city: any) => !(city?.isTercerizada ?? false)).length;
  const tercerizadas = activeCities.filter((city: any) => city?.isTercerizada ?? false).length;
  const totalCities = activeCities.length;
  return { totalCosts, totalRevenue, totalMargin, totalMachines, marginPct, totalCities, propias, tercerizadas };
}

export default function ScenarioManager({ scenarios, activeScenarioId, config, onSave, onLoad, onDelete, onReset, onApplyConfig }: ScenarioManagerProps) {
  const [newName, setNewName] = useState('');
  const [showComparison, setShowComparison] = useState(false);
  const [compareIds, setCompareIds] = useState<Set<string>>(new Set());

  const presetComparisons = useMemo(() => {
    return PRESETS.map(preset => {
      const presetConfig = applyPreset(config, preset);
      const machines = getMonthlyMachines(presetConfig);
      const opsAnd = computeOps(presetConfig, machines.andalusia, 'andalusia');
      const opsResto = computeOps(presetConfig, machines.resto, 'resto');
      const financials = computeFinancials(presetConfig, opsAnd, opsResto, machines.andalusia, machines.resto);
      const totalCosts = financials.reduce((s, f) => s + (f.totalCosts ?? 0), 0);
      const totalRevenue = financials.reduce((s, f) => s + (f.revenueMonthly ?? 0), 0);
      const totalMargin = financials.reduce((s, f) => s + (f.margin ?? 0), 0);
      const restoCities = presetConfig.cities.filter(c => c.region === 'resto').length;
      return { preset, totalCosts, totalRevenue, totalMargin, restoCities, config: presetConfig };
    });
  }, [config]);

  // Multi-scenario comparison data
  const comparisonData = useMemo(() => {
    if ((compareIds?.size ?? 0) < 2) return null;
    return [...compareIds]?.map?.((id: string) => {
      const scenario = (scenarios ?? [])?.find?.((s: Scenario) => s?.id === id);
      if (!scenario?.config) return null;
      const metrics = computeScenarioMetrics(scenario.config);
      return { name: scenario?.name ?? 'Sin nombre', id: scenario?.id, ...metrics };
    })?.filter?.(Boolean) ?? [];
  }, [compareIds, scenarios]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev: Set<string>) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else if (next.size < 3) next.add(id);
      return next;
    });
  };

  const handleSave = () => {
    const name = (newName ?? '')?.trim?.();
    if (!name) {
      toast?.error?.('Introduce un nombre para el escenario');
      return;
    }
    onSave?.(name);
    setNewName('');
    toast?.success?.(`Escenario "${name}" guardado`);
  };

  const handleExportJSON = () => {
    try {
      const data = JSON.stringify(scenarios ?? [], null, 2);
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `chillit_escenarios_${new Date().toISOString().slice(0, 10)}.json`;
      a?.click?.();
      URL?.revokeObjectURL?.(url);
      toast?.success?.('Escenarios exportados');
    } catch {
      toast?.error?.('Error al exportar');
    }
  };

  const handleImportJSON = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e: any) => {
      try {
        const file = e?.target?.files?.[0];
        if (!file) return;
        const text = await file?.text?.();
        const imported = JSON.parse(text ?? '[]');
        if (Array.isArray(imported)) {
          imported?.forEach?.((s: Scenario) => {
            onSave?.(s?.name ?? 'Importado');
          });
          toast?.success?.('Escenarios importados');
        }
      } catch {
        toast?.error?.('Error al importar archivo');
      }
    };
    input?.click?.();
  };

  const handleExportCSV = () => {
    try {
      const active = (scenarios ?? [])?.find?.((s: Scenario) => s?.id === activeScenarioId);
      if (!active) {
        toast?.error?.('No hay escenario activo');
        return;
      }
      const c = active?.config ?? {};
      const headers = ['Parámetro', 'Valor'];
      const rows = [
        ['Objetivo anual', c?.annualTarget ?? 0],
        ['% Andalucía', c?.andalusiaPercent ?? 0],
        ['Visitas/día', c?.visitsPerDay ?? 0],
        ['Close rate %', c?.closeRate ?? 0],
        ['Máquinas/comercial', c?.machinesPerCommercial ?? 0],
        ['Precio base', c?.baseRentalPrice ?? 0],
        ['Descuento %', c?.discountPct ?? 0],
      ];
      const csv = [headers?.join?.(','), ...(rows?.map?.((r: any) => r?.join?.(',')) ?? [])]?.join?.('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `chillit_resumen_${(active?.name ?? 'escenario').replace(/\s/g, '_')}.csv`;
      a?.click?.();
      URL?.revokeObjectURL?.(url);
      toast?.success?.('CSV exportado');
    } catch {
      toast?.error?.('Error al exportar CSV');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Layers className="w-7 h-7 text-primary" />
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">Gestión de Escenarios</h2>
          <p className="text-sm text-muted-foreground">Guarda, compara y exporta diferentes configuraciones</p>
        </div>
      </div>

      {/* Save new scenario */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Guardar Escenario Actual</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3">
            <Input
              value={newName}
              onChange={(e: any) => setNewName(e?.target?.value ?? '')}
              placeholder="Nombre del escenario..."
              className="max-w-sm"
              onKeyDown={(e: any) => { if (e?.key === 'Enter') handleSave(); }}
            />
            <Button onClick={handleSave} className="gap-2">
              <Save className="w-4 h-4" /> Guardar
            </Button>
            <Button variant="outline" onClick={onReset} className="gap-2">
              <RotateCcw className="w-4 h-4" /> Restablecer
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Saved scenarios with compare checkboxes */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Escenarios Guardados ({(scenarios ?? [])?.length ?? 0})</CardTitle>
            {(compareIds?.size ?? 0) >= 2 && (
              <span className="text-xs text-primary font-semibold flex items-center gap-1">
                <GitCompare className="w-3.5 h-3.5" /> {compareIds?.size ?? 0} seleccionados
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {((scenarios ?? [])?.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">No hay escenarios guardados. Configura los parámetros y guarda tu primer escenario.</p>
          ) : (
            <div className="space-y-2">
              {(scenarios ?? [])?.map?.((s: Scenario) => (
                <div key={s?.id} className={`flex items-center justify-between p-3 rounded-xl border ${
                  s?.id === activeScenarioId ? 'border-primary bg-accent/50' : 'hover:bg-muted/50'
                }`}>
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={compareIds?.has?.(s?.id ?? '') ?? false}
                      onChange={() => toggleCompare(s?.id ?? '')}
                      className="w-4 h-4 rounded border-gray-300 accent-primary"
                      title="Seleccionar para comparar"
                    />
                    <div>
                      <p className="font-medium text-sm">{s?.name ?? 'Sin nombre'}</p>
                      <p className="text-xs text-muted-foreground">
                        {s?.config?.annualTarget ?? 0} máquinas · {s?.config?.andalusiaPercent ?? 0}% And.
                        {s?.id === activeScenarioId && <span className="ml-2 text-primary font-semibold">✓ Activo</span>}
                      </p>
                      {/* P2: Expansion mini-summary */}
                      {(() => {
                        const ac = (s?.config?.cities ?? []).filter((ci: any) => (ci?.openMonth ?? -1) >= 0);
                        const pr = ac.filter((ci: any) => !(ci?.isTercerizada ?? false)).length;
                        const te = ac.length - pr;
                        return ac.length > 0 ? (
                          <p className="text-[10px] text-muted-foreground/70">
                            🗺️ {ac.length} {ac.length === 1 ? 'ciudad' : 'ciudades'}{pr > 0 ? ` (${pr} propia${pr > 1 ? 's' : ''})` : ''}{te > 0 ? ` · ${te} terc.` : ''}
                          </p>
                        ) : null;
                      })()}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => onLoad?.(s?.id ?? '')} className="h-8 text-xs">
                      <Upload className="w-3 h-3 mr-1" /> Cargar
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => { onDelete?.(s?.id ?? ''); toast?.success?.('Escenario eliminado'); }} className="h-8 text-xs text-destructive hover:bg-destructive/10">
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              )) ?? []}
            </div>
          )}

          {/* Multi-scenario comparison table */}
          {comparisonData && (comparisonData?.length ?? 0) >= 2 && (
            <div className="mt-4 border-t pt-4">
              <h4 className="text-sm font-bold mb-3 flex items-center gap-2">
                <GitCompare className="w-4 h-4 text-primary" /> Comparación de Escenarios
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 px-3 text-xs text-muted-foreground">Métrica</th>
                      {comparisonData?.map?.((cd: any) => (
                        <th key={cd?.id ?? ''} className="text-center py-2 px-3 text-xs font-bold">{cd?.name ?? ''}</th>
                      )) ?? []}
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { label: 'Revenue total', key: 'totalRevenue', isCurrency: true },
                      { label: 'Gasto total', key: 'totalCosts', isCurrency: true },
                      { label: 'Margen total', key: 'totalMargin', isCurrency: true },
                      { label: 'Margen %', key: 'marginPct', isCurrency: false, isPct: true },
                      { label: 'Máquinas', key: 'totalMachines', isCurrency: false },
                      { label: '🗺️ Ciudades', key: 'totalCities', isCurrency: false },
                      { label: '   ↳ Propias', key: 'propias', isCurrency: false },
                      { label: '   ↳ Tercerizadas', key: 'tercerizadas', isCurrency: false },
                    ]?.map?.((row: any, ri: number) => (
                      <tr key={ri} className="border-b last:border-0">
                        <td className="py-2 px-3 text-xs text-muted-foreground">{row?.label ?? ''}</td>
                        {comparisonData?.map?.((cd: any, ci: number) => {
                          const val = (cd as any)?.[row?.key] ?? 0;
                          return (
                            <td key={ci} className={`text-center py-2 px-3 font-mono text-xs ${
                              row?.key === 'totalMargin' ? ((val ?? 0) >= 0 ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-red-600 dark:text-red-400 font-bold') : ''
                            }`}>
                              {row?.isCurrency ? formatEuro(val) : row?.isPct ? `${(val ?? 0)?.toFixed?.(1)}%` : val}
                            </td>
                          );
                        }) ?? []}
                      </tr>
                    )) ?? []}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Operational Presets */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Modelos Operativos – Resto España</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-xs text-muted-foreground">
            Compara dos enfoques para gestionar Resto España. Aplica un preset para cambiar las ciudades y parámetros de la configuración actual.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {presetComparisons.map((pc) => (
              <div key={pc.preset.id} className="rounded-2xl border-2 p-5 space-y-3 hover:shadow-md transition-shadow bg-card">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{pc.preset.icon}</span>
                  <div>
                    <h4 className="font-bold text-base">{pc.preset.name}</h4>
                    <p className="text-xs text-muted-foreground">{pc.preset.description}</p>
                  </div>
                </div>

                <div className="space-y-1">
                  {pc.preset.highlights.map((h, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 mt-0.5 flex-shrink-0" />
                      <span>{h}</span>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2">
                  <div className="bg-muted/50 rounded-xl p-2 text-center">
                    <p className="text-xs text-muted-foreground">Ciudades Resto</p>
                    <p className="font-bold text-sm">{pc.restoCities}</p>
                  </div>
                  <div className="bg-red-500/10 rounded-xl p-2 text-center">
                    <p className="text-xs text-muted-foreground">Gasto total</p>
                    <p className="font-bold text-sm text-red-600 dark:text-red-400">{formatEuro(pc.totalCosts)}</p>
                  </div>
                  <div className={`rounded-xl p-2 text-center ${pc.totalMargin >= 0 ? 'bg-emerald-500/10' : 'bg-red-500/10'}`}>
                    <p className="text-xs text-muted-foreground">Margen total</p>
                    <p className={`font-bold text-sm ${pc.totalMargin >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>{formatEuro(pc.totalMargin)}</p>
                  </div>
                </div>

                <Button
                  onClick={() => {
                    onApplyConfig(pc.config);
                    toast?.success?.(`Preset "${pc.preset.name}" aplicado`);
                  }}
                  variant="outline"
                  className="w-full gap-2 mt-2"
                >
                  <ArrowRight className="w-4 h-4" /> Aplicar "{pc.preset.name}"
                </Button>
              </div>
            ))}
          </div>

          <Button variant="outline" onClick={() => setShowComparison(!showComparison)} className="w-full">
            {showComparison ? 'Ocultar comparación' : 'Ver comparación lado a lado'}
          </Button>

          {showComparison && presetComparisons.length >= 2 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-3 text-xs text-muted-foreground">Métrica</th>
                    <th className="text-center py-2 px-3 text-xs font-bold">{presetComparisons[0].preset.icon} {presetComparisons[0].preset.name}</th>
                    <th className="text-center py-2 px-3 text-xs font-bold">{presetComparisons[1].preset.icon} {presetComparisons[1].preset.name}</th>
                    <th className="text-center py-2 px-3 text-xs text-muted-foreground">Diferencia</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { label: 'Ciudades Resto', a: presetComparisons[0].restoCities, b: presetComparisons[1].restoCities, isCurrency: false },
                    { label: 'Gasto total (9 meses)', a: presetComparisons[0].totalCosts, b: presetComparisons[1].totalCosts, isCurrency: true },
                    { label: 'Revenue total (9 meses)', a: presetComparisons[0].totalRevenue, b: presetComparisons[1].totalRevenue, isCurrency: true },
                    { label: 'Margen total', a: presetComparisons[0].totalMargin, b: presetComparisons[1].totalMargin, isCurrency: true },
                  ].map((row, i) => (
                    <tr key={i} className="border-b last:border-0">
                      <td className="py-2 px-3 text-xs text-muted-foreground">{row.label}</td>
                      <td className="text-center py-2 px-3 font-mono text-xs">{row.isCurrency ? formatEuro(row.a) : row.a}</td>
                      <td className="text-center py-2 px-3 font-mono text-xs">{row.isCurrency ? formatEuro(row.b) : row.b}</td>
                      <td className={`text-center py-2 px-3 font-mono text-xs ${(row.b - row.a) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                        {row.isCurrency ? formatEuro(row.b - row.a) : (row.b - row.a)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Export/Import */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Exportar / Importar</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={handleExportJSON} className="gap-2">
              <Download className="w-4 h-4" /> Exportar JSON
            </Button>
            <Button variant="outline" onClick={handleImportJSON} className="gap-2">
              <Upload className="w-4 h-4" /> Importar JSON
            </Button>
            <Button variant="outline" onClick={handleExportCSV} className="gap-2">
              <Download className="w-4 h-4" /> Exportar CSV
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
