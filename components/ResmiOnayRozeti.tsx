import { Check } from "lucide-react";

/** Resmi / Yönetici İlanı onay rozeti (metalik altın sarısı). */
export default function ResmiOnayRozeti() {
  return (
    <span
      role="img"
      aria-label="Onaylı yönetici"
      title="Onaylı yönetici"
      className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border border-[#B87E00]/50 bg-gradient-to-br from-[#F7C948] via-[#E5A910] to-[#C88A04] align-middle shadow-sm"
    >
      <Check className="h-3 w-3 text-white drop-shadow-sm" strokeWidth={2.75} aria-hidden="true" />
    </span>
  );
}
