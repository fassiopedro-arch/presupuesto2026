'use client';

import { useState, useMemo, useRef } from 'react';
import { ScenarioConfig, MonthlyOps, MONTHS, CountryId } from '@/lib/types';
import { COUNTRY_LABELS } from '@/lib/defaults';
import { getActiveCities, formatEuro } from '@/lib/calculations';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ChevronLeft, ChevronRight, Pencil, AlertCircle,
  Car, Truck, Warehouse, MapPin, UserPlus, Trash2
} from 'lucide-react';

interface OrgChartViewProps {
  config: ScenarioConfig;
  updateConfig: (updates: Partial<ScenarioConfig>) => void;
  opsAnd: MonthlyOps[];
  opsResto: MonthlyOps[];
  machines: { andalusia: number[]; resto: number[] };
  activeCountry?: CountryId;
}

interface OrgPerson {
  positionId: string;
  defaultName: string;
  role: string;
  type: 'manager' | 'commercial' | 'tech_own' | 'tech_outsourced' | 'director';
  location?: string;
  costBreakdown?: { label: string; amount: number }[];
}

interface CityCoverage {
  cityName: string;
  cityId: string;
  hasTech: boolean;
  hasCom: boolean;
  isTercerizada: boolean;
}

interface OrgBranch {
  id: string;
  label: string;
  color: string;
  people: OrgPerson[];
  facilities: { name: string; cost: number; internetCost: number; electricityCost: number; details?: string }[];
  vehicles: { cars: number; vans: number };
  machinesTarget: number;
  machinesCumulative: number;
  cityCoverage?: CityCoverage[];
}

