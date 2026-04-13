import { ScenarioConfig, City, Technician, Commercial, Consumable, ToolItem, EquipmentItem, CountryId } from './types';

export const DEFAULT_CONSUMABLES: Consumable[] = [
  { id: 'blem', name: 'Blem (limpiador)', costPerUnit: 4.5, wearPctPerInstalled: 10, wearPctPerOperative: 5, category: 'consumable' },
  { id: 'franela', name: 'Franela', costPerUnit: 2, wearPctPerInstalled: 15, wearPctPerOperative: 3, category: 'consumable' },
  { id: 'papel', name: 'Papel limpieza', costPerUnit: 3, wearPctPerInstalled: 20, wearPctPerOperative: 5, category: 'consumable' },
  { id: 'bombas', name: 'Bombas de agua', costPerUnit: 25, wearPctPerInstalled: 5, wearPctPerOperative: 2, category: 'tool' },
  { id: 'corchos', name: 'Corchos/tapones', costPerUnit: 1.5, wearPctPerInstalled: 30, wearPctPerOperative: 10, category: 'consumable' },
  { id: 'cinta', name: 'Cinta adhesiva', costPerUnit: 3.5, wearPctPerInstalled: 10, wearPctPerOperative: 2, category: 'consumable' },
];

export const DEFAULT_TOOL_BAG_ITEMS: ToolItem[] = [
  { id: 'tb1', name: 'Mochila herramientas completa', cost: 120, isOneTime: true },
  { id: 'tb2', name: 'Multimetro', cost: 45, isOneTime: true },
  { id: 'tb3', name: 'Set destornilladores', cost: 35, isOneTime: true },
  { id: 'tb4', name: 'Linterna profesional', cost: 25, isOneTime: true },
];

export const DEFAULT_EQUIPMENT_ITEMS: EquipmentItem[] = [
  { id: 'eq1', name: 'Carrito de carga', cost: 180, per: 'vehicle' },
  { id: 'eq2', name: 'Racks de herramientas', cost: 250, per: 'deposit' },
  { id: 'eq3', name: 'Cajas de guardado', cost: 80, per: 'deposit' },
  { id: 'eq4', name: 'Mesa de trabajo', cost: 150, per: 'deposit' },
  { id: 'eq5', name: 'Silla ergonomica', cost: 120, per: 'deposit' },
  { id: 'eq6', name: 'Extensiones electricas', cost: 45, per: 'deposit' },
];

