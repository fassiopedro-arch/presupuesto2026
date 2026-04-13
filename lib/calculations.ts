import { ScenarioConfig, MonthlyOps, MonthlyFinancials, MONTHS, City, Commercial, Technician, Consumable } from './types';

const safe = (v: number | undefined | null): number => {
  const n = v ?? 0;
  return isFinite(n) ? n : 0;
};

// === Auto-assign city resources based on type (F2) ===
export function autoAssignCityResources(city: City): Partial<City> {
  if (city.isTercerizada) {
    // Tercerizada: no own vehicles, just a deposit
    return {
      carsAssigned: 0,
      vansAssigned: 0,
      warehouses: 0,
      depositos: Math.max(1, city.depositos ?? 0),
      apartmentEnabled: false,
      apartmentCost: 0,
    };
  }
  // Propia
  if (city.isPrincipal) {
    return {
      warehouses: Math.max(1, city.warehouses ?? 0),
      depositos: 0,
      carsAssigned: Math.max(1, city.carsAssigned ?? 0),
      vansAssigned: Math.max(1, city.vansAssigned ?? 0),
    };
  }
  // Propia non-principal
  return {
    warehouses: 0,
    depositos: Math.max(1, city.depositos ?? 0),
    carsAssigned: Math.max(1, city.carsAssigned ?? 0),
    vansAssigned: 0,
  };
}

// === pt2: distribute machines to cities by weight or manual override ===
export function distributeMachinesToCities(config: ScenarioConfig, monthTarget: number, monthIdx: number, region: 'andalusia' | 'resto'): Record<string, number> {
  const cities = getActiveCities(config, monthIdx, region);
  if (cities.length === 0) return {};
  const result: Record<string, number> = {};
  let remaining = monthTarget;
  // First assign manual overrides
  const manualCities = cities.filter(c => (c.machinesOverride ?? 0) > 0);
  const autoCities = cities.filter(c => !c.machinesOverride || c.machinesOverride <= 0);
  for (const c of manualCities) {
    const assigned = Math.min(safe(c.machinesOverride), remaining);
    result[c.id] = assigned;
    remaining -= assigned;
  }
  // Distribute remainder by weight
  const totalWeight = autoCities.reduce((s, c) => s + safe(c.weight), 0);
  if (totalWeight > 0 && remaining > 0) {
    let distributed = 0;
    for (let i = 0; i < autoCities.length; i++) {
      const c = autoCities[i];
      if (i === autoCities.length - 1) {
        result[c.id] = remaining - distributed;
      } else {
        const share = Math.round(remaining * safe(c.weight) / totalWeight);
        result[c.id] = share;
        distributed += share;
      }
    }
  }
  return result;
}

export function getMonthlyMachines(config: ScenarioConfig): { andalusia: number[]; resto: number[] } {
  const c = config ?? ({} as ScenarioConfig);
  const dist = c?.monthlyDistribution ?? [];
  const total = dist?.reduce?.((a: number, b: number) => safe(a) + safe(b), 0) ?? 1;
  const andPct = safe(c?.andalusiaPercent) / 100;
  const andalusia = dist?.map?.((w: number) => {
    const monthTarget = total > 0 ? Math.round(safe(c?.annualTarget) * (safe(w) / total)) : 0;
    return Math.round(monthTarget * andPct);
  }) ?? [];
  const resto = dist?.map?.((w: number) => {
    const monthTarget = total > 0 ? Math.round(safe(c?.annualTarget) * (safe(w) / total)) : 0;
    return monthTarget - Math.round(monthTarget * andPct);
  }) ?? [];
  return { andalusia, resto };
}

export function isCityActiveInMonth(city: City, monthIdx: number): boolean {
  if (safe(city?.openMonth) < 0 || safe(city?.openMonth) > monthIdx) return false;
  const cm = city?.closeMonth;
  if (cm !== undefined && cm !== null && cm >= 0 && monthIdx > cm) return false;
  return true;
}

export function getActiveCities(config: ScenarioConfig, monthIdx: number, region: 'andalusia' | 'resto') {
  return (config?.cities ?? [])?.filter?.((city: City) =>
    city?.region === region && isCityActiveInMonth(city, monthIdx)
  ) ?? [];
}

export function getAllActiveCities(config: ScenarioConfig, monthIdx: number): City[] {
  return (config?.cities ?? [])?.filter?.((city: City) =>
    isCityActiveInMonth(city, monthIdx)
  ) ?? [];
}

export function getActiveWeights(config: ScenarioConfig, monthIdx: number, region: 'andalusia' | 'resto') {
  const active = getActiveCities(config, monthIdx, region);
  return active?.reduce?.((sum: number, c: City) => sum + safe(c?.weight), 0) ?? 0;
}

function isPersonActiveInMonth(person: { startMonth: number; endMonth?: number; active: boolean }, monthIdx: number): boolean {
  if (person?.active === false) return false;
  if (safe(person?.startMonth) < 0 || safe(person?.startMonth) > monthIdx) return false;
  const em = person?.endMonth;
  if (em !== undefined && em !== null && em >= 0 && monthIdx > em) return false;
  return true;
}

