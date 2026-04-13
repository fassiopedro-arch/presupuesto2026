import * as XLSX from 'xlsx';
import { ScenarioConfig, MonthlyFinancials, MonthlyOps, MONTHS, City, Commercial, Technician } from './types';
import { getActiveCities, getActiveCommercials, getOwnTechnicians, getOutsourcedTechnicians } from './calculations';

const safe = (v: number | undefined | null): number => {
  const n = v ?? 0;
  return isFinite(n) ? n : 0;
};

// Month columns: E=Ene, F=Feb, G=Mar (all zeros), H=Abr..P=Dic, Q=Total
const ALL_MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const OUR_MONTHS_START = 3; // Abr is index 3 in ALL_MONTHS

function toAnnual(monthly9: number[]): number[] {
  // Convert our 9-month array (Abr-Dic) to 12-month array (Ene-Dic), with Ene-Mar = 0
  const result = new Array(12).fill(0);
  for (let i = 0; i < 9; i++) {
    result[OUR_MONTHS_START + i] = safe(monthly9[i]);
  }
  return result;
}

function rowSum(arr: number[]): number {
  return arr.reduce((a, b) => a + safe(b), 0);
}

export function generateGlobalExcelExport(
  config: ScenarioConfig,
  financials: MonthlyFinancials[],
  opsAnd: MonthlyOps[],
  opsResto: MonthlyOps[],
  machinesAnd: number[],
  machinesResto: number[]
): void {
  const c = config ?? ({} as ScenarioConfig);
  const f = financials ?? [];
  const m = (field: keyof MonthlyFinancials) => f.map(x => safe((x as any)?.[field]));

  // ─── Build data structure ───
  const data: (string | number)[][] = [];

  // Helper: push a row with 12 month values + total
  const pushRow = (catNum: string, subCat: string, label: string, values12: number[], bold = false) => {
    const total = rowSum(values12);
    data.push([catNum, subCat, label, ...values12, total]);
  };

  const pushEmpty = () => {
    data.push(new Array(16).fill(''));
  };

  const pushHeader = (label: string) => {
    const row: (string | number)[] = ['', '', label];
    for (let i = 0; i < 13; i++) row.push('');
    data.push(row);
  };

  // === HEADER ROW ===
  data.push(['', '', 'Presupuesto Gastos España - 2026', ...ALL_MONTHS, 'TOTAL 2026']);
  pushEmpty();

  // === KPI HEADER (rows ~2-49) ===
  // Row 2: OBJETIVO (machine targets per month)
  const machTargets = opsAnd.map((_, i) => safe(opsAnd[i]?.machineTarget) + safe(opsResto[i]?.machineTarget));
  pushRow('', '', 'OBJETIVO', toAnnual(machTargets));

  // Row 3: CIUDADES PROPIAS (RE)
  const citiesPropias = opsAnd.map((_, i) => {
    const andCities = getActiveCities(c, i, 'andalusia').filter((ct: City) => !(ct.isTercerizada ?? false));
    const restoCities = getActiveCities(c, i, 'resto').filter((ct: City) => !(ct.isTercerizada ?? false));
    return andCities.length + restoCities.length;
  });
  pushRow('', '', 'CIUDADES PROPIAS (RE)', toAnnual(citiesPropias));

  // Row 4: CIUDADES TERCERIZADAS (RE)
  const citiesTerc = opsAnd.map((_, i) => {
    const andCities = getActiveCities(c, i, 'andalusia').filter((ct: City) => ct.isTercerizada ?? false);
    const restoCities = getActiveCities(c, i, 'resto').filter((ct: City) => ct.isTercerizada ?? false);
    return andCities.length + restoCities.length;
  });
  pushRow('', '', 'CIUDADES TERCERIZADAS (RE)', toAnnual(citiesTerc));

  // Row 5: CIUDADES ANDALUCÍA
  const citiesAnd = opsAnd.map((_, i) => getActiveCities(c, i, 'andalusia').length);
  pushRow('', '', 'CIUDADES (ANDALUCIA)', toAnnual(citiesAnd));

  pushEmpty();

  // Rows 6-9: COMERCIAL
  const comsTotal = opsAnd.map((_, i) => safe(opsAnd[i]?.commercialsAssigned) + safe(opsResto[i]?.commercialsAssigned));
  pushRow('', '', 'COMERCIAL (cant)', toAnnual(comsTotal));
  pushRow('', '', 'Maquinas por Comercial', toAnnual(machTargets.map((t, i) => comsTotal[i] > 0 ? Math.round(t / comsTotal[i]) : 0)));
  const vpd = safe(c?.visitsPerDay) || 20;
  pushRow('', '', 'Visitas por día', toAnnual(new Array(9).fill(vpd)));
  const vehiclesCom = opsAnd.map((_, i) => safe(opsAnd[i]?.vehiclesCommercial) + safe(opsResto[i]?.vehiclesCommercial));
  pushRow('', '', 'Vehículos comerciales', toAnnual(vehiclesCom));

  pushEmpty();

  // Rows 10-11: RE-TRABAJOS (placeholder)
  pushRow('', '', 'RE-TRABAJOS', toAnnual(new Array(9).fill(0)));
  pushRow('', '', 'RE-TRABAJOS (Andalucía)', toAnnual(new Array(9).fill(0)));

  pushEmpty();

  // Rows 12-14: INSTALACIONES / DES-INSTALACIONES
  const installRE = machTargets; // machines installed by our teams
  pushRow('', '', 'INSTALACIONES (RE)', toAnnual(installRE));
  const installTerc = opsAnd.map((_, i) => {
    const tercAnd = getActiveCities(c, i, 'andalusia').filter((ct: City) => ct.isTercerizada).length;
    const tercResto = getActiveCities(c, i, 'resto').filter((ct: City) => ct.isTercerizada).length;
    return Math.round(safe(machTargets[i]) * (tercAnd + tercResto) / Math.max(1, safe(opsAnd[i]?.citiesActive) + safe(opsResto[i]?.citiesActive)));
  });
  pushRow('', '', 'INSTALACIONES (Tercerizada)', toAnnual(installTerc));
  pushRow('', '', 'INSTALACIONES (ANDALUCIA)', toAnnual(opsAnd.map(o => safe(o?.machineTarget))));

  pushEmpty();

  // Rows 15-17: MÁQUINAS OPERATIVAS ACUMULADO
  let cumMach = 0;
  const cumMachArr = machTargets.map(t => { cumMach += t; return cumMach; });
  pushRow('', '', 'MÁQUINAS OPERATIVAS ACUMULADO', toAnnual(cumMachArr));
  let cumAnd = 0;
  const cumAndArr = opsAnd.map(o => { cumAnd += safe(o?.machineTarget); return cumAnd; });
  pushRow('', '', 'Máq. acum. Andalucía', toAnnual(cumAndArr));
  let cumResto = 0;
  const cumRestoArr = opsResto.map(o => { cumResto += safe(o?.machineTarget); return cumResto; });
  pushRow('', '', 'Máq. acum. Resto', toAnnual(cumRestoArr));

  pushEmpty();

  // Rows 18-27: TÉCNICOS
  const techOwn = opsAnd.map((_, i) => safe(opsAnd[i]?.techOwn) + safe(opsResto[i]?.techOwn));
  const techOutsourced = opsAnd.map((_, i) => safe(opsAnd[i]?.techOutsourced) + safe(opsResto[i]?.techOutsourced));
  const techTotal = techOwn.map((o, i) => o + techOutsourced[i]);
  pushRow('', '', 'TÉCNICOS (cant)', toAnnual(techTotal));
  pushRow('', '', 'Técnicos propios', toAnnual(techOwn));
  pushRow('', '', 'Técnicos tercerizados', toAnnual(techOutsourced));
  pushRow('', '', 'Capacidad máq/técnico', toAnnual(cumMachArr.map((cm, i) => techTotal[i] > 0 ? Math.round(cm / techTotal[i]) : 0)));
  pushRow('', '', 'Instalaciones/técnico/día', toAnnual(new Array(9).fill(safe(c?.technicians?.[0]?.installVisitsPerDay) || 3)));
  pushRow('', '', 'Servicios/técnico/día', toAnnual(new Array(9).fill(safe(c?.technicians?.[0]?.serviceVisitsPerDay) || 6)));

  pushEmpty();

  // Rows 28-38: VEHÍCULOS
  const totalCars = opsAnd.map((_, i) => {
    const ca = getActiveCities(c, i, 'andalusia').reduce((s: number, ct: City) => s + safe(ct.carsAssigned), 0);
    const cr = getActiveCities(c, i, 'resto').reduce((s: number, ct: City) => s + safe(ct.carsAssigned), 0);
    return ca + cr;
  });
  const totalVans = opsAnd.map((_, i) => {
    const va = getActiveCities(c, i, 'andalusia').reduce((s: number, ct: City) => s + safe(ct.vansAssigned), 0);
    const vr = getActiveCities(c, i, 'resto').reduce((s: number, ct: City) => s + safe(ct.vansAssigned), 0);
    return va + vr;
  });
  pushRow('', '', 'VEHÍCULOS TOTALES', toAnnual(totalCars.map((c2, i) => c2 + totalVans[i])));
  pushRow('', '', 'Autos', toAnnual(totalCars));
  pushRow('', '', 'Furgonetas', toAnnual(totalVans));

  pushEmpty();

  // Rows 39-48: DEPÓSITOS, MOCHILAS, etc.
  const depositos = opsAnd.map((_, i) => {
    const da = getActiveCities(c, i, 'andalusia').reduce((s: number, ct: City) => s + safe(ct.depositos), 0);
    const dr = getActiveCities(c, i, 'resto').reduce((s: number, ct: City) => s + safe(ct.depositos), 0);
    return da + dr;
  });
  const almacenes = opsAnd.map((_, i) => {
    const wa = getActiveCities(c, i, 'andalusia').reduce((s: number, ct: City) => s + safe(ct.warehouses), 0);
    const wr = getActiveCities(c, i, 'resto').reduce((s: number, ct: City) => s + safe(ct.warehouses), 0);
    return wa + wr;
  });
  pushRow('', '', 'DEPÓSITOS', toAnnual(depositos));
  pushRow('', '', 'ALMACENES', toAnnual(almacenes));

  // Separator before financials
  pushEmpty();
  pushEmpty();

  // === FINANCIAL SECTION (rows 50+) ===
  // Extract monthly financial data
  const salCom = m('salaryCommercials');
  const salTech = m('salaryTechnicians');
  const socCh = m('socialCharges');
  const comCom = m('commissionCommercials');
  const comTech = m('commissionTechnicians');
  const techBonus = m('techBonusCosts');
  const flights = m('flights');
  const carRent = m('carRentals');
  const taxiOther = m('taxiHotelOther');
  const fuelOp = m('fuelOperative');
  const amortC = m('acquisitionCars');
  const amortV = m('acquisitionVans');
  const mCars = m('maintenanceCars');
  const mVans = m('maintenanceVans');
  const fuelV = m('fuelVehicles');
  const tollV = m('tollVehicles');
  const parkV = m('parkingVehicles');
  const facil = m('facilityCosts');
  const facilUtil = m('facilityUtilities');
  const housing = m('housingCosts');
  const train = m('trainingCosts');
  const install = m('installationCosts');
  const outsrc = m('outsourcedMaintenanceCosts');
  const outsKm = m('outsourcedKmCosts');
  const consumables = m('consumablesCosts');
  const logistics = m('logisticsCosts');
  const toolBag = m('toolBagCosts');
  const vehEquip = m('vehicleEquipmentCosts');
  const depEquip = m('depositEquipmentCosts');
  const tools = m('toolsCosts');
  const clothing = m('clothingCosts');
  const persTravel = m('personnelTravelCosts');
  const franTravel = m('franTravelCosts');
  const motorhome = m('motorhomeCosts');
  const totalCosts = m('totalCosts');

  // Aggregated categories
  const ML9 = (arr: number[]) => arr; // identity, already 9-month
  const add = (...arrs: number[][]) => arrs[0].map((_, i) => arrs.reduce((s, a) => s + safe(a[i]), 0));

  // GASTO TOTAL
  pushRow('', '', 'GASTO TOTAL', toAnnual(totalCosts), true);
  pushEmpty();

  // ── 1. HEADCOUNT ──
  const headcount = add(salCom, salTech, socCh, comCom, comTech, techBonus);
  pushRow('1', '', 'Headcount', toAnnual(headcount), true);
  pushRow('', '1.1', 'Honorarios inspectores (técnicos)', toAnnual(salTech));
  pushRow('', '1.2', 'Honorarios comerciales', toAnnual(salCom));
  pushRow('', '1.3', 'Cargas sociales', toAnnual(socCh));
  pushRow('', '1.4', 'Comisiones comerciales', toAnnual(comCom));
  pushRow('', '1.4b', 'Comisiones técnicas', toAnnual(comTech));
  pushRow('', '1.4c', 'Bonos técnicos', toAnnual(techBonus));
  pushEmpty();

  // ── 2. TRAVEL & EXPENSES ──
  const travelTotal = add(flights, carRent, taxiOther, fuelOp, persTravel, franTravel, motorhome);
  pushRow('2', '', 'Travel & Expenses', toAnnual(travelTotal), true);
  pushRow('', '2.1', 'Vuelo', toAnnual(flights));
  pushRow('', '2.2', 'Alquiler de auto', toAnnual(carRent));
  pushRow('', '2.3', 'Hotel', toAnnual(taxiOther));
  pushRow('', '2.4', 'Comida', toAnnual(new Array(9).fill(0))); // not separately tracked
  pushRow('', '2.5', 'Dietas/viajes personal', toAnnual(persTravel));
  pushRow('', '2.6', 'Viajes Fran', toAnnual(franTravel));
  pushRow('', '2.7', 'Autocaravana', toAnnual(motorhome));
  pushEmpty();

  // ── 3. SOFTWARE (empty) ──
  pushRow('3', '', 'Software', toAnnual(new Array(9).fill(0)));
  pushEmpty();

  // ── 4. CAPACITACIÓN (training) ──
  pushRow('4', '', 'Capacitación', toAnnual(train));
  pushEmpty();

  // ── 5. GASTOS DE OPERACIÓN ──
  const opsTotal = add(train, install, outsrc, outsKm, consumables, logistics, toolBag, vehEquip, depEquip);
  pushRow('5', '', 'Gastos de Operación', toAnnual(opsTotal), true);
  pushRow('', '5.1', 'Viáticos inspectores', toAnnual(add(outsrc, outsKm)));
  pushRow('', '5.1b', 'Mano de obra externa', toAnnual(install));
  pushRow('', '5.1c', 'Bebidas / consumibles', toAnnual(consumables));
  pushRow('', '5.1d', 'Logística', toAnnual(logistics));
  pushRow('', '5.1e', 'Mochila herramientas', toAnnual(toolBag));
  pushRow('', '5.1f', 'Equipamiento vehículos', toAnnual(vehEquip));
  pushRow('', '5.1g', 'Equipamiento depósitos', toAnnual(depEquip));
  pushEmpty();

  // ── 5.2 VEHÍCULOS ──
  const vehTotal = add(fuelV, tollV, parkV, mCars, mVans);
  pushRow('', '5.2', 'Vehículos', toAnnual(vehTotal), true);
  pushRow('', '', 'Gasolina', toAnnual(fuelV));
  pushRow('', '', 'Impuestos vehiculares', toAnnual(new Array(9).fill(0))); // lumped in maintenance
  pushRow('', '', 'Seguro vehicular', toAnnual(new Array(9).fill(0))); // lumped in maintenance
  pushRow('', '', 'Tag / Peajes', toAnnual(tollV));
  pushRow('', '', 'GPS / Parking', toAnnual(parkV));
  pushRow('', '', 'Mantenimiento autos', toAnnual(mCars));
  pushRow('', '', 'Mantenimiento furgonetas', toAnnual(mVans));
  pushEmpty();

  // ── 6. CONSUMIBLES OFICINA (empty) ──
  pushRow('6', '', 'Consumibles de Oficina', toAnnual(new Array(9).fill(0)));
  pushEmpty();

  // ── 7. LOGÍSTICA ──
  pushRow('7', '', 'Logística', toAnnual(logistics));
  pushRow('', '7.1', 'Aéreo', toAnnual(new Array(9).fill(0)));
  pushRow('', '7.2', 'Terrestre', toAnnual(logistics));
  pushRow('', '7.3', 'Impuestos locales / envíos', toAnnual(new Array(9).fill(0)));
  pushEmpty();

  // ── 8-13: Empty categories ──
  const emptyCategories = [
    ['8', 'Ferias y Eventos'],
    ['9', 'Eventos'],
    ['10', 'Integration Costs'],
    ['11', 'Bancos y financieras'],
    ['12', 'Consultoría'],
    ['13', 'Partners'],
  ];
  for (const [num, label] of emptyCategories) {
    pushRow(num, '', label, toAnnual(new Array(9).fill(0)));
  }
  pushEmpty();

  // ── 14. FACILITIES ──
  const facilTotal = add(facil, facilUtil, housing);
  pushRow('14', '', 'Facilities', toAnnual(facilTotal), true);
  pushRow('', '14.1', 'Internet', toAnnual(
    f.map((_, i) => {
      const allCities = [...getActiveCities(c, i, 'andalusia'), ...getActiveCities(c, i, 'resto')];
      return allCities.reduce((s, ct) => s + safe(ct.internetCost), 0);
    })
  ));
  pushRow('', '14.2', 'Luz', toAnnual(
    f.map((_, i) => {
      const allCities = [...getActiveCities(c, i, 'andalusia'), ...getActiveCities(c, i, 'resto')];
      return allCities.reduce((s, ct) => s + safe(ct.electricityCost), 0);
    })
  ));
  pushRow('', '14.3', 'Rentas bodega / almacén', toAnnual(facil));
  pushRow('', '14.4', 'Vivienda (pisos)', toAnnual(housing));
  pushEmpty();

  // ── 15-26: Empty categories ──
  const emptyCategories2 = [
    ['15', 'Recruitment / Capacitación'],
    ['16', 'Tax & Legal'],
    ['17', 'IR'],
    ['18', 'Patentes'],
    ['19', 'Media'],
    ['20', 'Relaciones Públicas'],
    ['21', 'Producción'],
    ['22', 'Diseño'],
    ['23', 'Promociones'],
    ['24', 'Research'],
    ['25', 'Trade Marketing'],
    ['26', 'Adoption / Digital / ATL'],
  ];
  for (const [num, label] of emptyCategories2) {
    pushRow(num, '', label, toAnnual(new Array(9).fill(0)));
  }
  pushEmpty();

  // ── 27. FIXED ASSETS ──
  const fixedTotal = add(amortC, amortV, tools, clothing, toolBag, vehEquip, depEquip);
  pushRow('27', '', 'Fixed Assets', toAnnual(fixedTotal), true);
  pushRow('', '27.1', 'IT / Software', toAnnual(new Array(9).fill(0)));
  pushRow('', '27.2', 'Vehículos', toAnnual(add(amortC, amortV)));
  pushRow('', '', '→ Autos nuevos', toAnnual(amortC));
  pushRow('', '', '→ Furgonetas nuevas', toAnnual(amortV));
  pushRow('', '27.3', 'Electrónicos', toAnnual(new Array(9).fill(0)));
  pushRow('', '27.4', 'Electrodomésticos', toAnnual(new Array(9).fill(0)));
  pushRow('', '27.5', 'Herramienta', toAnnual(add(tools, toolBag)));
  pushRow('', '27.6', 'Indumentaria', toAnnual(clothing));
  pushRow('', '27.7', 'Mobiliario / Equipamiento', toAnnual(add(vehEquip, depEquip)));
  pushEmpty();

  // ── 28-31: Empty categories ──
  const emptyCategories3 = [
    ['28', 'Sales Commission (HQ)'],
    ['29', 'Sales Commission (3rd Party)'],
    ['30', 'Performance Bonus (Marketing)'],
    ['31', 'Performance Bonus (Sales)'],
  ];
  for (const [num, label] of emptyCategories3) {
    pushRow(num, '', label, toAnnual(new Array(9).fill(0)));
  }

  // === Build workbook ===
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(data);

  // Column widths: A=cat# (5), B=subcat (6), C=label (40), D-O=months (11 each), P=total (13)
  ws['!cols'] = [
    { wch: 5 },   // A: category number
    { wch: 6 },   // B: subcategory
    { wch: 40 },  // C: label
    ...ALL_MONTHS.map(() => ({ wch: 11 })), // D-O: months
    { wch: 13 },  // P: total
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Gastos España');

  XLSX.writeFile(wb, 'Presupuesto_Gastos_España_2026_Global.xlsx');
}
