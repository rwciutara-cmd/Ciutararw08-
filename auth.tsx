import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { appUrl, sb, type Profile, type Role } from './lib'
type Auth = { loading: boolean; uid: string | null; profile: Profile | null; roles: Role[]; error: string; reload: () => Promise<void>; login: () => Promise<void>; logout: () => Promise<void> }
const Ctx = createContext<Auth>(null!)
export const useAuth = () => useContext(Ctx)
export function AuthProvider({ children }: { children: ReactNode }) {
  const [uid, setUid] = useState<string | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [roles, setRoles] = useState<Role[]>([])
  const [loading, setLoading] = useState(!!sb)
  const [error, setError] = useState('')
  const request = useRef(0)
  async function load(id: string | null) {
    const current = ++request.current
    if (!sb || !id) {
      setProfile(null); setRoles([]); setError(''); setLoading(false)
      return
    }
    setLoading(true)
    try {
      const [p, r] = await Promise.all([
        sb.from('profiles').select('*').eq('id', id).maybeSingle(),
        sb.from('user_roles').select('*').eq('user_id', id)
      ])
      if (current !== request.current) return
      setError(p.error?.message ?? r.error?.message ?? '')
      setProfile(p.error ? null : p.data)
      setRoles(!p.error && !r.error && p.data?.status === 'approved' ? r.data ?? [] : [])
    } catch (e) {
      if (current !== request.current) return
      setProfile(null)
      setRoles([])
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      if (current === request.current) setLoading(false)
    }
  }
  useEffect(() => {
    if (!sb) return
    let active = true
    const { data } = sb.auth.onAuthStateChange((event, s) => {
      const id = s?.user.id ?? null
      setUid(id)
      setLoading(true)
      setError('')
      // ditunda agar tidak memanggil Supabase di dalam callback auth
      setTimeout(() => {
        if (!active) return
        void load(id)
        const key = id ? `login-dicatat:${id}` : ''
        if (event === 'SIGNED_IN' && id && !sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, '1')
          void (async () => {
            try {
              const { error: logError } = await sb!.rpc('log_auth_event', { p_event: 'LOGIN' })
              if (logError) setError(`Gagal mencatat login: ${logError.message}`)
            } catch (e) {
              setError(`Gagal mencatat login: ${e instanceof Error ? e.message : String(e)}`)
            }
          })()
        }
      }, 0)
    })
    return () => { active = false; request.current++; data.subscription.unsubscribe() }
  }, [])
  const login = async () => {
    if (!sb) return
    try {
      const { error: loginError } = await sb.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: location.origin + appUrl('akun') }
      })
      if (loginError) setError(`Login Google gagal: ${loginError.message}`)
    } catch (e) {
      setError(`Login Google gagal: ${e instanceof Error ? e.message : String(e)}`)
    }
  }
  const logout = async () => {
    if (!sb) return
    const id = uid
    let message = ''
    try {
      const { error: logError } = await sb.rpc('log_auth_event', { p_event: 'LOGOUT' })
      if (logError) message = `Gagal mencatat logout: ${logError.message}`
    } catch (e) {
      message = `Gagal mencatat logout: ${e instanceof Error ? e.message : String(e)}`
    }
    if (id) sessionStorage.removeItem(`login-dicatat:${id}`)
    try {
      const { error: logoutError } = await sb.auth.signOut()
      if (logoutError) message = `Logout gagal: ${logoutError.message}`
    } catch (e) {
      message = `Logout gagal: ${e instanceof Error ? e.message : String(e)}`
    }
    if (message) setError(message)
  }
  return <Ctx.Provider value={{ loading, uid, profile, roles, error, reload: () => load(uid), login, logout }}>{children}</Ctx.Provider>
}
