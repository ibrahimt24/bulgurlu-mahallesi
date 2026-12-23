import { Check } from "lucide-react";

/** Resmi / Yönetici İlanı onay rozeti (metalik altın sarısı). */
export default function ResmiOnayRozeti() {
  return (
    <span
      role="img"
      aria-label="Onaylı yönetici"
      title="Onaylı yönetici"
      className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border border-[#B8860B]/60 bg-gradient-to-br from-[#FDE68A] via-[#D4AF37] to-[#9A7B0C] align-middle shadow-sm"
    >
      <Check className="h-3 w-3 text-[#1E1B18]" strokeWidth={2.75} aria-hidden="true" />
    </span>
  );
}
