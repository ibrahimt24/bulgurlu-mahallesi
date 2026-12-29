export interface GunGrubuSaat {
  acik: boolean;
  bas: string;
  bit: string;
}

export interface CalismaSaatleriDurum {
  haftaIci: GunGrubuSaat;
  cumartesi: GunGrubuSaat;
  pazar: GunGrubuSaat;
  yirmiDortSaat: boolean;
  randevuIle?: boolean;
}

export const SAAT_SECENEKLERI: ReadonlyArray<string> = Array.from({ length: 48 }, (_, i) => {
  const saat = String(Math.floor(i / 2)).padStart(2, "0");
  const dk = i % 2 === 0 ? "00" : "30";
  return `${saat}:${dk}`;
});

export const VARSAYILAN_CALISMA_SAATLERI: CalismaSaatleriDurum = {
  haftaIci: { acik: true, bas: "09:00", bit: "19:00" },
  cumartesi: { acik: true, bas: "09:00", bit: "19:00" },
  pazar: { acik: false, bas: "10:00", bit: "18:00" },
  yirmiDortSaat: false,
};

const aralikMetni = (g: GunGrubuSaat) => (g.acik ? `${g.bas}–${g.bit}` : "Kapalı");
const ayniMi = (a: GunGrubuSaat, b: GunGrubuSaat) =>
  a.acik === b.acik && (!a.acik || (a.bas === b.bas && a.bit === b.bit));

export function calismaSaatleriFormatla(durum: CalismaSaatleriDurum): string {
  if (durum.randevuIle) return "Randevu ile / Esnek saatler";
  if (durum.yirmiDortSaat) return "Her gün 24 saat açık";
  const { haftaIci, cumartesi, pazar } = durum;

  if (haftaIci.acik && ayniMi(haftaIci, cumartesi) && ayniMi(haftaIci, pazar)) {
    return `Her gün: ${haftaIci.bas}–${haftaIci.bit}`;
  }
  if (haftaIci.acik && ayniMi(haftaIci, cumartesi)) {
    return `Pzt–Cmt: ${haftaIci.bas}–${haftaIci.bit} • Paz: ${aralikMetni(pazar)}`;
  }
  return `Pzt–Cum: ${aralikMetni(haftaIci)} • Cmt: ${aralikMetni(cumartesi)} • Paz: ${aralikMetni(pazar)}`;
}

function saatCiftiBul(parca: string): [string, string] | null {
  const m = parca.match(/(\d{1,2}[:.]\d{2})\s*[-–—]\s*(\d{1,2}[:.]\d{2})/);
  if (!m) return null;
  const norm = (s: string) => {
    const [h, d] = s.replace(".", ":").split(":");
    return `${h.padStart(2, "0")}:${d.padStart(2, "0")}`;
  };
  return [norm(m[1]), norm(m[2])];
}

