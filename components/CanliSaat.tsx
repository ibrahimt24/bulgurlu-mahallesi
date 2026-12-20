
"use client";

import { useEffect, useState } from "react";

function istanbulSaat(): string {
  return new Intl.DateTimeFormat("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Europe/Istanbul",
  }).format(new Date());
}

export default function CanliSaat({ baslangicSaat }: { baslangicSaat: string }) {
  const [saat, setSaat] = useState(baslangicSaat);

  useEffect(() => {
    setSaat(istanbulSaat());
    const id = setInterval(() => {
      setSaat(istanbulSaat());
    }, 15000);
    return () => clearInterval(id);
  }, []);

  return <span className="tabular-nums">{saat}</span>;
}
