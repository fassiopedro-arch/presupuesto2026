'use client';

import { BarChart3, Settings, FileSpreadsheet, Layers, Snowflake, Users, Moon, Sun, Map, Globe } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import { CountryId, COUNTRIES } from '@/lib/types';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'config', label: 'Configuración', icon: Settings },
  { id: 'territory', label: 'Territorio', icon: Map },
  { id: 'operations', label: 'Operaciones', icon: Users },
  { id: 'financial', label: 'Financiero', icon: FileSpreadsheet },
  { id: 'scenarios', label: 'Escenarios', icon: Layers },
];

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  activeCountry: CountryId;
  onCountryChange: (country: CountryId) => void;
}

export default function Sidebar({ activeTab, onTabChange, activeCountry, onCountryChange }: SidebarProps) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <aside className="w-[260px] h-full bg-[#1d1d1f] text-white flex flex-col">
      <div className="px-6 py-5 border-b border-white/[0.08]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Snowflake className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-display font-bold text-[17px] leading-tight tracking-tight">Chill It</h1>
            <p className="text-[11px] text-white/40 font-medium">Presupuesto 2026</p>
          </div>
        </div>
        {/* Country flags */}
        <div className="flex items-center gap-1.5 mt-3">
          {COUNTRIES.map(c => (
            <button
              key={c.id}
              onClick={() => onCountryChange(c.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all ${
                activeCountry === c.id
                  ? 'bg-white/[0.15] text-white shadow-sm'
                  : 'text-[#a0a0a0] hover:bg-white/[0.08] hover:text-white'
              }`}
              title={c.label}
            >
              <span className="text-base leading-none">{c.flag}</span>
              <span className="hidden sm:inline">{c.label}</span>
            </button>
          ))}
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {TABS?.map?.((tab) => {
          const Icon = tab?.icon;
          const isActive = activeTab === tab?.id;
          return (
            <button
              key={tab?.id}
              onClick={() => onTabChange?.(tab?.id)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-white/[0.12] text-white'
                  : 'text-white/50 hover:bg-white/[0.06] hover:text-white/80'
              }`}
            >
              {Icon && <Icon className={`w-[18px] h-[18px] flex-shrink-0 ${isActive ? 'text-blue-400' : ''}`} />}
              <span>{tab?.label ?? ''}</span>
            </button>
          );
        })}
      </nav>

      <div className="px-3 py-4 border-t border-white/[0.06] space-y-2">
        {mounted && (
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-[13px] font-medium text-white/50 hover:bg-white/[0.06] hover:text-white/80 transition-all duration-200"
          >
            {theme === 'dark' ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            <span>{theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}</span>
          </button>
        )}
        <div className="text-[11px] text-white/25 text-center font-medium tracking-wide">
          © 2026 Chill It
        </div>
      </div>
    </aside>
  );
}
