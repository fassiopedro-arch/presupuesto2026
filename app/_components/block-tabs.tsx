'use client';

import { useState } from 'react';

export interface BlockTab {
  id: string;
  label: string;
  icon: string; // emoji
}

interface BlockTabsProps {
  tabs: BlockTab[];
  activeTab: string;
  onTabChange: (tab: string) => void;
  title: string;
  titleIcon: string;
  subtitle?: string;
}

export default function BlockTabs({ tabs, activeTab, onTabChange, title, titleIcon, subtitle }: BlockTabsProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{titleIcon}</span>
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight">{title}</h2>
            {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
          </div>
        </div>
        <div className="flex bg-muted rounded-xl p-1 gap-0.5">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === tab.id
                  ? 'bg-background shadow-sm text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
