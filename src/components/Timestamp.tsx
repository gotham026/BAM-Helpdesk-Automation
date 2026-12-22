import React, { useMemo } from 'react';

interface TimestampProps {
  date: string | number | Date;
  technical?: boolean;
  className?: string;
}

function getRelativeTime(d: Date): string {
  const now = new Date();
  const diffSec = Math.floor((now.getTime() - d.getTime()) / 1000);

  if (isNaN(diffSec)) return '—';
  if (diffSec < 5) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hr ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

function formatExactTechnical(d: Date): string {
  try {
    const day = String(d.getDate()).padStart(2, '0');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[d.getMonth()];
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const seconds = String(d.getSeconds()).padStart(2, '0');
    const ms = String(d.getMilliseconds()).padStart(3, '0');
    return `${day} ${month} ${year}, ${hours}:${minutes}:${seconds}.${ms}`;
  } catch {
    return String(d);
  }
}

function formatShortTechnical(d: Date): string {
  try {
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const seconds = String(d.getSeconds()).padStart(2, '0');
    const ms = String(d.getMilliseconds()).padStart(3, '0');
    return `${hours}:${minutes}:${seconds}.${ms}`;
  } catch {
    return String(d);
  }
}

export const Timestamp: React.FC<TimestampProps> = ({
  date,
  technical = false,
  className = '',
}) => {
  const parsedDate = useMemo(() => {
    if (!date) return new Date();
    if (typeof date === 'string' && date.match(/^\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?$/)) {
      // time only format like "12:41:19.203"
      const parts = date.split(':');
      const now = new Date();
      now.setHours(Number(parts[0]) || 0, Number(parts[1]) || 0, parseFloat(parts[2]) || 0);
      return now;
    }
    const d = new Date(date);
    return isNaN(d.getTime()) ? new Date() : d;
  }, [date]);

  const exact = useMemo(() => formatExactTechnical(parsedDate), [parsedDate]);
  const relative = useMemo(() => getRelativeTime(parsedDate), [parsedDate]);
  const shortTech = useMemo(() => formatShortTechnical(parsedDate), [parsedDate]);

  if (technical) {
    return (
      <span
        title={`Relative: ${relative} (${exact})`}
        className={`font-mono tabular-nums text-zinc-500 hover:text-zinc-300 cursor-default select-none ${className}`}
      >
        {shortTech}
      </span>
    );
  }

  return (
    <span
      title={exact}
      className={`font-mono text-zinc-500 hover:text-zinc-800 transition-colors cursor-help border-b border-dotted border-zinc-300 ${className}`}
    >
      {relative}
    </span>
  );
};
