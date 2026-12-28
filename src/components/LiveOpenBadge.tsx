"use client";

export function LiveOpenBadge() {
  return (
    <div className="inline-flex items-center gap-2.5 rounded-full border border-[#111111]/10 bg-[#FFFFFF] px-4 py-2 text-xs shadow-xs">
      <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#FE7D21]" />
      </span>
      <span className="font-bold text-[#111111]">
        Nur in den Schulferien (Sachsen)
      </span>
      <span className="hidden text-[#757575] sm:inline" aria-hidden="true">
        ·
      </span>
      <span className="hidden font-medium text-[#757575] sm:inline">
        1 Woche kompakt
      </span>
    </div>
  );
}
