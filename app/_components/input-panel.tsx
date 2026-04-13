'use client';

import { ScenarioConfig, City, Technician, Commercial, Consumable, BonusScale, ToolItem, EquipmentItem, MONTHS, CountryId } from '@/lib/types';
import { formatEuro } from '@/lib/calculations';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Plus, Trash2, Target, Users, Wrench, Car, Plane, Building, CreditCard, MapPin, Briefcase, Truck as Caravan, ChevronDown, ChevronUp, Home, Package, Beaker, Info, Gauge } from 'lucide-react';
import NumInput from './num-input';
import { useState } from 'react';

interface InputPanelProps {
  config: ScenarioConfig;
  updateConfig: (updates: Partial<ScenarioConfig>) => void;
  activeCountry?: CountryId;
}

const TAB_CONFIG = [
  { id: 'comercial', label: 'Comercial', icon: Users, color: 'text-blue-500' },
  { id: 'operativo', label: 'Operativo', icon: Wrench, color: 'text-emerald-500' },
  { id: 'costos', label: 'Costos Unitarios', icon: CreditCard, color: 'text-amber-500' },
] as const;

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

export default function InputPanel({ config, updateConfig, activeCountry = 'spain' }: InputPanelProps) {
  const c = config ?? {} as ScenarioConfig;
  const monthLabels = ['Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const [showNotes, setShowNotes] = useState(false);
  const [activeTab, setActiveTab] = useState('comercial');

  const allCities = c?.cities ?? [];
  const cityOptions = allCities?.map?.((city: City) => ({ value: city?.id ?? '', label: city?.name ?? '' })) ?? [];

  // --- Commercial helpers ---
  const addCommercial = () => {
    const newCom: Commercial = {
      id: `com_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: `Comercial ${(c?.commercials?.length ?? 0) + 1}`,
      startMonth: -1, active: false, cityIds: [],
      socialChargesPct: 33,
      workingDaysPerMonth: c?.workingDaysPerMonth ?? 21,
      closeRate: c?.closeRate ?? 20,
      visitsPerDay: c?.visitsPerDay ?? 20,
      machinesPerPlace: c?.machinesPerClient ?? 2,
      travelDaysPerMonth: 0, hotelPerNight: 70, foodPerDay: 35, transportPerDay: 20,
    };
    updateConfig({ commercials: [...(c?.commercials ?? []), newCom] });
  };

  const updateCommercial = (id: string, updates: Partial<Commercial>) => {
    updateConfig({
      commercials: (c?.commercials ?? [])?.map?.((com: Commercial) =>
        com?.id === id ? { ...(com ?? {}), ...(updates ?? {}) } as Commercial : com
      ) ?? [],
    });
  };

  const removeCommercial = (id: string) => {
    updateConfig({ commercials: (c?.commercials ?? [])?.filter?.((com: Commercial) => com?.id !== id) ?? [] });
  };

  // --- Technician helpers ---
  const addTechnician = () => {
    const newTech: Technician = {
      id: `tech_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: `Técnico ${(c?.technicians?.length ?? 0) + 1}`,
      startMonth: -1, active: false, isOwn: true, cityIds: [],
      socialChargesPct: 33,
      commissionEnabled: false, commissionPct: 0, commissionBonusScales: [],
      installVisitsPerDay: 3, serviceVisitsPerDay: 6, workingDaysPerMonth: 22,
      travelDaysPerMonth: 0, hotelPerNight: 70, foodPerDay: 35, transportPerDay: 20,
    };
    updateConfig({ technicians: [...(c?.technicians ?? []), newTech] });
  };

  const updateTech = (id: string, updates: Partial<Technician>) => {
    updateConfig({
      technicians: (c?.technicians ?? [])?.map?.((t: Technician) =>
        t?.id === id ? { ...(t ?? {}), ...(updates ?? {}) } as Technician : t
      ) ?? [],
    });
  };

  const removeTechnician = (id: string) => {
    updateConfig({ technicians: (c?.technicians ?? [])?.filter?.((t: Technician) => t?.id !== id) ?? [] });
  };

  // --- City helpers ---
  const addCity = (region: 'andalusia' | 'resto') => {
    const newCity: City = {
      id: `city_${Date.now()}`, name: region === 'andalusia' ? 'Nueva ciudad And.' : 'Nueva ciudad',
      region, openMonth: -1, weight: 1, isPrincipal: false, isTercerizada: region === 'resto',
      logisticsCostPerMachine: 40, openingDays: 3,
      warehouses: 0, warehouseCost: 400, depositos: 1, depositoCost: 200,
      internetCost: 40, electricityCost: 50, apartmentEnabled: false, apartmentCost: 0,
      carsAssigned: 0, vansAssigned: 0, notes: '',
    };
    updateConfig({ cities: [...(c?.cities ?? []), newCity] });
  };

  const updateCity = (id: string, updates: Partial<City>) => {
    updateConfig({
      cities: (c?.cities ?? [])?.map?.((city: City) =>
        city?.id === id ? { ...(city ?? {}), ...(updates ?? {}) } as City : city
      ) ?? [],
    });
  };

  const removeCity = (id: string) => {
    updateConfig({ cities: (c?.cities ?? [])?.filter?.((city: City) => city?.id !== id) ?? [] });
  };

  // Consumable helpers
  const addConsumable = () => {
    const newItem: Consumable = {
      id: `cons_${Date.now()}`, name: 'Nuevo item', costPerUnit: 5,
      wearPctPerInstalled: 10, wearPctPerOperative: 5, category: 'consumable',
    };
    updateConfig({ consumables: [...(c?.consumables ?? []), newItem] });
  };
  const updateConsumable = (id: string, updates: Partial<Consumable>) => {
    updateConfig({
      consumables: (c?.consumables ?? [])?.map?.((item: Consumable) =>
        item?.id === id ? { ...(item ?? {}), ...(updates ?? {}) } as Consumable : item
      ) ?? [],
    });
  };
  const removeConsumable = (id: string) => {
    updateConfig({ consumables: (c?.consumables ?? [])?.filter?.((item: Consumable) => item?.id !== id) ?? [] });
  };

  // --- ToolBag helpers (pt7) ---
  const addToolItem = () => {
    const item: ToolItem = { id: `tool_${Date.now()}`, name: 'Nuevo item', cost: 20, isOneTime: true };
    updateConfig({ toolBagItems: [...(c?.toolBagItems ?? []), item] });
  };
  const updateToolItem = (id: string, updates: Partial<ToolItem>) => {
    updateConfig({ toolBagItems: (c?.toolBagItems ?? [])?.map?.((t: ToolItem) => t?.id === id ? { ...t, ...updates } as ToolItem : t) ?? [] });
  };
  const removeToolItem = (id: string) => {
    updateConfig({ toolBagItems: (c?.toolBagItems ?? [])?.filter?.((t: ToolItem) => t?.id !== id) ?? [] });
  };

  // --- Equipment helpers (pt8) ---
  const addEquipmentItem = () => {
    const item: EquipmentItem = { id: `equip_${Date.now()}`, name: 'Nuevo item', cost: 50, per: 'vehicle' };
    updateConfig({ equipmentItems: [...(c?.equipmentItems ?? []), item] });
  };
  const updateEquipmentItem = (id: string, updates: Partial<EquipmentItem>) => {
    updateConfig({ equipmentItems: (c?.equipmentItems ?? [])?.map?.((e: EquipmentItem) => e?.id === id ? { ...e, ...updates } as EquipmentItem : e) ?? [] });
  };
  const removeEquipmentItem = (id: string) => {
    updateConfig({ equipmentItems: (c?.equipmentItems ?? [])?.filter?.((e: EquipmentItem) => e?.id !== id) ?? [] });
  };

  const netPrice = (c?.baseRentalPrice ?? 150) * (1 - (c?.discountPct ?? 10) / 100);
  const netSalePrice = (c?.salePrice ?? 3500) * (1 - (c?.discountPct ?? 10) / 100);
  const contractVal = netPrice * (c?.contractMonths ?? 12);
  const getCityName = (cityId: string) => allCities?.find?.((ci: City) => ci?.id === cityId)?.name ?? 'Sin asignar';

  return (
    <TooltipProvider delayDuration={150}>
    <div className="space-y-6">
      <h2 className="font-display text-2xl font-bold tracking-tight flex items-center gap-2">
        ⚙️ Configuración de Parámetros
      </h2>

      {/* Targets - always visible */}
      <Card className="border-l-4 border-l-primary">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base"><Target className="w-5 h-5 text-primary" /> Objetivos<TipIcon tip="Define el objetivo anual de máquinas y su distribución entre regiones y meses" /></CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Row 1: Target + Andalucía slider (Spain only) */}
          <div className={`grid grid-cols-1 ${activeCountry === 'spain' ? 'sm:grid-cols-2' : ''} gap-4`}>
            <NumInput label="Objetivo anual máquinas" value={c?.annualTarget ?? 900} onChange={(v: number) => updateConfig({ annualTarget: v })} min={0} max={5000} tip="Total de máquinas a desplegar durante 2026" critical />
            {activeCountry === 'spain' && (
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">% Andalucía: {c?.andalusiaPercent ?? 30}%<TipIcon tip="Porcentaje del objetivo asignado a Andalucía. El resto va a Resto España." /></Label>
                <Slider value={[c?.andalusiaPercent ?? 30]} onValueChange={(v: number[]) => updateConfig({ andalusiaPercent: v?.[0] ?? 30 })} min={0} max={100} step={5} className="mt-2" />
                <div className="flex justify-between text-[10px] text-muted-foreground">
                  <span>And: {c?.andalusiaPercent ?? 30}%</span>
                  <span>Resto: {100 - (c?.andalusiaPercent ?? 30)}%</span>
                </div>
              </div>
            )}
          </div>

          {/* Row 2: Pricing */}
          <div className="border-t pt-3">
            <Label className="text-xs font-semibold text-muted-foreground mb-3 block">💰 Precios y modelo de negocio</Label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              <NumInput label="Precio renta" value={c?.baseRentalPrice ?? 150} onChange={(v: number) => updateConfig({ baseRentalPrice: v })} min={0} suffix="€/mes" tip="Precio bruto mensual de alquiler por máquina" />
              <NumInput label="Precio venta" value={c?.salePrice ?? 3500} onChange={(v: number) => updateConfig({ salePrice: v })} min={0} suffix="€" tip="Precio bruto de venta por máquina (pago único)" />
              <NumInput label="Descuento promedio" value={c?.discountPct ?? 10} onChange={(v: number) => updateConfig({ discountPct: v })} min={0} max={100} step={0.5} suffix="%" tip="Descuento promedio aplicado sobre precios brutos" />
              <NumInput label="Meses contrato" value={c?.contractMonths ?? 12} onChange={(v: number) => updateConfig({ contractMonths: v })} min={1} max={60} tip="Duración del contrato de renta en meses" />
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">% Venta: {c?.salePct ?? 0}%<TipIcon tip="Porcentaje de máquinas que se venden (el resto se renta). 0% = todo renta." /></Label>
                <Slider value={[c?.salePct ?? 0]} onValueChange={(v: number[]) => updateConfig({ salePct: v?.[0] ?? 0 })} min={0} max={100} step={5} className="mt-2" />
                <div className="flex justify-between text-[10px] text-muted-foreground">
                  <span>Venta: {c?.salePct ?? 0}%</span>
                  <span>Renta: {100 - (c?.salePct ?? 0)}%</span>
                </div>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-3 text-[10px] text-muted-foreground bg-muted/40 rounded-lg px-3 py-2">
              <span>Precio neto renta: <b className="text-foreground font-mono">{formatEuro((c?.baseRentalPrice ?? 150) * (1 - (c?.discountPct ?? 10) / 100))}/mes</b></span>
              <span>Precio neto venta: <b className="text-foreground font-mono">{formatEuro((c?.salePrice ?? 3500) * (1 - (c?.discountPct ?? 10) / 100))}</b></span>
              <span>Valor contractual renta: <b className="text-foreground font-mono">{formatEuro((c?.baseRentalPrice ?? 150) * (1 - (c?.discountPct ?? 10) / 100) * (c?.contractMonths ?? 12))}</b></span>
            </div>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground mb-2 block">Distribución mensual (pesos relativos)<TipIcon tip="Pesos relativos que definen qué proporción del objetivo anual se asigna a cada mes" /></Label>
            <div className="grid grid-cols-9 gap-2">
              {monthLabels?.map?.((m: string, i: number) => (
                <div key={i} className="text-center">
                  <Label className="text-[10px] text-muted-foreground">{m}</Label>
                  <Input type="number" value={(c?.monthlyDistribution ?? [])?.[i] ?? 0}
                    onChange={(e: any) => { const dist = [...(c?.monthlyDistribution ?? [])]; dist[i] = Math.max(0, parseFloat(e?.target?.value ?? '0') || 0); updateConfig({ monthlyDistribution: dist }); }}
                    className="h-8 text-xs font-mono text-center p-1" min={0} />
                </div>
              )) ?? []}
            </div>
          </div>
          <div className="border-t pt-3">
            <button onClick={() => setShowNotes(!showNotes)} className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors">
              {showNotes ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              <span>Notas mensuales</span>
            </button>
            {showNotes && (
              <div className="grid grid-cols-9 gap-2 mt-2">
                {monthLabels?.map?.((m: string, i: number) => (
                  <div key={i} className="text-center">
                    <Label className="text-[10px] text-muted-foreground">{m}</Label>
                    <Input value={(c?.monthlyNotes ?? [])?.[i] ?? ''}
                      onChange={(e: any) => { const notes = [...(c?.monthlyNotes ?? Array(9).fill(''))]; notes[i] = e?.target?.value ?? ''; updateConfig({ monthlyNotes: notes }); }}
                      className="h-7 text-[10px] p-1" placeholder="..." />
                  </div>
                )) ?? []}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Tab Navigation (point 16) */}
      <div className="flex flex-wrap gap-1 bg-muted/50 rounded-xl p-1">
        {TAB_CONFIG.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                isActive ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-background/50'
              }`}>
              <Icon className={`w-4 h-4 ${isActive ? tab.color : ''}`} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* === TAB: COMERCIAL === */}
      {activeTab === 'comercial' && (
        <>
        <Card className="border-l-4 border-l-blue-400">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base"><Users className="w-5 h-5 text-blue-500" /> Equipo Comercial<TipIcon tip="Parámetros globales y equipo individual de ventas" /></CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <NumInput label="Visitas/día (default)" value={c?.visitsPerDay ?? 20} onChange={(v: number) => updateConfig({ visitsPerDay: v })} min={1} max={50} tip="Visitas que realiza cada comercial por día (se puede personalizar por persona)" />
              <NumInput label="Máquinas/cliente (default)" value={c?.machinesPerClient ?? 2} onChange={(v: number) => updateConfig({ machinesPerClient: v })} min={1} max={10} tip="Cuántas máquinas se colocan en cada local/cliente" />
              <NumInput label="Máq/comercial/mes (ref)" value={c?.machinesPerCommercial ?? 20} onChange={(v: number) => updateConfig({ machinesPerCommercial: v })} min={1} max={100} tip="Capacidad teórica de referencia por comercial" />
              <NumInput label="Sueldo base" value={c?.baseSalaryCommercial ?? 1200} onChange={(v: number) => updateConfig({ baseSalaryCommercial: v })} suffix="€" tip="Sueldo bruto mensual base de cada comercial" />
              <NumInput label="Comisión" value={c?.commissionCommercialPct ?? 5} onChange={(v: number) => updateConfig({ commissionCommercialPct: v })} min={0} max={20} step={0.5} suffix="%" tip="% sobre valor de contrato por cada máquina colocada" />
              <NumInput label="Demos/cierre" value={c?.demosPerClose ?? 1} onChange={(v: number) => updateConfig({ demosPerClose: v })} min={1} max={5} tip="Demostraciones necesarias para cerrar un contrato" />
            </div>
            <div className="border-t pt-4">
              <div className="flex items-center justify-between mb-3">
                <Label className="text-sm font-semibold">👥 Comerciales individuales<TipIcon tip="Cada comercial tiene parámetros individuales: visitas/día, close rate, máquinas/lugar y cargas sociales" /></Label>
                <Button size="sm" variant="outline" onClick={addCommercial} className="h-7 text-xs"><Plus className="w-3 h-3 mr-1" /> Añadir</Button>
              </div>
              <div className="space-y-2">
                {(c?.commercials ?? [])?.map?.((com: Commercial) => (
                  <div key={com?.id} className="bg-muted/50 rounded-lg px-3 py-2 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Input value={com?.name ?? ''} onChange={(e: any) => updateCommercial(com?.id ?? '', { name: e?.target?.value ?? '' })} className="h-7 text-sm w-32" placeholder="Nombre" />
                      <select value={(com?.cityIds ?? (com?.cityId ? [com.cityId] : []))[0] ?? ''} onChange={(e: any) => updateCommercial(com?.id ?? '', { cityIds: e?.target?.value ? [e.target.value] : [] })} className="text-xs border rounded px-2 py-1 bg-background h-7">
                        <option value="">Sin ciudad</option>
                        {cityOptions?.map?.((o: any) => <option key={o?.value} value={o?.value}>{o?.label}</option>) ?? []}
                      </select>
                      <select value={com?.startMonth ?? -1} onChange={(e: any) => { const sm = parseInt(e?.target?.value ?? '-1'); updateCommercial(com?.id ?? '', { startMonth: sm, active: sm >= 0 }); }} className="text-xs border rounded px-2 py-1 bg-background h-7">
                        <option value={-1}>No activo</option>
                        {monthLabels?.map?.((m: string, i: number) => <option key={i} value={i}>{m}</option>) ?? []}
                      </select>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${(com?.startMonth ?? -1) >= 0 ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400'}`}>
                        {(com?.startMonth ?? -1) >= 0 ? getCityName((com?.cityIds ?? (com?.cityId ? [com.cityId] : []))[0] ?? '') : 'Inactivo'}
                      </span>
                      <div className="flex-1" />
                      <Button size="sm" variant="ghost" onClick={() => removeCommercial(com?.id ?? '')} className="h-7 w-7 p-0 text-destructive hover:bg-destructive/10"><Trash2 className="w-3.5 h-3.5" /></Button>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] text-muted-foreground">Días:</span>
                      <Input type="number" value={com?.workingDaysPerMonth ?? 21} onChange={(e: any) => updateCommercial(com?.id ?? '', { workingDaysPerMonth: parseFloat(e?.target?.value ?? '21') || 21 })} className="h-6 text-[11px] font-mono w-16" min={0} />
                      <span className="text-[10px] text-muted-foreground">Vis/día:</span>
                      <Input type="number" value={com?.visitsPerDay ?? c?.visitsPerDay ?? 20} onChange={(e: any) => updateCommercial(com?.id ?? '', { visitsPerDay: parseFloat(e?.target?.value ?? '20') || 20 })} className="h-6 text-[11px] font-mono w-16" min={0} />
                      <span className="text-[10px] text-muted-foreground">Close%:</span>
                      <Input type="number" value={com?.closeRate ?? 20} onChange={(e: any) => updateCommercial(com?.id ?? '', { closeRate: parseFloat(e?.target?.value ?? '20') || 20 })} className="h-6 text-[11px] font-mono w-16" min={0} max={100} />
                      <span className="text-[10px] text-muted-foreground">Máq/lugar:</span>
                      <Input type="number" value={com?.machinesPerPlace ?? c?.machinesPerClient ?? 2} onChange={(e: any) => updateCommercial(com?.id ?? '', { machinesPerPlace: parseFloat(e?.target?.value ?? '2') || 2 })} className="h-6 text-[11px] font-mono w-16" min={1} />
                      <span className="text-[10px] text-muted-foreground">Cargas%:<TipIcon tip="% de cargas sociales de este comercial (seguridad social, etc.)" /></span>
                      <Input type="number" value={com?.socialChargesPct ?? 33} onChange={(e: any) => updateCommercial(com?.id ?? '', { socialChargesPct: parseFloat(e?.target?.value ?? '0') })} className="h-6 text-[11px] font-mono w-16" min={0} max={100} />
                      <span className="text-[10px] text-muted-foreground">Viaje d/m:</span>
                      <Input type="number" value={com?.travelDaysPerMonth ?? 0} onChange={(e: any) => updateCommercial(com?.id ?? '', { travelDaysPerMonth: parseFloat(e?.target?.value ?? '0') || 0 })} className="h-6 text-[11px] font-mono w-16" min={0} />
                    </div>
                  </div>
                )) ?? []}
              </div>
            </div>
          </CardContent>
        </Card>
        </>
      )}

      {/* === TAB: OPERATIVO (merged: técnica + vehículos + almacenamiento) === */}
      {activeTab === 'operativo' && (
        <>
        <Card className="border-l-4 border-l-emerald-400">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base"><Wrench className="w-5 h-5 text-emerald-500" /> Equipo Técnico<TipIcon tip="Parámetros de técnicos propios, tercerizados, consumibles y herramientas" /></CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <NumInput label="Sueldo técnico" value={c?.baseSalaryTechnician ?? 1400} onChange={(v: number) => updateConfig({ baseSalaryTechnician: v })} suffix="€" tip="Sueldo bruto mensual base de cada técnico propio" />
              <NumInput label="Máquinas/técnico" value={c?.machinesPerTechnician ?? 60} onChange={(v: number) => updateConfig({ machinesPerTechnician: v })} min={1} max={200} critical tip="Capacidad de mantenimiento: máquinas que puede atender un técnico" />
            </div>
            <div className="border-t pt-4">
              <div className="flex items-center justify-between mb-3">
                <Label className="text-sm font-semibold">🔧 Técnicos individuales<TipIcon tip="Comisiones individuales activables por técnico con escalas de bonos" /></Label>
                <Button size="sm" variant="outline" onClick={addTechnician} className="h-7 text-xs"><Plus className="w-3 h-3 mr-1" /> Añadir</Button>
              </div>
              <div className="space-y-2">
                {(c?.technicians ?? [])?.map?.((tech: Technician) => (
                  <div key={tech?.id} className={`rounded-lg px-3 py-2 space-y-2 ${(tech?.isOwn ?? true) ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800' : 'bg-orange-50/50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800'}`}>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Input value={tech?.name ?? ''} onChange={(e: any) => updateTech(tech?.id ?? '', { name: e?.target?.value ?? '' })} className="h-7 text-sm w-32" placeholder="Nombre" />
                      <label className="flex items-center gap-1 text-xs">
                        <input type="checkbox" checked={tech?.isOwn ?? true} onChange={(e: any) => updateTech(tech?.id ?? '', { isOwn: e?.target?.checked ?? true })} className="rounded accent-emerald-600" />
                        <span className={`text-[10px] font-semibold ${(tech?.isOwn ?? true) ? 'text-emerald-600' : 'text-orange-500'}`}>{(tech?.isOwn ?? true) ? 'Propio' : 'Tercerizado'}<TipIcon tip="Técnico propio (con sueldo y comisiones) vs tercerizado (sin comisiones, modelo por horas)" /></span>
                      </label>
                      <select value={(tech?.cityIds ?? (tech?.cityId ? [tech.cityId] : []))[0] ?? ''} onChange={(e: any) => updateTech(tech?.id ?? '', { cityIds: e?.target?.value ? [e.target.value] : [] })} className="text-xs border rounded px-2 py-1 bg-background h-7">
                        <option value="">Sin ciudad</option>
                        {cityOptions?.map?.((o: any) => <option key={o?.value} value={o?.value}>{o?.label}</option>) ?? []}
                      </select>
                      <select value={tech?.startMonth ?? -1} onChange={(e: any) => { const sm = parseInt(e?.target?.value ?? '-1'); updateTech(tech?.id ?? '', { startMonth: sm, active: sm >= 0 }); }} className="text-xs border rounded px-2 py-1 bg-background h-7">
                        <option value={-1}>No activo</option>
                        {monthLabels?.map?.((m: string, i: number) => <option key={i} value={i}>{m}</option>) ?? []}
                      </select>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${(tech?.startMonth ?? -1) >= 0 ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400'}`}>
                        {(tech?.startMonth ?? -1) >= 0 ? getCityName((tech?.cityIds ?? (tech?.cityId ? [tech.cityId] : []))[0] ?? '') : 'Inactivo'}
                      </span>
                      <div className="flex-1" />
                      <Button size="sm" variant="ghost" onClick={() => removeTechnician(tech?.id ?? '')} className="h-7 w-7 p-0 text-destructive hover:bg-destructive/10"><Trash2 className="w-3.5 h-3.5" /></Button>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] text-muted-foreground">Sueldo:<TipIcon tip="Sueldo bruto individual. Vacío = usa el global de arriba" /></span>
                      <Input type="number" value={tech?.salary ?? ''} onChange={(e: any) => updateTech(tech?.id ?? '', { salary: e?.target?.value ? parseFloat(e?.target?.value) : undefined })} className="h-6 text-[11px] font-mono w-16" min={0} placeholder={String(c?.baseSalaryTechnician ?? 1400)} />
                      <span className="text-[10px] text-muted-foreground">Cargas%:<TipIcon tip="% de cargas sociales de este técnico (seguridad social, etc.). 0 si es tercerizado sin cargas." /></span>
                      <Input type="number" value={tech?.socialChargesPct ?? 33} onChange={(e: any) => updateTech(tech?.id ?? '', { socialChargesPct: parseFloat(e?.target?.value ?? '0') })} className="h-6 text-[11px] font-mono w-16" min={0} max={100} />
                      {(tech?.isOwn ?? true) && (
                        <>
                          <label className="flex items-center gap-1 text-xs">
                            <input type="checkbox" checked={tech?.commissionEnabled ?? false} onChange={(e: any) => updateTech(tech?.id ?? '', { commissionEnabled: e?.target?.checked ?? false })} className="rounded" />
                            <span className="text-[10px]">Comisión</span>
                          </label>
                          {tech?.commissionEnabled && (
                            <>
                              <Input type="number" value={tech?.commissionPct ?? 0} onChange={(e: any) => updateTech(tech?.id ?? '', { commissionPct: parseFloat(e?.target?.value ?? '0') || 0 })} className="h-6 text-[11px] font-mono w-16" min={0} max={20} />
                              <span className="text-[10px] text-muted-foreground">%</span>
                            </>
                          )}
                        </>
                      )}
                      <span className="text-[10px] text-muted-foreground ml-1">Viaje d/m:</span>
                      <Input type="number" value={tech?.travelDaysPerMonth ?? 0} onChange={(e: any) => updateTech(tech?.id ?? '', { travelDaysPerMonth: parseFloat(e?.target?.value ?? '0') || 0 })} className="h-6 text-[11px] font-mono w-16" min={0} />
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] text-muted-foreground">📋 Inst/día:<TipIcon tip="Visitas de instalación que hace por día laborable" /></span>
                      <Input type="number" value={tech?.installVisitsPerDay ?? 3} onChange={(e: any) => updateTech(tech?.id ?? '', { installVisitsPerDay: parseFloat(e?.target?.value ?? '3') || 3 })} className="h-6 text-[11px] font-mono w-16" min={1} max={20} />
                      <span className="text-[10px] text-muted-foreground">🔧 Serv/día:<TipIcon tip="Visitas de servicio/mantenimiento por día laborable" /></span>
                      <Input type="number" value={tech?.serviceVisitsPerDay ?? 6} onChange={(e: any) => updateTech(tech?.id ?? '', { serviceVisitsPerDay: parseFloat(e?.target?.value ?? '6') || 6 })} className="h-6 text-[11px] font-mono w-16" min={1} max={30} />
                      <span className="text-[10px] text-muted-foreground">📅 Días/mes:<TipIcon tip="Días laborables por mes de este técnico" /></span>
                      <Input type="number" value={tech?.workingDaysPerMonth ?? 22} onChange={(e: any) => updateTech(tech?.id ?? '', { workingDaysPerMonth: parseFloat(e?.target?.value ?? '22') || 22 })} className="h-6 text-[11px] font-mono w-16" min={1} max={31} />
                    </div>
                  </div>
                )) ?? []}
              </div>
            </div>

            {/* Outsourced technicians */}
            <div className="border-t pt-4">
              <Label className="text-xs text-muted-foreground mb-2 block">🏗️ Modelo tercerizado<TipIcon tip="Nuevo modelo: % de máquinas que necesitan atención mensual → horas de servicio. Reemplaza el modelo anterior de máquinas/hora." /></Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <NumInput label="% máq. que necesitan atención" value={c?.outsourcedMaintenancePct ?? 15} onChange={(v: number) => updateConfig({ outsourcedMaintenancePct: v })} min={0} max={100} step={1} suffix="%" tip="Punto 5: % de máquinas operativas tercerizadas que requieren atención cada mes" />
                <NumInput label="Horas/visita servicio" value={c?.hoursPerServiceVisit ?? 0.5} onChange={(v: number) => updateConfig({ hoursPerServiceVisit: v })} min={0.1} max={8} step={0.1} suffix="h" tip="Horas que tarda una visita de servicio/mantenimiento" />
                <NumInput label="Costo hora técnico" value={c?.outsourcedHourlyRate ?? 60} onChange={(v: number) => updateConfig({ outsourcedHourlyRate: v })} suffix="€/h" tip="Tarifa por hora de técnico tercerizado" />
                <NumInput label="Formación/ciudad" value={c?.trainingCostPerCity ?? 200} onChange={(v: number) => updateConfig({ trainingCostPerCity: v })} suffix="€" tip="Costo de capacitación por ciudad tercerizada" />
                <NumInput label="Instalación/máquina" value={c?.installationCostPerMachine ?? 45} onChange={(v: number) => updateConfig({ installationCostPerMachine: v })} suffix="€" tip="Costo unitario de instalar cada máquina" />
                <NumInput label="Costo/km" value={c?.outsourcedCostPerKm ?? 0.30} onChange={(v: number) => updateConfig({ outsourcedCostPerKm: v })} min={0} max={5} step={0.05} suffix="€" tip="Costo por kilómetro recorrido" />
                <NumInput label="Km/instalación" value={c?.kmPerInstallation ?? 25} onChange={(v: number) => updateConfig({ kmPerInstallation: v })} min={0} max={200} suffix="km" tip="Kilómetros promedio por viaje de instalación" />
                <NumInput label="Km/servicio" value={c?.kmPerService ?? 15} onChange={(v: number) => updateConfig({ kmPerService: v })} min={0} max={200} suffix="km" tip="Kilómetros promedio por visita de servicio/mantenimiento" />
              </div>
            </div>

            {/* Consumables (point 6) */}
            <div className="border-t pt-4">
              <div className="flex items-center justify-between mb-3">
                <Label className="text-sm font-semibold">🧪 Consumibles Técnicos<TipIcon tip="Items consumibles (Blem, franela, papel, etc.) y herramientas (bombas). Separados por categoría con desgaste por máquina instalada y operativa." /></Label>
                <Button size="sm" variant="outline" onClick={addConsumable} className="h-7 text-xs"><Plus className="w-3 h-3 mr-1" /> Añadir</Button>
              </div>
              <div className="space-y-1">
                <div className="grid grid-cols-12 gap-1 text-[10px] text-muted-foreground font-semibold px-1 mb-1">
                  <span className="col-span-3">Nombre</span>
                  <span className="col-span-1">Tipo</span>
                  <span className="col-span-2">€/unidad</span>
                  <span className="col-span-2">%/instalada</span>
                  <span className="col-span-2">%/operativa</span>
                  <span className="col-span-2"></span>
                </div>
                {(c?.consumables ?? [])?.map?.((item: Consumable) => (
                  <div key={item?.id} className="grid grid-cols-12 gap-1 items-center bg-muted/30 rounded px-1 py-1">
                    <Input value={item?.name ?? ''} onChange={(e: any) => updateConsumable(item?.id ?? '', { name: e?.target?.value ?? '' })} className="col-span-3 h-6 text-[11px]" />
                    <select value={item?.category ?? 'consumable'} onChange={(e: any) => updateConsumable(item?.id ?? '', { category: e?.target?.value as 'consumable' | 'tool' })} className="col-span-1 text-[10px] border rounded px-1 py-0.5 bg-background h-6">
                      <option value="consumable">Cons.</option>
                      <option value="tool">Herr.</option>
                    </select>
                    <Input type="number" value={item?.costPerUnit ?? 0} onChange={(e: any) => updateConsumable(item?.id ?? '', { costPerUnit: parseFloat(e?.target?.value ?? '0') || 0 })} className="col-span-2 h-6 text-[11px] font-mono" min={0} />
                    <Input type="number" value={item?.wearPctPerInstalled ?? 0} onChange={(e: any) => updateConsumable(item?.id ?? '', { wearPctPerInstalled: parseFloat(e?.target?.value ?? '0') || 0 })} className="col-span-2 h-6 text-[11px] font-mono" min={0} max={100} />
                    <Input type="number" value={item?.wearPctPerOperative ?? 0} onChange={(e: any) => updateConsumable(item?.id ?? '', { wearPctPerOperative: parseFloat(e?.target?.value ?? '0') || 0 })} className="col-span-2 h-6 text-[11px] font-mono" min={0} max={100} />
                    <div className="col-span-2 flex justify-end">
                      <Button size="sm" variant="ghost" onClick={() => removeConsumable(item?.id ?? '')} className="h-6 w-6 p-0 text-destructive"><Trash2 className="w-3 h-3" /></Button>
                    </div>
                  </div>
                )) ?? []}
              </div>
            </div>

            {/* Tool Bag Items (pt7) */}
            <div className="border-t pt-4">
              <div className="flex items-center justify-between mb-3">
                <Label className="text-sm font-semibold">🎒 Mochila de herramientas<TipIcon tip="Punto 7: Items one-time por cada técnico propio nuevo. Lista configurable." /></Label>
                <Button size="sm" variant="outline" onClick={addToolItem} className="h-7 text-xs"><Plus className="w-3 h-3 mr-1" /> Añadir</Button>
              </div>
              <div className="space-y-1">
                <div className="grid grid-cols-12 gap-1 text-[10px] text-muted-foreground font-semibold px-1 mb-1">
                  <span className="col-span-5">Nombre</span>
                  <span className="col-span-3">Costo €</span>
                  <span className="col-span-2">Una vez</span>
                  <span className="col-span-2"></span>
                </div>
                {(c?.toolBagItems ?? [])?.map?.((item: ToolItem) => (
                  <div key={item?.id} className="grid grid-cols-12 gap-1 items-center bg-amber-50/50 dark:bg-amber-950/20 rounded px-1 py-1">
                    <Input value={item?.name ?? ''} onChange={(e: any) => updateToolItem(item?.id ?? '', { name: e?.target?.value ?? '' })} className="col-span-5 h-6 text-[11px]" />
                    <Input type="number" value={item?.cost ?? 0} onChange={(e: any) => updateToolItem(item?.id ?? '', { cost: parseFloat(e?.target?.value ?? '0') || 0 })} className="col-span-3 h-6 text-[11px] font-mono" min={0} />
                    <label className="col-span-2 flex items-center gap-1">
                      <input type="checkbox" checked={item?.isOneTime ?? true} onChange={(e: any) => updateToolItem(item?.id ?? '', { isOneTime: e?.target?.checked ?? true })} className="rounded" />
                      <span className="text-[10px]">Sí</span>
                    </label>
                    <div className="col-span-2 flex justify-end">
                      <Button size="sm" variant="ghost" onClick={() => removeToolItem(item?.id ?? '')} className="h-6 w-6 p-0 text-destructive"><Trash2 className="w-3 h-3" /></Button>
                    </div>
                  </div>
                )) ?? []}
                <div className="text-[10px] text-muted-foreground mt-1">Total mochila: {formatEuro((c?.toolBagItems ?? [])?.reduce?.((s: number, i: ToolItem) => s + (i?.cost ?? 0), 0) ?? 0)}</div>
              </div>
            </div>

            {/* Equipment Items (pt8) */}
            <div className="border-t pt-4">
              <div className="flex items-center justify-between mb-3">
                <Label className="text-sm font-semibold">📦 Equipamiento<TipIcon tip="Punto 8: Carrito por vehículo nuevo + racks/mesa/silla por depósito nuevo. Costo first-time." /></Label>
                <Button size="sm" variant="outline" onClick={addEquipmentItem} className="h-7 text-xs"><Plus className="w-3 h-3 mr-1" /> Añadir</Button>
              </div>
              <div className="space-y-1">
                <div className="grid grid-cols-12 gap-1 text-[10px] text-muted-foreground font-semibold px-1 mb-1">
                  <span className="col-span-5">Nombre</span>
                  <span className="col-span-3">Costo €</span>
                  <span className="col-span-2">Por</span>
                  <span className="col-span-2"></span>
                </div>
                {(c?.equipmentItems ?? [])?.map?.((item: EquipmentItem) => (
                  <div key={item?.id} className="grid grid-cols-12 gap-1 items-center bg-indigo-50/50 dark:bg-indigo-950/20 rounded px-1 py-1">
                    <Input value={item?.name ?? ''} onChange={(e: any) => updateEquipmentItem(item?.id ?? '', { name: e?.target?.value ?? '' })} className="col-span-5 h-6 text-[11px]" />
                    <Input type="number" value={item?.cost ?? 0} onChange={(e: any) => updateEquipmentItem(item?.id ?? '', { cost: parseFloat(e?.target?.value ?? '0') || 0 })} className="col-span-3 h-6 text-[11px] font-mono" min={0} />
                    <select value={item?.per ?? 'vehicle'} onChange={(e: any) => updateEquipmentItem(item?.id ?? '', { per: e?.target?.value as 'vehicle' | 'deposit' })} className="col-span-2 text-[10px] border rounded px-1 py-0.5 bg-background h-6">
                      <option value="vehicle">Vehículo</option>
                      <option value="deposit">Depósito</option>
                    </select>
                    <div className="col-span-2 flex justify-end">
                      <Button size="sm" variant="ghost" onClick={() => removeEquipmentItem(item?.id ?? '')} className="h-6 w-6 p-0 text-destructive"><Trash2 className="w-3 h-3" /></Button>
                    </div>
                  </div>
                )) ?? []}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-indigo-400">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base"><Car className="w-5 h-5 text-indigo-500" /> Vehiculos<TipIcon tip="Costes separados para autos comerciales y furgonetas tecnicas" /></CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* AUTOS */}
            <div className="bg-blue-50/50 rounded-xl p-4 border border-blue-200 space-y-3">
              <Label className="text-xs font-bold text-blue-700 flex items-center gap-1">🚗 AUTOS COMERCIALES</Label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <NumInput label="Precio compra" value={c?.carPurchasePrice ?? 6500} onChange={(v: number) => updateConfig({ carPurchasePrice: v })} suffix="EUR" tip="Precio de compra de un auto comercial" />
                <NumInput label="Amortizacion" value={c?.carAmortizationMonths ?? c?.amortizationMonths ?? 36} onChange={(v: number) => updateConfig({ carAmortizationMonths: v })} min={0} max={120} suffix="meses" tip="Meses de amortizacion. 0 = ya amortizado" />
                <NumInput label="Combustible" value={c?.fuelMonthlyCar ?? 180} onChange={(v: number) => updateConfig({ fuelMonthlyCar: v })} suffix="EUR/mes" tip="Gasto mensual de combustible por auto" />
                <NumInput label="Peajes" value={c?.tollMonthlyCar ?? 30} onChange={(v: number) => updateConfig({ tollMonthlyCar: v })} suffix="EUR/mes" tip="Peajes mensuales por auto" />
                <NumInput label="Parking" value={c?.parkingMonthlyCar ?? 50} onChange={(v: number) => updateConfig({ parkingMonthlyCar: v })} suffix="EUR/mes" tip="Parking mensual por auto" />
              </div>
              <Label className="text-[10px] text-blue-600 mt-2 block">Mantenimiento anual auto:</Label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <NumInput label="Mecanico" value={c?.maintenanceMechanicCar ?? c?.maintenanceMechanic ?? 300} onChange={(v: number) => updateConfig({ maintenanceMechanicCar: v })} suffix="EUR/a" tip="Reparaciones mecanicas anuales por auto" />
                <NumInput label="Patente" value={c?.maintenancePatenteCar ?? c?.maintenancePatente ?? 100} onChange={(v: number) => updateConfig({ maintenancePatenteCar: v })} suffix="EUR/a" />
                <NumInput label="Impuestos" value={c?.maintenanceImpuestosCar ?? c?.maintenanceImpuestos ?? 150} onChange={(v: number) => updateConfig({ maintenanceImpuestosCar: v })} suffix="EUR/a" />
                <NumInput label="Seguro" value={c?.maintenanceSeguroCar ?? c?.maintenanceSeguro ?? 200} onChange={(v: number) => updateConfig({ maintenanceSeguroCar: v })} suffix="EUR/a" />
                <NumInput label="Otros" value={c?.maintenanceOtrosCar ?? c?.maintenanceOtros ?? 50} onChange={(v: number) => updateConfig({ maintenanceOtrosCar: v })} suffix="EUR/a" />
              </div>
            </div>
            {/* FURGONETAS */}
            <div className="bg-emerald-50/50 rounded-xl p-4 border border-emerald-200 space-y-3">
              <Label className="text-xs font-bold text-emerald-700 flex items-center gap-1">🚐 FURGONETAS TECNICAS</Label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <NumInput label="Precio compra" value={c?.vanPurchasePrice ?? 11000} onChange={(v: number) => updateConfig({ vanPurchasePrice: v })} suffix="EUR" tip="Precio de compra de una furgoneta tecnica" />
                <NumInput label="Amortizacion" value={c?.vanAmortizationMonths ?? c?.amortizationMonths ?? 48} onChange={(v: number) => updateConfig({ vanAmortizationMonths: v })} min={0} max={120} suffix="meses" tip="Meses de amortizacion. 0 = ya amortizada" />
                <NumInput label="Combustible" value={c?.fuelMonthlyVan ?? 250} onChange={(v: number) => updateConfig({ fuelMonthlyVan: v })} suffix="EUR/mes" tip="Gasto mensual de combustible por furgoneta" />
                <NumInput label="Peajes" value={c?.tollMonthlyVan ?? 30} onChange={(v: number) => updateConfig({ tollMonthlyVan: v })} suffix="EUR/mes" />
                <NumInput label="Parking" value={c?.parkingMonthlyVan ?? 50} onChange={(v: number) => updateConfig({ parkingMonthlyVan: v })} suffix="EUR/mes" />
              </div>
              <Label className="text-[10px] text-emerald-600 mt-2 block">Mantenimiento anual furgoneta:</Label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <NumInput label="Mecanico" value={c?.maintenanceMechanicVan ?? c?.maintenanceMechanic ?? 400} onChange={(v: number) => updateConfig({ maintenanceMechanicVan: v })} suffix="EUR/a" />
                <NumInput label="Patente" value={c?.maintenancePatenteVan ?? c?.maintenancePatente ?? 120} onChange={(v: number) => updateConfig({ maintenancePatenteVan: v })} suffix="EUR/a" />
                <NumInput label="Impuestos" value={c?.maintenanceImpuestosVan ?? c?.maintenanceImpuestos ?? 180} onChange={(v: number) => updateConfig({ maintenanceImpuestosVan: v })} suffix="EUR/a" />
                <NumInput label="Seguro" value={c?.maintenanceSeguroVan ?? c?.maintenanceSeguro ?? 250} onChange={(v: number) => updateConfig({ maintenanceSeguroVan: v })} suffix="EUR/a" />
                <NumInput label="Otros" value={c?.maintenanceOtrosVan ?? c?.maintenanceOtros ?? 60} onChange={(v: number) => updateConfig({ maintenanceOtrosVan: v })} suffix="EUR/a" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-teal-400">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base"><MapPin className="w-5 h-5 text-teal-500" /> Ciudades y Recursos<TipIcon tip="Gestión de ciudades por región, con opción propia vs tercerizada (punto 10)" /></CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {(['andalusia', 'resto'] as const)?.map?.((region: 'andalusia' | 'resto') => (
              <div key={region}>
                <div className="flex items-center justify-between mb-2">
                  <Label className={`text-sm font-semibold ${region === 'andalusia' ? 'text-emerald-600 dark:text-emerald-400' : 'text-blue-600 dark:text-blue-400'}`}>
                    {region === 'andalusia' ? '🟢 Andalucía' : '🔵 Resto de España'}
                  </Label>
                  <Button size="sm" variant="outline" onClick={() => addCity(region)} className="h-7 text-xs"><Plus className="w-3 h-3 mr-1" /> Añadir</Button>
                </div>
                <div className="space-y-3">
                  {(c?.cities ?? [])?.filter?.((city: City) => city?.region === region)?.map?.((city: City) => (
                    <div key={city?.id} className={`bg-muted/50 rounded-lg px-3 py-2.5 space-y-2 ${city?.isTercerizada ? 'border-l-2 border-l-orange-400' : ''}`}>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Input value={city?.name ?? ''} onChange={(e: any) => updateCity(city?.id ?? '', { name: e?.target?.value ?? '' })} className="h-7 text-sm w-32" placeholder="Ciudad" />
                        <select value={city?.openMonth ?? -1} onChange={(e: any) => updateCity(city?.id ?? '', { openMonth: parseInt(e?.target?.value ?? '-1') })} className="text-xs border rounded px-2 py-1 bg-background h-7">
                          <option value={-1}>No activa</option>
                          {monthLabels?.map?.((m: string, i: number) => <option key={i} value={i}>{m}</option>) ?? []}
                        </select>
                        <Input type="number" value={city?.weight ?? 1} onChange={(e: any) => updateCity(city?.id ?? '', { weight: parseFloat(e?.target?.value ?? '1') || 1 })} className="h-7 text-xs font-mono w-14" min={0} />
                        <span className="text-[10px] text-muted-foreground">peso<TipIcon tip="Factor de distribución proporcional de revenue: peso ciudad / suma pesos activos" /></span>
                        <label className="flex items-center gap-1 text-xs">
                          <input type="checkbox" checked={city?.isPrincipal ?? false} onChange={(e: any) => updateCity(city?.id ?? '', { isPrincipal: e?.target?.checked ?? false })} className="rounded" />
                          <span className="text-[10px]">Principal</span>
                        </label>
                        <label className="flex items-center gap-1 text-xs">
                          <input type="checkbox" checked={city?.isTercerizada ?? false} onChange={(e: any) => updateCity(city?.id ?? '', { isTercerizada: e?.target?.checked ?? false })} className="rounded" />
                          <span className="text-[10px] text-orange-600 dark:text-orange-400">Tercerizada<TipIcon tip="Ciudad operada por técnicos tercerizados. Los costos de apertura son diferentes (punto 10)." /></span>
                        </label>
                        <div className="flex-1" />
                        <Button size="sm" variant="ghost" onClick={() => removeCity(city?.id ?? '')} className="h-7 w-7 p-0 text-destructive hover:bg-destructive/10"><Trash2 className="w-3.5 h-3.5" /></Button>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {city?.isPrincipal ? (
                          <>
                            <span className="text-[10px] text-muted-foreground">Almacenes:</span>
                            <Input type="number" value={city?.warehouses ?? 0} onChange={(e: any) => updateCity(city?.id ?? '', { warehouses: parseInt(e?.target?.value ?? '0') || 0 })} className="h-6 text-[11px] font-mono w-16" min={0} />
                            <span className="text-[10px] text-muted-foreground">×</span>
                            <Input type="number" value={city?.warehouseCost ?? 590} onChange={(e: any) => updateCity(city?.id ?? '', { warehouseCost: parseFloat(e?.target?.value ?? '590') || 0 })} className="h-6 text-[11px] font-mono w-16" min={0} />
                            <span className="text-[10px] text-muted-foreground">€/mes</span>
                          </>
                        ) : (
                          <>
                            <span className="text-[10px] text-muted-foreground">Depósitos:</span>
                            <Input type="number" value={city?.depositos ?? 0} onChange={(e: any) => updateCity(city?.id ?? '', { depositos: parseInt(e?.target?.value ?? '0') || 0 })} className="h-6 text-[11px] font-mono w-16" min={0} />
                            <span className="text-[10px] text-muted-foreground">×</span>
                            <Input type="number" value={city?.depositoCost ?? 200} onChange={(e: any) => updateCity(city?.id ?? '', { depositoCost: parseFloat(e?.target?.value ?? '200') || 0 })} className="h-6 text-[11px] font-mono w-16" min={0} />
                            <span className="text-[10px] text-muted-foreground">€/mes</span>
                          </>
                        )}
                        <span className="text-[10px] text-muted-foreground ml-2">Internet:</span>
                        <Input type="number" value={city?.internetCost ?? 40} onChange={(e: any) => updateCity(city?.id ?? '', { internetCost: parseFloat(e?.target?.value ?? '40') || 0 })} className="h-6 text-[11px] font-mono w-14" min={0} />
                        <span className="text-[10px] text-muted-foreground">Luz:</span>
                        <Input type="number" value={city?.electricityCost ?? 50} onChange={(e: any) => updateCity(city?.id ?? '', { electricityCost: parseFloat(e?.target?.value ?? '50') || 0 })} className="h-6 text-[11px] font-mono w-14" min={0} />
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] text-muted-foreground">🚗 Coches:</span>
                        <Input type="number" value={city?.carsAssigned ?? 0} onChange={(e: any) => updateCity(city?.id ?? '', { carsAssigned: parseInt(e?.target?.value ?? '0') || 0 })} className="h-6 text-[11px] font-mono w-16" min={0} />
                        <span className="text-[10px] text-muted-foreground">🚐 Furgonetas:</span>
                        <Input type="number" value={city?.vansAssigned ?? 0} onChange={(e: any) => updateCity(city?.id ?? '', { vansAssigned: parseInt(e?.target?.value ?? '0') || 0 })} className="h-6 text-[11px] font-mono w-16" min={0} />
                        <span className="text-[10px] text-muted-foreground ml-2">🏠 Piso:</span>
                        <input type="checkbox" checked={city?.apartmentEnabled ?? false} onChange={(e: any) => updateCity(city?.id ?? '', { apartmentEnabled: e?.target?.checked ?? false })} className="rounded" />
                        {city?.apartmentEnabled && (
                          <>
                            <Input type="number" value={city?.apartmentCost ?? 700} onChange={(e: any) => updateCity(city?.id ?? '', { apartmentCost: parseFloat(e?.target?.value ?? '700') || 0 })} className="h-6 text-[11px] font-mono w-16" min={0} />
                            <span className="text-[10px] text-muted-foreground">€/mes</span>
                          </>
                        )}
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] text-muted-foreground">📦 Logística/máq:<TipIcon tip="Pt1: Costo logístico one-time por máquina en esta ciudad" /></span>
                        <Input type="number" value={city?.logisticsCostPerMachine ?? 40} onChange={(e: any) => updateCity(city?.id ?? '', { logisticsCostPerMachine: parseFloat(e?.target?.value ?? '40') || 0 })} className="h-6 text-[11px] font-mono w-14" min={0} />
                        {city?.name?.toLowerCase()?.includes?.('madrid') && (
                          <>
                            <span className="text-[10px] text-muted-foreground">📦 Repuestos/mes:<TipIcon tip="Madrid: envío mensual de repuestos" /></span>
                            <Input type="number" value={city?.logisticsMonthlySpares ?? 150} onChange={(e: any) => updateCity(city?.id ?? '', { logisticsMonthlySpares: parseFloat(e?.target?.value ?? '150') || 0 })} className="h-6 text-[11px] font-mono w-14" min={0} />
                          </>
                        )}
                        <span className="text-[10px] text-muted-foreground">✈️ Días apertura:<TipIcon tip="Pt10: Días de viaje para abrir esta ciudad. Costo = días × costo/día" /></span>
                        <Input type="number" value={city?.openingDays ?? 3} onChange={(e: any) => updateCity(city?.id ?? '', { openingDays: parseInt(e?.target?.value ?? '3') || 3 })} className="h-6 text-[11px] font-mono w-16" min={0} max={30} />
                        <span className="text-[10px] text-muted-foreground">🎯 Máq. override:<TipIcon tip="Pt2: Si > 0, fuerza una distribución manual de máquinas para esta ciudad (override del auto por peso)" /></span>
                        <Input type="number" value={city?.machinesOverride ?? 0} onChange={(e: any) => updateCity(city?.id ?? '', { machinesOverride: parseInt(e?.target?.value ?? '0') || 0 })} className="h-6 text-[11px] font-mono w-16" min={0} />
                      </div>
                      <div className="text-[10px] text-muted-foreground border-t pt-1">
                        {city?.isTercerizada && <span className="text-orange-500 mr-2">🔶 Tercerizada</span>}
                        Coste mensual: {formatEuro(
                          (city?.isPrincipal ? (city?.warehouses ?? 0) * (city?.warehouseCost ?? 0) : (city?.depositos ?? 0) * (city?.depositoCost ?? 0))
                          + (city?.internetCost ?? 0) + (city?.electricityCost ?? 0)
                          + (city?.apartmentEnabled ? (city?.apartmentCost ?? 0) : 0)
                        )}
                        {' | '}
                        Personal: {(c?.commercials ?? [])?.filter?.((co: Commercial) => (co?.cityIds ?? (co?.cityId ? [co.cityId] : [])).includes(city?.id) && co?.active)?.length ?? 0} com + {(c?.technicians ?? [])?.filter?.((t: Technician) => (t?.cityIds ?? (t?.cityId ? [t.cityId] : [])).includes(city?.id) && t?.active)?.length ?? 0} téc
                        {' | '}
                        Vehículos: {(city?.carsAssigned ?? 0) + (city?.vansAssigned ?? 0)}
                      </div>
                    </div>
                  )) ?? []}
                </div>
              </div>
            )) ?? []}
          </CardContent>
        </Card>
        </>
      )}

      {/* === TAB: COSTOS UNITARIOS (merged: viajes + extras + pricing) === */}
      {activeTab === 'costos' && (
        <>
        {/* Travel - own city openings (pt10: per day × days) */}
        <Card className="border-l-4 border-l-rose-400">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base"><Plane className="w-5 h-5 text-rose-500" /> Apertura Ciudades Propias<TipIcon tip="Pt10: Costos POR DÍA × días de apertura de cada ciudad. Días se configuran en cada ciudad." /></CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              <NumInput label="Vuelo (fijo/ciudad)" value={c?.flightPerCity ?? 600} onChange={(v: number) => updateConfig({ flightPerCity: v })} suffix="€" tip="Costo fijo de vuelo por apertura (no por día)" />
              <NumInput label="Alquiler coche/día" value={c?.carRentalPerDayCity ?? c?.carRentalPerCity ?? 150} onChange={(v: number) => updateConfig({ carRentalPerDayCity: v })} suffix="€/día" tip="Alquiler de coche por día de apertura" />
              <NumInput label="Taxi/Uber (fijo)" value={c?.taxiPerCity ?? 100} onChange={(v: number) => updateConfig({ taxiPerCity: v })} suffix="€" />
              <NumInput label="Hotel/día" value={c?.hotelPerDayCity ?? c?.hotelPerCity ?? 80} onChange={(v: number) => updateConfig({ hotelPerDayCity: v })} suffix="€/día" tip="Hotel por noche de apertura" />
              <NumInput label="Otros/día" value={c?.otherPerDayCity ?? c?.otherTravelPerCity ?? 50} onChange={(v: number) => updateConfig({ otherPerDayCity: v })} suffix="€/día" tip="Gastos varios por día (comida, etc.)" />
            </div>
          </CardContent>
        </Card>

        {/* Travel - outsourced city openings */}
        <Card className="border-l-4 border-l-orange-400">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base"><Plane className="w-5 h-5 text-orange-500" /> Apertura Ciudades Tercerizadas<TipIcon tip="Pt10: Costos POR DÍA × días de apertura de cada ciudad tercerizada." /></CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              <NumInput label="Vuelo (fijo/ciudad)" value={c?.flightPerCityOutsourced ?? 400} onChange={(v: number) => updateConfig({ flightPerCityOutsourced: v })} suffix="€" />
              <NumInput label="Alquiler coche/día" value={c?.carRentalPerDayCityOutsourced ?? c?.carRentalPerCityOutsourced ?? 100} onChange={(v: number) => updateConfig({ carRentalPerDayCityOutsourced: v })} suffix="€/día" />
              <NumInput label="Taxi/Uber (fijo)" value={c?.taxiPerCityOutsourced ?? 80} onChange={(v: number) => updateConfig({ taxiPerCityOutsourced: v })} suffix="€" />
              <NumInput label="Hotel/día" value={c?.hotelPerDayCityOutsourced ?? c?.hotelPerCityOutsourced ?? 60} onChange={(v: number) => updateConfig({ hotelPerDayCityOutsourced: v })} suffix="€/día" />
              <NumInput label="Otros/día" value={c?.otherPerDayCityOutsourced ?? c?.otherTravelPerCityOutsourced ?? 40} onChange={(v: number) => updateConfig({ otherPerDayCityOutsourced: v })} suffix="€/día" />
            </div>
          </CardContent>
        </Card>

        {/* Employee extras (point 14) */}
        <Card className="border-l-4 border-l-purple-400">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base"><Briefcase className="w-5 h-5 text-purple-500" /> Extras Empleados<TipIcon tip="Kit inicial para empleados nuevos vs renovación semestral para existentes (punto 14)" /></CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Label className="text-xs text-muted-foreground">🆕 Kit empleado nuevo (al incorporarse)</Label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <NumInput label="Herramientas (nuevo)" value={c?.newEmployeeToolsKit ?? 120} onChange={(v: number) => updateConfig({ newEmployeeToolsKit: v })} suffix="€" tip="Kit de herramientas para técnico nuevo" />
              <NumInput label="Ropa trabajo (nuevo)" value={c?.newEmployeeClothingKit ?? 80} onChange={(v: number) => updateConfig({ newEmployeeClothingKit: v })} suffix="€" tip="Ropa de trabajo completa para empleado nuevo" />
            </div>
            <Label className="text-xs text-muted-foreground">🔄 Renovación semestral (existentes)</Label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <NumInput label="Herramientas (renuevo)" value={c?.semesterRenewalTools ?? 30} onChange={(v: number) => updateConfig({ semesterRenewalTools: v })} suffix="€" tip="Reposición de herramientas cada 6 meses" />
              <NumInput label="Ropa (renuevo)" value={c?.semesterRenewalClothing ?? 30} onChange={(v: number) => updateConfig({ semesterRenewalClothing: v })} suffix="€" tip="Reposición de ropa de trabajo cada 6 meses" />
            </div>
          </CardContent>
        </Card>

        {/* Fran Travel (point 12) */}
        <Card className="border-l-4 border-l-orange-400">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base"><Plane className="w-5 h-5 text-orange-500" /> Viajes Fran (Resto España)<TipIcon tip="Francisco Sánchez viaja desde Madrid para supervisar técnicos. Incluye alquiler auto, peajes, gasolina, parking (punto 12)." /></CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <NumInput label="Días fuera/mes" value={c?.franTravelDaysPerMonth ?? 8} onChange={(v: number) => updateConfig({ franTravelDaysPerMonth: v })} min={0} max={25} tip="Noches fuera al mes para supervisión" />
              <NumInput label="Hotel/noche" value={c?.franHotelPerNight ?? 80} onChange={(v: number) => updateConfig({ franHotelPerNight: v })} suffix="€" />
              <NumInput label="Comida/día" value={c?.franFoodPerDay ?? 40} onChange={(v: number) => updateConfig({ franFoodPerDay: v })} suffix="€" />
              <NumInput label="Transporte local/día" value={c?.franTransportPerDay ?? 30} onChange={(v: number) => updateConfig({ franTransportPerDay: v })} suffix="€" />
            </div>
            <Label className="text-xs text-muted-foreground">🚗 Costes auto de alquiler (por viaje)</Label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              <NumInput label="Días alquiler auto" value={c?.franCarRentalDays ?? 4} onChange={(v: number) => updateConfig({ franCarRentalDays: v })} min={0} max={25} tip="Días mensuales de auto de alquiler" />
              <NumInput label="Costo/día alquiler" value={c?.franCarRentalCostPerDay ?? 45} onChange={(v: number) => updateConfig({ franCarRentalCostPerDay: v })} suffix="€" />
              <NumInput label="Peajes/viaje" value={c?.franTollsPerTrip ?? 60} onChange={(v: number) => updateConfig({ franTollsPerTrip: v })} suffix="€" />
              <NumInput label="Gasolina/viaje" value={c?.franFuelPerTrip ?? 80} onChange={(v: number) => updateConfig({ franFuelPerTrip: v })} suffix="€" />
              <NumInput label="Parking/viaje" value={c?.franParkingPerTrip ?? 30} onChange={(v: number) => updateConfig({ franParkingPerTrip: v })} suffix="€" />
            </div>
            <div className="bg-muted/60 rounded-lg px-3 py-2">
              <span className="text-xs text-muted-foreground">Costo mensual viajes Fran: </span>
              <span className="text-sm font-bold font-mono text-primary">
                {formatEuro(
                  ((c?.franTravelDaysPerMonth ?? 8) * ((c?.franHotelPerNight ?? 80) + (c?.franFoodPerDay ?? 40) + (c?.franTransportPerDay ?? 30))
                  + (c?.franCarRentalDays ?? 4) * (c?.franCarRentalCostPerDay ?? 45)
                  + (c?.franTollsPerTrip ?? 60) + (c?.franFuelPerTrip ?? 80) + (c?.franParkingPerTrip ?? 30))
                  * (c?.motorhomeEnabled ? (1 - (c?.motorhomeTravelReductionPct ?? 60) / 100) : 1)
                )}/mes
              </span>
              {c?.motorhomeEnabled && <span className="text-xs text-emerald-600 dark:text-emerald-400 ml-2">(-{c?.motorhomeTravelReductionPct ?? 60}% por autocaravana)</span>}
            </div>

            {/* Motorhome */}
            <div className="border-t pt-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Caravan className="w-5 h-5 text-teal-600" />
                  <Label className="text-sm font-semibold">Opción Autocaravana<TipIcon tip="Si se habilita, reduce los costos de viaje de Fran en el % configurado (punto 13)" /></Label>
                </div>
                <Switch checked={c?.motorhomeEnabled ?? false} onCheckedChange={(v: boolean) => updateConfig({ motorhomeEnabled: v })} />
              </div>
              {c?.motorhomeEnabled && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <NumInput label="Precio compra" value={c?.motorhomePurchasePrice ?? 45000} onChange={(v: number) => updateConfig({ motorhomePurchasePrice: v })} suffix="€" />
                    <NumInput label="Amortización" value={c?.motorhomeAmortizationMonths ?? 60} onChange={(v: number) => updateConfig({ motorhomeAmortizationMonths: v })} min={0} max={120} suffix="meses" />
                    <NumInput label="Combustible" value={c?.motorhomeFuelMonthly ?? 400} onChange={(v: number) => updateConfig({ motorhomeFuelMonthly: v })} suffix="€/mes" />
                    <NumInput label="Seguro" value={c?.motorhomeInsuranceMonthly ?? 150} onChange={(v: number) => updateConfig({ motorhomeInsuranceMonthly: v })} suffix="€/mes" />
                    <NumInput label="Mantenimiento" value={c?.motorhomeMaintenanceMonthly ?? 100} onChange={(v: number) => updateConfig({ motorhomeMaintenanceMonthly: v })} suffix="€/mes" />
                    <NumInput label="% Reducción viajes" value={c?.motorhomeTravelReductionPct ?? 60} onChange={(v: number) => updateConfig({ motorhomeTravelReductionPct: v })} min={0} max={100} suffix="%" tip="Porcentaje de reducción en costos de viaje de Fran (configurable, punto 13)" />
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-amber-400">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base"><CreditCard className="w-5 h-5 text-amber-500" /> Pricing & Mix Venta/Renta<TipIcon tip="Precios de renta y venta, descuentos, IVA y mix de operación" /></CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <NumInput label="Alquiler base" value={c?.baseRentalPrice ?? 150} onChange={(v: number) => updateConfig({ baseRentalPrice: v })} suffix="€/mes" tip="Precio mensual de renta ex-IVA por máquina" critical />
              <NumInput label="Precio venta" value={c?.salePrice ?? 3500} onChange={(v: number) => updateConfig({ salePrice: v })} suffix="€" tip="Precio de venta ex-IVA por máquina" />
              <NumInput label="Descuento" value={c?.discountPct ?? 10} onChange={(v: number) => updateConfig({ discountPct: v })} min={0} max={50} step={0.5} suffix="%" tip="Descuento medio aplicado sobre precio base" />
              <NumInput label="IVA" value={c?.ivaPct ?? 21} onChange={(v: number) => updateConfig({ ivaPct: v })} min={0} max={30} step={0.5} suffix="%" tip="Impuesto sobre el Valor Añadido" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <NumInput label="Duración contrato" value={c?.contractMonths ?? 12} onChange={(v: number) => updateConfig({ contractMonths: v })} min={1} max={36} suffix="meses" tip="Duración estándar del contrato de renta" />
              <div className="space-y-1 col-span-2">
                <Label className="text-xs text-muted-foreground">% Venta vs Renta: {c?.salePct ?? 0}% venta / {100 - (c?.salePct ?? 0)}% renta</Label>
                <Slider value={[c?.salePct ?? 0]} onValueChange={(v: number[]) => updateConfig({ salePct: v?.[0] ?? 0 })} min={0} max={100} step={5} className="mt-2" />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
              <div className="bg-muted/60 rounded-lg px-3 py-2">
                <Label className="text-[10px] text-muted-foreground">Renta neta</Label>
                <div className="font-mono text-sm font-bold text-primary">{formatEuro(netPrice)}/mes</div>
                <div className="text-[10px] text-muted-foreground">Contrato: {formatEuro(contractVal)}</div>
              </div>
              <div className="bg-muted/60 rounded-lg px-3 py-2">
                <Label className="text-[10px] text-muted-foreground">Venta neta</Label>
                <div className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">{formatEuro(netSalePrice)}</div>
              </div>
            </div>
          </CardContent>
        </Card>
        </>
      )}
    </div>
    </TooltipProvider>
  );
}