export const DEFAULT_CITIES: City[] = [
  { id: 'malaga', name: 'Malaga', region: 'andalusia', openMonth: 0, weight: 1, isPrincipal: true, isTercerizada: false, logisticsCostPerMachine: 35, openingDays: 5, warehouses: 1, warehouseCost: 590, depositos: 0, depositoCost: 200, internetCost: 50, electricityCost: 80, apartmentEnabled: true, apartmentCost: 700, carsAssigned: 1, vansAssigned: 1, notes: 'Centro operativo principal' },
  { id: 'and2', name: 'Sevilla', region: 'andalusia', openMonth: -1, weight: 1, isPrincipal: false, isTercerizada: false, logisticsCostPerMachine: 40, openingDays: 3, warehouses: 0, warehouseCost: 400, depositos: 1, depositoCost: 200, internetCost: 40, electricityCost: 50, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 0, vansAssigned: 0, notes: '' },
  { id: 'and3', name: 'Granada', region: 'andalusia', openMonth: -1, weight: 1, isPrincipal: false, isTercerizada: false, logisticsCostPerMachine: 45, openingDays: 3, warehouses: 0, warehouseCost: 400, depositos: 1, depositoCost: 200, internetCost: 40, electricityCost: 50, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 0, vansAssigned: 0, notes: '' },
  { id: 'madrid', name: 'Madrid', region: 'resto', openMonth: 0, weight: 1, isPrincipal: true, isTercerizada: false, logisticsCostPerMachine: 25, logisticsMonthlySpares: 150, openingDays: 5, warehouses: 1, warehouseCost: 850, depositos: 0, depositoCost: 200, internetCost: 60, electricityCost: 100, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 1, vansAssigned: 0, notes: 'Deposito actual' },
  { id: 'bcn', name: 'Barcelona', region: 'resto', openMonth: -1, weight: 1, isPrincipal: false, isTercerizada: true, logisticsCostPerMachine: 50, openingDays: 3, warehouses: 0, warehouseCost: 500, depositos: 1, depositoCost: 200, internetCost: 40, electricityCost: 50, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 0, vansAssigned: 0, notes: 'Arranca con trastero' },
  { id: 'rest2', name: 'Valencia', region: 'resto', openMonth: -1, weight: 1, isPrincipal: false, isTercerizada: true, logisticsCostPerMachine: 45, openingDays: 3, warehouses: 0, warehouseCost: 400, depositos: 1, depositoCost: 200, internetCost: 40, electricityCost: 50, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 0, vansAssigned: 0, notes: '' },
  { id: 'otra1', name: 'Otra 1', region: 'resto', openMonth: -1, weight: 1, isPrincipal: false, isTercerizada: true, logisticsCostPerMachine: 40, openingDays: 3, warehouses: 0, warehouseCost: 400, depositos: 1, depositoCost: 200, internetCost: 40, electricityCost: 50, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 0, vansAssigned: 0, notes: 'Ciudad genérica – proyección' },
  { id: 'otra2', name: 'Otra 2', region: 'resto', openMonth: -1, weight: 1, isPrincipal: false, isTercerizada: true, logisticsCostPerMachine: 40, openingDays: 3, warehouses: 0, warehouseCost: 400, depositos: 1, depositoCost: 200, internetCost: 40, electricityCost: 50, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 0, vansAssigned: 0, notes: 'Ciudad genérica – proyección' },
  { id: 'otra3', name: 'Otra 3', region: 'resto', openMonth: -1, weight: 1, isPrincipal: false, isTercerizada: true, logisticsCostPerMachine: 40, openingDays: 3, warehouses: 0, warehouseCost: 400, depositos: 1, depositoCost: 200, internetCost: 40, electricityCost: 50, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 0, vansAssigned: 0, notes: 'Ciudad genérica – proyección' },
];

export const DEFAULT_COMMERCIALS: Commercial[] = [
  { id: 'com1', name: 'Comercial 1', startMonth: 0, active: true, cityIds: ['malaga'], workingDaysPerMonth: 21, closeRate: 20, visitsPerDay: 20, machinesPerPlace: 2, socialChargesPct: 33, travelDaysPerMonth: 0, hotelPerNight: 70, foodPerDay: 35, transportPerDay: 20 },
  { id: 'com2', name: 'Comercial 2', startMonth: -1, active: false, cityIds: ['madrid'], workingDaysPerMonth: 21, closeRate: 20, visitsPerDay: 20, machinesPerPlace: 2, socialChargesPct: 33, travelDaysPerMonth: 0, hotelPerNight: 70, foodPerDay: 35, transportPerDay: 20 },
  { id: 'com3', name: 'Comercial 3', startMonth: -1, active: false, cityIds: [], workingDaysPerMonth: 21, closeRate: 20, visitsPerDay: 20, machinesPerPlace: 2, socialChargesPct: 33, travelDaysPerMonth: 0, hotelPerNight: 70, foodPerDay: 35, transportPerDay: 20 },
];

export const DEFAULT_TECHNICIANS: Technician[] = [
  { id: 'tech1', name: 'Tecnico 1', startMonth: 0, active: true, isOwn: true, cityIds: ['malaga'], socialChargesPct: 33, commissionEnabled: false, commissionPct: 0, commissionBonusScales: [], installVisitsPerDay: 3, serviceVisitsPerDay: 6, workingDaysPerMonth: 22, travelDaysPerMonth: 0, hotelPerNight: 70, foodPerDay: 35, transportPerDay: 20 },
  { id: 'tech2', name: 'Tecnico 2', startMonth: 1, active: true, isOwn: true, cityIds: ['malaga'], socialChargesPct: 33, commissionEnabled: false, commissionPct: 0, commissionBonusScales: [], installVisitsPerDay: 3, serviceVisitsPerDay: 6, workingDaysPerMonth: 22, travelDaysPerMonth: 0, hotelPerNight: 70, foodPerDay: 35, transportPerDay: 20 },
  { id: 'tech3', name: 'Tecnico 3', startMonth: -1, active: false, isOwn: true, cityIds: [], socialChargesPct: 33, commissionEnabled: false, commissionPct: 0, commissionBonusScales: [], installVisitsPerDay: 3, serviceVisitsPerDay: 6, workingDaysPerMonth: 22, travelDaysPerMonth: 0, hotelPerNight: 70, foodPerDay: 35, transportPerDay: 20 },
  { id: 'tech4', name: 'Tecnico 4', startMonth: -1, active: false, isOwn: false, cityIds: [], socialChargesPct: 33, commissionEnabled: false, commissionPct: 0, commissionBonusScales: [], installVisitsPerDay: 3, serviceVisitsPerDay: 6, workingDaysPerMonth: 22, travelDaysPerMonth: 0, hotelPerNight: 70, foodPerDay: 35, transportPerDay: 20 },
];

