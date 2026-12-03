import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, LockKeyhole, ShieldCheck, ArrowLeft } from 'lucide-react'
import { UniVaultLogo } from '../../components/ui/UniVaultLogo'
import { Button } from '../../components/ui/Button'
import { api } from '../../services/api'

const benefits = [
  ['Secure Document Management', 'Protect important academic documents.'],
  ['Trusted Academic Records', 'Access official university records and documents.'],
  ['Online Document Services', 'Request, track, and receive approved documents securely.'],
]

export function LoginPage() {
  const [universityId, setUniversityId] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      await api.login(universityId, password, rememberMe)
      window.location.hash = 'mfa'
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.')
    } finally {
      setLoading(false)
    }
  }

  function navigateToHome(e: React.MouseEvent) {
    e.preventDefault()
    window.history.pushState(null, '', '/')
    window.dispatchEvent(new PopStateEvent('popstate'))
  }

  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-[46%_54%]">
      <section className="flex min-h-screen items-center justify-center px-5 py-8 sm:px-10 lg:px-14">
        <div className="w-full max-w-[430px]">
          {/* Back to Home link */}
          <a
            href="/"
            onClick={navigateToHome}
            className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#737373] transition-colors hover:text-[#16834A]"
          >
            <ArrowLeft size={14} />
            <span>Back to UniVault Home</span>
          </a>

          <div>
            <a href="/" onClick={navigateToHome} className="inline-block" aria-label="UniVault Home">
              <UniVaultLogo variant="horizontal-black" width={184} height={49} alt="UniVault" />
            </a>
          </div>

          <div className="mt-8">
            <p className="mb-2 text-sm font-semibold text-[#16834A]">Secure university portal</p>
            <h1 className="text-3xl font-bold tracking-tight text-[#111111] sm:text-4xl">Welcome Back</h1>
            <p className="mt-3 text-sm leading-6 text-[#737373]">
              Sign in to access your university document workspace.
            </p>
          </div>

          <form onSubmit={submit} className="mt-8 space-y-5">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-[#111111]">University ID</span>
              <input
                type="text"
                value={universityId}
                onChange={(event) => setUniversityId(event.target.value)}
                className="h-12 w-full rounded-lg border border-[#d4d4d4] bg-white px-4 text-sm outline-none transition focus:border-[#16834A] focus:ring-2 focus:ring-[#16834A]/15"
                placeholder="e.g. UV-1234"
                autoComplete="username"
                required
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-[#111111]">Password</span>
              <div className="relative">
                <LockKeyhole className="absolute left-4 top-1/2 -translate-y-1/2 text-[#737373]" size={18} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="h-12 w-full rounded-lg border border-[#d4d4d4] bg-white px-11 pr-12 text-sm outline-none transition focus:border-[#16834A] focus:ring-2 focus:ring-[#16834A]/15"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#737373] hover:text-[#16834A]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            <div className="flex items-center justify-between gap-4">
              <label className="flex items-center gap-2 text-sm text-[#525252]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                  className="h-4 w-4 accent-[#16834A]"
                />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => {
                  window.location.hash = 'recovery'
                }}
                className="text-sm font-semibold text-[#16834A] hover:underline"
              >
                Forgot password?
              </button>
            </div>

            {error && (
              <p
                className="rounded-lg border border-[#d4d4d4] bg-[#f5f5f5] px-4 py-3 text-sm text-[#111111]"
                role="alert"
              >
                {error}
              </p>
            )}

            <Button
              type="submit"
              className="h-12 w-full text-base"
              disabled={loading || !universityId || !password}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <footer className="mt-9 border-t border-[#eeeeee] pt-5 text-center text-xs text-[#737373]">
            © UniVault – University Document Management System.
          </footer>
        </div>
      </section>

      <section className="relative hidden min-h-screen overflow-hidden bg-[#111111] px-10 py-12 text-white lg:flex lg:items-center lg:justify-center xl:px-16">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full border-[42px] border-[#16834A]/20" />
        <div className="absolute -bottom-32 left-12 h-80 w-80 rotate-12 border border-white/10" />
        <div className="absolute bottom-16 right-10 h-28 w-28 rotate-45 bg-[#16834A]/10" />

        <div className="relative z-10 max-w-[620px]">
          <div className="mb-10 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
            <ShieldCheck size={34} className="text-[#16834A]" />
          </div>
          <h2 className="max-w-[560px] text-4xl font-bold leading-tight tracking-tight xl:text-5xl">
            Your Academic Journey,<br />
            <span className="text-[#16834A]">Securely Managed.</span>
          </h2>
          <p className="mt-6 max-w-[570px] text-base leading-7 text-white/70">
            UniVault securely stores university documents, supports official document requests,
            and helps verify credentials through trusted university records.
          </p>
          <div className="mt-10 grid gap-3">
            {benefits.map(([title, description]) => (
              <div key={title} className="flex items-start gap-4 border-t border-white/10 py-4">
                <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-sm bg-[#16834A]" />
                <div>
                  <p className="font-semibold text-white">{title}</p>
                  <p className="mt-1 text-sm text-white/55">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
