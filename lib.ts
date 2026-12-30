import { createClient } from '@supabase/supabase-js'
const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const sb = url && key ? createClient(url, key) : null
export const appUrl = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`
export const assetUrl = (path: string | null | undefined) => {
  const value = path || 'og.jpg'
  if (/^(https?:)?\/\//i.test(value)) return value
  const normalized = value.replace(/^\/+/, '')
  const basePath = import.meta.env.BASE_URL.replace(/^\/+|\/+$/g, '')
  return basePath && normalized.startsWith(`${basePath}/`) ? `/${normalized}` : appUrl(normalized)
}
export const RTS = [19, 20, 21, 22]
export const ROLES: Record<string, string> = { super_owner: 'Super Owner', admin_rw: 'Admin RW', admin_rt: 'Admin RT', admin_dkm: 'Admin DKM', admin_pemuda: 'Admin Pemuda', admin_keuangan: 'Admin Keuangan', admin_dokumentasi: 'Admin Dokumentasi' }
export const SECTIONS: Record<string, string> = { umum: 'Informasi RW', rt: 'Informasi RT', phbn: 'PHBN', phbi: 'PHBI', dkm: 'DKM', pemuda: 'Pemuda', kebersihan: 'Kebersihan', pembangunan: 'Pembangunan', bansos: 'Bantuan Sosial', keuangan: 'Keuangan', dokumentasi: 'Dokumentasi', pelanggaran: 'Pelaporan Pelanggaran' }
export const STATUS: Record<string, string> = { pending: 'Menunggu persetujuan', approved: 'Disetujui', rejected: 'Ditolak', disabled: 'Dinonaktifkan' }
export type Profile = { id: string; email: string; full_name: string; phone: string | null; rt: number | null; status: keyof typeof STATUS }
export type Role = { user_id: string; role: string; rt: number | null }
export type Post = { id: string; section: string; kind: string; rt: number | null; title: string; body: string; event_at: string | null; location: string | null; is_public: boolean; created_at: string }
export const tgl = (s: string) => new Date(s).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' })
