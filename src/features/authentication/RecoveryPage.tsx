import { useState, type FormEvent } from 'react'
import { AuthShell } from './AuthShell'
import { Button } from '../../components/ui/Button'
import { api } from '../../services/api'

export function RecoveryPage() {
  const [universityId, setUniversityId] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = await api.recovery(universityId, code)
      sessionStorage.setItem('univault_password_reset_token', data.resetToken)
      window.history.pushState(null, '', '/reset')
      window.dispatchEvent(new PopStateEvent('popstate'))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset verification failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Reset your password">
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm leading-6 text-[#737373]">
          Enter your University ID and the current six-digit code from Google Authenticator.
        </p>
        <label className="block text-sm font-semibold text-[#111111]">
          University ID
          <input
            value={universityId}
            onChange={(event) => setUniversityId(event.target.value)}
            className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] px-3 outline-none focus:border-[#16834A]"
            autoComplete="username"
            required
          />
        </label>
        <label className="block text-sm font-semibold text-[#111111]">
          Six-digit authenticator code
          <input
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] px-3 tracking-[0.3em] outline-none focus:border-[#16834A]"
            autoComplete="one-time-code"
            required
          />
        </label>
        <p className="text-xs leading-5 text-[#737373]">
          Lost your authenticator device or never enrolled? Contact a UniVault administrator for
          identity-verified account recovery. This flow cannot bypass authenticator verification.
        </p>
        {error && <p className="text-sm text-[#111111]" role="alert">{error}</p>}
        <Button type="submit" className="w-full" disabled={loading || code.length !== 6}>
          {loading ? 'Verifying...' : 'Verify and continue'}
        </Button>
        <button
          type="button"
          className="block w-full text-sm font-semibold text-[#16834A]"
          onClick={() => { window.location.hash = 'login' }}
        >
          Back to sign in
        </button>
      </form>
    </AuthShell>
  )
}