export const DEFAULT_CONFIG: ScenarioConfig = {
  annualTarget: 900,
  andalusiaPercent: 30,
  monthlyDistribution: [24, 96, 130, 160, 90, 160, 140, 50, 50],
  monthlyNotes: ['', '', '', '', '', '', '', '', ''],
  visitsPerDay: 20,
  workingDaysPerMonth: 21,
  closeRate: 20,
  machinesPerClient: 2,
  machinesPerCommercial: 20,
  baseSalaryCommercial: 1200,
  commissionCommercialPct: 5,
  demosPerClose: 1,
  baseSalaryTechnician: 1400,
  machinesPerTechnician: 60,
  socialChargesPctDefault: 33,
  commercials: DEFAULT_COMMERCIALS,
  technicians: DEFAULT_TECHNICIANS,
  trainingCostPerCity: 200,
  installationCostPerMachine: 45,
  commissionOutsourcedPct: 0,
  outsourcedHourlyRate: 60,
  outsourcedMaintenancePct: 10,
  hoursPerServiceVisit: 1,
  outsourcedCostPerKm: 0.30,
  kmPerInstallation: 25,
  kmPerService: 15,
  consumables: DEFAULT_CONSUMABLES,
  toolBagItems: DEFAULT_TOOL_BAG_ITEMS,
  equipmentItems: DEFAULT_EQUIPMENT_ITEMS,
  baseRentalPrice: 150,
  salePrice: 3500,
  discountPct: 10,
  contractMonths: 12,
  salePct: 0,
  ivaPct: 21,
  carPurchasePrice: 6500,
  carAmortizationMonths: 36,
  fuelMonthlyCar: 180,
  tollMonthlyCar: 30,
  parkingMonthlyCar: 50,
  maintenanceMechanicCar: 300,
  maintenancePatenteCar: 100,
  maintenanceImpuestosCar: 150,
  maintenanceSeguroCar: 200,
  maintenanceOtrosCar: 50,
  vanPurchasePrice: 11000,
  vanAmortizationMonths: 48,
  fuelMonthlyVan: 250,
  tollMonthlyVan: 30,
  parkingMonthlyVan: 50,
  maintenanceMechanicVan: 400,
  maintenancePatenteVan: 120,
  maintenanceImpuestosVan: 180,
  maintenanceSeguroVan: 250,
  maintenanceOtrosVan: 60,
  flightPerCity: 600,
  carRentalPerDayCity: 45,
  hotelPerDayCity: 80,
  otherPerDayCity: 50,
  flightPerCityOutsourced: 400,
  carRentalPerDayCityOutsourced: 40,
  hotelPerDayCityOutsourced: 70,
  otherPerDayCityOutsourced: 40,
  newEmployeeToolsKit: 120,
  newEmployeeClothingKit: 80,
  semesterRenewalTools: 30,
  semesterRenewalClothing: 30,
  toolsCostPerTech: 50,
  clothingCostPerPerson: 30,
  franTravelDaysPerMonth: 8,
  franHotelPerNight: 80,
  franFoodPerDay: 40,
  franTransportPerDay: 30,
  franCarRentalDays: 4,
  franCarRentalCostPerDay: 45,
  franTollsPerTrip: 60,
  franFuelPerTrip: 80,
  franParkingPerTrip: 30,
  motorhomeEnabled: false,
  motorhomePurchasePrice: 45000,
  motorhomeAmortizationMonths: 60,
  motorhomeFuelMonthly: 400,
  motorhomeInsuranceMonthly: 150,
  motorhomeMaintenanceMonthly: 100,
  motorhomeTravelReductionPct: 60,
  orgNames: {},
  orgOrder: {},
  cities: DEFAULT_CITIES,
  changelog: [],
};

