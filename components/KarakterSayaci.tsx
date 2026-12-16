"use client";

export default function KarakterSayaci({
  uzunluk,
  sinir,
}: {
  uzunluk: number;
  sinir: number;
}) {
  const siniraYakin = uzunluk >= Math.floor(sinir * 0.9);
  return (
    <p
      className={`mt-1 text-right text-[10px] tabular-nums ${
        siniraYakin ? "font-semibold text-orange-600 dark:text-orange-400" : "text-gray-400"
      }`}
    >
      {uzunluk}/{sinir}
    </p>
  );
}
