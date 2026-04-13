import * as XLSX from 'xlsx';
import { ScenarioConfig, MonthlyFinancials, MonthlyOps, MONTHS } from './types';

const ML = ['Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const safe = (v: number | undefined | null): number => {
  const n = v ?? 0;
  return isFinite(n) ? n : 0;
};

interface ExportRow {
  concept: string;
  values: number[];
  total: number;
  note: string;
}

export function generateExcelExport(
  config: ScenarioConfig,
  financials: MonthlyFinancials[],
  opsAnd: MonthlyOps[],
  opsResto: MonthlyOps[]
): void {
  const c = config ?? ({} as ScenarioConfig);
  const f = financials ?? [];
  const sum = (arr: number[]) => arr.reduce((a, b) => a + safe(b), 0);
  const m = (field: keyof MonthlyFinancials) => f.map(x => safe((x as any)?.[field]));

  // Gather all data rows
  const salCom = m('salaryCommercials');
  const salTech = m('salaryTechnicians');
  const socCh = m('socialCharges');
  const comCom = m('commissionCommercials');
  const comTech = m('commissionTechnicians');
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
  const train = m('trainingCosts');
  const install = m('installationCosts');
  const outsrc = m('outsourcedMaintenanceCosts');
  const tools = m('toolsCosts');
  const clothing = m('clothingCosts');
  const housing = m('housingCosts');
  const persTravel = m('personnelTravelCosts');
  const franTravel = m('franTravelCosts');
  const motorhome = m('motorhomeCosts');
  const totalC = m('totalCosts');

  // Revenue
  const revSales = m('revenueSales');
  const revRental = m('revenueRental');
  const revTotal = m('revenueMonthly');
  const contVal = m('contractValue');
  const margin = m('margin');

  // New fields that were missing from export
  const techBonus = m('techBonusCosts');
  const outsKm = m('outsourcedKmCosts');
  const consumables = m('consumablesCosts');
  const logistics = m('logisticsCosts');
  const toolBag = m('toolBagCosts');
  const vehEquip = m('vehicleEquipmentCosts');
  const depEquip = m('depositEquipmentCosts');

  const headcount = ML.map((_, i) => salCom[i] + salTech[i] + socCh[i] + comCom[i] + comTech[i] + techBonus[i]);
  const travelT = ML.map((_, i) => flights[i] + carRent[i] + taxiOther[i] + fuelOp[i]);
  const vehT = ML.map((_, i) => amortC[i] + amortV[i] + mCars[i] + mVans[i] + fuelV[i] + tollV[i] + parkV[i]);
  const opsT = ML.map((_, i) => train[i] + install[i] + outsrc[i] + outsKm[i] + consumables[i] + logistics[i] + toolBag[i] + vehEquip[i] + depEquip[i]);

  const rows: ExportRow[] = [
    { concept: 'GASTO TOTAL', values: totalC, total: sum(totalC), note: 'Suma de todas las categorías de gasto' },
    { concept: '', values: new Array(9).fill(0), total: 0, note: '' },
    { concept: '1. PERSONAL', values: headcount, total: sum(headcount), note: '' },
    { concept: '  1.1 Sueldos comerciales', values: salCom, total: sum(salCom), note: `${c.baseSalaryCommercial}€/comercial × personas activas` },
    { concept: '  1.2 Sueldos técnicos', values: salTech, total: sum(salTech), note: `${c.baseSalaryTechnician}€/técnico (o salario individual) × personas activas` },
    { concept: '  1.3 Cargas sociales (33%)', values: socCh, total: sum(socCh), note: `${c.socialChargesPctDefault}% sobre sueldos brutos` },
    { concept: '  1.4 Comisiones comerciales', values: comCom, total: sum(comCom), note: `${c.commissionCommercialPct}% sobre valor contrato/venta` },
    { concept: '  1.4b Comisiones técnicas', values: comTech, total: sum(comTech), note: 'Comisión individual por técnico (activable por persona)' },
    { concept: '  1.4c Bonos técnicos', values: techBonus, total: sum(techBonus), note: 'Bonos por escalas de instalaciones' },
    { concept: '', values: new Array(9).fill(0), total: 0, note: '' },
    { concept: '2. VIAJES APERTURA CIUDADES', values: travelT, total: sum(travelT), note: '' },
    { concept: '  2.1 Vuelos', values: flights, total: sum(flights), note: `${c.flightPerCity}€ por ciudad propia / ${c.flightPerCityOutsourced}€ por tercerizada` },
    { concept: '  2.2 Alquiler auto (apertura)', values: carRent, total: sum(carRent), note: `${c.carRentalPerDayCity}€/día × ${c.cities?.[0]?.openingDays ?? 5} días por ciudad propia` },
    { concept: '  2.3 Gasolina operativa', values: fuelOp, total: sum(fuelOp), note: 'Combustible vehículos en apertura' },
    { concept: '  2.4 Hotel/Otros (apertura)', values: taxiOther, total: sum(taxiOther), note: `${c.hotelPerDayCity}€+${c.otherPerDayCity}€/día × días apertura` },
    { concept: '', values: new Array(9).fill(0), total: 0, note: '' },
    { concept: '5. GASTOS DE OPERACIÓN', values: opsT, total: sum(opsT), note: '' },
    { concept: '  5.1 Formación tercerizados', values: train, total: sum(train), note: `${c.trainingCostPerCity}€ por ciudad` },
    { concept: '  5.1b Instalación tercerizada', values: install, total: sum(install), note: `${c.installationCostPerMachine}€/máquina` },
    { concept: '  5.1c Mantenimiento tercerizado', values: outsrc, total: sum(outsrc), note: `${c.outsourcedMaintenancePct}% máq. necesitan atención × ${c.hoursPerServiceVisit}h × ${c.outsourcedHourlyRate}€/h` },
    { concept: '  5.1d Km tercerizados', values: outsKm, total: sum(outsKm), note: `${c.outsourcedCostPerKm}€/km × ${c.kmPerInstallation}km/inst + ${c.kmPerService}km/serv` },
    { concept: '  5.1e Consumibles técnicos', values: consumables, total: sum(consumables), note: 'Blem, franela, papel, bombas, corchos, cinta, etc.' },
    { concept: '  5.1f Logística por ciudad', values: logistics, total: sum(logistics), note: 'Coste logístico por máquina + repuestos mensuales (Madrid)' },
    { concept: '  5.1g Mochila herramientas', values: toolBag, total: sum(toolBag), note: 'Kit one-time por técnico nuevo propio' },
    { concept: '  5.1h Equipamiento vehículos', values: vehEquip, total: sum(vehEquip), note: 'Carrito de carga etc. por vehículo nuevo' },
    { concept: '  5.1i Equipamiento depósitos', values: depEquip, total: sum(depEquip), note: 'Racks, mesa, silla, extensiones por depósito nuevo' },
    { concept: '  5.2 Vehículos (subtotal)', values: vehT, total: sum(vehT), note: '' },
    { concept: '    → Adquisición autos', values: amortC, total: sum(amortC), note: `Autos nuevos × ${c.carPurchasePrice}€` },
    { concept: '    → Adquisición furgonetas', values: amortV, total: sum(amortV), note: `Furgonetas nuevas × ${c.vanPurchasePrice}€` },
    { concept: '    → Mtto. autos', values: mCars, total: sum(mCars), note: `(Mecánico ${c.maintenanceMechanicCar}+Patente ${c.maintenancePatenteCar}+Impuestos ${c.maintenanceImpuestosCar}+Seguro ${c.maintenanceSeguroCar}+Otros ${c.maintenanceOtrosCar})/12 × autos` },
    { concept: '    → Mtto. furgonetas', values: mVans, total: sum(mVans), note: `(Mecánico ${c.maintenanceMechanicVan}+Patente ${c.maintenancePatenteVan}+Impuestos ${c.maintenanceImpuestosVan}+Seguro ${c.maintenanceSeguroVan}+Otros ${c.maintenanceOtrosVan})/12 × furgos` },
    { concept: '    → Combustible', values: fuelV, total: sum(fuelV), note: `${c.fuelMonthlyCar}€/auto + ${c.fuelMonthlyVan}€/furgoneta por mes` },
    { concept: '    → Peajes', values: tollV, total: sum(tollV), note: `${c.tollMonthlyCar}€/auto + ${c.tollMonthlyVan}€/furgoneta por mes` },
    { concept: '    → Parking', values: parkV, total: sum(parkV), note: `${c.parkingMonthlyCar}€/auto + ${c.parkingMonthlyVan}€/furgoneta por mes` },
    { concept: '', values: new Array(9).fill(0), total: 0, note: '' },
    { concept: '14. INSTALACIONES', values: ML.map((_, i) => facil[i] + facilUtil[i] + housing[i]), total: sum(facil) + sum(facilUtil) + sum(housing), note: '' },
    { concept: '  14.2 Rentas almacenes/depósitos', values: facil, total: sum(facil), note: 'Almacenes + depósitos ciudades activas' },
    { concept: '  14.3 Suministros (internet+luz)', values: facilUtil, total: sum(facilUtil), note: 'Internet + electricidad por ciudad activa' },
    { concept: '  14.4 Vivienda (pisos)', values: housing, total: sum(housing), note: 'Pisos habilitados en ciudades' },
    { concept: '', values: new Array(9).fill(0), total: 0, note: '' },
    { concept: '15. EXTRAS EMPLEADOS', values: ML.map((_, i) => tools[i] + clothing[i]), total: sum(tools) + sum(clothing), note: '' },
    { concept: '  15.1 Herramientas técnicos', values: tools, total: sum(tools), note: `${c.toolsCostPerTech}€ × técnicos nuevos` },
    { concept: '  15.2 Ropa de trabajo', values: clothing, total: sum(clothing), note: `${c.clothingCostPerPerson}€ × personas nuevas` },
    { concept: '', values: new Array(9).fill(0), total: 0, note: '' },
    { concept: '16. VIAJES PERSONAL', values: ML.map((_, i) => persTravel[i] + franTravel[i] + motorhome[i]), total: sum(persTravel) + sum(franTravel) + sum(motorhome), note: '' },
    { concept: '  16.0 Dietas/viajes personal', values: persTravel, total: sum(persTravel), note: 'Hotel+comida+transporte por persona (días de viaje individuales)' },
    { concept: '  16.1 Viajes Fran', values: franTravel, total: sum(franTravel), note: `${c.franTravelDaysPerMonth} días × (hotel ${c.franHotelPerNight}€+comida ${c.franFoodPerDay}€+transporte ${c.franTransportPerDay}€)${c.motorhomeEnabled ? ` -${c.motorhomeTravelReductionPct}%` : ''}` },
    { concept: '  16.2 Autocaravana', values: motorhome, total: sum(motorhome), note: c.motorhomeEnabled ? `Amort ${c.motorhomePurchasePrice}€÷${c.motorhomeAmortizationMonths}m + combustible + seguro + mtto` : 'Desactivada' },
    { concept: '', values: new Array(9).fill(0), total: 0, note: '' },
    { concept: '--- INGRESOS ---', values: new Array(9).fill(0), total: 0, note: '' },
    { concept: 'Ingresos ventas (one-time)', values: revSales, total: sum(revSales), note: `${c.salePct}% vendidas × ${c.salePrice}€ × (1-${c.discountPct}%)` },
    { concept: 'Ingresos rentas mensuales', values: revRental, total: sum(revRental), note: `Máq acumuladas en renta × ${c.baseRentalPrice}€ × (1-${c.discountPct}%)` },
    { concept: 'INGRESO TOTAL', values: revTotal, total: sum(revTotal), note: 'Ventas + Rentas' },
    { concept: 'Valor contractual (rentas)', values: contVal, total: sum(contVal), note: `Máq rentadas × ${c.contractMonths}m × precio neto` },
    { concept: 'MARGEN', values: margin, total: sum(margin), note: 'Ingresos - Gastos' },
  ];

  // Build worksheet
  const header: (string | number)[] = ['Concepto', ...ML, 'TOTAL', 'Notas / Origen del cálculo'];
  const data: (string | number)[][] = [header];

  rows.forEach(row => {
    if (row.concept === '') {
      data.push([]);
    } else {
      data.push([
        row.concept,
        ...row.values.map(v => Math.round(v)),
        Math.round(row.total),
        row.note,
      ]);
    }
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(data);

  // Column widths
  ws['!cols'] = [
    { wch: 35 }, // Concept
    ...ML.map(() => ({ wch: 13 })),
    { wch: 14 }, // Total
    { wch: 60 }, // Notes
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Gastos España');

  // === Sheet 2: Operational Data ===
  const opsHeader = ['Indicador', ...ML, 'Notas'];
  const opsRows: (string | number)[][] = [opsHeader];

  // Helper to build ops row
  const oA = opsAnd ?? [];
  const oR = opsResto ?? [];
  const opsField = (label: string, field: keyof MonthlyOps, note: string) => {
    const vals = ML.map((_, i) => safe((oA[i] as any)?.[field]) + safe((oR[i] as any)?.[field]));
    opsRows.push([label, ...vals, note]);
  };
  const opsFieldRegion = (label: string, field: keyof MonthlyOps, region: 'and' | 'resto', note: string) => {
    const src = region === 'and' ? oA : oR;
    const vals = ML.map((_, i) => safe((src[i] as any)?.[field]));
    opsRows.push([label, ...vals, note]);
  };

  opsRows.push(['--- ANDALUCÍA ---', '', '', '', '', '', '', '', '', '']);
  opsFieldRegion('Máquinas/mes (Andalucía)', 'machineTarget', 'and', 'Target mensual Andalucía');
  opsFieldRegion('Ciudades activas', 'citiesActive', 'and', 'Ciudades abiertas');
  opsFieldRegion('Comerciales necesarios', 'commercialsNeeded', 'and', '');
  opsFieldRegion('Comerciales asignados', 'commercialsAssigned', 'and', 'De la configuración');
  opsFieldRegion('Técnicos propios', 'techOwn', 'and', '');
  opsFieldRegion('Técnicos tercerizados', 'techOutsourced', 'and', '');
  opsFieldRegion('Autos comerciales', 'vehiclesCommercial', 'and', '');
  opsFieldRegion('Furgonetas técnicas', 'vansRequired', 'and', '');

  opsRows.push(['', '', '', '', '', '', '', '', '', '']);
  opsRows.push(['--- RESTO ESPAÑA ---', '', '', '', '', '', '', '', '', '']);
  opsFieldRegion('Máquinas/mes (Resto)', 'machineTarget', 'resto', 'Target mensual Resto');
  opsFieldRegion('Ciudades activas', 'citiesActive', 'resto', '');
  opsFieldRegion('Comerciales necesarios', 'commercialsNeeded', 'resto', '');
  opsFieldRegion('Comerciales asignados', 'commercialsAssigned', 'resto', '');
  opsFieldRegion('Técnicos propios', 'techOwn', 'resto', '');
  opsFieldRegion('Técnicos tercerizados', 'techOutsourced', 'resto', '');
  opsFieldRegion('Autos comerciales', 'vehiclesCommercial', 'resto', '');
  opsFieldRegion('Furgonetas técnicas', 'vansRequired', 'resto', '');

  opsRows.push(['', '', '', '', '', '', '', '', '', '']);
  opsRows.push(['--- TOTALES ---', '', '', '', '', '', '', '', '', '']);
  opsField('Total máquinas/mes', 'machineTarget', 'Andalucía + Resto');
  opsField('Total comerciales', 'commercialsAssigned', '');
  opsField('Total técnicos propios', 'techOwn', '');
  opsField('Total vehículos', 'vehiclesCommercial', 'Autos + furgonetas');

  const wsOps = XLSX.utils.aoa_to_sheet(opsRows);
  wsOps['!cols'] = [
    { wch: 30 },
    ...ML.map(() => ({ wch: 10 })),
    { wch: 40 },
  ];
  XLSX.utils.book_append_sheet(wb, wsOps, 'Operaciones');

  // === Sheet 3: Config Parameters ===
  const paramRows: (string | number | string)[][] = [
    ['Parámetro', 'Valor', 'Unidad'],
    ['Target anual', c.annualTarget, 'máquinas'],
    ['% Andalucía', c.andalusiaPercent, '%'],
    ['Salario base comercial', c.baseSalaryCommercial, '€/mes'],
    ['Salario base técnico', c.baseSalaryTechnician, '€/mes'],
    ['Cargas sociales', c.socialChargesPctDefault, '%'],
    ['Comisión comercial', c.commissionCommercialPct, '%'],
    ['Precio alquiler base', c.baseRentalPrice, '€/mes'],
    ['Precio venta', c.salePrice, '€'],
    ['Descuento', c.discountPct, '%'],
    ['Meses contrato', c.contractMonths, 'meses'],
    ['% venta', c.salePct, '%'],
    ['IVA', c.ivaPct, '%'],
    ['', '', ''],
    ['--- VEHÍCULOS ---', '', ''],
    ['Precio auto', c.carPurchasePrice, '€'],
    ['Amort. auto', c.carAmortizationMonths, 'meses'],
    ['Combustible auto', c.fuelMonthlyCar, '€/mes'],
    ['Precio furgoneta', c.vanPurchasePrice, '€'],
    ['Amort. furgoneta', c.vanAmortizationMonths, 'meses'],
    ['Combustible furgoneta', c.fuelMonthlyVan, '€/mes'],
    ['', '', ''],
    ['--- TERCERIZADO ---', '', ''],
    ['% máq. que necesitan atención', c.outsourcedMaintenancePct, '%'],
    ['Horas/visita servicio', c.hoursPerServiceVisit, 'h'],
    ['Costo hora técnico', c.outsourcedHourlyRate, '€/h'],
    ['Instalación/máquina', c.installationCostPerMachine, '€'],
    ['Costo/km', c.outsourcedCostPerKm, '€'],
    ['Km/instalación', c.kmPerInstallation, 'km'],
    ['Km/servicio', c.kmPerService, 'km'],
  ];

  const wsParams = XLSX.utils.aoa_to_sheet(paramRows);
  wsParams['!cols'] = [{ wch: 35 }, { wch: 15 }, { wch: 12 }];
  XLSX.utils.book_append_sheet(wb, wsParams, 'Parámetros');

  XLSX.writeFile(wb, 'Presupuesto_ChillIt_España_2026.xlsx');
}
