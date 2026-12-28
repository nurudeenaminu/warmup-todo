import type { Session } from '@supabase/supabase-js'
import { StrictMode, useEffect, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { Lists } from './Lists'
import { supabase } from './supabase'
import './style.css'
import { ThemeToggle } from './ThemeToggle'
import { Guide } from './Guide'

// Username accounts are stored as addresses on this domain. No mail is ever sent to them.
const USERNAME_DOMAIN = '@users.warmup-todo.pages.dev'

function Auth() {
  const [signup, setSignup] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const id = email.trim().toLowerCase()
    if (!id || !password) return setError('Enter both a username or email and a password.')
    if (!id.includes('@') && !/^[a-z0-9_.-]{3,30}$/.test(id)) return setError('Usernames are 3 to 30 letters, numbers, dots, dashes or underscores.')
    if (signup && password.length < 8) return setError('Use at least 8 characters for your password.')
    setBusy(true)
    setError('')
    const creds = { email: id.includes('@') ? id : id + USERNAME_DOMAIN, password }
    const { data, error } = signup ? await supabase.auth.signUp(creds) : await supabase.auth.signInWithPassword(creds)
    setBusy(false)
    if (!error) {
      if (!data.session) setError('No session was started. This email may already be registered or still need confirmation.')
      return
    }
    if (/already registered/i.test(error.message)) setError('That account already exists. Log in instead.')
    else if (/invalid login/i.test(error.message)) setError('Wrong username, email or password.')
    else setError(error.message)
  }

  return (
    <main className="auth">
      <div className="intro">
        <h1>Tick</h1>
        <p>Write it down. Tick it off. Find it on any device.</p>
        <ul aria-hidden="true">
          <li className="ticked">Create your account</li>
          <li>Name your first list</li>
          <li>Tick off one thing</li>
        </ul>
      </div>
      <div className="panel">
      <h2>{signup ? 'Create your account' : 'Welcome back'}</h2>
      <form onSubmit={submit} noValidate>
        <label>Username or email<input autoComplete="username" autoCapitalize="none" value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label>Password<input type={show ? 'text' : 'password'} autoComplete={signup ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} /></label>
        <button type="button" className="link" aria-pressed={show} onClick={() => setShow(!show)}>Show password</button>
        {error && <p className="error" role="alert">{error}</p>}
        <button disabled={busy}>{signup ? 'Sign up' : 'Log in'}</button>
      </form>
      {(['google', 'github'] as const).map(provider => (
        <button key={provider} className="oauth" onClick={async () => {
          const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: window.location.origin } })
          if (error) setError('That sign-in could not start. Try again.')
        }}>Continue with {provider === 'google' ? 'Google' : 'GitHub'}</button>
      ))}
      <button className="link" onClick={() => { setSignup(!signup); setError('') }}>
        {signup ? 'I already have an account' : 'Create a new account'}
      </button>
      </div>
    </main>
  )
}

function App() {
  const [session, setSession] = useState<Session | null>()
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  const [hash, setHash] = useState(window.location.hash)
  useEffect(() => {
    const onHash = () => setHash(window.location.hash)
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  if (session === undefined) return <p className="loading">Loading…</p>
  return (
    <>
      <ThemeToggle />
      {hash === '#guide' ? <Guide /> : session ? <Lists key={session.user.id} userId={session.user.id} email={(session.user.email ?? '').replace(USERNAME_DOMAIN, '')} /> : <Auth />}
      <footer>Built by Group 69 · <a href="/privacy">Privacy policy</a></footer>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
