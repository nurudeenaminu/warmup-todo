import type { Session } from '@supabase/supabase-js'
import { StrictMode, useEffect, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { Lists } from './Lists'
import { supabase } from './supabase'
import './style.css'

function Auth() {
  const [signup, setSignup] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!email.trim() || !password) return setError('Enter both an email and a password.')
    if (signup && password.length < 8) return setError('Use at least 8 characters for your password.')
    setBusy(true)
    setError('')
    const creds = { email: email.trim(), password }
    const { data, error } = signup ? await supabase.auth.signUp(creds) : await supabase.auth.signInWithPassword(creds)
    setBusy(false)
    if (!error) {
      if (!data.session) setError('No session was started. This email may already be registered or still need confirmation.')
      return
    }
    if (/already registered/i.test(error.message)) setError('That email already has an account. Log in instead.')
    else if (/invalid login/i.test(error.message)) setError('Wrong email or password.')
    else setError(error.message)
  }

  return (
    <main className="auth">
      <h1>Tick</h1>
      <p>{signup ? 'Create an account to start your lists.' : 'Log in to see your lists.'}</p>
      <form onSubmit={submit} noValidate>
        <label>Email<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label>Password<input type="password" autoComplete={signup ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button disabled={busy}>{signup ? 'Sign up' : 'Log in'}</button>
      </form>
      <button className="link" onClick={() => { setSignup(!signup); setError('') }}>
        {signup ? 'I already have an account' : 'Create a new account'}
      </button>
    </main>
  )
}

function App() {
  const [session, setSession] = useState<Session | null>()
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  if (session === undefined) return <p className="auth">Loading…</p>
  return session ? <Lists key={session.user.id} email={session.user.email ?? ''} /> : <Auth />
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