export function getActiveCommercials(config: ScenarioConfig, monthIdx: number, region: 'andalusia' | 'resto'): Commercial[] {
  const activeCities = getActiveCities(config, monthIdx, region);
  const activeCityIds = new Set(activeCities?.map?.((c: City) => c?.id) ?? []);
  return (config?.commercials ?? [])?.filter?.((com: Commercial) => {
    if (!isPersonActiveInMonth(com, monthIdx)) return false;
    const pCityIds = com?.cityIds ?? (com?.cityId ? [com.cityId] : []);
    return pCityIds.some(cid => activeCityIds.has(cid));
  }) ?? [];
}

// pt14: filter own vs outsourced technicians
export function getActiveTechnicians(config: ScenarioConfig, monthIdx: number, region: 'andalusia' | 'resto'): Technician[] {
  const activeCities = getActiveCities(config, monthIdx, region);
  const activeCityIds = new Set(activeCities?.map?.((c: City) => c?.id) ?? []);
  return (config?.technicians ?? [])?.filter?.((tech: Technician) => {
    if (!isPersonActiveInMonth(tech, monthIdx)) return false;
    const pCityIds = tech?.cityIds ?? (tech?.cityId ? [tech.cityId] : []);
    return pCityIds.some(cid => activeCityIds.has(cid));
  }) ?? [];
}

export function getOwnTechnicians(config: ScenarioConfig, monthIdx: number, region: 'andalusia' | 'resto'): Technician[] {
  return getActiveTechnicians(config, monthIdx, region).filter(t => t.isOwn !== false);
}

export function getOutsourcedTechnicians(config: ScenarioConfig, monthIdx: number, region: 'andalusia' | 'resto'): Technician[] {
  return getActiveTechnicians(config, monthIdx, region).filter(t => t.isOwn === false);
}

export function getAllActivePersonnel(config: ScenarioConfig, monthIdx: number) {
  const allActiveCities = getAllActiveCities(config, monthIdx);
  const activeCityIds = new Set(allActiveCities?.map?.((c: City) => c?.id) ?? []);
  const commercials = (config?.commercials ?? [])?.filter?.((com: Commercial) => {
    if (!isPersonActiveInMonth(com, monthIdx)) return false;
    const pCityIds = com?.cityIds ?? (com?.cityId ? [com.cityId] : []);
    return pCityIds.some(cid => activeCityIds.has(cid));
  }) ?? [];
  const technicians = (config?.technicians ?? [])?.filter?.((tech: Technician) => {
    if (!isPersonActiveInMonth(tech, monthIdx)) return false;
    const pCityIds = tech?.cityIds ?? (tech?.cityId ? [tech.cityId] : []);
    return pCityIds.some(cid => activeCityIds.has(cid));
  }) ?? [];
  return { commercials, technicians };
}

export function computeOps(config: ScenarioConfig, machines: number[], region: 'andalusia' | 'resto'): MonthlyOps[] {
  const c = config ?? ({} as ScenarioConfig);
  let cumulativeMachines = 0;
  const netPrice = safe(c?.baseRentalPrice) * (1 - safe(c?.discountPct) / 100);
  const netSalePrice = safe(c?.salePrice) * (1 - safe(c?.discountPct) / 100);
  const contractValue = netPrice * safe(c?.contractMonths);
  const salePctDec = safe(c?.salePct) / 100;

  return (machines ?? [])?.map?.((target: number, idx: number) => {
    const t = safe(target);
    cumulativeMachines += t;
    const activeCities = getActiveCities(c, idx, region);
    const citiesActive = activeCities?.length ?? 0;

    const assignedCom = getActiveCommercials(c, idx, region);
    const ownTechs = getOwnTechnicians(c, idx, region);
    const outsourcedTechs = getOutsourcedTechnicians(c, idx, region);
    const commercialsAssigned = assignedCom?.length ?? 0;
    const techOwn = ownTechs?.length ?? 0;

    const commercialCapacity = assignedCom?.reduce?.((sum: number, com: Commercial) => {
      const vpd = safe(com?.visitsPerDay) || safe(c?.visitsPerDay) || 20;
      const cr = safe(com?.closeRate) || safe(c?.closeRate) || 20;
      const mpp = safe(com?.machinesPerPlace) || safe(c?.machinesPerClient) || 2;
      const cap = safe(com?.workingDaysPerMonth) * vpd * (cr / 100) * mpp;
      return sum + cap;
    }, 0) ?? 0;

    const mpc = safe(c?.machinesPerCommercial) || 20;
    const commercialsNeeded = mpc > 0 ? Math.ceil(t / mpc) : 0;
    const mpcl = safe(c?.machinesPerClient) || 2;
    const clientsToClose = mpcl > 0 ? Math.ceil(t / mpcl) : 0;
    const closeRateDec = safe(c?.closeRate) / 100;
    const visitsRequired = closeRateDec > 0 ? Math.ceil(clientsToClose / closeRateDec) : 0;
    const demosRequired = clientsToClose * safe(c?.demosPerClose);

    const mpt = safe(c?.machinesPerTechnician) || 60;
    const techRequired = mpt > 0 ? Math.ceil(cumulativeMachines / mpt) : 0;
    const techOutsourced = Math.max(0, techRequired - techOwn) + outsourcedTechs.length;

    const carsAssigned = activeCities?.reduce?.((sum: number, city: City) => sum + safe(city?.carsAssigned), 0) ?? 0;
    const vansAssigned = activeCities?.reduce?.((sum: number, city: City) => sum + safe(city?.vansAssigned), 0) ?? 0;

    const machinesPerCity = citiesActive > 0 ? Math.round(t / citiesActive) : 0;
    const closesExpected = t;
    const rentalMachines = Math.round(t * (1 - salePctDec));
    const saleMachines = t - rentalMachines;
    const contractValueGenerated = rentalMachines * contractValue + saleMachines * netSalePrice;

    // pt2: machine distribution by city
    const machinesByCity = distributeMachinesToCities(c, t, idx, region);

    return {
      machineTarget: t,
      citiesActive,
      machinesPerCity,
      clientsToClose,
      visitsRequired,
      demosRequired,
      commercialsNeeded,
      commercialsAssigned,
      commercialCapacity,
      techOwn,
      techRequired,
      techOutsourced,
      vehiclesCommercial: carsAssigned,
      vansRequired: vansAssigned,
      closesExpected,
      contractValueGenerated,
      machinesByCity,
    };
  }) ?? [];
}