const ML = ['Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

/* ─── Professional Avatar SVG ─── */
const ROLE_COLORS: Record<string, { gradient: [string, string]; ring: string }> = {
  director:       { gradient: ['#6366F1', '#4338CA'], ring: '#A5B4FC' },
  manager:        { gradient: ['#3B82F6', '#1D4ED8'], ring: '#93C5FD' },
  commercial:     { gradient: ['#0891B2', '#0E7490'], ring: '#67E8F9' },
  tech_own:       { gradient: ['#059669', '#047857'], ring: '#6EE7B7' },
  tech_outsourced: { gradient: ['#9CA3AF', '#6B7280'], ring: '#D1D5DB' },
};

function ProfessionalAvatar({ name, type, size = 56, isVacant = false }: {
  name: string;
  type: string;
  size?: number;
  isVacant?: boolean;
}) {
  const colors = ROLE_COLORS[type] || ROLE_COLORS.commercial;
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map(w => w.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const gradId = `av-${type}`;

  if (isVacant) {
    return (
      <svg width={size} height={size} viewBox="0 0 56 56" fill="none">
        <circle cx="28" cy="28" r="26" fill="#FEF9C3" stroke="#EAB308" strokeWidth="1.5" strokeDasharray="4 3" />
        {/* Silhouette placeholder */}
        <circle cx="28" cy="21" r="7" fill="#FCD34D" opacity="0.5" />
        <path d="M16 46 C16 36 40 36 40 46" fill="#FCD34D" opacity="0.4" />
        <text x="28" y="33" textAnchor="middle" dominantBaseline="central" fontSize="18" fill="#A16207" fontWeight="700">?</text>
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 56 56" fill="none">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={colors.gradient[0]} />
          <stop offset="100%" stopColor={colors.gradient[1]} />
        </linearGradient>
      </defs>
      {/* Background circle with gradient */}
      <circle cx="28" cy="28" r="26" fill={`url(#${gradId})`} />
      {/* Subtle person silhouette behind initials */}
      <circle cx="28" cy="20" r="7" fill="white" opacity="0.12" />
      <path d="M15 46 C15 36 41 36 41 46" fill="white" opacity="0.08" />
      {/* Initials */}
      <text
        x="28" y="30"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={initials.length > 1 ? 15 : 18}
        fontWeight="700"
        fill="white"
        fontFamily="system-ui, -apple-system, BlinkMacSystemFont, sans-serif"
        letterSpacing="0.5"
      >
        {initials || '?'}
      </text>
      {/* Ring indicator for directors/managers */}
      {(type === 'director' || type === 'manager') && (
        <circle cx="28" cy="28" r="26" fill="none" stroke={colors.ring} strokeWidth="2" opacity="0.4" />
      )}
    </svg>
  );
}

/* ─── Tooltip wrapper ─── */
function ChartTooltip({ children, content }: { children: React.ReactNode; content: React.ReactNode }) {
  const [show, setShow] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div className="relative" ref={ref}
      onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}
    >
      {children}
      {show && (
        <div className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 bg-gray-900 text-white text-[11px] rounded-xl p-3 shadow-xl pointer-events-none">
          {content}
          <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-r-[6px] border-t-[6px] border-transparent border-t-gray-900" />
        </div>
      )}
    </div>
  );
}

/* ─── Person Node (professional avatar style) ─── */
function PersonNode({ person, orgNames, onNameChange, orderValue, onOrderChange, showOrder, onDelete, canDelete }: {
  person: OrgPerson;
  orgNames: Record<string, string>;
  onNameChange: (positionId: string, name: string) => void;
  orderValue?: number;
  onOrderChange?: (positionId: string, val: number) => void;
  showOrder?: boolean;
  onDelete?: () => void;
  canDelete?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const currentName = orgNames[person.positionId] ?? '';
  const displayName = currentName || person.defaultName;
  const isVacant = !currentName && person.type !== 'tech_outsourced';

  const nodeContent = (
    <div className="flex flex-col items-center w-[110px] group">
      <div className="relative">
        <ProfessionalAvatar
          name={isVacant ? '' : displayName}
          type={person.type}
          size={56}
          isVacant={isVacant}
        />
        {isVacant && (
          <div className="absolute -top-1 -right-1 w-4 h-4 bg-amber-400 rounded-full flex items-center justify-center">
            <AlertCircle className="w-2.5 h-2.5 text-white" />
          </div>
        )}
        {/* Hierarchy order badge */}
        {showOrder && onOrderChange && (
          <div className="absolute -right-2 -bottom-1">
            <input
              type="number"
              min={0}
              value={orderValue ?? 0}
              onChange={(e) => onOrderChange(person.positionId, parseInt(e.target.value) || 0)}
              onClick={(e) => e.stopPropagation()}
              className="w-8 h-6 text-[10px] text-center rounded-lg border border-indigo-300 bg-indigo-50 text-indigo-700 font-bold shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-400"
              title="Orden jerárquico (menor = más arriba)"
            />
          </div>
        )}
        {/* Delete button */}
        {canDelete && onDelete && (
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            className="absolute -left-2 -top-1 w-5 h-5 rounded-full bg-red-100 border border-red-300 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-200"
            title="Eliminar"
          >
            <Trash2 className="w-2.5 h-2.5 text-red-600" />
          </button>
        )}
      </div>
      <div className="mt-1.5 text-center w-full">
        {editing ? (
          <Input
            autoFocus
            value={currentName}
            onChange={(e: any) => onNameChange(person.positionId, e.target.value)}
            onBlur={() => setEditing(false)}
            onKeyDown={(e: any) => { if (e.key === 'Enter') setEditing(false); }}
            className="h-5 text-[10px] px-1 py-0 text-center"
            placeholder="Nombre"
          />
        ) : (
          <button
            onClick={() => person.type !== 'tech_outsourced' && setEditing(true)}
            className="group/name w-full"
          >
            <p className={`text-[11px] font-bold leading-tight truncate ${
              isVacant ? 'text-amber-600 italic' : 'text-gray-800'
            }`}>
              {isVacant ? 'Vacante' : displayName}
            </p>
            {person.type !== 'tech_outsourced' && (
              <Pencil className="w-2.5 h-2.5 text-muted-foreground mx-auto opacity-0 group-hover/name:opacity-100 transition-opacity" />
            )}
          </button>
        )}
        <p className="text-[9px] text-gray-500 leading-tight mt-0.5">{person.role}</p>
        {person.location && (
          <p className="text-[8px] text-gray-400 flex items-center justify-center gap-0.5">
            <MapPin className="w-2 h-2" />{person.location}
          </p>
        )}
      </div>
    </div>
  );

  if (person.costBreakdown && person.costBreakdown.length > 0) {
    const totalCost = person.costBreakdown.reduce((s, c) => s + c.amount, 0);
    return (
      <ChartTooltip content={
        <div>
          <p className="font-semibold mb-1.5">{person.role}</p>
          {person.costBreakdown.map((c, i) => (
            <div key={i} className="flex justify-between gap-2">
              <span className="opacity-80">{c.label}</span>
              <span className="font-mono">{formatEuro(c.amount)}</span>
            </div>
          ))}
          <div className="border-t border-white/20 mt-1.5 pt-1.5 flex justify-between font-semibold">
            <span>Total/mes</span>
            <span className="font-mono">{formatEuro(totalCost)}</span>
          </div>
        </div>
      }>
        {nodeContent}
      </ChartTooltip>
    );
  }
  return nodeContent;
}

/* ─── Resource Badges (vehicles, facilities) ─── */
function ResourceBadge({ icon, label, count }: { icon: React.ReactNode; label: string; count: number }) {
  if (count === 0) return null;
  return (
    <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/80 border border-gray-200 shadow-sm text-[10px]">
      {icon}
      <span className="font-medium text-gray-600">{count} {label}</span>
    </div>
  );
}

export default function OrgChartView({ config, updateConfig, opsAnd, opsResto, machines, activeCountry = 'spain' }: OrgChartViewProps) {
  const [selectedMonth, setSelectedMonth] = useState(0);
  const [regionFilter, setRegionFilter] = useState<'all' | 'andalusia' | 'resto'>('all');

  const orgNames = config?.orgNames ?? {};
  const orgOrder = config?.orgOrder ?? {};

  const handleNameChange = (positionId: string, name: string) => {
    const newNames = { ...(config?.orgNames ?? {}), [positionId]: name };
    // Bidirectional sync: if positionId maps to a commercial or technician, update their name too
    const updates: Partial<ScenarioConfig> = { orgNames: newNames };
    const comMatch = positionId.match(/^(?:and|com)-com-(\d+)$/);
    const techMatch = positionId.match(/^and-tech-(tech\w+)$/);
    if (comMatch) {
      const comIdx = parseInt(comMatch[1]);
      const comms = [...(config?.commercials ?? [])];
      if (comms[comIdx]) {
        comms[comIdx] = { ...comms[comIdx], name: name || comms[comIdx].name };
        updates.commercials = comms;
      }
    } else if (techMatch) {
      const techId = techMatch[1];
      updates.technicians = (config?.technicians ?? []).map(t =>
        t.id === techId ? { ...t, name: name || t.name } : t
      );
    }
    updateConfig(updates);
  };

  // Update hierarchy order for a person
  const handleOrderChange = (positionId: string, val: number) => {
    const newOrder = { ...(config?.orgOrder ?? {}), [positionId]: val };
    updateConfig({ orgOrder: newOrder });
  };

  // Delete person: remove a commercial or technician from config
  const handleDeletePerson = (positionId: string) => {
    // Commercial patterns: and-com-0, com-resto-0
    const andComMatch = positionId.match(/^and-com-(\d+)$/);
    const restoComMatch = positionId.match(/^com-resto-(\d+)$/);
    // Tech patterns: and-tech-{techId}, resto-tech-{techId}
    const techMatch = positionId.match(/^(?:and|resto)-tech-(.+)$/);

    if (andComMatch) {
      // Andalucía commercials use index into the filtered "and" commercials
      const comIdx = parseInt(andComMatch[1]);
      const comms = [...(config?.commercials ?? [])];
      // The "and" commercials in the org chart are the first N based on opsAnd.commercialsNeeded
      // They map to comms by index
      if (comms[comIdx]) {
        comms.splice(comIdx, 1);
        updateConfig({ commercials: comms });
      }
    } else if (restoComMatch) {
      const comIdx = parseInt(restoComMatch[1]);
      const comms = [...(config?.commercials ?? [])];
      if (comms[comIdx]) {
        comms.splice(comIdx, 1);
        updateConfig({ commercials: comms });
      }
    } else if (techMatch) {
      const techId = techMatch[1];
      updateConfig({ technicians: (config?.technicians ?? []).filter(t => t.id !== techId) });
    }
  };

  // Add vehicle or deposit to a city
  const handleAddResource = (branchId: string, resource: 'car' | 'van' | 'deposito') => {
    const cities = [...(config?.cities ?? [])];
    // Find the principal city for this branch
    const region = branchId === 'andalusia' ? 'andalusia' : 'resto';
    const principalIdx = cities.findIndex(c => c.region === region && c.isPrincipal);
    // If no principal, find any active city in this region
    const targetIdx = principalIdx >= 0 ? principalIdx : cities.findIndex(c => c.region === region && (c.openMonth ?? -1) >= 0);
    if (targetIdx < 0) return;
    const city = { ...cities[targetIdx] };
    if (resource === 'car') city.carsAssigned = (city.carsAssigned ?? 0) + 1;
    else if (resource === 'van') city.vansAssigned = (city.vansAssigned ?? 0) + 1;
    else if (resource === 'deposito') city.depositos = (city.depositos ?? 0) + 1;
    cities[targetIdx] = city;
    updateConfig({ cities });
  };

  // Add person: adds a new commercial or technician to config
  const handleAddPerson = (branchId: string, type: 'commercial' | 'tech_own') => {
    if (type === 'commercial') {
      const existing = config?.commercials ?? [];
      const newCom = {
        id: `com_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: `Comercial ${existing.length + 1}`,
        startMonth: selectedMonth,
        active: true,
        cityIds: [branchId === 'andalusia' ? (config?.cities?.find(c => c.region === 'andalusia')?.id ?? 'malaga') : (config?.cities?.find(c => c.region === 'resto')?.id ?? 'madrid')],
        workingDaysPerMonth: config?.workingDaysPerMonth ?? 21,
        closeRate: config?.closeRate ?? 20,
        visitsPerDay: config?.visitsPerDay ?? 20,
        machinesPerPlace: config?.machinesPerClient ?? 2,
        socialChargesPct: config?.socialChargesPctDefault ?? 33,
        travelDaysPerMonth: 0, hotelPerNight: 70, foodPerDay: 35, transportPerDay: 20,
      };
      updateConfig({ commercials: [...existing, newCom] });
    } else {
      const existing = config?.technicians ?? [];
      const newTech = {
        id: `tech_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: `Técnico ${existing.length + 1}`,
        startMonth: selectedMonth,
        active: true,
        isOwn: true,
        cityIds: [branchId === 'andalusia' ? (config?.cities?.find(c => c.region === 'andalusia')?.id ?? 'malaga') : (config?.cities?.find(c => c.region === 'resto')?.id ?? 'madrid')],
        socialChargesPct: config?.socialChargesPctDefault ?? 33,
        commissionEnabled: false,
        commissionPct: 0,
        commissionBonusScales: [],
        installVisitsPerDay: 3,
        serviceVisitsPerDay: 6,
        workingDaysPerMonth: 22,
        travelDaysPerMonth: 0, hotelPerNight: 70, foodPerDay: 35, transportPerDay: 20,
      };
      updateConfig({ technicians: [...existing, newTech] });
    }
  };

  const branches = useMemo(() => {
    const c = config ?? ({} as ScenarioConfig);
    const idx = selectedMonth;
    const oA = opsAnd?.[idx];
    const oR = opsResto?.[idx];
    if (!oA || !oR) return [];

    const cumAnd = (machines?.andalusia ?? []).slice(0, idx + 1).reduce((a, b) => a + (b ?? 0), 0);
    const cumResto = (machines?.resto ?? []).slice(0, idx + 1).reduce((a, b) => a + (b ?? 0), 0);

    const andCities = getActiveCities(c, idx, 'andalusia');
    const restoCities = getActiveCities(c, idx, 'resto');

    const activeTechs = (c?.technicians ?? []).filter(t =>
      t?.active !== false && (t?.startMonth ?? -1) >= 0 && (t?.startMonth ?? -1) <= idx
    );

    const baseSalaryCom = c?.baseSalaryCommercial ?? 1200;
    const socialPct = 0.33;
    const baseSalaryTech = c?.baseSalaryTechnician ?? 1400;
    const toolsCostPerTech = c?.toolsCostPerTech ?? 50;
    const clothingPer = c?.clothingCostPerPerson ?? 30;

    const commercialCostBreakdown = [
      { label: 'Sueldo base', amount: baseSalaryCom },
      { label: 'Cargas sociales (33%)', amount: baseSalaryCom * socialPct },
      { label: 'Ropa trabajo', amount: clothingPer },
    ];
    const techOwnCostBreakdown = [
      { label: 'Sueldo base', amount: baseSalaryTech },
      { label: 'Cargas sociales (33%)', amount: baseSalaryTech * socialPct },
      { label: 'Herramientas', amount: toolsCostPerTech },
      { label: 'Ropa trabajo', amount: clothingPer },
    ];
    const managerCostBreakdown = [
      { label: 'Sueldo (est.)', amount: 2500 },
      { label: 'Cargas sociales', amount: 2500 * socialPct },
      { label: 'Ropa trabajo', amount: clothingPer },
    ];

    // === ANDALUCÍA ===
    const andPeople: OrgPerson[] = [
      { positionId: 'and-mgr', defaultName: 'Gerente Andalucía', role: 'Gerente Regional', type: 'manager', location: 'Málaga', costBreakdown: managerCostBreakdown },
    ];
    for (let i = 0; i < (oA.commercialsNeeded ?? 0); i++) {
      andPeople.push({
        positionId: `and-com-${i}`,
        defaultName: `Comercial And. ${i + 1}`,
        role: 'Comercial',
        type: 'commercial',
        location: andCities[i % andCities.length]?.name ?? 'Andalucía',
        costBreakdown: commercialCostBreakdown,
      });
    }
    activeTechs.forEach((t, i) => {
      andPeople.push({
        positionId: `and-tech-${t.id}`,
        defaultName: t.name ?? `Técnico ${i + 1}`,
        role: 'Técnico Propio',
        type: 'tech_own',
        location: 'Málaga',
        costBreakdown: techOwnCostBreakdown,
      });
    });
    if ((oA.techOutsourced ?? 0) > 0) {
      andPeople.push({
        positionId: 'and-tech-out',
        defaultName: `${oA.techOutsourced} Tercerizado(s)`,
        role: 'Técnico Tercerizado',
        type: 'tech_outsourced',
        location: 'Varias ciudades',
      });
    }

    // P1: Compute city coverage for Andalucía
    const andCoverage: CityCoverage[] = andCities.map(city => {
      const hasTech = activeTechs.some(t => (t?.cityIds ?? (t?.cityId ? [t.cityId] : [])).includes(city.id)) || (city.isTercerizada ?? false);
      const hasCom = (c?.commercials ?? []).some((co: any) => (co?.cityIds ?? (co?.cityId ? [co.cityId] : [])).includes(city.id) && co?.active !== false && (co?.startMonth ?? -1) >= 0 && (co?.startMonth ?? -1) <= idx);
      return { cityName: city.name, cityId: city.id, hasTech, hasCom, isTercerizada: city.isTercerizada ?? false };
    });

    const andBranch: OrgBranch = {
      id: 'andalusia',
      label: 'Andalucía – Operaciones',
      color: '#059669',
      people: andPeople,
      facilities: andCities.map(city => ({
        name: city.isPrincipal ? `Almacén ${city.name}` : `Depósito ${city.name}`,
        cost: city.isPrincipal ? (city.warehouses ?? 0) * (city.warehouseCost ?? 0) : (city.depositos ?? 0) * (city.depositoCost ?? 0),
        internetCost: city.internetCost ?? 0,
        electricityCost: city.electricityCost ?? 0,
        details: city.notes,
      })),
      vehicles: { cars: oA.vehiclesCommercial ?? 0, vans: oA.vansRequired ?? 0 },
      machinesTarget: oA.machineTarget ?? 0,
      machinesCumulative: cumAnd,
      cityCoverage: andCoverage,
    };

    // === RESTO ESPAÑA ===
    const restoPeople: OrgPerson[] = [
      { positionId: 'resto-ops-mgr', defaultName: 'Francisco Sánchez', role: 'Resp. Operaciones', type: 'manager', location: 'Madrid', costBreakdown: managerCostBreakdown },
      { positionId: 'resto-brunito', defaultName: 'Brunito', role: 'Sub-responsable', type: 'manager', location: 'Madrid', costBreakdown: managerCostBreakdown },
      { positionId: 'resto-gaby', defaultName: 'Gaby', role: 'Técnico', type: 'tech_own', location: 'Madrid', costBreakdown: techOwnCostBreakdown },
    ];
    if ((oR.techOutsourced ?? 0) > 0) {
      restoPeople.push({
        positionId: 'resto-tech-out',
        defaultName: `${oR.techOutsourced} Tercerizado(s)`,
        role: 'Técnico Tercerizado',
        type: 'tech_outsourced',
        location: 'Varias ciudades',
      });
    }

    // P1: Compute city coverage for Resto
    const restoActiveTechs = (c?.technicians ?? []).filter((t: any) =>
      t?.active !== false && (t?.startMonth ?? -1) >= 0 && (t?.startMonth ?? -1) <= idx
    );
    const restoCoverage: CityCoverage[] = restoCities.map(city => {
      const hasTech = restoActiveTechs.some((t: any) => (t?.cityIds ?? (t?.cityId ? [t.cityId] : [])).includes(city.id)) || (city.isTercerizada ?? false);
      const hasCom = (c?.commercials ?? []).some((co: any) => (co?.cityIds ?? (co?.cityId ? [co.cityId] : [])).includes(city.id) && co?.active !== false && (co?.startMonth ?? -1) >= 0 && (co?.startMonth ?? -1) <= idx);
      return { cityName: city.name, cityId: city.id, hasTech, hasCom, isTercerizada: city.isTercerizada ?? false };
    });

    const restoBranch: OrgBranch = {
      id: 'resto-ops',
      label: 'Resto España – Operaciones',
      color: '#2563EB',
      people: restoPeople,
      facilities: restoCities.map(city => ({
        name: city.isPrincipal ? `Almacén ${city.name}` : `Depósito ${city.name}`,
        cost: city.isPrincipal ? (city.warehouses ?? 0) * (city.warehouseCost ?? 0) : (city.depositos ?? 0) * (city.depositoCost ?? 0),
        internetCost: city.internetCost ?? 0,
        electricityCost: city.electricityCost ?? 0,
        details: city.notes,
      })),
      vehicles: { cars: 0, vans: 0 },
      machinesTarget: oR.machineTarget ?? 0,
      machinesCumulative: cumResto,
      cityCoverage: restoCoverage,
    };

    // === COMERCIAL ===
    const comPeople: OrgPerson[] = [
      { positionId: 'com-dir', defaultName: 'Nico Fernández', role: 'Director Comercial', type: 'director', location: 'Madrid', costBreakdown: managerCostBreakdown },
    ];
    for (let i = 0; i < (oR.commercialsNeeded ?? 0); i++) {
      comPeople.push({
        positionId: `com-resto-${i}`,
        defaultName: `Comercial ${i + 1}`,
        role: 'Comercial',
        type: 'commercial',
        location: restoCities[i % Math.max(restoCities.length, 1)]?.name ?? 'España',
        costBreakdown: commercialCostBreakdown,
      });
    }

    const comBranch: OrgBranch = {
      id: 'commercial',
      label: 'Comercial – Toda España',
      color: '#7C3AED',
      people: comPeople,
      facilities: [],
      vehicles: { cars: oR.vehiclesCommercial ?? 0, vans: 0 },
      machinesTarget: (oA.machineTarget ?? 0) + (oR.machineTarget ?? 0),
      machinesCumulative: cumAnd + cumResto,
    };

    return [andBranch, restoBranch, comBranch];
  }, [config, opsAnd, opsResto, machines, selectedMonth]);

  const filteredBranches = useMemo(() => {
    if (regionFilter === 'all') return branches;
    if (regionFilter === 'andalusia') return branches.filter(b => b.id === 'andalusia');
    // resto: show resto-ops + commercial
    return branches.filter(b => b.id !== 'andalusia');
  }, [branches, regionFilter]);

  const totalPeople = filteredBranches.reduce((s, b) => s + b.people.length, 0);
  const totalVacant = filteredBranches.reduce((s, b) => s + b.people.filter(p => p.type !== 'tech_outsourced' && !orgNames[p.positionId]).length, 0);

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="text-center">
        <h2 className="text-2xl font-display font-bold tracking-tight text-gray-800">ORGANIGRAMA</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Estructura organizacional • {MONTHS[selectedMonth]} 2026 • Hover para costes • ✏️ para asignar nombres
        </p>
      </div>

      {/* Region Filter + Month Selector */}
      <Card>
        <CardContent className="p-3 space-y-3">
          {/* Region filter */}
          <div className="flex items-center justify-center gap-2">
            <span className="text-xs text-muted-foreground font-medium mr-1">Region:</span>
            {([['all', 'Toda Espana', '#6366F1'], ['andalusia', 'Andalucia', '#059669'], ['resto', 'Resto Espana', '#2563EB']] as const).map(([key, label, color]) => (
              <button key={key} onClick={() => setRegionFilter(key as any)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all border ${
                  regionFilter === key
                    ? 'text-white shadow-md scale-105'
                    : 'bg-muted hover:bg-muted/80 text-muted-foreground border-transparent'
                }`}
                style={regionFilter === key ? { backgroundColor: color, borderColor: color } : {}}
              >{label}</button>
            ))}
          </div>
          <div className="flex items-center justify-center gap-2">
            <Button variant="outline" size="icon" className="h-7 w-7"
              onClick={() => setSelectedMonth(Math.max(0, selectedMonth - 1))}
              disabled={selectedMonth === 0}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <div className="flex gap-1">
              {ML.map((m, i) => (
                <button key={i} onClick={() => setSelectedMonth(i)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                    i === selectedMonth
                      ? 'bg-primary text-primary-foreground shadow-md scale-105'
                      : 'bg-muted hover:bg-muted/80 text-muted-foreground'
                  }`}
                >{m}</button>
              ))}
            </div>
            <Button variant="outline" size="icon" className="h-7 w-7"
              onClick={() => setSelectedMonth(Math.min(8, selectedMonth + 1))}
              disabled={selectedMonth === 8}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* ─── TREE CHART ─── */}
      <div className="bg-gradient-to-b from-slate-50 to-white rounded-2xl border shadow-sm p-6 overflow-x-auto">
        <div className="min-w-[900px]">
          {/* LEVEL 0: CEO / Company Root */}
          <div className="flex flex-col items-center">
            {/* Company logo + CEO */}
            <div className="flex items-center gap-6">
              {/* Logo */}
              <div className="flex flex-col items-center">
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[#0a4d68] to-[#088395] flex items-center justify-center shadow-lg">
                  <span className="text-white font-black text-lg">CI</span>
                </div>
                <p className="text-xs font-bold text-[#0a4d68] mt-1">Chill It</p>
                <p className="text-[9px] text-gray-400">España 2026</p>
              </div>
              {/* CEO avatar */}
              <div className="flex flex-col items-center">
                <ProfessionalAvatar name="Dir. General" type="director" size={72} />
                <p className="text-sm font-bold text-gray-800 mt-1">Dirección General</p>
                <p className="text-[10px] text-gray-400">CEO – Presupuesto {MONTHS[selectedMonth]} 2026</p>
              </div>
            </div>

            {/* Vertical connector from CEO */}
            <div className="w-px h-8 bg-blue-300" />

            {/* Horizontal connector bar */}
            {filteredBranches.length > 1 ? (
              <div className="relative w-full max-w-[800px]">
                <div className="h-px bg-blue-300 mx-auto" style={{ width: '80%', marginLeft: '10%' }} />
                {filteredBranches.length === 3 && <>
                  <div className="absolute top-0 left-[10%] w-px h-8 bg-blue-300" />
                  <div className="absolute top-0 left-[50%] -translate-x-1/2 w-px h-8 bg-blue-300" />
                  <div className="absolute top-0 right-[10%] w-px h-8 bg-blue-300" />
                </>}
                {filteredBranches.length === 2 && <>
                  <div className="absolute top-0 left-[25%] w-px h-8 bg-blue-300" />
                  <div className="absolute top-0 right-[25%] w-px h-8 bg-blue-300" />
                </>}
              </div>
            ) : (
              <div className="w-px h-8 bg-blue-300" />
            )}
          </div>

          {/* LEVEL 1: Branch Heads */}
          <div className={`grid gap-4 mt-8 ${filteredBranches.length === 1 ? 'grid-cols-1 max-w-md mx-auto' : filteredBranches.length === 2 ? 'grid-cols-2 max-w-2xl mx-auto' : 'grid-cols-3'}`}>
            {filteredBranches.map((branch) => {
              const headPerson = branch.people[0];
              const rawSubordinates = branch.people.slice(1);
              // Sort subordinates by orgOrder
              const subordinates = [...rawSubordinates].sort((a, b) => {
                const orderA = orgOrder[a.positionId] ?? 999;
                const orderB = orgOrder[b.positionId] ?? 999;
                return orderA - orderB;
              });
              const vacantCount = branch.people.filter(p => p.type !== 'tech_outsourced' && !orgNames[p.positionId]).length;

              return (
                <div key={branch.id} className="flex flex-col items-center">
                  {/* Branch Head */}
                  <div className="flex flex-col items-center">
                    {/* Color badge */}
                    <div className="px-3 py-1 rounded-full text-white text-[10px] font-bold mb-2 shadow-sm flex items-center gap-1.5"
                      style={{ backgroundColor: branch.color }}
                    >
                      {branch.label}
                      {vacantCount > 0 && (
                        <span className="bg-white/30 px-1.5 py-0.5 rounded-full text-[9px]">
                          {vacantCount} vac.
                        </span>
                      )}
                    </div>

                    {/* Head person avatar */}
                    {headPerson && (
                      <PersonNode
                        person={headPerson}
                        orgNames={orgNames}
                        onNameChange={handleNameChange}
                      />
                    )}
                  </div>

                  {/* Connector to subordinates */}
                  {subordinates.length > 0 && (
                    <>
                      <div className="w-px h-5 bg-blue-200" />
                      {subordinates.length > 1 && (
                        <div className="h-px bg-blue-200" style={{ width: `${Math.min(subordinates.length * 120, 400)}px` }} />
                      )}
                    </>
                  )}

                  {/* LEVEL 2: Subordinates */}
                  {subordinates.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-2 mt-1">
                      {subordinates.map((person) => {
                        const isDeletable = person.type === 'commercial' || person.type === 'tech_own';
                        return (
                          <div key={person.positionId} className="flex flex-col items-center">
                            <div className="w-px h-4 bg-blue-200" />
                            <PersonNode
                              person={person}
                              orgNames={orgNames}
                              onNameChange={handleNameChange}
                              showOrder={true}
                              orderValue={orgOrder[person.positionId] ?? 0}
                              onOrderChange={handleOrderChange}
                              canDelete={isDeletable}
                              onDelete={() => handleDeletePerson(person.positionId)}
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Add person & resource buttons */}
                  {(branch.id === 'andalusia' || branch.id === 'resto-ops' || branch.id === 'commercial') && (
                    <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                      <button
                        onClick={() => handleAddPerson(branch.id === 'commercial' ? 'resto' : branch.id === 'resto-ops' ? 'resto' : 'andalusia', 'commercial')}
                        className="flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-50 border border-cyan-200 text-[10px] text-cyan-700 hover:bg-cyan-100 transition-colors"
                        title="Agregar comercial"
                      >
                        <UserPlus className="w-3 h-3" /> Comercial
                      </button>
                      {branch.id !== 'commercial' && (
                        <button
                          onClick={() => handleAddPerson(branch.id === 'resto-ops' ? 'resto' : 'andalusia', 'tech_own')}
                          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[10px] text-emerald-700 hover:bg-emerald-100 transition-colors"
                          title="Agregar técnico propio"
                        >
                          <UserPlus className="w-3 h-3" /> Técnico
                        </button>
                      )}
                      {branch.id !== 'commercial' && (
                        <>
                          <button
                            onClick={() => handleAddResource(branch.id, 'deposito')}
                            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 border border-amber-200 text-[10px] text-amber-700 hover:bg-amber-100 transition-colors"
                            title="Agregar depósito a la ciudad principal"
                          >
                            <Warehouse className="w-3 h-3" /> Depósito
                          </button>
                          <button
                            onClick={() => handleAddResource(branch.id, 'car')}
                            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-50 border border-blue-200 text-[10px] text-blue-700 hover:bg-blue-100 transition-colors"
                            title="Agregar auto a la ciudad principal"
                          >
                            <Car className="w-3 h-3" /> Auto
                          </button>
                          <button
                            onClick={() => handleAddResource(branch.id, 'van')}
                            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-green-50 border border-green-200 text-[10px] text-green-700 hover:bg-green-100 transition-colors"
                            title="Agregar furgoneta a la ciudad principal"
                          >
                            <Truck className="w-3 h-3" /> Furgoneta
                          </button>
                        </>
                      )}
                    </div>
                  )}

                  {/* Resources section */}
                  <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                    {branch.facilities.map((f, i) => (
                      <ChartTooltip key={i} content={
                        <div>
                          <p className="font-semibold mb-1">{f.name}</p>
                          <div className="flex justify-between gap-2"><span className="opacity-80">Alquiler</span><span className="font-mono">{formatEuro(f.cost)}/mes</span></div>
                          <div className="flex justify-between gap-2"><span className="opacity-80">Internet</span><span className="font-mono">{formatEuro(f.internetCost)}/mes</span></div>
                          <div className="flex justify-between gap-2"><span className="opacity-80">Electricidad</span><span className="font-mono">{formatEuro(f.electricityCost)}/mes</span></div>
                          <div className="border-t border-white/20 mt-1 pt-1 flex justify-between font-semibold">
                            <span>Total</span><span className="font-mono">{formatEuro(f.cost + f.internetCost + f.electricityCost)}/mes</span>
                          </div>
                        </div>
                      }>
                        <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 border border-amber-200 text-[10px] cursor-default">
                          <Warehouse className="w-3 h-3 text-amber-600" />
                          <span className="font-medium text-amber-800">{f.name}</span>
                        </div>
                      </ChartTooltip>
                    ))}
                    <ResourceBadge icon={<Car className="w-3 h-3 text-blue-500" />} label={branch.vehicles.cars > 1 ? 'autos' : 'auto'} count={branch.vehicles.cars} />
                    <ResourceBadge icon={<Truck className="w-3 h-3 text-emerald-500" />} label={branch.vehicles.vans > 1 ? 'furgonetas' : 'furgoneta'} count={branch.vehicles.vans} />
                  </div>

                  {/* Stats mini */}
                  <div className="mt-2 text-center">
                    <p className="text-[9px] text-gray-400">
                      {branch.machinesTarget} máq/mes • {branch.machinesCumulative} acum.
                    </p>
                  </div>

                  {/* P1: City coverage badges */}
                  {branch.id !== 'commercial' && branch.cityCoverage && branch.cityCoverage.length > 0 && (
                    <div className="mt-2 flex flex-wrap justify-center gap-1">
                      {branch.cityCoverage.map((cc) => (
                        <div key={cc.cityName} className={`text-[9px] px-1.5 py-0.5 rounded-full border flex items-center gap-0.5 ${
                          cc.hasTech && cc.hasCom ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-900/30 dark:border-emerald-700 dark:text-emerald-300'
                          : cc.hasTech || cc.hasCom ? 'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-900/30 dark:border-amber-700 dark:text-amber-300'
                          : 'bg-red-50 border-red-200 text-red-600 dark:bg-red-900/30 dark:border-red-700 dark:text-red-300'
                        }`} title={`${cc.cityName}: ${cc.hasTech ? '✓ Técnico' : '✗ Sin técnico'} · ${cc.hasCom ? '✓ Comercial' : '✗ Sin comercial'}${cc.isTercerizada ? ' (tercerizada)' : ''}`}>
                          <span>{cc.hasTech && cc.hasCom ? '🟢' : cc.hasTech || cc.hasCom ? '🟡' : '🔴'}</span>
                          <span className="font-semibold">{cc.cityName}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Summary Bar */}
      <div className="flex flex-wrap justify-center gap-3 text-xs">
        <div className="bg-card rounded-xl px-4 py-2 border shadow-sm flex items-center gap-2">
          <span className="text-lg font-bold text-primary">{totalPeople}</span>
          <span className="text-muted-foreground">personas</span>
        </div>
        <div className="bg-card rounded-xl px-4 py-2 border shadow-sm flex items-center gap-2">
          <span className="text-lg font-bold text-primary">{filteredBranches.reduce((s, b) => s + b.facilities.length, 0)}</span>
          <span className="text-muted-foreground">instalaciones</span>
        </div>
        <div className="bg-card rounded-xl px-4 py-2 border shadow-sm flex items-center gap-2">
          <span className="text-lg font-bold text-primary">{filteredBranches.reduce((s, b) => s + b.vehicles.cars + b.vehicles.vans, 0)}</span>
          <span className="text-muted-foreground">vehículos</span>
        </div>
        {totalVacant > 0 && (
          <div className="bg-amber-50 rounded-xl px-4 py-2 border border-amber-200 shadow-sm flex items-center gap-2">
            <span className="text-lg font-bold text-amber-600">{totalVacant}</span>
            <span className="text-amber-600">vacantes</span>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap justify-center gap-4 text-[10px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <svg width="14" height="14" viewBox="0 0 14 14"><circle cx="7" cy="7" r="6" fill="#4338CA" /><text x="7" y="8" textAnchor="middle" dominantBaseline="central" fontSize="7" fill="white" fontWeight="700">D</text></svg>
          Director/Gerente
        </span>
        <span className="flex items-center gap-1.5">
          <svg width="14" height="14" viewBox="0 0 14 14"><circle cx="7" cy="7" r="6" fill="#0E7490" /><text x="7" y="8" textAnchor="middle" dominantBaseline="central" fontSize="7" fill="white" fontWeight="700">C</text></svg>
          Comercial
        </span>
        <span className="flex items-center gap-1.5">
          <svg width="14" height="14" viewBox="0 0 14 14"><circle cx="7" cy="7" r="6" fill="#047857" /><text x="7" y="8" textAnchor="middle" dominantBaseline="central" fontSize="7" fill="white" fontWeight="700">T</text></svg>
          Técnico
        </span>
        <span className="flex items-center gap-1.5">
          <svg width="14" height="14" viewBox="0 0 14 14"><circle cx="7" cy="7" r="5.5" fill="#FEF9C3" stroke="#EAB308" strokeWidth="1" strokeDasharray="3 2" /><text x="7" y="8" textAnchor="middle" dominantBaseline="central" fontSize="8" fill="#A16207" fontWeight="700">?</text></svg>
          Vacante
        </span>
        <span className="flex items-center gap-1"><Warehouse className="w-3 h-3 text-amber-600" /> Instalación</span>
        <span>💡 Hover para costes</span>
      </div>
    </div>
  );
}
