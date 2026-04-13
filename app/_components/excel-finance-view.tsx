'use client';

import { ScenarioConfig, MonthlyOps, MonthlyFinancials, MONTHS } from '@/lib/types';
import { formatEuro, getActiveCities } from '@/lib/calculations';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface ExcelFinanceViewProps {
  config: ScenarioConfig;
  financials: MonthlyFinancials[];
  opsAnd: MonthlyOps[];
  opsResto: MonthlyOps[];
}

const ML = ['Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

type ExcelRow = {
  label: string;
  level: number;
  values: number[];
  total: number;
  note?: string;
  isHeader?: boolean;
  isBold?: boolean;
  bgColor?: string;
};

export default function ExcelFinanceView({ config, financials, opsAnd, opsResto }: ExcelFinanceViewProps) {
  const c = config ?? ({} as ScenarioConfig);
  const f = financials ?? [];

  const sum = (arr: number[]) => arr.reduce((a, b) => a + (b ?? 0), 0);
  const monthly = (field: keyof MonthlyFinancials) => f.map(m => (m as any)?.[field] ?? 0);

  const salaryCommercials = monthly('salaryCommercials');
  const salaryTechnicians = monthly('salaryTechnicians');
  const socialCharges = monthly('socialCharges');
  const commissionCommercials = monthly('commissionCommercials');
  const commissionTechnicians = monthly('commissionTechnicians');

  const flights = monthly('flights');
  const carRentals = monthly('carRentals');
  const taxiHotelOther = monthly('taxiHotelOther');
  const fuelOperative = monthly('fuelOperative');

  const amortCars = monthly('acquisitionCars');
  const amortVans = monthly('acquisitionVans');
  const mCars = monthly('maintenanceCars');
  const mVans = monthly('maintenanceVans');
  const fuelVeh = monthly('fuelVehicles');
  const tollVeh = monthly('tollVehicles');
  const parkVeh = monthly('parkingVehicles');

  const facilityCosts = monthly('facilityCosts');
  const facilityUtilities = monthly('facilityUtilities');
  const trainingCosts = monthly('trainingCosts');
  const installCosts = monthly('installationCosts');
  const outsourcedMaint = monthly('outsourcedMaintenanceCosts');
  const toolsCosts = monthly('toolsCosts');
  const clothingCosts = monthly('clothingCosts');
  const housingCosts = monthly('housingCosts');
  const personnelTravel = monthly('personnelTravelCosts');
  const franTravel = monthly('franTravelCosts');
  const motorhomeCosts = monthly('motorhomeCosts');

  const techBonusCosts = monthly('techBonusCosts');
  const outsourcedKmCosts = monthly('outsourcedKmCosts');
  const consumablesCosts = monthly('consumablesCosts');
  const logisticsCosts = monthly('logisticsCosts');
  const toolBagCosts = monthly('toolBagCosts');
  const vehicleEquipmentCosts = monthly('vehicleEquipmentCosts');
  const depositEquipmentCosts = monthly('depositEquipmentCosts');
  const totalCosts = monthly('totalCosts');

  const headcountTotal = ML.map((_, i) =>
    (salaryCommercials[i] ?? 0) + (salaryTechnicians[i] ?? 0) + (socialCharges[i] ?? 0) +
    (commissionCommercials[i] ?? 0) + (commissionTechnicians[i] ?? 0)
  );

  const travelTotal = ML.map((_, i) =>
    (flights[i] ?? 0) + (carRentals[i] ?? 0) + (taxiHotelOther[i] ?? 0) + (fuelOperative[i] ?? 0)
  );

  const vehiclesTotal = ML.map((_, i) =>
    (amortCars[i] ?? 0) + (amortVans[i] ?? 0) + (mCars[i] ?? 0) + (mVans[i] ?? 0) +
    (fuelVeh[i] ?? 0) + (tollVeh[i] ?? 0) + (parkVeh[i] ?? 0)
  );

  const opsTotal = ML.map((_, i) =>
    (trainingCosts[i] ?? 0) + (installCosts[i] ?? 0) + (outsourcedMaint[i] ?? 0)
  );

  const extrasTotal = ML.map((_, i) =>
    (toolsCosts[i] ?? 0) + (clothingCosts[i] ?? 0)
  );

  const travelPersonnelTotal = ML.map((_, i) =>
    (personnelTravel[i] ?? 0) + (franTravel[i] ?? 0) + (motorhomeCosts[i] ?? 0)
  );

  const facilitiesTotal = ML.map((_, i) =>
    (facilityCosts[i] ?? 0) + (facilityUtilities[i] ?? 0) + (housingCosts[i] ?? 0)
  );

  const rows: ExcelRow[] = [
    { label: 'GASTO TOTAL', level: 0, values: totalCosts, total: sum(totalCosts), isBold: true, bgColor: 'bg-violet-100', note: 'Suma de todas las categorías de gasto' },
    { label: '1. PERSONAL', level: 0, values: headcountTotal, total: sum(headcountTotal), isHeader: true, bgColor: 'bg-violet-50' },
    { label: '1.1 Honorarios / Sueldos', level: 1, values: salaryCommercials.map((v, i) => v + (salaryTechnicians[i] ?? 0)), total: sum(salaryCommercials) + sum(salaryTechnicians), note: `${c.baseSalaryCommercial ?? 0}€/comercial + ${c.baseSalaryTechnician ?? 0}€/técnico propio × personas activas/mes` },
    { label: '1.3 Cargas sociales (33%)', level: 1, values: socialCharges, total: sum(socialCharges), note: '33% sobre sueldos brutos (estimación España)' },
    { label: '1.4 Comisiones comerciales', level: 1, values: commissionCommercials, total: sum(commissionCommercials), note: `${c.commissionCommercialPct ?? 0}% sobre valor contrato/venta de máquinas nuevas` },
    { label: '1.4b Comisiones técnicas', level: 1, values: commissionTechnicians, total: sum(commissionTechnicians), note: 'Comision individual por tecnico (activable por persona)' },
    { label: '1.4c Bonos técnicos', level: 1, values: techBonusCosts, total: sum(techBonusCosts), note: 'Bonos por escalas de instalaciones' },
    { label: '2. VIAJES Y GASTOS', level: 0, values: travelTotal, total: sum(travelTotal), isHeader: true, bgColor: 'bg-violet-50' },
    { label: '2.1 Vuelos apertura ciudades', level: 1, values: flights, total: sum(flights), note: `${c.flightPerCity ?? 0}€/ciudad nueva` },
    { label: '2.2 Alquiler auto aperturas', level: 1, values: carRentals, total: sum(carRentals), note: `${c.carRentalPerCity ?? 0}€/ciudad nueva` },
    { label: '2.3 Gasolina operativa', level: 1, values: fuelOperative, total: sum(fuelOperative), note: 'Combustible vehículos propios (comerciales + furgonetas)' },
    { label: '2.4 Taxi/Hotel/Otros', level: 1, values: taxiHotelOther, total: sum(taxiHotelOther), note: `${c.taxiPerCity ?? 0} taxi + ${c.hotelPerCity ?? 0} hotel + ${c.otherTravelPerCity ?? 0} otros por apertura` },
    { label: '5. GASTOS DE OPERACIÓN', level: 0, values: opsTotal, total: sum(opsTotal), isHeader: true, bgColor: 'bg-violet-50' },
    { label: '5.1 Formación tercerizados', level: 1, values: trainingCosts, total: sum(trainingCosts), note: `${c.trainingCostPerCity ?? 0}€ por ciudad nueva (4h × tarifa)` },
    { label: '5.1b Instalación tercerizada', level: 1, values: installCosts, total: sum(installCosts), note: `${c.installationCostPerMachine ?? 0}€/máquina en ciudades tercerizadas` },
    { label: '5.1c Mantenimiento tercerizado', level: 1, values: outsourcedMaint, total: sum(outsourcedMaint), note: `Maq acumuladas / ${c.machinesPerOutsourcedHour ?? 10} x ${c.outsourcedHourlyRate ?? 60} EUR/h` },
    { label: '5.1d Km tercerizados', level: 1, values: outsourcedKmCosts, total: sum(outsourcedKmCosts), note: `Coste/km x km por instalacion/servicio en ciudades tercerizadas` },
    { label: '5.1e Consumibles tecnicos', level: 1, values: consumablesCosts, total: sum(consumablesCosts), note: 'Blem, franela, papel, bombas, corchos, cinta, etc.' },
    { label: '5.1f Logistica por ciudad', level: 1, values: logisticsCosts, total: sum(logisticsCosts), note: 'Coste logistico por maquina + repuestos mensuales (Madrid)' },
    { label: '5.1g Mochila herramientas', level: 1, values: toolBagCosts, total: sum(toolBagCosts), note: 'Kit one-time por tecnico nuevo propio' },
    { label: '5.1h Equipamiento vehiculos', level: 1, values: vehicleEquipmentCosts, total: sum(vehicleEquipmentCosts), note: 'Carrito de carga etc. por vehiculo nuevo' },
    { label: '5.1i Equipamiento depositos', level: 1, values: depositEquipmentCosts, total: sum(depositEquipmentCosts), note: 'Racks, mesa, silla, extensiones por deposito nuevo' },
    { label: '5.2 Vehículos', level: 1, values: vehiclesTotal, total: sum(vehiclesTotal), isBold: true, note: 'Subtotal vehículos (adquisición + mantenimiento + combustible + peajes + parking)' },
    { label: '   -> Adquisición autos', level: 2, values: amortCars, total: sum(amortCars), note: `Autos nuevos × ${formatEuro(c.carPurchasePrice ?? 0)}` },
    { label: '   -> Adquisición furgonetas', level: 2, values: amortVans, total: sum(amortVans), note: `Furgonetas nuevas × ${formatEuro(c.vanPurchasePrice ?? 0)}` },
    { label: '   -> Mtto. autos', level: 2, values: mCars, total: sum(mCars), note: 'Mecanico+patente+impuestos+seguro+otros /12 x autos' },
    { label: '   -> Mtto. furgonetas', level: 2, values: mVans, total: sum(mVans), note: 'Mecanico+patente+impuestos+seguro+otros /12 x furgos' },
    { label: '   → Combustible', level: 2, values: fuelVeh, total: sum(fuelVeh), note: `${c.fuelMonthlyCar ?? 0}€/auto + ${c.fuelMonthlyVan ?? 0}€/furgoneta por mes` },
    { label: '   → Peajes', level: 2, values: tollVeh, total: sum(tollVeh), note: `${c.tollMonthlyCar ?? 0}€/auto + ${c.tollMonthlyVan ?? 0}€/furgoneta por mes` },
    { label: '   → Parking', level: 2, values: parkVeh, total: sum(parkVeh), note: `${c.parkingMonthlyCar ?? 0}€/auto + ${c.parkingMonthlyVan ?? 0}€/furgoneta por mes` },
    { label: '14. INSTALACIONES', level: 0, values: facilitiesTotal, total: sum(facilitiesTotal), isHeader: true, bgColor: 'bg-violet-50' },
    { label: '14.2 Rentas almacenes/depósitos', level: 1, values: facilityCosts, total: sum(facilityCosts), note: 'Almacenes (principal) + depósitos (no principal) por ciudad activa' },
    { label: '14.3 Suministros (internet+luz)', level: 1, values: facilityUtilities, total: sum(facilityUtilities), note: 'Internet + electricidad por ciudad activa' },
    { label: '14.4 Vivienda (pisos)', level: 1, values: housingCosts, total: sum(housingCosts), note: 'Coste pisos habilitados en ciudades' },
    { label: '15. EXTRAS EMPLEADOS', level: 0, values: extrasTotal, total: sum(extrasTotal), isHeader: true, bgColor: 'bg-violet-50' },
    { label: '15.1 Herramientas técnicos', level: 1, values: toolsCosts, total: sum(toolsCosts), note: `${c.toolsCostPerTech ?? 0}€ kit por técnico nuevo` },
    { label: '15.2 Ropa de trabajo', level: 1, values: clothingCosts, total: sum(clothingCosts), note: `${c.clothingCostPerPerson ?? 0}€ por persona nueva` },
    { label: '16. VIAJES PERSONAL', level: 0, values: travelPersonnelTotal, total: sum(travelPersonnelTotal), isHeader: true, bgColor: 'bg-violet-50' },
    { label: '16.0 Dietas/viajes personal', level: 1, values: personnelTravel, total: sum(personnelTravel), note: 'Suma viajes individuales (hotel+comida+transporte) por persona' },
    { label: '16.1 Viajes Fran', level: 1, values: franTravel, total: sum(franTravel), note: `${c.franTravelDaysPerMonth ?? 0} días × (hotel+comida+transp)` },
    { label: '16.2 Autocaravana', level: 1, values: motorhomeCosts, total: sum(motorhomeCosts), note: c.motorhomeEnabled ? 'Amort + combustible + seguro + mtto' : 'Desactivada' },
  ];

  return (
    <Card>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="sticky left-0 bg-violet-700 text-white z-10 min-w-[260px]">Concepto</TableHead>
                {ML.map(m => (
                  <TableHead key={m} className="text-center text-xs font-semibold min-w-[90px] bg-violet-700 text-white">{m}</TableHead>
                ))}
                <TableHead className="text-center text-xs font-bold min-w-[100px] bg-violet-900 text-white">TOTAL</TableHead>
                <TableHead className="min-w-[200px] bg-violet-700 text-white text-xs">Notas</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, ri) => (
                <TableRow
                  key={ri}
                  className={`${row.bgColor ?? ''} ${row.isBold ? 'font-semibold' : ''} ${row.isHeader ? 'font-bold' : ''}`}
                >
                  <TableCell
                    className={`sticky left-0 z-10 text-xs ${row.bgColor ?? 'bg-card'} ${row.isHeader ? 'font-bold' : ''}`}
                    style={{ paddingLeft: `${row.level * 12 + 12}px` }}
                  >
                    {row.label}
                  </TableCell>
                  {row.values.map((v, i) => (
                    <TableCell key={i} className="text-center text-xs font-mono cursor-help"
                      title={row.note ? `${row.label}: ${row.note}` : undefined}>
                      {formatEuro(v)}
                    </TableCell>
                  ))}
                  <TableCell className={`text-center text-xs font-mono font-bold cursor-help ${row.bgColor === 'bg-violet-100' ? 'bg-violet-200' : 'bg-muted/50'}`}
                    title={row.note ? `TOTAL – ${row.note}` : undefined}>
                    {formatEuro(row.total)}
                  </TableCell>
                  <TableCell className={`text-[10px] text-muted-foreground ${row.bgColor ?? 'bg-card'}`}>
                    {row.note ?? ''}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
