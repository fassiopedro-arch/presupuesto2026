import { Scenario, ScenarioConfig, City, Commercial, Technician, CountryId } from './types';
import { DEFAULT_CONFIG, DEFAULT_CONFIGS } from './defaults';

const STORAGE_KEY = 'chillit_scenarios';
const ACTIVE_KEY = 'chillit_active_scenario';
const COUNTRY_CONFIG_PREFIX = 'chillit_config_';
const ACTIVE_COUNTRY_KEY = 'chillit_active_country';

// Migrate old configs that are missing new fields
function migrateConfig(config: any): ScenarioConfig {
  if (!config) return { ...DEFAULT_CONFIG };
  const c = { ...DEFAULT_CONFIG, ...config };

  // Migrate commercials array
  if (!Array.isArray(c.commercials) || c.commercials.length === 0) {
    c.commercials = (config.commercials && config.commercials.length > 0)
      ? config.commercials
      : [];
  } else {
    c.commercials = c.commercials.map((com: any) => ({
      id: com.id ?? `com_${Math.random().toString(36).slice(2, 8)}`,
      name: com.name ?? 'Comercial',
      startMonth: com.startMonth ?? -1,
      endMonth: com.endMonth,
      active: com.active ?? false,
      cityIds: com.cityIds ?? (com.cityId ? [com.cityId] : []),
      workingDaysPerMonth: com.workingDaysPerMonth ?? 21,
      closeRate: com.closeRate ?? 20,
      visitsPerDay: com.visitsPerDay ?? 20,
      machinesPerPlace: com.machinesPerPlace ?? 2,
      travelDaysPerMonth: com.travelDaysPerMonth ?? 0,
      hotelPerNight: com.hotelPerNight ?? 70,
      foodPerDay: com.foodPerDay ?? 35,
      transportPerDay: com.transportPerDay ?? 20,
      socialChargesPct: com.socialChargesPct ?? 33,
    }));
  }

  // Migrate technicians array
  if (!Array.isArray(c.technicians) || c.technicians.length === 0) {
    c.technicians = (config.technicians && config.technicians.length > 0)
      ? config.technicians
      : [];
  } else {
    c.technicians = c.technicians.map((tech: any) => ({
      id: tech.id ?? `tech_${Math.random().toString(36).slice(2, 8)}`,
      name: tech.name ?? 'Técnico',
      startMonth: tech.startMonth ?? -1,
      endMonth: tech.endMonth,
      active: tech.active ?? false,
      isOwn: tech.isOwn ?? true,
      cityIds: tech.cityIds ?? (tech.cityId ? [tech.cityId] : []),
      salary: tech.salary,
      socialChargesPct: tech.socialChargesPct ?? 33,
      commissionEnabled: tech.commissionEnabled ?? false,
      commissionPct: tech.commissionPct ?? 0,
      commissionBonusScales: tech.commissionBonusScales ?? [],
      installVisitsPerDay: tech.installVisitsPerDay ?? 3,
      serviceVisitsPerDay: tech.serviceVisitsPerDay ?? 6,
      workingDaysPerMonth: tech.workingDaysPerMonth ?? 22,
      travelDaysPerMonth: tech.travelDaysPerMonth ?? 0,
      hotelPerNight: tech.hotelPerNight ?? 70,
      foodPerDay: tech.foodPerDay ?? 35,
      transportPerDay: tech.transportPerDay ?? 20,
    }));
  }

  // Migrate cities
  if (Array.isArray(c.cities)) {
    c.cities = c.cities.map((city: any) => {
      const oldMonthlyCost = city.monthlyCost ?? 0;
      const isPrincipal = city.isPrincipal ?? (city.id === 'madrid' || city.id === 'malaga');
      return {
        id: city.id ?? '',
        name: city.name ?? '',
        region: city.region ?? 'resto',
        openMonth: city.openMonth ?? -1,
        closeMonth: city.closeMonth,
        weight: city.weight ?? 1,
        isPrincipal,
        isTercerizada: city.isTercerizada,
        logisticsCostPerMachine: city.logisticsCostPerMachine,
        logisticsMonthlySpares: city.logisticsMonthlySpares,
        machinesOverride: city.machinesOverride,
        openingDays: city.openingDays,
        warehouses: city.warehouses ?? (isPrincipal && oldMonthlyCost > 0 ? 1 : 0),
        warehouseCost: city.warehouseCost ?? (isPrincipal ? oldMonthlyCost || 590 : 400),
        depositos: city.depositos ?? (!isPrincipal && oldMonthlyCost > 0 ? 1 : 0),
        depositoCost: city.depositoCost ?? (!isPrincipal ? oldMonthlyCost || 200 : 200),
        internetCost: city.internetCost ?? 40,
        electricityCost: city.electricityCost ?? 50,
        apartmentEnabled: city.apartmentEnabled ?? false,
        apartmentCost: city.apartmentCost ?? 0,
        carsAssigned: city.carsAssigned ?? 0,
        vansAssigned: city.vansAssigned ?? 0,
        notes: city.notes ?? '',
      } as City;
    });
  }

  // Ensure changelog exists
  if (!Array.isArray(c.changelog)) {
    c.changelog = [];
  }

  return c as ScenarioConfig;
}

