"use client";

import { useEffect, useState } from "react";

function selamlamaGetir(): string {
  const saat = new Date().getHours();
  if (saat >= 6 && saat < 12) return "Günaydın";
  if (saat >= 12 && saat < 18) return "İyi günler";
  if (saat >= 18 && saat < 23) return "İyi akşamlar";
  return "İyi geceler";
}

export default function HeaderGreeting() {
  const [metin, setMetin] = useState("Bulgurlu Mahallesi");

  useEffect(() => {
    const guncelle = () => setMetin(selamlamaGetir());
    guncelle();
    const id = setInterval(guncelle, 60_000);
    return () => clearInterval(id);
  }, []);

  return <>{metin}</>;
}
