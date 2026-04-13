import { City, ScenarioConfig, Commercial, Technician } from './types';
import { DEFAULT_CONFIG, DEFAULT_COMMERCIALS, DEFAULT_TECHNICIANS } from './defaults';

export interface OperationalPreset {
  id: string;
  name: string;
  description: string;
  icon: string;
  highlights: string[];
  cityOverrides: City[];
  configOverrides: Partial<ScenarioConfig>;
}

export const PRESET_CONCENTRADA: OperationalPreset = {
  id: 'concentrada',
  name: 'Concentrada',
  description: '4 ciudades principales con técnicos propios. Más control, menos outsourcing.',
  icon: '🎯',
  highlights: [
    '4 ciudades (Madrid, Barcelona, Valencia, Bilbao)',
    '4 técnicos propios desde el inicio',
    'Menos costos de tercerización',
    'Mayor control de calidad',
  ],
  cityOverrides: [
    { id: 'madrid', name: 'Madrid', region: 'resto', openMonth: 0, weight: 2, isPrincipal: true, warehouses: 1, warehouseCost: 850, depositos: 0, depositoCost: 200, internetCost: 60, electricityCost: 100, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 1, vansAssigned: 0, notes: 'Depósito central' },
    { id: 'bcn', name: 'Barcelona', region: 'resto', openMonth: 1, weight: 2, isPrincipal: false, warehouses: 0, warehouseCost: 500, depositos: 1, depositoCost: 300, internetCost: 50, electricityCost: 80, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 1, vansAssigned: 0, notes: 'Depósito propio' },
    { id: 'valencia', name: 'Valencia', region: 'resto', openMonth: 2, weight: 1.5, isPrincipal: false, warehouses: 0, warehouseCost: 400, depositos: 1, depositoCost: 250, internetCost: 40, electricityCost: 60, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 1, vansAssigned: 0, notes: 'Depósito propio' },
    { id: 'bilbao', name: 'Bilbao', region: 'resto', openMonth: 3, weight: 1, isPrincipal: false, warehouses: 0, warehouseCost: 400, depositos: 1, depositoCost: 200, internetCost: 40, electricityCost: 60, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 0, vansAssigned: 0, notes: 'Depósito propio' },
  ],
  configOverrides: {
    outsourcedHourlyRate: 60,
    machinesPerOutsourcedHour: 10,
  },
};

export const PRESET_DISEMINADA: OperationalPreset = {
  id: 'diseminada',
  name: 'Diseminada',
  description: '8+ ciudades con técnicos tercerizados. Más alcance, más outsourcing.',
  icon: '🌐',
  highlights: [
    '8 ciudades (+ Ibiza, Palma, Zaragoza, Málaga, etc.)',
    'Todos técnicos tercerizados',
    'Mayor cobertura geográfica',
    'Más costos de formación y viaje de Fran',
  ],
  cityOverrides: [
    { id: 'madrid', name: 'Madrid', region: 'resto', openMonth: 0, weight: 1.5, isPrincipal: true, warehouses: 1, warehouseCost: 850, depositos: 0, depositoCost: 200, internetCost: 60, electricityCost: 100, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 1, vansAssigned: 0, notes: 'Hub central' },
    { id: 'bcn', name: 'Barcelona', region: 'resto', openMonth: 0, weight: 1.5, isPrincipal: false, warehouses: 0, warehouseCost: 500, depositos: 1, depositoCost: 200, internetCost: 40, electricityCost: 50, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 0, vansAssigned: 0, notes: 'Trastero' },
    { id: 'valencia', name: 'Valencia', region: 'resto', openMonth: 1, weight: 1, isPrincipal: false, warehouses: 0, warehouseCost: 400, depositos: 1, depositoCost: 200, internetCost: 40, electricityCost: 50, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 0, vansAssigned: 0, notes: 'Trastero' },
    { id: 'ibiza', name: 'Ibiza', region: 'resto', openMonth: 1, weight: 0.8, isPrincipal: false, warehouses: 0, warehouseCost: 300, depositos: 1, depositoCost: 200, internetCost: 40, electricityCost: 50, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 0, vansAssigned: 0, notes: 'Almacén pequeño' },
    { id: 'palma', name: 'Palma', region: 'resto', openMonth: 2, weight: 0.8, isPrincipal: false, warehouses: 0, warehouseCost: 300, depositos: 1, depositoCost: 200, internetCost: 40, electricityCost: 50, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 0, vansAssigned: 0, notes: 'Almacén pequeño' },
    { id: 'zaragoza', name: 'Zaragoza', region: 'resto', openMonth: 3, weight: 0.7, isPrincipal: false, warehouses: 0, warehouseCost: 300, depositos: 1, depositoCost: 150, internetCost: 35, electricityCost: 40, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 0, vansAssigned: 0, notes: 'Tercerizado' },
    { id: 'bilbao', name: 'Bilbao', region: 'resto', openMonth: 4, weight: 0.7, isPrincipal: false, warehouses: 0, warehouseCost: 400, depositos: 1, depositoCost: 200, internetCost: 40, electricityCost: 50, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 0, vansAssigned: 0, notes: 'Tercerizado' },
    { id: 'sanSebastian', name: 'San Sebastián', region: 'resto', openMonth: 5, weight: 0.5, isPrincipal: false, warehouses: 0, warehouseCost: 300, depositos: 1, depositoCost: 150, internetCost: 35, electricityCost: 40, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 0, vansAssigned: 0, notes: 'Tercerizado' },
  ],
  configOverrides: {
    franTravelDaysPerMonth: 12,
    outsourcedHourlyRate: 60,
    machinesPerOutsourcedHour: 10,
  },
};

export const PRESETS = [PRESET_CONCENTRADA, PRESET_DISEMINADA];

/**
 * Apply a preset to the current config, only overriding Resto España cities
 * and any config overrides. Keeps Andalucia cities untouched.
 */
export function applyPreset(currentConfig: ScenarioConfig, preset: OperationalPreset): ScenarioConfig {
  const andCities = (currentConfig?.cities ?? []).filter(c => c.region === 'andalusia');
  return {
    ...currentConfig,
    ...preset.configOverrides,
    cities: [...andCities, ...preset.cityOverrides],
  };
}
