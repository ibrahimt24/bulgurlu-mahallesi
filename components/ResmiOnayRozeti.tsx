import { Check } from "lucide-react";

/** Resmi / Yönetici İlanı onay rozeti (metalik altın sarısı). */
export default function ResmiOnayRozeti() {
  return (
    <span
      role="img"
      aria-label="Onaylı yönetici"
      title="Onaylı yönetici"
      className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border border-[#8A6202]/70 bg-gradient-to-br from-[#E6B325] via-[#C69214] to-[#9A6E04] align-middle shadow-sm"
    >
      <Check className="h-3 w-3 text-white drop-shadow-sm" strokeWidth={2.75} aria-hidden="true" />
    </span>
  );
}
