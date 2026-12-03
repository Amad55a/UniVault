import { useEffect, useState, type FormEvent } from 'react'
import { AuthShell } from './AuthShell'
import { Button } from '../../components/ui/Button'
import { api } from '../../services/api'

function navigateToUserDashboard(roles: string[]) {
  const path = roles.includes('Administrator')
    ? '/admin'
    : roles.includes('University Staff')
      ? '/staff'
      : '/student'
  window.location.assign(path)
}

export function MfaPage() {
  const [code, setCode] = useState('')
  const [qrCode, setQrCode] = useState('')
  const [manualKey, setManualKey] = useState('')
  const [setupRequired, setSetupRequired] = useState<boolean | null>(null)
  const [authenticatedRoles, setAuthenticatedRoles] = useState<string[] | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let active = true
    async function loadChallenge() {
      try {
        const challenge = await api.mfaChallenge()
        if (!active) return
        setSetupRequired(challenge.setupRequired)
        if (challenge.mfaAuthenticated) {
          const user = await api.me()
          if (active) setAuthenticatedRoles(user.roles ?? [])
          return
        }
        if (challenge.setupRequired) {
          const setup = await api.mfaEnroll()
          if (!active) return
          setQrCode(setup.qrCode || '')
          setManualKey(setup.manualKey || '')
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load authenticator setup')
      }
    }
    void loadChallenge()
    return () => {
      active = false
    }
  }, [])

  async function verify(event: FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      await api.mfaVerify(code)
      const user = await api.me()
      setAuthenticatedRoles(user.roles ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed')
    } finally {
      setLoading(false)
    }
  }

  if (setupRequired === null) {
    return (
      <AuthShell title="Authenticator verification">
        {error ? (
          <div className="space-y-4">
            <p className="text-sm text-[#111111]" role="alert">{error}</p>
            <Button className="w-full" onClick={() => { window.location.hash = 'login' }}>
              Return to sign in
            </Button>
          </div>
        ) : (
          <p className="text-center text-sm text-[#737373]">Checking your account security...</p>
        )}
      </AuthShell>
    )
  }

  if (authenticatedRoles) {
    return (
      <AuthShell title={setupRequired ? 'Authenticator enrolled' : 'Verification successful'}>
        <p className="text-center text-sm leading-6 text-[#737373]">
          {setupRequired
            ? 'Google Authenticator is now protecting your UniVault account.'
            : 'Your sign-in has been verified.'}
        </p>
        <Button className="mt-5 w-full" onClick={() => navigateToUserDashboard(authenticatedRoles)}>
          Continue to UniVault
        </Button>
      </AuthShell>
    )
  }

  return (
    <AuthShell title={setupRequired ? 'Set up Google Authenticator' : 'Verify your identity'}>
      {setupRequired && (
        <div className="mb-5 space-y-4 text-center">
          <p className="text-sm leading-6 text-[#737373]">
            Install Google Authenticator, choose to add an account, and scan this QR code.
            Authenticator codes refresh every 30 seconds.
          </p>
          {qrCode && (
            <img src={qrCode} alt="Google Authenticator setup QR code" className="mx-auto h-48 w-48 object-contain" />
          )}
          {manualKey && (
            <div className="rounded-lg border border-[#e7e7e7] bg-[#f5f5f5] p-3 text-left">
              <p className="text-xs font-semibold text-[#525252]">Can’t scan? Enter this setup key manually:</p>
              <code className="mt-2 block break-all text-sm font-bold tracking-wider text-[#111111]">
                {manualKey}
              </code>
            </div>
          )}
        </div>
      )}
      {!setupRequired && (
        <p className="mb-5 text-sm leading-6 text-[#737373]">
          Enter the current six-digit code from Google Authenticator.
        </p>
      )}
      <form onSubmit={verify} className="space-y-4">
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
        {error && <p className="text-sm text-[#111111]" role="alert">{error}</p>}
        <Button type="submit" className="w-full" disabled={loading || code.length !== 6 || (setupRequired && !manualKey)}>
          {loading ? 'Verifying...' : setupRequired ? 'Verify and finish setup' : 'Verify and sign in'}
        </Button>
      </form>
    </AuthShell>
  )
}
