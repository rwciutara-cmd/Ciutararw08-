import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { appUrl, sb, type Profile, type Role } from './lib'
type Auth = { loading: boolean; uid: string | null; profile: Profile | null; roles: Role[]; error: string; reload: () => Promise<void>; login: () => void; logout: () => Promise<void> }
const Ctx = createContext<Auth>(null!)
export const useAuth = () => useContext(Ctx)
export function AuthProvider({ children }: { children: ReactNode }) {
  const [uid, setUid] = useState<string | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [roles, setRoles] = useState<Role[]>([])
  const [loading, setLoading] = useState(!!sb)
  const [error, setError] = useState('')
  async function load(id: string | null) {
    if (!sb || !id) { setProfile(null); setRoles([]); setLoading(false); return }
    const [p, r] = await Promise.all([sb.from('profiles').select('*').eq('id', id).maybeSingle(), sb.from('user_roles').select('*').eq('user_id', id)])
    setError(p.error?.message ?? r.error?.message ?? '')
    setProfile(p.data); setRoles(p.data?.status === 'approved' ? r.data ?? [] : []); setLoading(false)
  }
  useEffect(() => {
    if (!sb) return
    const { data } = sb.auth.onAuthStateChange((event, s) => {
      const id = s?.user.id ?? null
      setUid(id)
      // ditunda agar tidak memanggil Supabase di dalam callback auth
      setTimeout(() => {
        load(id)
        if (event === 'SIGNED_IN' && !sessionStorage.getItem('login-dicatat')) {
          sessionStorage.setItem('login-dicatat', '1'); sb!.rpc('log_auth_event', { p_event: 'LOGIN' }).then()
        }
      }, 0)
    })
    return () => data.subscription.unsubscribe()
  }, [])
  const login = () => { sb?.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + appUrl('akun') } }) }
  const logout = async () => { await sb?.rpc('log_auth_event', { p_event: 'LOGOUT' }); sessionStorage.removeItem('login-dicatat'); await sb?.auth.signOut() }
  return <Ctx.Provider value={{ loading, uid, profile, roles, error, reload: () => load(uid), login, logout }}>{children}</Ctx.Provider>
}