export function computeFinancials(
  config: ScenarioConfig,
  opsAnd: MonthlyOps[],
  opsResto: MonthlyOps[],
  machinesAnd: number[],
  machinesResto: number[]
): MonthlyFinancials[] {
  const c = config ?? ({} as ScenarioConfig);
  let cumulRentalAll = 0;
  let cumulRentalAnd = 0;
  let cumulRentalResto = 0;
  let cumulMachinesAll = 0;
  const salePctDec = safe(c?.salePct) / 100;
  const netPrice = safe(c?.baseRentalPrice) * (1 - safe(c?.discountPct) / 100);
  const netSalePrice = safe(c?.salePrice) * (1 - safe(c?.discountPct) / 100);

  // Track previous month state for "new this month" detection
  let prevCars = 0;
  let prevVans = 0;
  let prevDeposits = 0;

  return MONTHS?.map?.((_: string, idx: number) => {
    const oA = opsAnd?.[idx] ?? ({} as MonthlyOps);
    const oR = opsResto?.[idx] ?? ({} as MonthlyOps);

    const totalTarget = safe(oA?.machineTarget) + safe(oR?.machineTarget);
    const machinesSold = Math.round(totalTarget * salePctDec);
    const machinesRented = totalTarget - machinesSold;
    cumulRentalAll += machinesRented;
    cumulMachinesAll += totalTarget;

    const andTarget = safe(oA?.machineTarget);
    const restoTarget = safe(oR?.machineTarget);
    const andRented = Math.round(andTarget * (1 - salePctDec));
    const restoRented = machinesRented - andRented;
    cumulRentalAnd += andRented;
    cumulRentalResto += restoRented;

    // --- Active personnel ---
    const comsAnd = getActiveCommercials(c, idx, 'andalusia');
    const comsResto = getActiveCommercials(c, idx, 'resto');
    const ownTechsAnd = getOwnTechnicians(c, idx, 'andalusia');
    const ownTechsResto = getOwnTechnicians(c, idx, 'resto');
    const activeComs = [...comsAnd, ...comsResto];
    const ownTechs = [...ownTechsAnd, ...ownTechsResto];
    const totalComs = activeComs?.length ?? 0;
    const totalOwnTechs = ownTechs?.length ?? 0;

    // --- Active cities ---
    const citiesAnd = getActiveCities(c, idx, 'andalusia');
    const citiesResto = getActiveCities(c, idx, 'resto');
    const allCities = [...citiesAnd, ...citiesResto];
    const newCities = allCities?.filter?.((city: City) => safe(city?.openMonth) === idx) ?? [];

    // --- SALARIES (pt3: individual salary with fallback) ---
    const salaryCommercials = totalComs * safe(c?.baseSalaryCommercial);
    const salaryTechnicians = ownTechs.reduce((sum, tech) => {
      const sal = safe(tech.salary) || safe(c?.baseSalaryTechnician);
      return sum + sal;
    }, 0);

    const salaryComsAnd = (comsAnd?.length ?? 0) * safe(c?.baseSalaryCommercial);
    const salaryComsResto = (comsResto?.length ?? 0) * safe(c?.baseSalaryCommercial);
    const salaryTechsAnd = ownTechsAnd.reduce((s, t) => s + (safe(t.salary) || safe(c?.baseSalaryTechnician)), 0);
    const salaryTechsResto = ownTechsResto.reduce((s, t) => s + (safe(t.salary) || safe(c?.baseSalaryTechnician)), 0);

    // --- COMMISSIONS (pt4: no commissions for outsourced) ---
    const commissionCommercials = totalTarget * netPrice * safe(c?.commissionCommercialPct) / 100;
    let commissionTechnicians = 0;
    let techBonusCosts = 0;
    for (const tech of ownTechs) {
      if (tech?.commissionEnabled) {
        commissionTechnicians += totalTarget * netPrice * safe(tech?.commissionPct) / 100 / Math.max(1, totalOwnTechs);
        for (const scale of (tech?.commissionBonusScales ?? [])) {
          if (cumulRentalAll >= safe(scale?.minMachines) && cumulRentalAll <= safe(scale?.maxMachines)) {
            techBonusCosts += safe(scale?.bonusAmount);
          }
        }
      }
    }

    // --- SOCIAL CHARGES (individual %) ---
    const defaultSocialPct = safe(c?.socialChargesPctDefault) || 33;
    const socialChargesComs = activeComs?.reduce?.((sum: number, com: Commercial) => {
      const pct = safe(com?.socialChargesPct) || defaultSocialPct;
      return sum + safe(c?.baseSalaryCommercial) * pct / 100;
    }, 0) ?? 0;
    const socialChargesTechs = ownTechs.reduce((sum, tech) => {
      const pct = safe(tech?.socialChargesPct) || defaultSocialPct;
      const sal = safe(tech.salary) || safe(c?.baseSalaryTechnician);
      return sum + sal * pct / 100;
    }, 0);
    const socialCharges = socialChargesComs + socialChargesTechs;

    // --- TRAVEL (city openings - pt10: days x cost/day) ---
    const newOwn = newCities?.filter?.((city: City) => !city?.isTercerizada) ?? [];
    const newOutsourced = newCities?.filter?.((city: City) => city?.isTercerizada) ?? [];
    let flights = 0;
    let carRentals = 0;
    let taxiHotelOther = 0;
    for (const city of newOwn) {
      const days = safe(city.openingDays) || 3;
      flights += safe(c?.flightPerCity);
      carRentals += days * safe(c?.carRentalPerDayCity || c?.carRentalPerCity);
      taxiHotelOther += days * (safe(c?.hotelPerDayCity || c?.hotelPerCity) + safe(c?.otherPerDayCity || c?.otherTravelPerCity));
    }
    for (const city of newOutsourced) {
      const days = safe(city.openingDays) || 3;
      flights += safe(c?.flightPerCityOutsourced);
      carRentals += days * safe(c?.carRentalPerDayCityOutsourced || c?.carRentalPerCityOutsourced);
      taxiHotelOther += days * (safe(c?.hotelPerDayCityOutsourced || c?.hotelPerCityOutsourced) + safe(c?.otherPerDayCityOutsourced || c?.otherTravelPerCityOutsourced));
    }

    // --- VEHICLES (pt9: fully separated cars vs vans) ---
    const totalCarsAnd = citiesAnd?.reduce?.((sum: number, city: City) => sum + safe(city?.carsAssigned), 0) ?? 0;
    const totalVansAnd = citiesAnd?.reduce?.((sum: number, city: City) => sum + safe(city?.vansAssigned), 0) ?? 0;
    const totalCarsResto = citiesResto?.reduce?.((sum: number, city: City) => sum + safe(city?.carsAssigned), 0) ?? 0;
    const totalVansResto = citiesResto?.reduce?.((sum: number, city: City) => sum + safe(city?.vansAssigned), 0) ?? 0;
    const totalCars = totalCarsAnd + totalCarsResto;
    const totalVans = totalVansAnd + totalVansResto;

    // Acquisition cost: only for NEW vehicles added this month
    const newCars = Math.max(0, totalCars - prevCars);
    const newVans = Math.max(0, totalVans - prevVans);
    const acquisitionCars = newCars * safe(c?.carPurchasePrice);
    const acquisitionVans = newVans * safe(c?.vanPurchasePrice);
    prevCars = totalCars;
    prevVans = totalVans;
    const fuelVehicles = totalCars * safe(c?.fuelMonthlyCar) + totalVans * safe(c?.fuelMonthlyVan);
    const tollVehicles = totalCars * safe(c?.tollMonthlyCar) + totalVans * safe(c?.tollMonthlyVan);
    const parkingVehicles = totalCars * safe(c?.parkingMonthlyCar) + totalVans * safe(c?.parkingMonthlyVan);
    const fuelOperative = 0;

    // Maintenance separated
    const maintenanceCars = totalCars > 0 ? (
      safe(c?.maintenanceMechanicCar || c?.maintenanceMechanic) +
      safe(c?.maintenancePatenteCar || c?.maintenancePatente) +
      safe(c?.maintenanceImpuestosCar || c?.maintenanceImpuestos) +
      safe(c?.maintenanceSeguroCar || c?.maintenanceSeguro) +
      safe(c?.maintenanceOtrosCar || c?.maintenanceOtros)
    ) * totalCars / 12 : 0;
    const maintenanceVans = totalVans > 0 ? (
      safe(c?.maintenanceMechanicVan || c?.maintenanceMechanic) +
      safe(c?.maintenancePatenteVan || c?.maintenancePatente) +
      safe(c?.maintenanceImpuestosVan || c?.maintenanceImpuestos) +
      safe(c?.maintenanceSeguroVan || c?.maintenanceSeguro) +
      safe(c?.maintenanceOtrosVan || c?.maintenanceOtros)
    ) * totalVans / 12 : 0;
    const maintenanceVehicles = maintenanceCars + maintenanceVans;

    const vehicleCostTotal = acquisitionCars + acquisitionVans + fuelVehicles + tollVehicles + parkingVehicles + maintenanceVehicles;
    const totalVehicles = totalCars + totalVans;
    const vehicleCostAnd = totalVehicles > 0
      ? vehicleCostTotal * (totalCarsAnd + totalVansAnd) / totalVehicles
      : 0;

    // --- FACILITY COSTS ---
    const facilityCostsAnd = citiesAnd?.reduce?.((sum: number, city: City) => sum + safe(city?.warehouses) * safe(city?.warehouseCost) + safe(city?.depositos) * safe(city?.depositoCost), 0) ?? 0;
    const facilityCostsResto = citiesResto?.reduce?.((sum: number, city: City) => sum + safe(city?.warehouses) * safe(city?.warehouseCost) + safe(city?.depositos) * safe(city?.depositoCost), 0) ?? 0;
    const facilityCosts = facilityCostsAnd + facilityCostsResto;
    const facilityUtilitiesAnd = citiesAnd?.reduce?.((sum: number, city: City) => sum + safe(city?.internetCost) + safe(city?.electricityCost), 0) ?? 0;
    const facilityUtilitiesResto = citiesResto?.reduce?.((sum: number, city: City) => sum + safe(city?.internetCost) + safe(city?.electricityCost), 0) ?? 0;
    const facilityUtilities = facilityUtilitiesAnd + facilityUtilitiesResto;
    const housingCostsAnd = citiesAnd?.reduce?.((sum: number, city: City) => sum + (city?.apartmentEnabled ? safe(city?.apartmentCost) : 0), 0) ?? 0;
    const housingCostsResto = citiesResto?.reduce?.((sum: number, city: City) => sum + (city?.apartmentEnabled ? safe(city?.apartmentCost) : 0), 0) ?? 0;
    const housingCosts = housingCostsAnd + housingCostsResto;

    // --- pt1: LOGISTICS COSTS ---
    let logisticsCosts = 0;
    const machinesByCityAnd = oA?.machinesByCity ?? {};
    const machinesByCityResto = oR?.machinesByCity ?? {};
    for (const city of allCities) {
      const cityMachines = safe(machinesByCityAnd[city.id]) + safe(machinesByCityResto[city.id]);
      // One-time logistics per machine shipped
      logisticsCosts += cityMachines * safe(city.logisticsCostPerMachine);
      // Madrid monthly spare parts
      if (safe(city.logisticsMonthlySpares) > 0) {
        logisticsCosts += safe(city.logisticsMonthlySpares);
      }
    }

    // --- TRAINING & INSTALLATION ---
    const newCityCount = newCities?.length ?? 0;
    const trainingCosts = newCityCount * safe(c?.trainingCostPerCity);
    const installationCosts = totalTarget * safe(c?.installationCostPerMachine);

    // --- pt5: OUTSOURCED MAINTENANCE (% model) ---
    const maintPct = safe(c?.outsourcedMaintenancePct) || 10;
    const hrsPerVisit = safe(c?.hoursPerServiceVisit) || 1;
    const outsourcedMachines = cumulMachinesAll; // all cumulative machines in outsourced zones
    const machinesNeedingService = Math.ceil(outsourcedMachines * maintPct / 100);
    const outsourcedHours = machinesNeedingService * hrsPerVisit;
    const outsourcedMaintenanceCosts = outsourcedHours * safe(c?.outsourcedHourlyRate)
      + totalTarget * netPrice * safe(c?.commissionOutsourcedPct) / 100;

    // --- OUTSOURCED KM COSTS ---
    const totalTechOutsourced = safe(oA?.techOutsourced) + safe(oR?.techOutsourced);
    const outsourcedKmCosts = totalTechOutsourced > 0
      ? (totalTarget * safe(c?.kmPerInstallation) + cumulRentalAll * safe(c?.kmPerService) / 12) * safe(c?.outsourcedCostPerKm)
      : 0;

    // --- CONSUMABLES ---
    let consumablesCosts = 0;
    for (const item of (c?.consumables ?? [])) {
      const perInstalled = totalTarget * safe(item?.wearPctPerInstalled) / 100;
      const perOperative = cumulRentalAll * safe(item?.wearPctPerOperative) / 100;
      consumablesCosts += (perInstalled + perOperative) * safe(item?.costPerUnit);
    }

    // --- pt7: TOOL BAG (one-time per new own tech) ---
    const newOwnTechsThisMonth = (c?.technicians ?? []).filter(t => {
      if (t.active === false || t.isOwn === false || safe(t.startMonth) !== idx) return false;
      const pCityIds = t?.cityIds ?? (t?.cityId ? [t.cityId] : []);
      return getAllActiveCities(c, idx).some(city => pCityIds.includes(city.id));
    }).length;
    const toolBagCost = (c?.toolBagItems ?? []).reduce((sum, item) => sum + safe(item.cost), 0);
    const toolBagCosts = newOwnTechsThisMonth * toolBagCost;

    // --- pt8: EQUIPMENT (per new vehicle / per new deposit) ---
    const currentCars = totalCars;
    const currentVans = totalVans;
    const currentDeposits = allCities.reduce((s, city) => s + safe(city.depositos) + safe(city.warehouses), 0);
    const newVehicles = Math.max(0, (currentCars + currentVans) - prevCars - prevVans);
    const newDepositsCount = Math.max(0, currentDeposits - prevDeposits);
    const vehicleEquipCost = (c?.equipmentItems ?? []).filter(e => e.per === 'vehicle').reduce((s, e) => s + safe(e.cost), 0);
    const depositEquipCost = (c?.equipmentItems ?? []).filter(e => e.per === 'deposit').reduce((s, e) => s + safe(e.cost), 0);
    const vehicleEquipmentCosts = idx === 0 ? (currentCars + currentVans) * vehicleEquipCost : newVehicles * vehicleEquipCost;
    const depositEquipmentCosts = idx === 0 ? currentDeposits * depositEquipCost : newDepositsCount * depositEquipCost;
    prevCars = currentCars;
    prevVans = currentVans;
    prevDeposits = currentDeposits;

    // --- TOOLS & CLOTHING ---
    const newComsThisMonth = (c?.commercials ?? []).filter(com => {
      if (com.active === false || safe(com.startMonth) !== idx) return false;
      const pCityIds = com?.cityIds ?? (com?.cityId ? [com.cityId] : []);
      return getAllActiveCities(c, idx).some(city => pCityIds.includes(city.id));
    }
    ).length;
    const toolsCosts = newOwnTechsThisMonth * safe(c?.newEmployeeToolsKit || c?.toolsCostPerTech);
    const clothingCosts = (newComsThisMonth + newOwnTechsThisMonth) * safe(c?.newEmployeeClothingKit || c?.clothingCostPerPerson);
    const semesterRenewalCost = (idx === 3 || idx === 6)
      ? (totalOwnTechs) * safe(c?.semesterRenewalTools) + (totalComs + totalOwnTechs) * safe(c?.semesterRenewalClothing)
      : 0;

    // --- PERSONNEL TRAVEL ---
    const comTravelCosts = activeComs.reduce((sum, com) => {
      const days = safe(com.travelDaysPerMonth);
      return sum + days * (safe(com.hotelPerNight) + safe(com.foodPerDay) + safe(com.transportPerDay));
    }, 0);
    const techTravelCosts = ownTechs.reduce((sum, tech) => {
      const days = safe(tech.travelDaysPerMonth);
      return sum + days * (safe(tech.hotelPerNight) + safe(tech.foodPerDay) + safe(tech.transportPerDay));
    }, 0);
    const personnelTravelCosts = comTravelCosts + techTravelCosts;

    // --- FRAN TRAVEL ---
    const franDays = safe(c?.franTravelDaysPerMonth);
    const franDailyCost = safe(c?.franHotelPerNight) + safe(c?.franFoodPerDay) + safe(c?.franTransportPerDay);
    const franCarRental = safe(c?.franCarRentalDays) * safe(c?.franCarRentalCostPerDay);
    const franExtras = safe(c?.franTollsPerTrip) + safe(c?.franFuelPerTrip) + safe(c?.franParkingPerTrip);
    const franReduction = c?.motorhomeEnabled ? safe(c?.motorhomeTravelReductionPct) / 100 : 0;
    const franTravelCosts = (franDays * franDailyCost + franCarRental + franExtras) * (1 - franReduction);

    // --- MOTORHOME ---
    let motorhomeCosts = 0;
    if (c?.motorhomeEnabled) {
      const mhAmort = safe(c?.motorhomeAmortizationMonths) || 60;
      motorhomeCosts = safe(c?.motorhomePurchasePrice) / mhAmort + safe(c?.motorhomeFuelMonthly) + safe(c?.motorhomeInsuranceMonthly) + safe(c?.motorhomeMaintenanceMonthly);
    }

    // --- REVENUE ---
    const revenueSales = machinesSold * netSalePrice;
    const revenueRental = machinesRented * netPrice;
    const revenueMonthly = cumulRentalAll * netPrice;
    const contractValueTotal = machinesRented * netPrice * safe(c?.contractMonths) + machinesSold * netSalePrice;
    const revenueAndalusia = cumulRentalAnd * netPrice + (andTarget - andRented) * netSalePrice;
    const revenueResto = cumulRentalResto * netPrice + (restoTarget - restoRented) * netSalePrice;

    // --- TOTAL COSTS ---
    const totalCosts =
      salaryCommercials + salaryTechnicians +
      commissionCommercials + commissionTechnicians + techBonusCosts +
      socialCharges +
      flights + carRentals + fuelOperative + taxiHotelOther +
      acquisitionCars + acquisitionVans + maintenanceVehicles +
      fuelVehicles + tollVehicles + parkingVehicles +
      facilityCosts + facilityUtilities + housingCosts +
      trainingCosts + installationCosts + outsourcedMaintenanceCosts + outsourcedKmCosts +
      consumablesCosts + logisticsCosts +
      toolBagCosts + vehicleEquipmentCosts + depositEquipmentCosts +
      toolsCosts + clothingCosts + semesterRenewalCost +
      personnelTravelCosts + franTravelCosts + motorhomeCosts;

    const costsAndalusia = salaryComsAnd + salaryTechsAnd
      + (socialCharges * (comsAnd.length + ownTechsAnd.length) / Math.max(1, totalComs + totalOwnTechs))
      + vehicleCostAnd + facilityCostsAnd + facilityUtilitiesAnd + housingCostsAnd;
    const costsResto = totalCosts - costsAndalusia;

    const totalRevenue = revenueSales + revenueMonthly;
    const margin = totalRevenue - totalCosts;
    const marginPct = totalRevenue > 0 ? (margin / totalRevenue) * 100 : 0;

    return {
      salaryCommercials,
      salaryTechnicians,
      commissionCommercials,
      commissionTechnicians,
      techBonusCosts,
      socialCharges,
      flights,
      carRentals,
      fuelOperative,
      taxiHotelOther,
      acquisitionCars,
      acquisitionVans,
      maintenanceCars,
      maintenanceVans,
      maintenanceVehicles,
      fuelVehicles,
      tollVehicles,
      parkingVehicles,
      facilityCosts,
      facilityUtilities,
      housingCosts,
      trainingCosts,
      installationCosts,
      outsourcedMaintenanceCosts,
      outsourcedKmCosts,
      consumablesCosts,
      logisticsCosts,
      toolBagCosts,
      vehicleEquipmentCosts,
      depositEquipmentCosts,
      toolsCosts: toolsCosts + semesterRenewalCost,
      clothingCosts,
      personnelTravelCosts,
      franTravelCosts,
      motorhomeCosts,
      revenueSales,
      revenueRental,
      revenueMonthly,
      contractValue: contractValueTotal,
      totalCosts,
      margin,
      marginPct,
      machinesSold,
      machinesRented,
      cumulativeRentalMachines: cumulRentalAll,
      costsAndalusia,
      costsResto,
      revenueAndalusia,
      revenueResto,
    };
  }) ?? [];
}

