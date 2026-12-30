import { PGlite } from '@electric-sql/pglite'
import fs from 'node:fs'
const db = new PGlite()
// tiruan minimal lingkungan Supabase
await db.exec(`create role anon; create role authenticated; create schema auth;
create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true),'')::uuid $$;
grant usage on schema auth, public to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;`)
await db.exec(fs.readFileSync(new URL('./001_tahap1.sql', import.meta.url), 'utf8'))
const id = n => `00000000-0000-0000-0000-00000000000${n}`
const [owner, rw, rt19, warga20, baru, dkm] = [1,2,3,4,5,6].map(id)
for (const u of [owner, rw, rt19, warga20, baru, dkm]) await db.query('insert into auth.users values ($1,$2,$3)', [u, u.slice(-1)+'@x.id', {full_name:'Uji'}])
await db.exec(`update profiles set status='approved', rt=19; update profiles set rt=20 where id='${warga20}'; update profiles set status='pending' where id='${baru}';
insert into user_roles values ('${owner}','super_owner',null),('${rw}','admin_rw',null),('${rt19}','admin_rt',19),('${dkm}','admin_dkm',null);`)
async function as(u, sql) {
  await db.exec(`set role ${u ? 'authenticated' : 'anon'}; select set_config('app.uid','${u ?? ''}',false)`)
  try { return (await db.query(sql)).rows } finally { await db.exec('reset role') }
}
let pass = 0, fail = 0
const ok = (name, c) => { c ? pass++ : fail++; console.log(c ? 'LULUS' : 'GAGAL', name) }
const denied = async (name, u, sql) => { try { const r = await as(u, sql); ok(name, /^(update|delete)/i.test(sql) && r.length === 0) } catch { ok(name, true) } }
const post = (s, rt, a, pub=false) => `insert into posts(section,kind,rt,title,is_public,author) values ('${s}','pengumuman',${rt},'Judul uji',${pub},'${a}')`

await as(rw, post('umum','null',rw,true)); await as(rt19, post('rt',19,rt19)); await as(dkm, post('phbi','null',dkm))
ok('publik hanya melihat konten publik', (await as(null,'select * from posts')).length === 1)
ok('warga RT20 tidak melihat konten RT19', (await as(warga20,`select * from posts where section='rt'`)).length === 0)
ok('akun menunggu hanya melihat konten publik', (await as(baru,'select * from posts')).length === 1)
await denied('publik tidak dapat membaca profil', null, 'select * from profiles')
await denied('publik tidak dapat menambah konten', null, post('umum','null',rw))
await denied('warga tidak dapat menambah konten', warga20, post('umum','null',warga20))
await denied('admin RT19 tidak dapat mengisi RT20', rt19, post('rt',20,rt19))
await denied('admin RT tidak dapat mengisi pengumuman RW', rt19, post('umum','null',rt19))
await denied('admin DKM tidak dapat mengisi Pemuda', dkm, post('pemuda','null',dkm))
ok('warga hanya melihat profilnya', (await as(warga20,'select * from profiles')).length === 1)
ok('admin RT19 tidak melihat profil RT20', (await as(rt19,`select * from profiles where rt=20`)).length === 0)
await denied('warga tidak dapat menyetujui diri sendiri', baru, `update profiles set status='approved' returning *`)
await denied('warga tidak dapat memberi peran', warga20, `select set_role('${warga20}','admin_rw',null,true)`)
await denied('admin RW tidak dapat memberi peran', rw, `select set_role('${warga20}','admin_rw',null,true)`)
await denied('admin RT tidak dapat menyetujui akun', rt19, `select set_account_status('${baru}','approved')`)
await denied('admin RW tidak dapat menonaktifkan Super Owner', rw, `select set_account_status('${owner}','disabled')`)
await denied('publik tidak dapat memanggil fungsi admin', null, `select set_account_status('${baru}','approved')`)
await denied('admin RW tidak dapat membaca audit log', rw, 'delete from audit_logs returning *')
ok('audit log kosong bagi admin RW', (await as(rw,'select * from audit_logs')).length === 0)
ok('Super Owner membaca audit log', (await as(owner,'select * from audit_logs')).length > 0)
await denied('Super Owner tidak dapat menghapus audit log', owner, 'delete from audit_logs')
try { await db.exec('delete from audit_logs'); ok('pemicu mengunci audit log', false) } catch { ok('pemicu mengunci audit log', true) }
await as(baru, `select update_my_profile('Warga Baru','0800',21)`)
await as(rw, `select set_account_status('${baru}','approved')`)
ok('alur daftar lalu disetujui', (await as(baru,'select status from profiles'))[0].status === 'approved')
await denied('warga disetujui tidak bisa pindah RT sendiri', baru, `select update_my_profile('Warga Baru','0800',22)`)
await as(owner, `select set_role('${warga20}','admin_pemuda',null,true)`)
await as(rw, `select log_auth_event('LOGIN')`)
ok('statistik Super Owner', (await as(owner,`select owner_stats('day') s`))[0].s.pengguna === 6)
await as(owner, `select set_account_status('${rt19}','disabled')`)
await denied('admin nonaktif kehilangan hak', rt19, post('rt',19,rt19))
await as(owner, `select set_account_status('${rt19}','approved')`)
ok('pemulihan akun', (await as(rt19, `select manages_rt(19) m`))[0].m === true)
await as(dkm, 'select delete_my_account()')
ok('hapus akun, konten tetap ada', (await db.query('select * from profiles')).rows.length === 5 && (await db.query('select * from posts')).rows.length === 3)
console.log(`\n${pass} lulus, ${fail} gagal`); process.exit(fail ? 1 : 0)