export function calismaSaatleriAyristir(metin?: string | null): {
  durum: CalismaSaatleriDurum;
  taninmayanMetin: string | null;
} {
  const temiz = (metin ?? "").trim();
  if (!temiz) {
    return {
      durum: {
        haftaIci: { ...VARSAYILAN_CALISMA_SAATLERI.haftaIci },
        cumartesi: { ...VARSAYILAN_CALISMA_SAATLERI.cumartesi },
        pazar: { ...VARSAYILAN_CALISMA_SAATLERI.pazar },
        yirmiDortSaat: false,
      },
      taninmayanMetin: null,
    };
  }

  const kucuk = temiz.toLocaleLowerCase("tr-TR");
  if (kucuk.includes("randevu") || kucuk.includes("esnek")) {
    return {
      durum: {
        haftaIci: { ...VARSAYILAN_CALISMA_SAATLERI.haftaIci },
        cumartesi: { ...VARSAYILAN_CALISMA_SAATLERI.cumartesi },
        pazar: { ...VARSAYILAN_CALISMA_SAATLERI.pazar },
        yirmiDortSaat: false,
        randevuIle: true,
      },
      taninmayanMetin: null,
    };
  }
  if (kucuk.includes("24 saat") || kucuk.includes("7/24")) {
    return {
      durum: {
        haftaIci: { acik: true, bas: "00:00", bit: "23:30" },
        cumartesi: { acik: true, bas: "00:00", bit: "23:30" },
        pazar: { acik: true, bas: "00:00", bit: "23:30" },
        yirmiDortSaat: true,
      },
      taninmayanMetin: null,
    };
  }

  const sonuc: CalismaSaatleriDurum = {
    haftaIci: { ...VARSAYILAN_CALISMA_SAATLERI.haftaIci },
    cumartesi: { ...VARSAYILAN_CALISMA_SAATLERI.cumartesi },
    pazar: { ...VARSAYILAN_CALISMA_SAATLERI.pazar },
    yirmiDortSaat: false,
  };

  let eslesti = false;
  const parcalar = temiz
    .split(/[•|/]/)
    .map((p) => p.trim())
    .filter(Boolean);

  for (const p of parcalar) {
    const lp = p.toLocaleLowerCase("tr-TR");
    const kapaliMi = lp.includes("kapalı") || lp.includes("kapali");
    const saat = saatCiftiBul(p);

    if (lp.includes("her gün") || lp.includes("her gun")) {
      if (saat) {
        sonuc.haftaIci = { acik: true, bas: saat[0], bit: saat[1] };
        sonuc.cumartesi = { acik: true, bas: saat[0], bit: saat[1] };
        sonuc.pazar = { acik: true, bas: saat[0], bit: saat[1] };
        eslesti = true;
      }
      continue;
    }

    if (lp.includes("pzt–cmt") || lp.includes("pzt-cmt") || lp.includes("pazartesi-cumartesi")) {
      if (kapaliMi) {
        sonuc.haftaIci = { ...sonuc.haftaIci, acik: false };
        sonuc.cumartesi = { ...sonuc.cumartesi, acik: false };
        eslesti = true;
      } else if (saat) {
        sonuc.haftaIci = { acik: true, bas: saat[0], bit: saat[1] };
        sonuc.cumartesi = { acik: true, bas: saat[0], bit: saat[1] };
        eslesti = true;
      }
      continue;
    }

    if (lp.includes("hafta içi") || lp.includes("hafta ici") || lp.includes("pzt–cum") || lp.includes("pzt-cum")) {
      if (kapaliMi) {
        sonuc.haftaIci = { ...sonuc.haftaIci, acik: false };
        eslesti = true;
      } else if (saat) {
        sonuc.haftaIci = { acik: true, bas: saat[0], bit: saat[1] };
        eslesti = true;
      }
      continue;
    }

    if (lp.includes("cmt") || lp.includes("cumartesi")) {
      if (kapaliMi) {
        sonuc.cumartesi = { ...sonuc.cumartesi, acik: false };
        eslesti = true;
      } else if (saat) {
        sonuc.cumartesi = { acik: true, bas: saat[0], bit: saat[1] };
        eslesti = true;
      }
      continue;
    }

    if (lp.includes("paz:") || lp.startsWith("paz ") || lp.includes("pazar")) {
      if (kapaliMi) {
        sonuc.pazar = { ...sonuc.pazar, acik: false };
        eslesti = true;
      } else if (saat) {
        sonuc.pazar = { acik: true, bas: saat[0], bit: saat[1] };
        eslesti = true;
      }
    }
  }

  return {
    durum: sonuc,
    taninmayanMetin: eslesti ? null : temiz,
  };
}

export function calismaSaatleriSatirlari(metin?: string | null): string[] {
  const temiz = (metin ?? "").trim();
  if (!temiz) return [];
  const kucuk = temiz.toLocaleLowerCase("tr-TR");
  if (kucuk.includes("randevu") || kucuk.includes("esnek")) {
    return ["Randevu ile / Esnek saatler"];
  }
  return temiz
    .split(/\s*[•/]\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
}
