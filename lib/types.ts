export const MONTHS = ['Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'] as const;
export const MONTH_KEYS = ['abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'] as const;

export type CountryId = 'spain' | 'uruguay' | 'mexico';

export const COUNTRIES: { id: CountryId; label: string; flag: string; subRegions: boolean }[] = [
  { id: 'spain', label: 'España', flag: '🇪🇸', subRegions: true },
  { id: 'uruguay', label: 'Uruguay', flag: '🇺🇾', subRegions: false },
  { id: 'mexico', label: 'México', flag: '🇲🇽', subRegions: false },
];

export interface ChangeLogEntry {
  id: string;
  timestamp: string;
  country: CountryId;
  action: string;
  details: string;
}

export interface Consumable {
  id: string;
  name: string;
  costPerUnit: number;
  wearPctPerInstalled: number;
  wearPctPerOperative: number;
  category: 'consumable' | 'tool';
}

export interface ToolItem {
  id: string;
  name: string;
  cost: number;
  isOneTime: boolean;
}

export interface EquipmentItem {
  id: string;
  name: string;
  cost: number;
  per: 'vehicle' | 'deposit';
}

export interface BonusScale {
  minMachines: number;
  maxMachines: number;
  bonusAmount: number;
}

export interface Commercial {
  id: string;
  name: string;
  startMonth: number;
  endMonth?: number; // -1 or undefined = no end
  active: boolean;
  cityId?: string; // deprecated — use cityIds
  cityIds: string[];
  workingDaysPerMonth: number;
  closeRate: number;
  visitsPerDay: number;
  machinesPerPlace: number;
  socialChargesPct: number;
  travelDaysPerMonth: number;
  hotelPerNight: number;
  foodPerDay: number;
  transportPerDay: number;
}

export interface Technician {
  id: string;
  name: string;
  startMonth: number;
  endMonth?: number; // -1 or undefined = no end
  active: boolean;
  isOwn: boolean;
  cityId?: string; // deprecated — use cityIds
  cityIds: string[];
  salary?: number;
  socialChargesPct: number;
  commissionEnabled: boolean;
  commissionPct: number;
  commissionBonusScales: BonusScale[];
  installVisitsPerDay: number;
  serviceVisitsPerDay: number;
  workingDaysPerMonth: number;
  travelDaysPerMonth: number;
  hotelPerNight: number;
  foodPerDay: number;
  transportPerDay: number;
}

export interface City {
  id: string;
  name: string;
  region: 'andalusia' | 'resto';
  openMonth: number;
  closeMonth?: number; // -1 or undefined = no close
  weight: number;
  isPrincipal: boolean;
  isTercerizada?: boolean;
  logisticsCostPerMachine?: number;
  logisticsMonthlySpares?: number;
  machinesOverride?: number;
  openingDays?: number;
  warehouses: number;
  warehouseCost: number;
  depositos: number;
  depositoCost: number;
  internetCost: number;
  electricityCost: number;
  apartmentEnabled: boolean;
  apartmentCost: number;
  carsAssigned: number;
  vansAssigned: number;
  notes: string;
}

export interface ScenarioConfig {
  annualTarget: number;
  andalusiaPercent: number;
  monthlyDistribution: number[];
  monthlyNotes: string[];

  visitsPerDay: number;
  workingDaysPerMonth: number;
  closeRate: number;
  machinesPerClient: number;
  machinesPerCommercial: number;
  baseSalaryCommercial: number;
  commissionCommercialPct: number;
  demosPerClose: number;

  baseSalaryTechnician: number;
  machinesPerTechnician: number;

  socialChargesPctDefault: number;

  commercials: Commercial[];
  technicians: Technician[];

  trainingCostPerCity: number;
  installationCostPerMachine: number;
  commissionOutsourcedPct: number;
  outsourcedHourlyRate: number;
  outsourcedMaintenancePct: number;
  hoursPerServiceVisit: number;
  machinesPerOutsourcedHour?: number;
  outsourcedCostPerKm: number;
  kmPerInstallation: number;
  kmPerService: number;

  consumables: Consumable[];
  toolBagItems: ToolItem[];
  equipmentItems: EquipmentItem[];

  baseRentalPrice: number;
  salePrice: number;
  discountPct: number;
  contractMonths: number;
  salePct: number;
  ivaPct: number;

  carPurchasePrice: number;
  carAmortizationMonths: number;
  fuelMonthlyCar: number;
  tollMonthlyCar: number;
  parkingMonthlyCar: number;
  maintenanceMechanicCar: number;
  maintenancePatenteCar: number;
  maintenanceImpuestosCar: number;
  maintenanceSeguroCar: number;
  maintenanceOtrosCar: number;

  vanPurchasePrice: number;
  vanAmortizationMonths: number;
  fuelMonthlyVan: number;
  tollMonthlyVan: number;
  parkingMonthlyVan: number;
  maintenanceMechanicVan: number;
  maintenancePatenteVan: number;
  maintenanceImpuestosVan: number;
  maintenanceSeguroVan: number;
  maintenanceOtrosVan: number;

