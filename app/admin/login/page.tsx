"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Lock } from "lucide-react";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [sifre, setSifre] = useState("");
  const [hata, setHata] = useState("");
  const [yukleniyor, setYukleniyor] = useState(false);

  const giris = async (e: React.FormEvent) => {
    e.preventDefault();
    setYukleniyor(true);
    const { error } = await createClient().auth.signInWithPassword({ email, password: sifre });
    if (error) {
      setHata("E-posta veya şifre hatalı.");
      setYukleniyor(false);
      return;
    }
    window.location.href = "/admin";
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-lacivert px-4">
      <form onSubmit={giris} className="w-full max-w-sm space-y-3 rounded-2xl bg-white p-6 shadow-lg">
        <div className="flex items-center gap-2 text-lacivert"><Lock size={20} /><h1 className="text-xl font-bold">Yönetici Girişi</h1></div>
        <input type="email" required placeholder="E-posta" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border border-gumus-koyu px-3 py-2 text-base outline-none focus:border-vurgu sm:text-sm" />
        <input type="password" required placeholder="Şifre" value={sifre} onChange={(e) => setSifre(e.target.value)} className="w-full rounded-lg border border-gumus-koyu px-3 py-2 text-base outline-none focus:border-vurgu sm:text-sm" />
        {hata && <p className="text-sm text-acil">{hata}</p>}
        <button disabled={yukleniyor} className="w-full rounded-lg bg-vurgu py-2.5 font-semibold text-white disabled:opacity-60">
          {yukleniyor ? "Giriş yapılıyor…" : "Giriş Yap"}
        </button>
      </form>
    </main>
  );
}