export function loadScenarios(country?: CountryId): Scenario[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage?.getItem?.(STORAGE_KEY);
    if (!raw) return [];
    const scenarios = JSON.parse(raw ?? '[]') ?? [];
    return scenarios
      .map((s: any) => ({
        ...s,
        config: migrateConfig(s?.config),
        country: s.country ?? 'spain',
      }))
      .filter((s: Scenario) => !country || (s.country ?? 'spain') === country);
  } catch {
    return [];
  }
}

export function saveScenarios(scenarios: Scenario[]): void {
  if (typeof window === 'undefined') return;
  try {
    // Merge with existing scenarios from other countries
    const allRaw = localStorage?.getItem?.(STORAGE_KEY);
    const all = allRaw ? JSON.parse(allRaw) : [];
    const scenarioIds = new Set(scenarios.map(s => s.id));
    const countriesInUpdate = new Set(scenarios.map(s => s.country ?? 'spain'));
    // Keep scenarios from countries NOT being updated
    const kept = all.filter((s: any) => !countriesInUpdate.has(s.country ?? 'spain') && !scenarioIds.has(s.id));
    localStorage?.setItem?.(STORAGE_KEY, JSON.stringify([...kept, ...scenarios]));
  } catch {}
}

export function getActiveScenarioId(): string {
  if (typeof window === 'undefined') return 'default';
  try {
    return localStorage?.getItem?.(ACTIVE_KEY) ?? 'default';
  } catch {
    return 'default';
  }
}

export function setActiveScenarioId(id: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage?.setItem?.(ACTIVE_KEY, id ?? 'default');
  } catch {}
}

export function createScenario(name: string, config: ScenarioConfig, country: CountryId = 'spain'): Scenario {
  return {
    id: `scenario_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    name: name ?? 'Nuevo Escenario',
    config: migrateConfig({ ...(DEFAULT_CONFIGS[country] ?? DEFAULT_CONFIG), ...(config ?? {}) }),
    createdAt: new Date().toISOString(),
    country,
  };
}

// Multi-country config persistence
export function loadCountryConfig(country: CountryId): ScenarioConfig | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage?.getItem?.(COUNTRY_CONFIG_PREFIX + country);
    if (!raw) return null;
    return migrateConfig(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveCountryConfig(country: CountryId, config: ScenarioConfig): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage?.setItem?.(COUNTRY_CONFIG_PREFIX + country, JSON.stringify(config));
  } catch {}
}

export function getActiveCountry(): CountryId {
  if (typeof window === 'undefined') return 'spain';
  try {
    return (localStorage?.getItem?.(ACTIVE_COUNTRY_KEY) as CountryId) ?? 'spain';
  } catch {
    return 'spain';
  }
}

export function setActiveCountry(country: CountryId): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage?.setItem?.(ACTIVE_COUNTRY_KEY, country);
  } catch {}
}

export { migrateConfig };