// Uruguay default config — single region, all cities as 'andalusia', 100%
const DEFAULT_CITIES_UY: City[] = [
  { id: 'uy_montevideo', name: 'Montevideo', region: 'andalusia', openMonth: -1, weight: 1, isPrincipal: true, isTercerizada: false, logisticsCostPerMachine: 30, openingDays: 5, warehouses: 1, warehouseCost: 400, depositos: 0, depositoCost: 150, internetCost: 35, electricityCost: 60, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 0, vansAssigned: 0, notes: '' },
  { id: 'uy_punta', name: 'Punta del Este', region: 'andalusia', openMonth: -1, weight: 1, isPrincipal: false, isTercerizada: true, logisticsCostPerMachine: 35, openingDays: 3, warehouses: 0, warehouseCost: 300, depositos: 1, depositoCost: 150, internetCost: 30, electricityCost: 40, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 0, vansAssigned: 0, notes: '' },
];

export const DEFAULT_CONFIG_URUGUAY: ScenarioConfig = {
  ...DEFAULT_CONFIG,
  annualTarget: 200,
  andalusiaPercent: 100,
  monthlyDistribution: [10, 20, 30, 30, 20, 30, 30, 15, 15],
  monthlyNotes: ['', '', '', '', '', '', '', '', ''],
  commercials: [],
  technicians: [],
  cities: DEFAULT_CITIES_UY,
  orgNames: {},
  orgOrder: {},
  changelog: [],
};

// Mexico default config
const DEFAULT_CITIES_MX: City[] = [
  { id: 'mx_cdmx', name: 'CDMX', region: 'andalusia', openMonth: -1, weight: 1, isPrincipal: true, isTercerizada: false, logisticsCostPerMachine: 25, openingDays: 5, warehouses: 1, warehouseCost: 500, depositos: 0, depositoCost: 200, internetCost: 30, electricityCost: 50, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 0, vansAssigned: 0, notes: '' },
  { id: 'mx_monterrey', name: 'Monterrey', region: 'andalusia', openMonth: -1, weight: 1, isPrincipal: false, isTercerizada: true, logisticsCostPerMachine: 35, openingDays: 3, warehouses: 0, warehouseCost: 400, depositos: 1, depositoCost: 150, internetCost: 25, electricityCost: 40, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 0, vansAssigned: 0, notes: '' },
  { id: 'mx_guadalajara', name: 'Guadalajara', region: 'andalusia', openMonth: -1, weight: 1, isPrincipal: false, isTercerizada: true, logisticsCostPerMachine: 35, openingDays: 3, warehouses: 0, warehouseCost: 400, depositos: 1, depositoCost: 150, internetCost: 25, electricityCost: 40, apartmentEnabled: false, apartmentCost: 0, carsAssigned: 0, vansAssigned: 0, notes: '' },
];

export const DEFAULT_CONFIG_MEXICO: ScenarioConfig = {
  ...DEFAULT_CONFIG,
  annualTarget: 300,
  andalusiaPercent: 100,
  monthlyDistribution: [15, 30, 40, 50, 30, 50, 40, 25, 20],
  monthlyNotes: ['', '', '', '', '', '', '', '', ''],
  commercials: [],
  technicians: [],
  cities: DEFAULT_CITIES_MX,
  orgNames: {},
  orgOrder: {},
  changelog: [],
};

export const DEFAULT_CONFIGS: Record<CountryId, ScenarioConfig> = {
  spain: DEFAULT_CONFIG,
  uruguay: DEFAULT_CONFIG_URUGUAY,
  mexico: DEFAULT_CONFIG_MEXICO,
};

export const COUNTRY_LABELS: Record<CountryId, { name: string; flag: string; currency: string; regionLabels: { primary: string; secondary?: string } }> = {
  spain: { name: 'España', flag: '🇪🇸', currency: 'EUR', regionLabels: { primary: 'Andalucía', secondary: 'Resto España' } },
  uruguay: { name: 'Uruguay', flag: '🇺🇾', currency: 'USD', regionLabels: { primary: 'Uruguay' } },
  mexico: { name: 'México', flag: '🇲🇽', currency: 'MXN', regionLabels: { primary: 'México' } },
};