export function generateOpsReasoningMonth(config: ScenarioConfig, ops: MonthlyOps[], machines: number[], region: 'andalusia' | 'resto', monthIdx: number): string[] {
  const c = config ?? ({} as ScenarioConfig);
  const o = ops?.[monthIdx] ?? ({} as MonthlyOps);
  const lines: string[] = [];
  const activeCities = getActiveCities(c, monthIdx, region);
  const assignedCom = getActiveCommercials(c, monthIdx, region);
  const ownTechs = getOwnTechnicians(c, monthIdx, region);
  const outsourcedTechs = getOutsourcedTechnicians(c, monthIdx, region);

  lines.push(`${MONTHS[monthIdx]}: ${safe(o?.machineTarget)} maquinas objetivo`);
  lines.push('');
  lines.push(`Ciudades activas: ${activeCities?.map?.((ci: City) => `${ci?.name}${ci?.isTercerizada ? ' (3ro)' : ''}`)?.join?.(', ') || 'ninguna'}`);
  lines.push('');

  if (region === 'resto') {
    lines.push(`Comerciales (gestion global - Dir. Comercial Nico):`);
  } else {
    lines.push(`Comerciales asignados (${assignedCom?.length ?? 0}):`);
  }
  assignedCom?.forEach?.((com: Commercial) => {
    const vpd = safe(com?.visitsPerDay) || safe(c?.visitsPerDay);
    const cr = safe(com?.closeRate) || safe(c?.closeRate);
    const mpp = safe(com?.machinesPerPlace) || safe(c?.machinesPerClient);
    const cap = safe(com?.workingDaysPerMonth) * vpd * (cr / 100) * mpp;
    const comCities = (com?.cityIds ?? (com?.cityId ? [com.cityId] : [])).map(cid => activeCities?.find?.((ci: City) => ci?.id === cid)?.name ?? cid).join(', ') || '?';
    lines.push(`  - ${com?.name ?? ''} -> ${comCities} (${vpd} vis/dia, ${cr}% close, ${mpp} maq/lugar -> cap: ${Math.round(cap)} maq/mes)`);
  });
  if ((safe(o?.commercialCapacity)) < safe(o?.machineTarget)) {
    lines.push(`ALERTA: Capacidad comercial (${Math.round(safe(o?.commercialCapacity))}) < objetivo (${safe(o?.machineTarget)})`);
  } else {
    lines.push(`OK: Capacidad comercial (${Math.round(safe(o?.commercialCapacity))}) >= objetivo (${safe(o?.machineTarget)})`);
  }
  lines.push('');
  lines.push(`Tecnicos propios (${ownTechs?.length ?? 0}):`);
  ownTechs?.forEach?.((tech: Technician) => {
    const extras = tech?.commissionEnabled ? ` [com: ${tech?.commissionPct}%]` : '';
    const sal = tech.salary ? ` [${tech.salary} EUR]` : '';
    const techCities = (tech?.cityIds ?? (tech?.cityId ? [tech.cityId] : [])).map(cid => activeCities?.find?.((ci: City) => ci?.id === cid)?.name ?? cid).join(', ') || '?';
    lines.push(`  - ${tech?.name ?? ''} -> ${techCities}${extras}${sal}`);
  });
  if (outsourcedTechs.length > 0) {
    lines.push(`Tecnicos tercerizados (${outsourcedTechs.length}):`);
    outsourcedTechs.forEach(tech => {
      const techCities2 = (tech?.cityIds ?? (tech?.cityId ? [tech.cityId] : [])).map(cid => activeCities?.find?.((ci: City) => ci?.id === cid)?.name ?? cid).join(', ') || '?';
      lines.push(`  - ${tech.name} -> ${techCities2}`);
    });
  }
  if (safe(o?.techOutsourced) > 0) {
    lines.push(`Tecnicos outsourced adicionales necesarios: ${safe(o?.techOutsourced)}`);
  }
  lines.push('');

  // pt2: machine distribution
  if (o?.machinesByCity && Object.keys(o.machinesByCity).length > 0) {
    lines.push(`Distribucion maquinas por ciudad:`);
    for (const [cityId, count] of Object.entries(o.machinesByCity)) {
      const city = activeCities.find(ci => ci.id === cityId);
      lines.push(`  - ${city?.name ?? cityId}: ${count} maq`);
    }
    lines.push('');
  }

  const totalCars = activeCities?.reduce?.((s: number, ci: City) => s + safe(ci?.carsAssigned), 0) ?? 0;
  const totalVans = activeCities?.reduce?.((s: number, ci: City) => s + safe(ci?.vansAssigned), 0) ?? 0;
  lines.push(`Vehiculos: ${totalCars} coches + ${totalVans} furgonetas`);
  lines.push('');
  lines.push(`Valor contractual generado: ${formatEuro(safe(o?.contractValueGenerated))}`);

  return lines;
}

