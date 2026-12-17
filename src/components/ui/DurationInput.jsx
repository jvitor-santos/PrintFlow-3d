import React from 'react';
import { durationToHours, splitDurationHours } from '../../utils/helpers';

export default function DurationInput({
  valueHours,
  onChangeHours,
  label = 'Tempo de impressão'
}) {
  const { days, hours, minutes } = splitDurationHours(valueHours);

  const handlePartChange = (field, raw) => {
    const nextVal = Math.max(0, Math.floor(Number(raw) || 0));
    const next = {
      days,
      hours,
      minutes,
      [field]: nextVal
    };
    onChangeHours(durationToHours(next));
  };

  return (
    <div>
      <label className="block text-[12px] font-medium mb-1">{label}</label>
      <div className="grid grid-cols-3 gap-2">
        <div className="relative">
          <input
            type="number"
            min="0"
            step="1"
            value={days}
            onChange={(e) => handlePartChange('days', e.target.value)}
            aria-label="Dias"
            className="w-full pl-3 pr-10 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
          />
          <span className="text-[11px] text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
            dias
          </span>
        </div>
        <div className="relative">
          <input
            type="number"
            min="0"
            max="23"
            step="1"
            value={hours}
            onChange={(e) => handlePartChange('hours', e.target.value)}
            aria-label="Horas"
            className="w-full pl-3 pr-7 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
          />
          <span className="text-[11px] text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
            h
          </span>
        </div>
        <div className="relative">
          <input
            type="number"
            min="0"
            max="59"
            step="1"
            value={minutes}
            onChange={(e) => handlePartChange('minutes', e.target.value)}
            aria-label="Minutos"
            className="w-full pl-3 pr-9 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
          />
          <span className="text-[11px] text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
            min
          </span>
        </div>
      </div>
    </div>
  );
}
