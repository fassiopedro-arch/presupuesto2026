'use client';

import { useMemo } from 'react';
import { ScenarioConfig, ChangeLogEntry, CountryId } from '@/lib/types';
import { COUNTRY_LABELS } from '@/lib/defaults';
import { Card, CardContent } from '@/components/ui/card';
import { Clock, FileText } from 'lucide-react';

interface Props {
  config: ScenarioConfig;
  activeCountry: CountryId;
}

export default function ChangelogView({ config, activeCountry }: Props) {
  const entries = useMemo(() => {
    return (config?.changelog ?? [])
      .filter((e: ChangeLogEntry) => (e.country ?? activeCountry) === activeCountry)
      .sort((a: ChangeLogEntry, b: ChangeLogEntry) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [config, activeCountry]);

  const countryInfo = COUNTRY_LABELS[activeCountry];

  const formatDate = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
    } catch { return iso; }
  };

  return (
    <div className="space-y-4">
      <h2 className="font-display text-2xl font-bold tracking-tight flex items-center gap-2">
        <FileText className="w-6 h-6" /> Historial de Cambios {countryInfo.flag}
      </h2>
      <Card>
        <CardContent className="p-4">
          {entries.length === 0 ? (
            <div className="text-center text-muted-foreground py-12">
              <Clock className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Aún no hay cambios registrados para {countryInfo.name}</p>
              <p className="text-xs mt-1">Los cambios se registrarán automáticamente al modificar ciudades, técnicos y escenarios.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {entries.map((entry: ChangeLogEntry) => (
                <div key={entry.id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors">
                  <div className="w-2 h-2 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold">{entry.action}</span>
                      <span className="text-[10px] text-muted-foreground">{formatDate(entry.timestamp)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{entry.details}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
