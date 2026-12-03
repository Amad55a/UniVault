import { useState, type FormEvent } from 'react'
import { AuthShell } from './AuthShell'
import { Button } from '../../components/ui/Button'
import { api } from '../../services/api'

export function ResetPasswordPage() {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const resetToken = sessionStorage.getItem('univault_password_reset_token') || ''

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    if (password !== confirmation) {
      setError('The passwords do not match.')
      return
    }
    setLoading(true)
    try {
      await api.resetPassword(resetToken, password)
      sessionStorage.removeItem('univault_password_reset_token')
      setMessage('Password reset successfully. All existing sessions have been invalidated.')
      setPassword('')
      setConfirmation('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed')
    } finally {
      setLoading(false)
    }
  }

  if (!resetToken && !message) {
    return (
      <AuthShell title="Reset password">
        <p className="text-sm leading-6 text-[#737373]">
          Verify your University ID and authenticator code before setting a new password.
        </p>
        <Button className="mt-5 w-full" onClick={() => { window.location.hash = 'recovery' }}>
          Start password recovery
        </Button>
      </AuthShell>
    )
  }

  return (
    <AuthShell title={message ? 'Password updated' : 'Choose a new password'}>
      {message ? (
        <div>
          <p className="text-center text-sm leading-6 text-[#737373]">{message}</p>
          <Button className="mt-5 w-full" onClick={() => { window.location.hash = 'login' }}>
            Return to sign in
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-semibold text-[#111111]">
            New password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] px-3 outline-none focus:border-[#16834A]"
              autoComplete="new-password"
              required
            />
          </label>
          <label className="block text-sm font-semibold text-[#111111]">
            Confirm new password
            <input
              type="password"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] px-3 outline-none focus:border-[#16834A]"
              autoComplete="new-password"
              required
            />
          </label>
          {error && <p className="text-sm text-[#111111]" role="alert">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Updating password...' : 'Update password'}
          </Button>
        </form>
      )}
    </AuthShell>
  )
}
