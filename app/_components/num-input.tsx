'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export default function NumInput({ label, value, onChange, min = 0, max, step = 1, suffix, tip, critical }: {
  label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; suffix?: string; tip?: string; critical?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const isInvalid = critical && (value <= 0);

  // Sync draft when value changes externally while not editing
  useEffect(() => {
    if (!editing) setDraft(String(value ?? 0));
  }, [value, editing]);

  const handleFocus = useCallback(() => {
    setEditing(true);
    setDraft(String(value ?? 0));
    // Select all text on focus for easy replacement
    requestAnimationFrame(() => inputRef.current?.select());
  }, [value]);

  const handleBlur = useCallback(() => {
    setEditing(false);
    const parsed = parseFloat(draft);
    if (draft === '' || isNaN(parsed)) {
      // Empty or invalid → reset to min or 0
      onChange(min ?? 0);
    } else {
      const clamped = Math.min(Math.max(parsed, min ?? -Infinity), max ?? Infinity);
      onChange(clamped);
    }
  }, [draft, onChange, min, max]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    // Allow empty, negative sign, decimal point, and numbers
    if (raw === '' || raw === '-' || raw === '.' || raw === '-.' || /^-?\d*\.?\d*$/.test(raw)) {
      setDraft(raw);
    }
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      (e.target as HTMLInputElement).blur();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const current = parseFloat(draft) || 0;
      const next = Math.min(current + (step ?? 1), max ?? Infinity);
      setDraft(String(next));
      onChange(next);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const current = parseFloat(draft) || 0;
      const next = Math.max(current - (step ?? 1), min ?? -Infinity);
      setDraft(String(next));
      onChange(next);
    }
  }, [draft, step, min, max, onChange]);

  const displayValue = editing ? draft : String(value ?? 0);

  return (
    <TooltipProvider>
      <div className="space-y-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <Label className={`text-xs cursor-help ${isInvalid ? 'text-red-500 dark:text-red-400 font-semibold' : 'text-muted-foreground'}`}>{label}</Label>
          </TooltipTrigger>
          {tip && <TooltipContent><p className="text-xs max-w-xs">{tip}</p></TooltipContent>}
        </Tooltip>
        <div className="flex items-center gap-1">
          <Input
            ref={inputRef}
            type="text"
            inputMode="decimal"
            value={displayValue}
            onChange={handleChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className={`h-8 text-sm font-mono transition-colors ${editing ? 'ring-2 ring-blue-400/50 border-blue-400' : ''} ${isInvalid ? 'border-red-400 dark:border-red-500 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 focus-visible:ring-red-400' : ''}`}
          />
          {suffix && <span className="text-xs text-muted-foreground whitespace-nowrap">{suffix}</span>}
        </div>
        {isInvalid && <p className="text-[10px] text-red-500 dark:text-red-400">⚠ Valor requerido &gt; 0</p>}
      </div>
    </TooltipProvider>
  );
}
