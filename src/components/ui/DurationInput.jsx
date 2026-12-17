import React, { useEffect, useState } from 'react';
import { durationToHours, splitDurationHours } from '../../utils/helpers';

export default function DurationInput({
  valueHours,
  onChangeHours,
  label = 'Tempo de impressão'
}) {
  const [fields, setFields] = useState(() => {
    const initial = splitDurationHours(valueHours);
    return {
      days: String(initial.days),
      hours: String(initial.hours),
      minutes: String(initial.minutes)
    };
  });

  useEffect(() => {
    const parsedCurrent = durationToHours({
      days: fields.days,
      hours: fields.hours,
      minutes: fields.minutes
    });
    const targetHours = Math.max(0, Number(valueHours) || 0);
    if (Math.abs(parsedCurrent - targetHours) > 0.001) {
      const next = splitDurationHours(targetHours);
      setFields({
        days: String(next.days),
        hours: String(next.hours),
        minutes: String(next.minutes)
      });
    }
  }, [valueHours]);

  const handleFieldChange = (field, rawValue) => {
    const sanitized = rawValue.replace(/[^\d]/g, '');
    const nextFields = {
      ...fields,
      [field]: sanitized
    };
    setFields(nextFields);
    onChangeHours(durationToHours(nextFields));
  };

  const handleBlur = () => {
    const normalized = splitDurationHours(
      durationToHours({
        days: fields.days,
        hours: fields.hours,
        minutes: fields.minutes
      })
    );
    setFields({
      days: String(normalized.days),
      hours: String(normalized.hours),
      minutes: String(normalized.minutes)
    });
  };

  return (
    <div>
      <label className="block text-[12px] font-medium mb-1">{label}</label>
      <div className="grid grid-cols-3 gap-2">
        <div className="relative">
          <input
            type="text"
            inputMode="numeric"
            value={fields.days}
            onFocus={(e) => e.target.select()}
            onChange={(e) => handleFieldChange('days', e.target.value)}
            onBlur={handleBlur}
            aria-label="Dias"
            className="w-full pl-3 pr-10 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
          />
          <span className="text-[11px] text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
            dias
          </span>
        </div>
        <div className="relative">
          <input
            type="text"
            inputMode="numeric"
            value={fields.hours}
            onFocus={(e) => e.target.select()}
            onChange={(e) => handleFieldChange('hours', e.target.value)}
            onBlur={handleBlur}
            aria-label="Horas"
            className="w-full pl-3 pr-7 py-2 text-[13px] bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] rounded-md focus:outline-none focus:border-zinc-400 dark:focus:border-zinc-600"
          />
          <span className="text-[11px] text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
            h
          </span>
        </div>
        <div className="relative">
          <input
            type="text"
            inputMode="numeric"
            value={fields.minutes}
            onFocus={(e) => e.target.select()}
            onChange={(e) => handleFieldChange('minutes', e.target.value)}
            onBlur={handleBlur}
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
