'use client';

import { useMemo } from 'react';
import { ScenarioConfig, City, Technician, MONTHS, CountryId } from '@/lib/types';
import { COUNTRY_LABELS } from '@/lib/defaults';
import { Card, CardContent } from '@/components/ui/card';

interface Props {
  config: ScenarioConfig;
  regionFilter: 'total' | 'andalusia' | 'resto';
  activeCountry: CountryId;
}

const MONTH_LABELS = ['Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const COLORS = {
  propia: 'bg-emerald-400 dark:bg-emerald-600',
  tercerizada: 'bg-amber-400 dark:bg-amber-600',
  tech: 'bg-blue-400 dark:bg-blue-600',
  commercial: 'bg-violet-400 dark:bg-violet-600',
};

export default function TimelineGantt({ config, regionFilter, activeCountry }: Props) {
  const c = config ?? ({} as ScenarioConfig);
  const countryInfo = COUNTRY_LABELS[activeCountry];

  const items = useMemo(() => {
    const rows: { label: string; type: string; startMonth: number; endMonth: number; color: string; region?: string }[] = [];
    // Cities
    (c.cities ?? []).forEach((city: City) => {
      if (regionFilter !== 'total' && city.region !== regionFilter) return;
      if ((city.openMonth ?? -1) < 0) return;
      rows.push({
        label: `🏙️ ${city.name}`,
        type: 'city',
        startMonth: city.openMonth ?? 0,
        endMonth: (city.closeMonth !== undefined && city.closeMonth !== null && city.closeMonth >= 0) ? city.closeMonth : 8,
        color: city.isTercerizada ? COLORS.tercerizada : COLORS.propia,
        region: city.region,
      });
    });
    // Technicians
    (c.technicians ?? []).forEach((tech: Technician) => {
      if (tech.active === false || (tech.startMonth ?? -1) < 0) return;
      const techCityIds = tech.cityIds ?? (tech.cityId ? [tech.cityId] : []);
      const city = (c.cities ?? []).find(ci => techCityIds.includes(ci.id));
      if (regionFilter !== 'total' && city?.region !== regionFilter) return;
      rows.push({
        label: `🔧 ${tech.name}`,
        type: 'tech',
        startMonth: tech.startMonth ?? 0,
        endMonth: (tech.endMonth !== undefined && tech.endMonth !== null && tech.endMonth >= 0) ? tech.endMonth : 8,
        color: COLORS.tech,
        region: city?.region,
      });
    });
    // Commercials
    (c.commercials ?? []).forEach((com: any) => {
      if (com.active === false || (com.startMonth ?? -1) < 0) return;
      const comCityIds = com.cityIds ?? (com.cityId ? [com.cityId] : []);
      const city = (c.cities ?? []).find((ci: City) => comCityIds.includes(ci.id));
      if (regionFilter !== 'total' && city?.region !== regionFilter) return;
      rows.push({
        label: `👤 ${com.name}`,
        type: 'commercial',
        startMonth: com.startMonth ?? 0,
        endMonth: (com.endMonth !== undefined && com.endMonth !== null && com.endMonth >= 0) ? com.endMonth : 8,
        color: COLORS.commercial,
        region: city?.region,
      });
    });
    return rows;
  }, [c, regionFilter]);

  return (
    <div className="space-y-4">
      <h2 className="font-display text-2xl font-bold tracking-tight flex items-center gap-2">
        📅 Timeline de Expansión {countryInfo.flag}
      </h2>
      <Card>
        <CardContent className="p-4">
          {/* Month header */}
          <div className="flex items-center mb-3">
            <div className="w-40 min-w-[160px]" />
            <div className="flex-1 grid grid-cols-9 gap-px">
              {MONTH_LABELS.map(m => (
                <div key={m} className="text-center text-[10px] font-bold text-muted-foreground">{m}</div>
              ))}
            </div>
          </div>

          {items.length === 0 && (
            <div className="text-center text-muted-foreground py-8 text-sm">No hay elementos activos para mostrar</div>
          )}

          {/* Gantt rows */}
          <div className="space-y-1">
            {items.map((item, idx) => (
              <div key={idx} className="flex items-center group hover:bg-muted/30 rounded-lg py-0.5 transition-colors">
                <div className="w-40 min-w-[160px] text-xs font-medium truncate pr-2" title={item.label}>
                  {item.label}
                </div>
                <div className="flex-1 grid grid-cols-9 gap-px">
                  {MONTH_LABELS.map((_, mIdx) => {
                    const isActive = mIdx >= item.startMonth && mIdx <= item.endMonth;
                    const isStart = mIdx === item.startMonth;
                    const isEnd = mIdx === item.endMonth;
                    return (
                      <div key={mIdx} className="h-6 flex items-center">
                        {isActive && (
                          <div
                            className={`h-4 w-full ${item.color} opacity-80 ${
                              isStart && isEnd ? 'rounded-full' : isStart ? 'rounded-l-full' : isEnd ? 'rounded-r-full' : ''
                            }`}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Legend */}
          <div className="flex gap-4 mt-4 pt-3 border-t text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1"><span className={`w-3 h-2 rounded-full ${COLORS.propia}`} /> Ciudad propia</span>
            <span className="flex items-center gap-1"><span className={`w-3 h-2 rounded-full ${COLORS.tercerizada}`} /> Ciudad tercerizada</span>
            <span className="flex items-center gap-1"><span className={`w-3 h-2 rounded-full ${COLORS.tech}`} /> Técnico</span>
            <span className="flex items-center gap-1"><span className={`w-3 h-2 rounded-full ${COLORS.commercial}`} /> Comercial</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
