import { ScenarioConfig, MonthlyFinancials, MonthlyOps, MONTHS, CountryId } from './types';
import { COUNTRY_LABELS } from './defaults';
import { formatEuro, getActiveCities } from './calculations';

const ML = ['Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

function fmtEur(v: number): string {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(v);
}

function fmtPct(v: number): string {
  return v.toFixed(1) + '%';
}

function fmtNum(v: number): string {
  return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 }).format(v);
}

export interface PdfData {
  country: CountryId;
  config: ScenarioConfig;
  financials: MonthlyFinancials[];
  opsAnd: MonthlyOps[];
  opsResto: MonthlyOps[];
  machines: { andalusia: number[]; resto: number[] };
}

export function buildExecutivePdfHtml(data: PdfData): string {
  const { country, config, financials, opsAnd, opsResto, machines } = data;
  const cl = COUNTRY_LABELS[country];
  const totalRev = financials.reduce((s, f) => s + (f?.revenueMonthly ?? 0), 0);
  const totalCost = financials.reduce((s, f) => s + (f?.totalCosts ?? 0), 0);
  const totalMargin = totalRev - totalCost;
  const marginPct = totalRev > 0 ? (totalMargin / totalRev) * 100 : 0;
  const totalMachines = (machines.andalusia ?? []).reduce((a, b) => a + b, 0) + (machines.resto ?? []).reduce((a, b) => a + b, 0);
  const activeCities = (config.cities ?? []).filter(c => (c.openMonth ?? -1) >= 0).length;
  const propias = (config.cities ?? []).filter(c => (c.openMonth ?? -1) >= 0 && !c.isTercerizada).length;
  const tercerizadas = activeCities - propias;
  const totalTechs = (config.technicians ?? []).filter(t => t.active !== false && (t.startMonth ?? -1) >= 0).length;
  const totalComm = (config.commercials ?? []).filter(c => c.active !== false && (c.startMonth ?? -1) >= 0).length;

  // Break-even
  let cumRev = 0, cumCost = 0, minCF = 0, breakEvenMonth = -1;
  for (let i = 0; i < 9; i++) {
    cumRev += financials[i]?.revenueMonthly ?? 0;
    cumCost += financials[i]?.totalCosts ?? 0;
    const cf = cumRev - cumCost;
    if (cf < minCF) minCF = cf;
    if (breakEvenMonth === -1 && cf >= 0) breakEvenMonth = i;
  }

  // Peak headcount
  const peakComm = Math.max(0, ...opsAnd.map((o, i) => (o?.commercialsNeeded ?? 0) + (opsResto[i]?.commercialsNeeded ?? 0)));
  const peakTech = Math.max(0, ...opsAnd.map(o => o?.techOwn ?? 0));

  // Cost breakdown categories
  const catPersonnel = financials.reduce((s, f) => s + (f?.salaryCommercials ?? 0) + (f?.salaryTechnicians ?? 0) + (f?.commissionCommercials ?? 0) + (f?.commissionTechnicians ?? 0) + (f?.techBonusCosts ?? 0) + (f?.socialCharges ?? 0), 0);
  const catTravel = financials.reduce((s, f) => s + (f?.flights ?? 0) + (f?.carRentals ?? 0) + (f?.taxiHotelOther ?? 0) + (f?.personnelTravelCosts ?? 0) + (f?.franTravelCosts ?? 0), 0);
  const catVehicles = financials.reduce((s, f) => s + (f?.acquisitionCars ?? 0) + (f?.acquisitionVans ?? 0) + (f?.maintenanceVehicles ?? 0) + (f?.fuelVehicles ?? 0) + (f?.fuelOperative ?? 0) + (f?.tollVehicles ?? 0) + (f?.parkingVehicles ?? 0), 0);
  const catFacilities = financials.reduce((s, f) => s + (f?.facilityCosts ?? 0) + (f?.facilityUtilities ?? 0) + (f?.housingCosts ?? 0), 0);
  const catOperations = financials.reduce((s, f) => s + (f?.installationCosts ?? 0) + (f?.outsourcedMaintenanceCosts ?? 0) + (f?.outsourcedKmCosts ?? 0) + (f?.consumablesCosts ?? 0) + (f?.logisticsCosts ?? 0) + (f?.toolBagCosts ?? 0) + (f?.vehicleEquipmentCosts ?? 0) + (f?.depositEquipmentCosts ?? 0) + (f?.toolsCosts ?? 0) + (f?.clothingCosts ?? 0) + (f?.motorhomeCosts ?? 0) + (f?.trainingCosts ?? 0), 0);

  // Monthly table rows
  const monthlyRows = ML.map((m, i) => {
    const rev = financials[i]?.revenueMonthly ?? 0;
    const cost = financials[i]?.totalCosts ?? 0;
    const marg = financials[i]?.margin ?? 0;
    const mp = rev > 0 ? (marg / rev) * 100 : 0;
    const machAnd = machines.andalusia?.[i] ?? 0;
    const machRes = machines.resto?.[i] ?? 0;
    return `<tr>
      <td style="font-weight:600;padding:6px 10px;border-bottom:1px solid #e5e7eb;">${m}</td>
      <td style="text-align:right;padding:6px 10px;border-bottom:1px solid #e5e7eb;">${fmtNum(machAnd + machRes)}</td>
      <td style="text-align:right;padding:6px 10px;border-bottom:1px solid #e5e7eb;color:#059669;">${fmtEur(rev)}</td>
      <td style="text-align:right;padding:6px 10px;border-bottom:1px solid #e5e7eb;color:#dc2626;">${fmtEur(cost)}</td>
      <td style="text-align:right;padding:6px 10px;border-bottom:1px solid #e5e7eb;font-weight:600;color:${marg >= 0 ? '#059669' : '#dc2626'};">${fmtEur(marg)}</td>
      <td style="text-align:right;padding:6px 10px;border-bottom:1px solid #e5e7eb;">${fmtPct(mp)}</td>
    </tr>`;
  }).join('');

  // Insights
  const insights: string[] = [];
  if (breakEvenMonth >= 0) {
    insights.push(`El break-even acumulado se alcanza en <strong>${ML[breakEvenMonth]}</strong> — a partir de ahí el proyecto genera caja positiva.`);
  } else {
    insights.push('⚠️ El break-even acumulado NO se alcanza en los 9 meses. Se necesita más volumen o menos costos.');
  }
  if (minCF < 0) {
    insights.push(`La necesidad máxima de capital es <strong>${fmtEur(Math.abs(minCF))}</strong>.`);
  }
  insights.push(`Se despliegan <strong>${fmtNum(totalMachines)}</strong> máquinas de las ${fmtNum(config.annualTarget ?? 0)} objetivo (${config.annualTarget > 0 ? ((totalMachines / config.annualTarget) * 100).toFixed(0) : 0}%).`);
  insights.push(`Equipo pico: <strong>${peakComm} comerciales</strong> + <strong>${peakTech} técnicos propios</strong>.`);
  insights.push(`Cobertura territorial: <strong>${activeCities} ciudades</strong> (${propias} propias, ${tercerizadas} tercerizadas).`);

  const insightsList = insights.map(i => `<li style="margin-bottom:8px;line-height:1.5;">${i}</li>`).join('');

  // Cost breakdown bar widths
  const maxCat = Math.max(catPersonnel, catTravel, catVehicles, catFacilities, catOperations, 1);
  const barW = (v: number) => Math.max(2, (v / maxCat) * 100);

  const costBar = (label: string, value: number, color: string) => `
    <div style="display:flex;align-items:center;margin-bottom:8px;">
      <div style="width:120px;font-size:11px;color:#6b7280;">${label}</div>
      <div style="flex:1;background:#f3f4f6;border-radius:4px;height:20px;position:relative;">
        <div style="width:${barW(value)}%;background:${color};height:100%;border-radius:4px;"></div>
      </div>
      <div style="width:100px;text-align:right;font-size:11px;font-weight:600;">${fmtEur(value)}</div>
    </div>`;

  const now = new Date();
  const dateStr = now.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #1f2937; background: white; padding: 40px; font-size: 12px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 3px solid #7c3aed; }
    .header h1 { font-size: 22px; color: #7c3aed; font-weight: 700; }
    .header .sub { font-size: 12px; color: #6b7280; margin-top: 4px; }
    .header .meta { text-align: right; font-size: 11px; color: #9ca3af; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
    .kpi-card { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 14px; }
    .kpi-card .label { font-size: 10px; color: #6b7280; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }
    .kpi-card .value { font-size: 18px; font-weight: 700; }
    .kpi-card .value.green { color: #059669; }
    .kpi-card .value.red { color: #dc2626; }
    .kpi-card .value.blue { color: #2563eb; }
    .kpi-card .value.violet { color: #7c3aed; }
    .section { margin-bottom: 24px; }
    .section h2 { font-size: 14px; font-weight: 700; color: #374151; margin-bottom: 10px; padding-bottom: 6px; border-bottom: 1px solid #e5e7eb; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    thead th { background: #f3f4f6; font-weight: 600; padding: 8px 10px; text-align: right; border-bottom: 2px solid #d1d5db; }
    thead th:first-child { text-align: left; }
    .totals td { font-weight: 700; border-top: 2px solid #374151; background: #f9fafb; padding: 8px 10px; }
    .footer { margin-top: 30px; padding-top: 15px; border-top: 1px solid #e5e7eb; text-align: center; font-size: 10px; color: #9ca3af; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>${cl.flag} Chill It ${cl.name} — Informe Ejecutivo</h1>
      <div class="sub">Presupuesto Abril – Diciembre 2026</div>
    </div>
    <div class="meta">
      <div>${dateStr}</div>
      <div>Escenario: Base</div>
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi-card"><div class="label">Ingresos Totales</div><div class="value green">${fmtEur(totalRev)}</div></div>
    <div class="kpi-card"><div class="label">Costos Totales</div><div class="value red">${fmtEur(totalCost)}</div></div>
    <div class="kpi-card"><div class="label">Margen</div><div class="value ${totalMargin >= 0 ? 'green' : 'red'}">${fmtEur(totalMargin)} (${fmtPct(marginPct)})</div></div>
    <div class="kpi-card"><div class="label">Máquinas Desplegadas</div><div class="value blue">${fmtNum(totalMachines)}</div></div>
    <div class="kpi-card"><div class="label">Ciudades Activas</div><div class="value violet">${activeCities} (${propias}P / ${tercerizadas}T)</div></div>
    <div class="kpi-card"><div class="label">Equipo Comercial</div><div class="value blue">${totalComm}</div></div>
    <div class="kpi-card"><div class="label">Equipo Técnico</div><div class="value blue">${totalTechs}</div></div>
    <div class="kpi-card"><div class="label">Break-Even</div><div class="value ${breakEvenMonth >= 0 ? 'green' : 'red'}">${breakEvenMonth >= 0 ? ML[breakEvenMonth] : 'N/A'}</div></div>
  </div>

  <div class="section">
    <h2>📊 Evolución Mensual</h2>
    <table>
      <thead><tr>
        <th style="text-align:left;">Mes</th>
        <th>Máquinas</th>
        <th>Ingresos</th>
        <th>Costos</th>
        <th>Margen</th>
        <th>Margen %</th>
      </tr></thead>
      <tbody>
        ${monthlyRows}
        <tr class="totals">
          <td>TOTAL</td>
          <td style="text-align:right;">${fmtNum(totalMachines)}</td>
          <td style="text-align:right;color:#059669;">${fmtEur(totalRev)}</td>
          <td style="text-align:right;color:#dc2626;">${fmtEur(totalCost)}</td>
          <td style="text-align:right;color:${totalMargin >= 0 ? '#059669' : '#dc2626'};">${fmtEur(totalMargin)}</td>
          <td style="text-align:right;">${fmtPct(marginPct)}</td>
        </tr>
      </tbody>
    </table>
  </div>

  <div class="section">
    <h2>💰 Desglose de Costos</h2>
    ${costBar('Personal', catPersonnel, '#7c3aed')}
    ${costBar('Viajes', catTravel, '#2563eb')}
    ${costBar('Vehículos', catVehicles, '#059669')}
    ${costBar('Instalaciones', catFacilities, '#d97706')}
    ${costBar('Operaciones', catOperations, '#dc2626')}
  </div>

  <div class="section">
    <h2>🔑 Conclusiones Clave</h2>
    <ol style="padding-left:18px;">${insightsList}</ol>
  </div>

  <div class="footer">
    Chill It ${cl.name} · Informe generado automáticamente · ${dateStr}
  </div>
</body>
</html>`;
}
