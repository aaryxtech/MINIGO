export function Thumb2048Lime() {
  const cells = [
    { label: '', variant: 'empty' },
    { label: '', variant: 'empty' },
    { label: '2', variant: 'white' },
    { label: '', variant: 'empty' },
    { label: '2048', variant: 'lime' },
    { label: '', variant: 'empty' },
    { label: '2', variant: 'white' },
    { label: '', variant: 'empty' },
    { label: '6', variant: 'white' },
  ] as const;

  return (
    <div
      className="grid h-full w-full grid-cols-3 grid-rows-3 gap-[3px] bg-[#787a77] p-[4px]"
      aria-hidden="true"
    >
      {cells.map((cell, idx) => (
        <div
          key={idx}
          className={`flex items-center justify-center rounded-[2.5px] font-extrabold leading-none tracking-tight ${
            cell.variant === 'lime'
              ? 'bg-[#d8fa32] text-[#171914] text-[8.5px] shadow-[0_0_6px_rgba(216,250,50,0.45)]'
              : cell.variant === 'white'
                ? 'bg-[#f8f9f5] text-[#1a1c18] text-[9px]'
                : 'bg-[#a9aba7]/80'
          }`}
        >
          {cell.label}
        </div>
      ))}
    </div>
  );
}

export function ThumbGridMatch() {
  return (
    <div
      className="grid h-full w-full grid-cols-3 grid-rows-3 gap-[3px] bg-[#1e201e] p-[4px]"
      aria-hidden="true"
    >
      {/* Row 1 matches the exact visible top row of Grid Match in the reference */}
      {/* 1. Ring circle */}
      <div className="flex items-center justify-center rounded-[2.5px] bg-[#f8f9f6]">
        <span className="h-[9px] w-[9px] rounded-full border-[1.8px] border-[#1d201c]" />
      </div>
      {/* 2. Target dot circle */}
      <div className="flex items-center justify-center rounded-[2.5px] bg-[#f8f9f6]">
        <span className="flex h-[9px] w-[9px] items-center justify-center rounded-full border-[1.8px] border-[#1d201c]">
          <span className="h-[2.6px] w-[2.6px] rounded-full bg-[#1d201c]" />
        </span>
      </div>
      {/* 3. Lime crossed-X circle */}
      <div className="flex items-center justify-center rounded-[2.5px] bg-[#f8f9f6]">
        <svg viewBox="0 0 16 16" className="h-[11px] w-[11px]" fill="none">
          <circle cx="8" cy="8" r="5.5" fill="#d5f922" stroke="#1d201c" strokeWidth="1.5" />
          <path d="M5.7 5.7l4.6 4.6M10.3 5.7l-4.6 4.6" stroke="#1d201c" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </div>

      {/* Row 2 */}
      <div className="flex items-center justify-center rounded-[2.5px] bg-[#f8f9f6]">
        <svg viewBox="0 0 16 16" className="h-[11px] w-[11px]" fill="none">
          <circle cx="8" cy="8" r="5.5" fill="#d5f922" stroke="#1d201c" strokeWidth="1.5" />
          <path d="M5.7 5.7l4.6 4.6M10.3 5.7l-4.6 4.6" stroke="#1d201c" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </div>
      <div className="flex items-center justify-center rounded-[2.5px] bg-[#f8f9f6]">
        <span className="h-[9px] w-[9px] rounded-full border-[1.8px] border-[#1d201c]" />
      </div>
      <div className="flex items-center justify-center rounded-[2.5px] bg-[#f8f9f6]">
        <span className="h-[8px] w-[8px] rotate-45 rounded-[1.5px] bg-[#1d201c]" />
      </div>

      {/* Row 3 */}
      <div className="flex items-center justify-center rounded-[2.5px] bg-[#f8f9f6]">
        <span className="h-[8px] w-[8px] rotate-45 rounded-[1.5px] bg-[#1d201c]" />
      </div>
      <div className="flex items-center justify-center rounded-[2.5px] bg-[#f8f9f6]">
        <span className="flex h-[9px] w-[9px] items-center justify-center rounded-full border-[1.8px] border-[#1d201c]">
          <span className="h-[2.6px] w-[2.6px] rounded-full bg-[#1d201c]" />
        </span>
      </div>
      <div className="flex items-center justify-center rounded-[2.5px] bg-[#f8f9f6]">
        <span className="h-[9px] w-[9px] rounded-full bg-[#d5f922] border-[1.5px] border-[#1d201c]" />
      </div>
    </div>
  );
}
