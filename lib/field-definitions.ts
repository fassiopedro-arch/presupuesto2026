// Centralized field tooltip definitions
// Used by FieldLabel component for click-to-explain popovers

export const FIELD_DEFINITIONS: Record<string, { label: string; description: string }> = {
  // City fields
  'peso_distribucion': {
    label: 'Peso distribución',
    description: 'Factor de ponderación para distribuir las máquinas entre ciudades activas. Si una ciudad tiene peso 2 y otra peso 1, la primera recibe el doble de máquinas. Por defecto es 1 (distribución equitativa).'
  },
  'dias_apertura': {
    label: 'Días apertura',
    description: 'Número de días que dura el proceso de apertura de la ciudad. Incluye viaje, instalación inicial y formación del equipo. Los costos de viaje se multiplican por estos días.'
  },
  'logistica_maq': {
    label: 'Logística/máq €',
    description: 'Costo de envío por cada máquina que se instala en esta ciudad. Incluye transporte desde el almacén central hasta el punto de instalación.'
  },
  'maq_override': {
    label: 'Máq. override',
    description: 'Cantidad fija de máquinas por mes para esta ciudad, ignorando la distribución por peso. Si es 0, se usa la distribución automática por peso.'
  },
  'repuestos_mes': {
    label: 'Repuestos/mes',
    description: 'Costo mensual fijo de repuestos almacenados en esta ciudad. Típicamente usado para la ciudad principal que tiene almacén.'
  },
  // Facilities
  'almacenes': {
    label: 'Almacenes',
    description: 'Número de almacenes propios en la ciudad. Solo disponible en ciudades principales (⭐). Usado para almacenamiento de máquinas y repuestos.'
  },
  'depositos': {
    label: 'Depósitos',
    description: 'Número de depósitos/trasteros alquilados. Usado en ciudades no principales para almacenamiento local de herramientas y repuestos básicos.'
  },
  'internet': {
    label: 'Internet',
    description: 'Costo mensual del servicio de internet en las instalaciones de esta ciudad.'
  },
  'electricidad': {
    label: 'Luz',
    description: 'Costo mensual de electricidad en las instalaciones de esta ciudad.'
  },
  'piso': {
    label: 'Piso',
    description: 'Vivienda para el equipo desplazado. Si está habilitado, se suma el costo mensual del alquiler a los gastos fijos de la ciudad.'
  },
  // Vehicles
  'autos': {
    label: 'Autos',
    description: 'Cantidad de coches asignados a esta ciudad. Usados por comerciales y técnicos propios para desplazamientos urbanos.'
  },
  'furgonetas': {
    label: 'Furgonetas',
    description: 'Cantidad de furgonetas asignadas. Usadas para transporte de máquinas, repuestos y herramientas. Típicas en ciudades principales.'
  },
  // Technician fields
  'tech_start_month': {
    label: 'Mes inicio',
    description: 'Mes en que el técnico comienza a trabajar. Desde este mes se computan salario, cargas sociales y capacidad operativa.'
  },
  'tech_end_month': {
    label: 'Mes fin',
    description: 'Mes en que el técnico deja de trabajar (último mes activo). Después de este mes no se computa su costo ni capacidad. Vacío = sin fecha de fin.'
  },
  'tech_salary': {
    label: 'Salario',
    description: 'Salario bruto mensual del técnico. Si se deja vacío, se usa el salario base global definido en Configuración.'
  },
  // Commercial fields  
  'annual_target': {
    label: 'Objetivo anual',
    description: 'Número total de máquinas a instalar en el periodo abril-diciembre. Se distribuye entre las regiones según el porcentaje configurado.'
  },
  'andalusia_percent': {
    label: '% Andalucía',
    description: 'Porcentaje del objetivo total asignado a Andalucía. El resto va a "Resto de España". Ambas regiones comparten este objetivo.'
  },
  'visits_per_day': {
    label: 'Visitas/día',
    description: 'Número de visitas comerciales que un comercial realiza por día de trabajo.'
  },
  'close_rate': {
    label: 'Tasa cierre %',
    description: 'Porcentaje de visitas que resultan en un cierre exitoso (instalación de máquinas).'
  },
  'machines_per_client': {
    label: 'Máquinas/cliente',
    description: 'Número promedio de máquinas que se instalan por cada cliente cerrado.'
  },
  'base_salary_commercial': {
    label: 'Salario base comercial',
    description: 'Salario bruto mensual base para comerciales, antes de comisiones y cargas sociales.'
  },
  'base_salary_technician': {
    label: 'Salario base técnico',
    description: 'Salario bruto mensual base para técnicos propios, antes de comisiones y cargas sociales. Puede ser sobreescrito por técnico individual.'
  },
  'base_rental_price': {
    label: 'Precio alquiler base',
    description: 'Precio mensual de alquiler por máquina antes de descuentos. El ingreso recurrente principal del negocio.'
  },
  'discount_pct': {
    label: '% Descuento',
    description: 'Descuento aplicado sobre el precio base de alquiler. El precio neto = precio base × (1 - descuento%).'
  },
  'contract_months': {
    label: 'Meses contrato',
    description: 'Duración del contrato de alquiler en meses. El valor contractual = precio neto × meses contrato × máquinas.'
  },
  'social_charges_pct': {
    label: 'Cargas sociales %',
    description: 'Porcentaje de cargas sociales sobre el salario bruto. Incluye Seguridad Social, desempleo, FOGASA, etc.'
  },
  'outsourced_hourly_rate': {
    label: 'Tarifa hora tercerizado',
    description: 'Costo por hora de trabajo de un técnico tercerizado para servicios de mantenimiento.'
  },
  'outsourced_maintenance_pct': {
    label: '% Mantenimiento outsourced',
    description: 'Porcentaje de máquinas acumuladas que necesitan una visita de mantenimiento mensual por técnicos tercerizados.'
  },
  'fran_travel_days': {
    label: 'Días viaje Fran/mes',
    description: 'Días de viaje mensuales del responsable de operaciones para supervisión de ciudades y equipos.'
  },
  // Close month for cities
  'city_close_month': {
    label: 'Mes cierre',
    description: 'Mes en que la ciudad deja de operar. Después de este mes no se computan costos fijos (alquiler, servicios) ni se asignan máquinas. Vacío = sin cierre.'
  },
};
