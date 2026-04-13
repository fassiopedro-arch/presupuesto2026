'use client';

import { useState } from 'react';
import { ScenarioConfig, City, Commercial, Technician, MONTHS, CountryId } from '@/lib/types';
import { COUNTRY_LABELS } from '@/lib/defaults';
import { autoAssignCityResources, formatEuro } from '@/lib/calculations';
import { FIELD_DEFINITIONS } from '@/lib/field-definitions';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronUp, Plus, Trash2, HelpCircle, User, Wrench } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface ExpansionMapProps {
  config: ScenarioConfig;
  updateConfig: (updates: Partial<ScenarioConfig>) => void;
  regionFilter?: 'total' | 'andalusia' | 'resto';
  activeCountry?: CountryId;
  addChangeLog?: (action: string, details: string) => void;
}

const MONTH_LABELS = ['Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

function FieldLabel({ fieldKey, fallbackLabel, className }: { fieldKey: string; fallbackLabel?: string; className?: string }) {
  const def = FIELD_DEFINITIONS[fieldKey];
  const label = def?.label ?? fallbackLabel ?? fieldKey;
  if (!def?.description) return <Label className={className ?? 'text-[10px] text-muted-foreground'}>{label}</Label>;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className={`${className ?? 'text-[10px] text-muted-foreground'} flex items-center gap-0.5 hover:text-foreground transition-colors cursor-help`}>
          {label}
          <HelpCircle className="w-2.5 h-2.5 opacity-40" />
        </button>
      </PopoverTrigger>
      <PopoverContent side="top" className="max-w-xs p-3">
        <p className="text-xs font-semibold mb-1">{label}</p>
        <p className="text-xs text-muted-foreground leading-relaxed">{def.description}</p>
      </PopoverContent>
    </Popover>
  );
}