export function generateOpsReasoning(config: ScenarioConfig, opsAnd: MonthlyOps[], opsResto: MonthlyOps[], fin: MonthlyFinancials[]): string[] {
  const c = config ?? ({} as ScenarioConfig);
  return MONTHS?.map?.((_: string, idx: number) => {
    const oA = opsAnd?.[idx] ?? ({} as MonthlyOps);
    const oR = opsResto?.[idx] ?? ({} as MonthlyOps);
    const f = fin?.[idx] ?? ({} as MonthlyFinancials);
    const citiesA = getActiveCities(c, idx, 'andalusia');
    const citiesR = getActiveCities(c, idx, 'resto');
    const { commercials: activeComs, technicians: activeTechs } = getAllActivePersonnel(c, idx);
    const lines: string[] = [];
    lines.push(`${MONTHS[idx]}: ${safe(oA?.machineTarget) + safe(oR?.machineTarget)} maquinas objetivo`);
    lines.push(`Ciudades activas: ${citiesA?.map?.((ci: City) => ci?.name)?.join?.(', ') || 'ninguna'} (And) + ${citiesR?.map?.((ci: City) => ci?.name)?.join?.(', ') || 'ninguna'} (Resto)`);
    lines.push(`Comerciales activos: ${activeComs?.map?.((co: Commercial) => co?.name)?.join?.(', ') || 'ninguno'} (${activeComs?.length ?? 0})`);
    lines.push(`Tecnicos propios: ${activeTechs?.filter(t => t.isOwn !== false)?.map?.((t: Technician) => t?.name)?.join?.(', ') || 'ninguno'} (${activeTechs?.filter(t => t.isOwn !== false)?.length ?? 0})`);
    const totalCapacity = safe(oA?.commercialCapacity) + safe(oR?.commercialCapacity);
    const totalTarget = safe(oA?.machineTarget) + safe(oR?.machineTarget);
    if (totalCapacity < totalTarget) {
      lines.push(`ALERTA: Capacidad comercial (${Math.round(totalCapacity)}) < objetivo (${totalTarget})`);
    }
    lines.push(`Costes: ${formatEuro(safe(f?.totalCosts))} | Ingresos: ${formatEuro(safe(f?.revenueMonthly) + safe(f?.revenueSales))}`);
    return lines?.join?.('\n') ?? '';
  }) ?? [];
}