  amortizationMonths?: number;
  maintenanceMechanic?: number;
  maintenancePatente?: number;
  maintenanceImpuestos?: number;
  maintenanceSeguro?: number;
  maintenanceOtros?: number;

  flightPerCity: number;
  carRentalPerDayCity: number;
  hotelPerDayCity: number;
  otherPerDayCity: number;
  carRentalPerCity?: number;
  taxiPerCity?: number;
  hotelPerCity?: number;
  otherTravelPerCity?: number;

  flightPerCityOutsourced: number;
  carRentalPerDayCityOutsourced: number;
  hotelPerDayCityOutsourced: number;
  otherPerDayCityOutsourced: number;
  carRentalPerCityOutsourced?: number;
  taxiPerCityOutsourced?: number;
  hotelPerCityOutsourced?: number;
  otherTravelPerCityOutsourced?: number;

  newEmployeeToolsKit: number;
  newEmployeeClothingKit: number;
  semesterRenewalTools: number;
  semesterRenewalClothing: number;
  toolsCostPerTech: number;
  clothingCostPerPerson: number;

  franTravelDaysPerMonth: number;
  franHotelPerNight: number;
  franFoodPerDay: number;
  franTransportPerDay: number;
  franCarRentalDays: number;
  franCarRentalCostPerDay: number;
  franTollsPerTrip: number;
  franFuelPerTrip: number;
  franParkingPerTrip: number;

  motorhomeEnabled: boolean;
  motorhomePurchasePrice: number;
  motorhomeAmortizationMonths: number;
  motorhomeFuelMonthly: number;
  motorhomeInsuranceMonthly: number;
  motorhomeMaintenanceMonthly: number;
  motorhomeTravelReductionPct: number;

  orgNames: Record<string, string>;
  orgOrder?: Record<string, number>;

  cities: City[];
  
  // Changelog
  changelog?: ChangeLogEntry[];
}

// Migration helper: ensures cityIds is always present (migrates legacy cityId)
export function migratePerson<T extends { cityId?: string; cityIds?: string[] }>(p: T): T & { cityIds: string[] } {
  const ids = (p as any).cityIds;
  if (Array.isArray(ids) && ids.length > 0) return { ...p, cityIds: ids };
  const legacy = (p as any).cityId;
  return { ...p, cityIds: legacy ? [legacy] : [] };
}

export function migrateConfig(config: ScenarioConfig): ScenarioConfig {
  return {
    ...config,
    technicians: (config.technicians ?? []).map(t => migratePerson(t)),
    commercials: (config.commercials ?? []).map(c => migratePerson(c)),
  };
}

// Helper: get the cityIds array from a person (handles legacy cityId)
export function getPersonCityIds(p: { cityId?: string; cityIds?: string[] }): string[] {
  if (Array.isArray(p.cityIds) && p.cityIds.length > 0) return p.cityIds;
  return p.cityId ? [p.cityId] : [];
}

export interface MonthlyOps {
  machineTarget: number;
  citiesActive: number;
  machinesPerCity: number;
  clientsToClose: number;
  visitsRequired: number;
  demosRequired: number;
  commercialsNeeded: number;
  commercialsAssigned: number;
  commercialCapacity: number;
  techOwn: number;
  techRequired: number;
  techOutsourced: number;
  vehiclesCommercial: number;
  vansRequired: number;
  closesExpected: number;
  contractValueGenerated: number;
  machinesByCity?: Record<string, number>;
}

export interface MonthlyFinancials {
  salaryCommercials: number;
  salaryTechnicians: number;
  commissionCommercials: number;
  commissionTechnicians: number;
  techBonusCosts: number;
  socialCharges: number;
  flights: number;
  carRentals: number;
  fuelOperative: number;
  taxiHotelOther: number;
  acquisitionCars: number;
  acquisitionVans: number;
  maintenanceCars: number;
  maintenanceVans: number;
  maintenanceVehicles: number;
  fuelVehicles: number;
  tollVehicles: number;
  parkingVehicles: number;
  facilityCosts: number;
  facilityUtilities: number;
  housingCosts: number;
  trainingCosts: number;
  installationCosts: number;
  outsourcedMaintenanceCosts: number;
  outsourcedKmCosts: number;
  consumablesCosts: number;
  logisticsCosts: number;
  toolBagCosts: number;
  vehicleEquipmentCosts: number;
  depositEquipmentCosts: number;
  toolsCosts: number;
  clothingCosts: number;
  personnelTravelCosts: number;
  franTravelCosts: number;
  motorhomeCosts: number;
  revenueSales: number;
  revenueRental: number;
  revenueMonthly: number;
  contractValue: number;
  totalCosts: number;
  margin: number;
  marginPct: number;
  machinesSold: number;
  machinesRented: number;
  cumulativeRentalMachines: number;
  costsAndalusia: number;
  costsResto: number;
  revenueAndalusia: number;
  revenueResto: number;
  maintenanceMechanic?: number;
  maintenancePatente?: number;
  maintenanceImpuestos?: number;
  maintenanceSeguro?: number;
  maintenanceOtros?: number;
}

export interface Scenario {
  id: string;
  name: string;
  config: ScenarioConfig;
  createdAt: string;
  country?: CountryId;
}
