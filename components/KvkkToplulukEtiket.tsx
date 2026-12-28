"use client";

export default function KvkkToplulukEtiket({ className = "" }: { className?: string }) {
  return (
    <span className={className}>
      İçerikte üçüncü şahıslara ait kişisel veri bulunmadığını ve{" "}
      <a
        href="/kvkk"
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className="font-semibold underline underline-offset-2 transition hover:text-[#EA580C]"
      >
        KVKK Aydınlatma Metni ile topluluk kurallarını
      </a>{" "}
      kabul ediyorum.
    </span>
  );
}