// pt6: city comparison own vs outsourced
export function computeCityComparison(config: ScenarioConfig, cityId: string, machinesPerMonth: number): { own: Record<string, number>; outsourced: Record<string, number> } {
  const c = config ?? ({} as ScenarioConfig);
  const city = c.cities.find(ci => ci.id === cityId);
  if (!city) return { own: {}, outsourced: {} };

  const techSalary = safe(c.baseSalaryTechnician);
  const socialPct = safe(c.socialChargesPctDefault) || 33;

  // Own scenario: 1 tech + 1 van
  const vanAmort = safe(c.vanAmortizationMonths || c.amortizationMonths) || 48;
  const vanMaint = (safe(c.maintenanceMechanicVan || c.maintenanceMechanic) + safe(c.maintenancePatenteVan || c.maintenancePatente) + safe(c.maintenanceImpuestosVan || c.maintenanceImpuestos) + safe(c.maintenanceSeguroVan || c.maintenanceSeguro) + safe(c.maintenanceOtrosVan || c.maintenanceOtros)) / 12;
  const toolBag = (c.toolBagItems ?? []).reduce((s, i) => s + safe(i.cost), 0);
  const own: Record<string, number> = {
    'Salario tecnico': techSalary,
    'Cargas sociales': techSalary * socialPct / 100,
    'Amortizacion furgoneta': safe(c.vanPurchasePrice) / vanAmort,
    'Combustible furgoneta': safe(c.fuelMonthlyVan),
    'Mantenimiento furgoneta': vanMaint,
    'Peajes + parking': safe(c.tollMonthlyVan) + safe(c.parkingMonthlyVan),
    'Herramientas (prorrateado)': toolBag / 12,
    'Ropa trabajo (prorrateado)': safe(c.newEmployeeClothingKit) / 6,
  };

  // Outsourced scenario
  const maintPct = safe(c.outsourcedMaintenancePct) || 10;
  const hrsPerVisit = safe(c.hoursPerServiceVisit) || 1;
  const cumMachines = machinesPerMonth * 6; // estimate 6 months cumulative
  const monthlyServiceHrs = Math.ceil(cumMachines * maintPct / 100) * hrsPerVisit;
  const outsourced: Record<string, number> = {
    'Instalacion tercerizada': machinesPerMonth * safe(c.installationCostPerMachine),
    'Mantenimiento tercerizado': monthlyServiceHrs * safe(c.outsourcedHourlyRate),
    'Km tercerizado': (machinesPerMonth * safe(c.kmPerInstallation) + cumMachines * safe(c.kmPerService) / 12) * safe(c.outsourcedCostPerKm),
    'Formacion (prorrateado)': safe(c.trainingCostPerCity) / 9,
  };

  return { own, outsourced };
}

export function formatEuro(n: number): string {
  return safe(n)?.toLocaleString?.('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 0 }) ?? '0 EUR';
}

export function formatPct(n: number): string {
  return `${safe(n)?.toFixed?.(1) ?? '0.0'}%`;
}

export function formatNumber(n: number): string {
  return safe(n)?.toLocaleString?.('es-ES', { minimumFractionDigits: 0, maximumFractionDigits: 0 }) ?? '0';
}
