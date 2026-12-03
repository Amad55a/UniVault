import { useEffect, useState, type FormEvent } from 'react'
import { AppShell } from '../../layouts/AppShell'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { api } from '../../services/api'

export function SecuritySettingsPage({ role = 'Account security' }: { role?: string }) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [currentAuthenticatorCode, setCurrentAuthenticatorCode] = useState('')
  const [replacementCode, setReplacementCode] = useState('')
  const [qrCode, setQrCode] = useState('')
  const [manualKey, setManualKey] = useState('')
  const [authenticatorMessage, setAuthenticatorMessage] = useState('')
  const [authenticatorError, setAuthenticatorError] = useState('')
  const [authenticatorLoading, setAuthenticatorLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (window.location.hash === '#authenticator') {
      document.getElementById('authenticator')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setMessage('')
    setError('')
    try {
      await api.changePassword(currentPassword, newPassword)
      setMessage('Password changed. Existing sessions have been invalidated.')
      setCurrentPassword('')
      setNewPassword('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to change password')
    }
  }

  async function startAuthenticatorReset(event: FormEvent) {
    event.preventDefault()
    setAuthenticatorError('')
    setAuthenticatorMessage('')
    setAuthenticatorLoading(true)
    try {
      const setup = await api.mfaReset(currentAuthenticatorCode)
      setQrCode(setup.qrCode)
      setManualKey(setup.manualKey)
      setCurrentAuthenticatorCode('')
    } catch (err) {
      setAuthenticatorError(err instanceof Error ? err.message : 'Unable to start authenticator replacement')
    } finally {
      setAuthenticatorLoading(false)
    }
  }

  async function confirmAuthenticatorReset(event: FormEvent) {
    event.preventDefault()
    setAuthenticatorError('')
    setAuthenticatorMessage('')
    setAuthenticatorLoading(true)
    try {
      await api.mfaVerify(replacementCode)
      setQrCode('')
      setManualKey('')
      setReplacementCode('')
      setAuthenticatorMessage('Google Authenticator has been replaced successfully. The previous authenticator is no longer valid.')
    } catch (err) {
      setAuthenticatorError(err instanceof Error ? err.message : 'Unable to verify the new authenticator')
    } finally {
      setAuthenticatorLoading(false)
    }
  }

  return (
    <AppShell role={role}>
      <div className="mx-auto max-w-xl">
        <Card className="p-6">
          <h1 className="text-xl font-bold text-[#111111]">Account security</h1>
          <form onSubmit={submit} className="mt-5 space-y-4">
            <label className="block text-sm font-semibold text-[#111111]">
              Current password
              <input
                type="password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] px-3 outline-none focus:border-[#16834A]"
                required
              />
            </label>
            <label className="block text-sm font-semibold text-[#111111]">
              New password
              <input
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] px-3 outline-none focus:border-[#16834A]"
                required
              />
            </label>
            {message && <p className="text-sm text-[#111111]">{message}</p>}
            {error && <p className="text-sm text-[#111111]" role="alert">{error}</p>}
            <Button type="submit">Change password</Button>
          </form>
        </Card>
        <Card id="authenticator" className="mt-5 scroll-mt-24 p-6">
          <h2 className="text-lg font-bold text-[#111111]">Google Authenticator</h2>
          {!qrCode ? (
            <form onSubmit={startAuthenticatorReset} className="mt-4 space-y-4">
              <p className="text-sm leading-6 text-[#737373]">
                To replace your authenticator, first verify a current code from your existing device.
                If you have lost it, contact a UniVault administrator for identity-verified recovery.
              </p>
              <label className="block text-sm font-semibold text-[#111111]">
                Current six-digit code
                <input
                  value={currentAuthenticatorCode}
                  onChange={(event) => setCurrentAuthenticatorCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] px-3 tracking-[0.3em] outline-none focus:border-[#16834A]"
                  autoComplete="one-time-code"
                  required
                />
              </label>
              <Button type="submit" disabled={authenticatorLoading || currentAuthenticatorCode.length !== 6}>
                {authenticatorLoading ? 'Verifying...' : 'Start authenticator replacement'}
              </Button>
            </form>
          ) : (
            <form onSubmit={confirmAuthenticatorReset} className="mt-4 space-y-4">
              <p className="text-sm leading-6 text-[#737373]">
                Scan the QR code with Google Authenticator. Your existing authenticator remains active
                until this new setup is verified.
              </p>
              <img src={qrCode} alt="New Google Authenticator setup QR code" className="mx-auto h-48 w-48 object-contain" />
              <div className="rounded-lg border border-[#e7e7e7] bg-[#f5f5f5] p-3">
                <p className="text-xs font-semibold text-[#525252]">Manual setup key</p>
                <code className="mt-2 block break-all text-sm font-bold tracking-wider text-[#111111]">{manualKey}</code>
              </div>
              <label className="block text-sm font-semibold text-[#111111]">
                Code from your new authenticator
                <input
                  value={replacementCode}
                  onChange={(event) => setReplacementCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] px-3 tracking-[0.3em] outline-none focus:border-[#16834A]"
                  autoComplete="one-time-code"
                  required
                />
              </label>
              <Button type="submit" disabled={authenticatorLoading || replacementCode.length !== 6}>
                {authenticatorLoading ? 'Verifying...' : 'Verify and replace authenticator'}
              </Button>
            </form>
          )}
          {authenticatorMessage && <p className="mt-4 text-sm text-[#16834A]" role="status">{authenticatorMessage}</p>}
          {authenticatorError && <p className="mt-4 text-sm text-[#111111]" role="alert">{authenticatorError}</p>}
        </Card>
      </div>
    </AppShell>
  )
}
