import React, { useEffect, useState } from 'react';

type OrganizationSearchProps = {
  onDebouncedChange: (value: string) => void;
  debounceMs?: number;
  placeholder?: string;
};

export function OrganizationSearch({
  onDebouncedChange,
  debounceMs = 300,
  placeholder,
}: OrganizationSearchProps) {
  const [value, setValue] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      onDebouncedChange(value);
    }, debounceMs);
    return () => window.clearTimeout(timer);
  }, [value, debounceMs, onDebouncedChange]);

  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">
        <svg
          className="h-4 w-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
      </span>
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-4 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none ring-accent/20 focus:ring-2"
        autoComplete="off"
      />
    </div>
  );
}
