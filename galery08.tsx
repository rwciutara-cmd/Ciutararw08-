import { Iklan } from './iklan'
import { Rells } from './08rells'

export function Galery08() {
  return <div className="grid gap-6">
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#102b55] via-[#176b55] to-[#78a83d] p-6 text-white shadow-lg sm:p-8">
      <div className="pointer-events-none absolute -right-8 -top-10 text-[150px] opacity-10" aria-hidden="true">✦</div>
      <p className="text-xs font-bold uppercase tracking-[0.28em] text-emerald-100">Ruang kreatif warga</p>
      <h1 className="mt-2 text-4xl font-black tracking-tight sm:text-5xl">GALERY<span className="text-lime-300">08</span></h1>
      <p className="mt-3 max-w-xl text-sm leading-6 text-white/90 sm:text-base">Satu tempat untuk jualan, berbagi foto, mengunggah video hiburan, dan menunjukkan kreativitas warga Kampung Ciutara.</p>
      <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold">
        <span className="rounded-full bg-white/15 px-3 py-2">📸 Foto & UMKM</span>
        <span className="rounded-full bg-white/15 px-3 py-2">🎬 Video warga</span>
        <span className="rounded-full bg-white/15 px-3 py-2">🤝 Saling dukung</span>
      </div>
    </section>
    <section className="grid gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 sm:grid-cols-2">
      <div><p className="font-bold text-emerald-950">🛍️ Lapak warga</p><p className="mt-1 text-sm text-emerald-900/80">Promosikan makanan, produk, dan jasa warga Ciutara melalui foto dan keterangan usaha.</p></div>
      <div><p className="font-bold text-emerald-950">🎥 Panggung kreativitas</p><p className="mt-1 text-sm text-emerald-900/80">Bagikan video hiburan, momen seru, dan aktivitas positif warga.</p></div>
    </section>
    <div className="grid gap-3">
      <div><h2 className="text-2xl font-extrabold text-navy">📸 UMKM & Foto Warga</h2><p className="text-sm text-slate-600">Kirim foto produk atau usaha, lalu warga lain bisa melihat, menyukai, dan berkomentar.</p></div>
      <Iklan />
    </div>
    <div className="grid gap-3">
      <div><h2 className="text-2xl font-extrabold text-navy">🎬 Video & Hiburan Warga</h2><p className="text-sm text-slate-600">Nikmati video vertikal 9:16. Geser untuk melihat kiriman berikutnya.</p></div>
      <Rells />
    </div>
  </div>
}
