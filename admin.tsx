
export function Admin() {
  const { roles, uid, loading } = useAuth()
  const has = (r: string) => roles.some(x => x.role === r)
  const rw = has('super_owner') || has('admin_rw')
  const rtSaya = roles.find(r => r.role === 'admin_rt')?.rt ?? null
  const boleh = Object.keys(SECTIONS).filter(s =>
    rw ||
    (s === 'rt' && rtSaya) ||
    (['dkm', 'phbi'].includes(s) && has('admin_dkm')) ||
    (s === 'pemuda' && has('admin_pemuda')) ||
    (s === 'keuangan' && has('admin_keuangan')) ||
    (['dokumentasi', 'pelanggaran'].includes(s) && has('admin_dokumentasi'))
  )

  if (loading) return <p>Memuat…</p>
  if (!roles.length) return <p className="card">Halaman ini khusus admin.</p>

  return (
    <div className="grid gap-6">
      <h1>Dashboard admin</h1>
      {rw && (
        <>
          <SiteEditor />
          <ServiceScheduleAdmin />
          <DataKK />
        </>
      )}
      {(rw || rtSaya) && <Warga bolehUbah={rw} />}
      {boleh.length > 0 && (
        <Konten sections={boleh} rw={rw} rtSaya={rtSaya} uid={uid!} />
      )}
      <ActivityAdmin />
    </div>
  )
}
