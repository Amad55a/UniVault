import { useEffect, useState, type FormEvent } from 'react'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { api } from '../../services/api'

type VerificationResult = {
  status: 'valid' | 'revoked' | 'not_found'
  verificationId?: string
  certificate?: {
    title: string
    issuer: string
    issueDate?: string | null
    verifiedAt?: string | null
    studentName?: string
    faculty?: string
    serialNumber?: string | null
  }
}

export function PublicVerificationPage() {
  const pathId = window.location.pathname.match(/^\/verify-certificate\/([^/]+)$/)?.[1]
  const initialId = pathId ? decodeURIComponent(pathId) : new URLSearchParams(window.location.search).get('certificateId') ?? ''
  const [verificationId, setVerificationId] = useState(initialId)
  const [result, setResult] = useState<VerificationResult | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!initialId) return
    setLoading(true)
    api.verifyPublicCertificate(initialId).then(setResult).catch((err: unknown) => {
      setError(err instanceof Error ? err.message : 'Unable to verify this certificate.')
    }).finally(() => setLoading(false))
  }, [initialId])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      const response = await api.verifyPublicCertificate(verificationId.trim())
      setResult(response)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to verify this certificate.')
      setResult(null)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#f5f5f5] px-4 py-12">
      <div className="mx-auto max-w-xl">
        <a href="/" className="text-sm font-semibold text-[#16834A] hover:underline">UniVault</a>
        <Card className="mt-5 p-6 sm:p-8">
          <h1 className="text-2xl font-bold text-[#111111]">Certificate verification</h1>
          <p className="mt-2 text-sm leading-6 text-[#737373]">
            Check whether a certificate was officially issued by the university. Only approved
            public certificate details are shown.
          </p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block text-sm font-semibold text-[#111111]">
              Verification ID
              <input
                value={verificationId}
                onChange={(event) => setVerificationId(event.target.value)}
                className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] px-3 outline-none focus:border-[#16834A]"
                placeholder="UV-..."
                autoComplete="off"
                required
              />
            </label>
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <Button type="submit" disabled={loading}>
              {loading ? 'Checking...' : 'Verify certificate'}
            </Button>
          </form>

          {result && (
            <section aria-live="polite" className="mt-6 rounded-xl border border-[#e7e7e7] bg-[#fafafa] p-5">
              <p className={`text-sm font-bold uppercase tracking-wide ${result.status === 'valid' ? 'text-[#16834A]' : 'text-[#b42318]'}`}>
                {result.status === 'valid' ? 'Valid official certificate' : result.status === 'revoked' ? 'Certificate revoked' : 'Certificate not found'}
              </p>
              {result.certificate && (
                <dl className="mt-4 space-y-3 text-sm">
                  <div>
                    <dt className="text-xs font-semibold uppercase text-[#737373]">Verification ID</dt>
                    <dd className="mt-1 break-all font-mono text-[#111111]">{result.verificationId}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase text-[#737373]">Certificate type</dt>
                    <dd className="mt-1 font-semibold text-[#111111]">{result.certificate.title}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase text-[#737373]">Issuer</dt>
                    <dd className="mt-1 text-[#111111]">{result.certificate.issuer}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase text-[#737373]">Issue date</dt>
                    <dd className="mt-1 text-[#111111]">{result.certificate.issueDate ? new Date(result.certificate.issueDate).toLocaleDateString() : 'Not provided'}</dd>
                  </div>
                  {result.certificate.studentName && <div><dt className="text-xs font-semibold uppercase text-[#737373]">Student</dt><dd className="mt-1 text-[#111111]">{result.certificate.studentName}</dd></div>}
                  {result.certificate.faculty && <div><dt className="text-xs font-semibold uppercase text-[#737373]">College / Faculty</dt><dd className="mt-1 text-[#111111]">{result.certificate.faculty}</dd></div>}
                  {result.certificate.serialNumber && <div><dt className="text-xs font-semibold uppercase text-[#737373]">Serial number</dt><dd className="mt-1 text-[#111111]">{result.certificate.serialNumber}</dd></div>}
                </dl>
              )}
              {result.status === 'revoked' && result.verificationId && (
                <p className="mt-4 text-xs text-[#737373]">Verification ID: <span className="font-mono">{result.verificationId}</span></p>
              )}
            </section>
          )}
        </Card>
      </div>
    </main>
  )
}