export default function ExpansionMap({ config, updateConfig, regionFilter = 'total', activeCountry = 'spain', addChangeLog }: ExpansionMapProps) {
  const c = config ?? {} as ScenarioConfig;
  const [expandedCity, setExpandedCity] = useState<string | null>(null);
  const countryInfo = COUNTRY_LABELS[activeCountry];
  const hasSubRegions = activeCountry === 'spain';

  const updateCity = (id: string, updates: Partial<City>) => {
    updateConfig({
      cities: (c?.cities ?? []).map((city: City) =>
        city?.id === id ? { ...city, ...updates } as City : city
      ),
    });
  };

  const activateCity = (id: string, monthIdx: number) => {
    const city = (c?.cities ?? []).find((ci: City) => ci?.id === id);
    if (!city) return;
    const isCurrentlyActive = (city.openMonth ?? -1) >= 0 && city.openMonth === monthIdx;
    if (isCurrentlyActive) {
      updateCity(id, { openMonth: -1 });
      addChangeLog?.('Ciudad desactivada', `${city.name}`);
    } else {
      const autoResources = autoAssignCityResources({ ...city, openMonth: monthIdx });
      updateCity(id, { openMonth: monthIdx, ...autoResources });
      addChangeLog?.('Ciudad activada', `${city.name} en ${MONTHS[monthIdx]}`);
      // P1: Auto-create a technician for propia cities if none assigned
      if (!(city.isTercerizada ?? false)) {
        const existingTechs = (c?.technicians ?? []).filter((t: Technician) => (t?.cityIds ?? (t?.cityId ? [t.cityId] : [])).includes(id) && t?.active !== false);
        if (existingTechs.length === 0) {
          const newTech: Technician = {
            id: `tech_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            name: `Téc. ${city.name}`,
            startMonth: monthIdx,
            active: true,
            isOwn: true,
            cityIds: [id],
            socialChargesPct: c?.socialChargesPctDefault ?? 33,
            commissionEnabled: false,
            commissionPct: 0,
            commissionBonusScales: [],
            installVisitsPerDay: 3,
            serviceVisitsPerDay: 6,
            workingDaysPerMonth: 22,
            travelDaysPerMonth: 0, hotelPerNight: 70, foodPerDay: 35, transportPerDay: 20,
          };
          updateConfig({ technicians: [...(c?.technicians ?? []), newTech] });
        }
      }
    }
  };

  const toggleType = (id: string) => {
    const city = (c?.cities ?? []).find((ci: City) => ci?.id === id);
    if (!city) return;
    const newTercerizada = !(city.isTercerizada ?? false);
    const updatedCity = { ...city, isTercerizada: newTercerizada };
    const autoResources = autoAssignCityResources(updatedCity);
    updateCity(id, { isTercerizada: newTercerizada, ...autoResources });
    addChangeLog?.('Tipo cambiado', `${city.name} → ${newTercerizada ? 'Tercerizada' : 'Propia'}`);
  };

  const togglePrincipal = (id: string) => {
    const city = (c?.cities ?? []).find((ci: City) => ci?.id === id);
    if (!city) return;
    const newPrincipal = !(city.isPrincipal ?? false);
    const updatedCity = { ...city, isPrincipal: newPrincipal };
    const autoResources = autoAssignCityResources(updatedCity);
    updateCity(id, { isPrincipal: newPrincipal, ...autoResources });
  };

  const addCity = (region: 'andalusia' | 'resto') => {
    const newCity: City = {
      id: `city_${Date.now()}`,
      name: hasSubRegions ? (region === 'andalusia' ? 'Nueva And.' : 'Nueva ciudad') : 'Nueva ciudad',
      region, openMonth: -1, weight: 1, isPrincipal: false,
      isTercerizada: hasSubRegions ? region === 'resto' : false,
      logisticsCostPerMachine: 40, openingDays: 3,
      warehouses: 0, warehouseCost: 400, depositos: 1, depositoCost: 200,
      internetCost: 40, electricityCost: 50, apartmentEnabled: false, apartmentCost: 0,
      carsAssigned: 0, vansAssigned: 0, notes: '',
    };
    updateConfig({ cities: [...(c?.cities ?? []), newCity] });
    addChangeLog?.('Ciudad añadida', newCity.name);
  };

  const removeCity = (id: string) => {
    const city = (c?.cities ?? []).find((ci: City) => ci?.id === id);
    updateConfig({ cities: (c?.cities ?? []).filter((city: City) => city?.id !== id) });
    addChangeLog?.('Ciudad eliminada', city?.name ?? id);
  };

  // Technician management for territory
  const addTechToCity = (cityId: string) => {
    const city = (c?.cities ?? []).find((ci: City) => ci?.id === cityId);
    const newTech: Technician = {
      id: `tech_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: `Téc. ${city?.name ?? ''}`,
      startMonth: city?.openMonth ?? 0,
      active: true,
      isOwn: !(city?.isTercerizada ?? false),
      cityIds: [cityId],
      socialChargesPct: c?.socialChargesPctDefault ?? 33,
      commissionEnabled: false, commissionPct: 0, commissionBonusScales: [],
      installVisitsPerDay: 3, serviceVisitsPerDay: 6, workingDaysPerMonth: 22,
      travelDaysPerMonth: 0, hotelPerNight: 70, foodPerDay: 35, transportPerDay: 20,
    };
    updateConfig({ technicians: [...(c?.technicians ?? []), newTech] });
    addChangeLog?.('Técnico añadido', `${newTech.name} en ${city?.name ?? ''}`);
  };

  const removeTech = (techId: string) => {
    const tech = (c?.technicians ?? []).find((t: Technician) => t?.id === techId);
    updateConfig({ technicians: (c?.technicians ?? []).filter((t: Technician) => t?.id !== techId) });
    addChangeLog?.('Técnico eliminado', tech?.name ?? techId);
  };

  const updateTech = (techId: string, updates: Partial<Technician>) => {
    updateConfig({
      technicians: (c?.technicians ?? []).map((t: Technician) =>
        t?.id === techId ? { ...t, ...updates } as Technician : t
      ),
    });
  };

  const getPersonnelCount = (cityId: string) => {
    const coms = (c?.commercials ?? []).filter((co: Commercial) => (co?.cityIds ?? (co?.cityId ? [co.cityId] : [])).includes(cityId) && co?.active !== false && (co?.startMonth ?? -1) >= 0).length;
    const techs = (c?.technicians ?? []).filter((t: Technician) => (t?.cityIds ?? (t?.cityId ? [t.cityId] : [])).includes(cityId) && t?.active !== false && (t?.startMonth ?? -1) >= 0).length;
    return { coms, techs };
  };

  const getCityTechnicians = (cityId: string): Technician[] => {
    return (c?.technicians ?? []).filter((t: Technician) => (t?.cityIds ?? (t?.cityId ? [t.cityId] : [])).includes(cityId) && t?.active !== false);
  };

  const renderRegion = (region: 'andalusia' | 'resto', label: string, color: string) => {
    const cities = (c?.cities ?? []).filter((city: City) => city?.region === region);
    return (
      <div className="space-y-1">
        <div className="flex items-center justify-between px-2 py-1">
          <span className={`text-sm font-bold ${color}`}>{label}</span>
          <Button size="sm" variant="ghost" onClick={() => addCity(region)} className="h-6 text-[10px] px-2">
            <Plus className="w-3 h-3 mr-1" /> Ciudad
          </Button>
        </div>
        {cities.map((city: City) => {
          const isExpanded = expandedCity === city.id;
          const personnel = getPersonnelCount(city.id);
          const isActive = (city.openMonth ?? -1) >= 0;
          const isTercerizada = city.isTercerizada ?? false;
          const isPrincipal = city.isPrincipal ?? false;
          const cityTechs = getCityTechnicians(city.id);

          return (
            <div key={city.id} className={`rounded-lg border transition-all ${
              isExpanded ? 'border-primary/30 bg-primary/5' : 'border-transparent bg-muted/30 hover:bg-muted/50'
            }`}>
              {/* Main row */}
              <div className="flex items-center gap-1 px-2 py-1.5">
                <div className="w-24 min-w-[96px] flex items-center gap-1">
                  <button onClick={() => setExpandedCity(isExpanded ? null : city.id)} className="p-0.5 rounded hover:bg-muted transition-colors">
                    {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>
                  <span className="text-xs font-semibold truncate" title={city.name}>{city.name}</span>
                </div>

                <div className="flex gap-0.5 w-[70px] min-w-[70px]">
                  <button onClick={() => toggleType(city.id)} className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold transition-all ${
                    isTercerizada ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                  }`} title="Click para cambiar tipo">
                    {isTercerizada ? '🏗️ Terc' : '🏠 Propia'}
                  </button>
                  {!isTercerizada && (
                    <button onClick={() => togglePrincipal(city.id)} className={`text-[9px] px-1 py-0.5 rounded-full font-bold transition-all ${
                      isPrincipal ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' : 'bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500'
                    }`} title={isPrincipal ? 'Principal (almacén)' : 'Click → principal'}>
                      {isPrincipal ? '⭐' : '☆'}
                    </button>
                  )}
                </div>

                <div className="flex gap-px flex-1">
                  {MONTH_LABELS.map((m, idx) => {
                    const isActiveMonth = isActive && idx >= (city.openMonth ?? 99) && (!city.closeMonth || city.closeMonth === undefined || city.closeMonth < 0 || idx <= city.closeMonth);
                    return (
                      <button key={idx} onClick={() => activateCity(city.id, idx)} className={`flex-1 h-7 rounded text-[9px] font-mono font-bold transition-all border ${
                        isActiveMonth
                          ? isTercerizada ? 'bg-amber-200 dark:bg-amber-800/60 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200'
                            : 'bg-emerald-200 dark:bg-emerald-800/60 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                          : 'bg-muted/50 border-transparent text-muted-foreground/40 hover:bg-muted hover:border-muted-foreground/20'
                      } ${idx === (city.openMonth ?? -1) ? 'ring-1 ring-primary ring-offset-1' : ''}`}
                        title={`${city.name} – ${MONTHS[idx]}${isActiveMonth ? ' (activa)' : ''}`}>
                        {isActiveMonth ? '●' : ''}
                      </button>
                    );
                  })}
                </div>

                <div className="w-[110px] min-w-[110px] flex items-center gap-1 text-[9px] text-muted-foreground justify-end">
                  {isActive && (
                    <>
                      {(city.carsAssigned ?? 0) > 0 && <span title="Autos">🚗{city.carsAssigned}</span>}
                      {(city.vansAssigned ?? 0) > 0 && <span title="Furgonetas">🚐{city.vansAssigned}</span>}
                      {isPrincipal && (city.warehouses ?? 0) > 0 && <span title="Almacenes">🏭{city.warehouses}</span>}
                      {!isPrincipal && (city.depositos ?? 0) > 0 && <span title="Depósitos">📦{city.depositos}</span>}
                      {personnel.coms > 0 && <span title="Comerciales">👤{personnel.coms}</span>}
                      {personnel.techs > 0 && <span title="Técnicos">🔧{personnel.techs}</span>}
                    </>
                  )}
                </div>

                <Button size="sm" variant="ghost" onClick={() => removeCity(city.id)} className="h-6 w-6 p-0 text-destructive/50 hover:text-destructive">
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>

              {/* Expanded inline editor */}
              {isExpanded && (
                <div className="px-3 pb-3 pt-1 border-t border-muted space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    <div className="space-y-1">
                      <Label className="text-[10px] text-muted-foreground">Nombre</Label>
                      <Input value={city.name} onChange={(e: any) => updateCity(city.id, { name: e.target.value })} className="h-7 text-xs" />
                    </div>
                    <div className="space-y-1">
                      <FieldLabel fieldKey="peso_distribucion" />
                      <Input type="number" value={city.weight ?? 1} onChange={(e: any) => updateCity(city.id, { weight: parseFloat(e.target.value) || 1 })} className="h-7 text-xs font-mono" min={0} />
                    </div>
                    <div className="space-y-1">
                      <FieldLabel fieldKey="dias_apertura" />
                      <Input type="number" value={city.openingDays ?? 3} onChange={(e: any) => updateCity(city.id, { openingDays: parseInt(e.target.value) || 3 })} className="h-7 text-xs font-mono" min={0} max={30} />
                    </div>
                    <div className="space-y-1">
                      <FieldLabel fieldKey="logistica_maq" />
                      <Input type="number" value={city.logisticsCostPerMachine ?? 40} onChange={(e: any) => updateCity(city.id, { logisticsCostPerMachine: parseFloat(e.target.value) || 0 })} className="h-7 text-xs font-mono" min={0} />
                    </div>
                    <div className="space-y-1">
                      <FieldLabel fieldKey="city_close_month" />
                      <select
                        value={city.closeMonth !== undefined && city.closeMonth !== null && city.closeMonth >= 0 ? city.closeMonth : -1}
                        onChange={(e: any) => {
                          const v = parseInt(e.target.value);
                          updateCity(city.id, { closeMonth: v >= 0 ? v : undefined });
                        }}
                        className="h-7 text-xs rounded border bg-background px-1 w-full"
                      >
                        <option value={-1}>Sin cierre</option>
                        {MONTH_LABELS.map((m, idx) => <option key={idx} value={idx}>{m}</option>)}
                      </select>
                    </div>
                  </div>

                  {/* Facilities */}
                  <div className="bg-muted/40 rounded-lg p-2 space-y-2">
                    <FieldLabel fieldKey="almacenes" fallbackLabel="🏢 Instalaciones" className="text-[10px] font-semibold text-muted-foreground" />
                    <div className="flex items-center gap-3 flex-wrap">
                      {isPrincipal ? (
                        <div className="flex items-center gap-1">
                          <FieldLabel fieldKey="almacenes" />
                          <Input type="number" value={city.warehouses ?? 0} onChange={(e: any) => updateCity(city.id, { warehouses: parseInt(e.target.value) || 0 })} className="h-6 text-[10px] font-mono w-14" min={0} />
                          <span className="text-[10px] text-muted-foreground">×</span>
                          <Input type="number" value={city.warehouseCost ?? 590} onChange={(e: any) => updateCity(city.id, { warehouseCost: parseFloat(e.target.value) || 0 })} className="h-6 text-[10px] font-mono w-16" min={0} />
                          <span className="text-[10px] text-muted-foreground">€</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <FieldLabel fieldKey="depositos" />
                          <Input type="number" value={city.depositos ?? 0} onChange={(e: any) => updateCity(city.id, { depositos: parseInt(e.target.value) || 0 })} className="h-6 text-[10px] font-mono w-14" min={0} />
                          <span className="text-[10px] text-muted-foreground">×</span>
                          <Input type="number" value={city.depositoCost ?? 200} onChange={(e: any) => updateCity(city.id, { depositoCost: parseFloat(e.target.value) || 0 })} className="h-6 text-[10px] font-mono w-16" min={0} />
                          <span className="text-[10px] text-muted-foreground">€</span>
                        </div>
                      )}
                      <div className="flex items-center gap-1">
                        <FieldLabel fieldKey="internet" />
                        <Input type="number" value={city.internetCost ?? 40} onChange={(e: any) => updateCity(city.id, { internetCost: parseFloat(e.target.value) || 0 })} className="h-6 text-[10px] font-mono w-14" min={0} />
                      </div>
                      <div className="flex items-center gap-1">
                        <FieldLabel fieldKey="electricidad" />
                        <Input type="number" value={city.electricityCost ?? 50} onChange={(e: any) => updateCity(city.id, { electricityCost: parseFloat(e.target.value) || 0 })} className="h-6 text-[10px] font-mono w-14" min={0} />
                      </div>
                    </div>
                  </div>

                  {/* Vehicles */}
                  {!isTercerizada && (
                    <div className="bg-blue-50/50 dark:bg-blue-950/20 rounded-lg p-2 space-y-2">
                      <Label className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">🚗 Vehículos</Label>
                      <div className="flex items-center gap-3 flex-wrap">
                        <div className="flex items-center gap-1">
                          <FieldLabel fieldKey="autos" />
                          <Input type="number" value={city.carsAssigned ?? 0} onChange={(e: any) => updateCity(city.id, { carsAssigned: parseInt(e.target.value) || 0 })} className="h-6 text-[10px] font-mono w-14" min={0} />
                        </div>
                        <div className="flex items-center gap-1">
                          <FieldLabel fieldKey="furgonetas" />
                          <Input type="number" value={city.vansAssigned ?? 0} onChange={(e: any) => updateCity(city.id, { vansAssigned: parseInt(e.target.value) || 0 })} className="h-6 text-[10px] font-mono w-14" min={0} />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 🔧 TECHNICIANS SECTION */}
                  <div className="bg-orange-50/50 dark:bg-orange-950/20 rounded-lg p-2 space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-[10px] font-semibold text-orange-600 dark:text-orange-400">👷 Equipo Técnico ({cityTechs.length})</Label>
                      <Button size="sm" variant="ghost" onClick={() => addTechToCity(city.id)} className="h-5 text-[9px] px-2 text-orange-600">
                        <Plus className="w-2.5 h-2.5 mr-0.5" /> Técnico
                      </Button>
                    </div>
                    {cityTechs.length === 0 && (
                      <p className="text-[10px] text-muted-foreground italic">Sin técnicos asignados</p>
                    )}
                    {cityTechs.map((tech: Technician) => {
                      const techCityIds = tech.cityIds ?? (tech.cityId ? [tech.cityId] : []);
                      const allCities = c?.cities ?? [];
                      const otherCities = techCityIds.filter(cid => cid !== city.id);
                      return (
                        <div key={tech.id} className={`p-1.5 rounded border space-y-1 ${
                          tech.isOwn ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20'
                            : 'border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20'
                        }`}>
                          <div className="flex items-center gap-2">
                            <span className="text-[9px] font-bold px-1 py-0.5 rounded-full bg-background">
                              {tech.isOwn ? '🏠' : '🏗️'}
                            </span>
                            <Input
                              value={tech.name ?? ''}
                              onChange={(e: any) => updateTech(tech.id, { name: e.target.value })}
                              className="h-5 text-[10px] flex-1 min-w-0"
                              placeholder="Nombre"
                            />
                            <div className="flex items-center gap-1">
                              <span className="text-[9px] text-muted-foreground">Inicio:</span>
                              <select
                                value={tech.startMonth ?? -1}
                                onChange={(e: any) => updateTech(tech.id, { startMonth: parseInt(e.target.value), active: parseInt(e.target.value) >= 0 })}
                                className="h-5 text-[10px] rounded border bg-background px-0.5 w-14"
                              >
                                <option value={-1}>--</option>
                                {MONTH_LABELS.map((m, idx) => <option key={idx} value={idx}>{m}</option>)}
                              </select>
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="text-[9px] text-muted-foreground">Fin:</span>
                              <select
                                value={tech.endMonth !== undefined && tech.endMonth !== null && tech.endMonth >= 0 ? tech.endMonth : -1}
                                onChange={(e: any) => {
                                  const v = parseInt(e.target.value);
                                  updateTech(tech.id, { endMonth: v >= 0 ? v : undefined });
                                }}
                                className="h-5 text-[10px] rounded border bg-background px-0.5 w-14"
                              >
                                <option value={-1}>--</option>
                                {MONTH_LABELS.map((m, idx) => <option key={idx} value={idx}>{m}</option>)}
                              </select>
                            </div>
                            <button
                              onClick={() => updateTech(tech.id, { isOwn: !tech.isOwn })}
                              className="text-[8px] px-1 py-0.5 rounded-full font-bold hover:opacity-80"
                              title="Cambiar tipo"
                            >
                              {tech.isOwn ? 'Propio' : 'Terc.'}
                            </button>
                            <Button size="sm" variant="ghost" onClick={() => removeTech(tech.id)} className="h-5 w-5 p-0 text-destructive/50 hover:text-destructive">
                              <Trash2 className="w-2.5 h-2.5" />
                            </Button>
                          </div>
                          {/* Multi-city assignment */}
                          <div className="flex items-center gap-1 flex-wrap ml-6">
                            <span className="text-[8px] text-muted-foreground">📍</span>
                            {allCities.filter(ci => (ci.openMonth ?? -1) >= 0).map(ci => {
                              const isAssigned = techCityIds.includes(ci.id);
                              return (
                                <button
                                  key={ci.id}
                                  onClick={() => {
                                    const newIds = isAssigned
                                      ? techCityIds.filter(cid => cid !== ci.id)
                                      : [...techCityIds, ci.id];
                                    if (newIds.length > 0) updateTech(tech.id, { cityIds: newIds });
                                  }}
                                  className={`text-[8px] px-1.5 py-0.5 rounded-full border transition-all ${
                                    isAssigned
                                      ? 'bg-blue-100 dark:bg-blue-900/40 border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300 font-semibold'
                                      : 'bg-muted/30 border-muted-foreground/20 text-muted-foreground hover:bg-muted/60'
                                  }`}
                                  title={isAssigned ? `Quitar de ${ci.name}` : `Asignar a ${ci.name}`}
                                >
                                  {ci.name}
                                </button>
                              );
                            })}
                            {otherCities.length > 0 && (
                              <span className="text-[8px] text-blue-600 dark:text-blue-400 font-medium">
                                +{otherCities.length} ciudad{otherCities.length > 1 ? 'es' : ''}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Housing + overrides */}
                  <div className="flex items-center gap-3 flex-wrap">
                    <label className="flex items-center gap-1 text-[10px]">
                      <input type="checkbox" checked={city.apartmentEnabled ?? false} onChange={(e: any) => updateCity(city.id, { apartmentEnabled: e.target.checked })} className="rounded" />
                      🏠 Piso
                    </label>
                    {city.apartmentEnabled && (
                      <div className="flex items-center gap-1">
                        <Input type="number" value={city.apartmentCost ?? 700} onChange={(e: any) => updateCity(city.id, { apartmentCost: parseFloat(e.target.value) || 0 })} className="h-6 text-[10px] font-mono w-16" min={0} />
                        <span className="text-[10px] text-muted-foreground">€/mes</span>
                      </div>
                    )}
                    <div className="flex items-center gap-1">
                      <FieldLabel fieldKey="maq_override" />
                      <Input type="number" value={city.machinesOverride ?? 0} onChange={(e: any) => updateCity(city.id, { machinesOverride: parseInt(e.target.value) || 0 })} className="h-6 text-[10px] font-mono w-14" min={0} />
                    </div>
                    {city.name?.toLowerCase()?.includes('madrid') && (
                      <div className="flex items-center gap-1">
                        <FieldLabel fieldKey="repuestos_mes" />
                        <Input type="number" value={city.logisticsMonthlySpares ?? 150} onChange={(e: any) => updateCity(city.id, { logisticsMonthlySpares: parseFloat(e.target.value) || 0 })} className="h-6 text-[10px] font-mono w-14" min={0} />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Label className="text-[10px] text-muted-foreground">Notas:</Label>
                    <Input value={city.notes ?? ''} onChange={(e: any) => updateCity(city.id, { notes: e.target.value })} className="h-6 text-[10px] flex-1" placeholder="..." />
                  </div>

                  <div className="text-[10px] text-muted-foreground border-t pt-1">
                    {isTercerizada && <span className="text-amber-600 mr-2">🔶 Tercerizada</span>}
                    Coste mensual: {formatEuro(
                      (isPrincipal ? (city.warehouses ?? 0) * (city.warehouseCost ?? 0) : (city.depositos ?? 0) * (city.depositoCost ?? 0))
                      + (city.internetCost ?? 0) + (city.electricityCost ?? 0)
                      + (city.apartmentEnabled ? (city.apartmentCost ?? 0) : 0)
                    )}
                    {' | '}
                    Personal: {personnel.coms} com + {personnel.techs} téc
                    {' | '}
                    Vehículos: {(city.carsAssigned ?? 0) + (city.vansAssigned ?? 0)}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const activeCities = (c?.cities ?? []).filter((city: City) => (city?.openMonth ?? -1) >= 0);
  const propias = activeCities.filter((city: City) => !city.isTercerizada);
  const tercerizadas = activeCities.filter((city: City) => city.isTercerizada);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-bold tracking-tight flex items-center gap-2">
          🗺️ Mapa de Expansión {countryInfo.flag}
        </h2>
        <div className="flex items-center gap-3 text-xs">
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-200 dark:bg-emerald-700 inline-block" /> Propia ({propias.length})</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-amber-200 dark:bg-amber-700 inline-block" /> Tercerizada ({tercerizadas.length})</span>
          <span className="text-muted-foreground">Total: {activeCities.length} ciudades</span>
        </div>
      </div>

      <Card>
        <CardContent className="p-3 space-y-1">
          <div className="flex items-center gap-1 px-2 py-1">
            <div className="w-24 min-w-[96px]" />
            <div className="w-[70px] min-w-[70px]" />
            <div className="flex gap-px flex-1">
              {MONTH_LABELS.map((m, idx) => (
                <div key={idx} className="flex-1 text-center text-[10px] font-semibold text-muted-foreground">{m}</div>
              ))}
            </div>
            <div className="w-[110px] min-w-[110px] text-[9px] text-muted-foreground text-right">Recursos</div>
            <div className="w-6" />
          </div>

          {hasSubRegions ? (
            <>
              {(regionFilter === 'total' || regionFilter === 'andalusia') && renderRegion('andalusia', `🟢 ${countryInfo.regionLabels.primary}`, 'text-emerald-600 dark:text-emerald-400')}
              {regionFilter === 'total' && <div className="border-t my-1" />}
              {(regionFilter === 'total' || regionFilter === 'resto') && renderRegion('resto', `🔵 ${countryInfo.regionLabels.secondary}`, 'text-blue-600 dark:text-blue-400')}
            </>
          ) : (
            renderRegion('andalusia', `${countryInfo.flag} ${countryInfo.name}`, 'text-blue-600 dark:text-blue-400')
          )}
        </CardContent>
      </Card>

      <div className="bg-muted/50 rounded-xl p-3">
        <p className="text-xs text-muted-foreground">
          💡 <strong>Click en una celda</strong> para activar/desactivar la ciudad en ese mes.
          <strong> Click en el badge</strong> para cambiar Propia ↔ Tercerizada.
          <strong> ⭐</strong> para marcar como principal (almacén propio).
          <strong> Click en títulos</strong> para ver explicaciones.
          Los recursos se auto-asignan al activar.
        </p>
      </div>
    </div>
  );
}