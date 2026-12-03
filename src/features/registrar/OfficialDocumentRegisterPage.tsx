import { useEffect, useState, type FormEvent } from 'react'
import { FileCheck2, FileText, Search, X } from 'lucide-react'
import { AppShell } from '../../layouts/AppShell'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import {
  api,
  apiUrl,
  ApiError,
  type OfficialDocumentAcademicYear,
  type OfficialDocumentCategory,
  type OfficialDocumentItem,
  type OfficialDocumentStructure,
} from '../../services/api'

type Props = { role: 'University Staff' | 'Administrator'; view?: 'register' | 'verification' }
type DecisionStatus = 'verified_official' | 'rejected' | 'revoked'
type DecisionRequest = { document: OfficialDocumentItem; status: DecisionStatus }
type DocumentDetail = OfficialDocumentItem & {
  history: { action: string; actor: string | null; createdAt: string; metadata: Record<string, unknown> }[]
}

function messageForError(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Session expired. Sign in again to continue.'
    if (error.status === 403) return 'Access denied or official-document permission is missing.'
    if (error.status >= 500) return 'Server error while loading the document register. Try again later.'
  }
  return error instanceof Error ? error.message : fallback
}

function formatVerificationStatus(status: string) {
  return ({
    pending_verification: 'Pending University Verification',
    verified_official: 'Verified Official',
    rejected: 'Rejected',
    revoked: 'Revoked',
  } as Record<string, string>)[status] || status.replace(/_/g, ' ')
}

export function OfficialDocumentRegisterPage({ role, view = 'register' }: Props) {
  const [documents, setDocuments] = useState<OfficialDocumentItem[]>([])
  const [categories, setCategories] = useState<OfficialDocumentCategory[]>([])
  const [structure, setStructure] = useState<OfficialDocumentStructure | null>(null)
  const [academicYears, setAcademicYears] = useState<OfficialDocumentAcademicYear[]>([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [facultyId, setFacultyId] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [programId, setProgramId] = useState('')
  const [academicYearId, setAcademicYearId] = useState('')
  const [issueDate, setIssueDate] = useState('')
  const [status, setStatus] = useState(view === 'verification' ? 'pending_verification' : '')
  const [destination, setDestination] = useState('')
  const [detail, setDetail] = useState<DocumentDetail | null>(null)
  const [decision, setDecision] = useState<DecisionRequest | null>(null)
  const [decisionComments, setDecisionComments] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function loadDocuments(filters: Record<string, string> = {}) {
    setDocuments(await api.officialDocuments(filters))
  }

  useEffect(() => {
    let active = true
    Promise.all([
      api.officialDocumentCategories(),
      api.officialDocumentStructure(),
      api.officialDocumentAcademicYears(),
      api.officialDocuments(view === 'verification' ? { status: 'pending_verification' } : {}),
    ])
      .then(([loadedCategories, loadedStructure, loadedYears, loadedDocuments]) => {
        if (!active) return
        setCategories(loadedCategories)
        setStructure(loadedStructure)
        setAcademicYears(loadedYears)
        setDocuments(loadedDocuments)
      })
      .catch((err: unknown) => {
        if (active) setError(messageForError(err, 'Unable to load the official document register'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [view])

  async function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      await loadDocuments({
        search,
        category,
        facultyId,
        departmentId,
        programId,
        academicYearId,
        issueDate,
        status,
        destination,
      })
    } catch (err) {
      setError(messageForError(err, 'Unable to search the official document register'))
    } finally {
      setLoading(false)
    }
  }

  async function showDetails(documentId: string) {
    setError('')
    try {
      setDetail(await api.officialDocumentDetails(documentId))
    } catch (err) {
      setError(messageForError(err, 'Unable to load official document details'))
    }
  }

  function beginDecision(document: OfficialDocumentItem, nextStatus: DecisionStatus) {
    setDecision({ document, status: nextStatus })
    setDecisionComments('')
    setError('')
  }

  async function submitDecision(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!decision) return
    const { document, status: nextStatus } = decision
    const comments = decisionComments.trim()
    if (nextStatus !== 'verified_official' && !comments) {
      setError(`A ${nextStatus === 'rejected' ? 'rejection' : 'revocation'} reason is required.`)
      return
    }
    setBusyId(document.id)
    setError('')
    setNotice('')
    try {
      await api.updateOfficialDocumentStatus(
        document.id,
        nextStatus,
        nextStatus === 'verified_official' ? undefined : comments,
        nextStatus === 'verified_official' ? comments : undefined,
      )
      setNotice(`Document marked ${formatVerificationStatus(nextStatus)}.`)
      if (detail?.id === document.id) setDetail(await api.officialDocumentDetails(document.id))
      await loadDocuments({
        search,
        category,
        facultyId,
        departmentId,
        programId,
        academicYearId,
        issueDate,
        status,
        destination,
      })
      setDecision(null)
      setDecisionComments('')
    } catch (err) {
      setError(messageForError(err, 'Unable to update official document status'))
    } finally {
      setBusyId('')
    }
  }

  const departments = structure?.departments.filter((unit) => !facultyId || unit.parentId === facultyId) ?? []
  const programs = structure?.programs.filter((unit) => !departmentId || unit.parentId === departmentId) ?? []
  const activeCategories = categories.filter((item) => item.active)

  return (
    <AppShell role={role}>
      <div className="mx-auto max-w-7xl space-y-5">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-1 text-sm font-medium text-[#737373]">Official university repository</p>
            <h1 className="text-2xl font-bold tracking-tight text-[#111111] sm:text-3xl">{view === 'verification' ? 'Document verification' : 'Document register'}</h1>
            <p className="mt-2 text-sm text-[#737373]">{view === 'verification' ? 'Review pending official documents and inspect previous verification decisions within your authorized scope.' : 'Search and manage registered documents within your authorized university scope.'}</p>
          </div>
          <Button type="button" onClick={() => {
            const route = view === 'verification' ? '/staff/documents' : role === 'Administrator' ? '/admin/documents/upload' : '/staff/documents/upload'
            window.history.pushState(null, '', route)
            window.dispatchEvent(new PopStateEvent('popstate'))
          }}>{view === 'verification' ? 'Open document register' : 'Create official document'}</Button>
        </header>

        {(error || notice) && (
          <p className={`rounded-lg border px-4 py-3 text-sm ${error ? 'border-red-200 bg-red-50 text-red-800' : 'border-green-200 bg-green-50 text-green-900'}`} role={error ? 'alert' : 'status'}>
            {error || notice}
          </p>
        )}

        <Card className="p-5">
          <form onSubmit={applyFilters} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <label className="text-xs font-semibold text-[#404040] xl:col-span-2">
              Search title, reference or student University ID
              <span className="mt-1.5 flex h-10 items-center gap-2 rounded-lg border border-[#d4d4d4] px-3">
                <Search size={15} className="text-[#737373]" />
                <input value={search} onChange={(event) => setSearch(event.target.value)} className="w-full border-0 p-0 text-sm outline-none" />
              </span>
            </label>
            <label className="text-xs font-semibold text-[#404040]">
              Category
              <select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm">
                <option value="">All categories</option>
                {activeCategories.filter((item) => item.parentSlug).map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {categories.find((parent) => parent.slug === item.parentSlug)?.label}: {item.label}
                  </option>
                ))}
                {activeCategories.filter((item) => !item.parentSlug).map((item) => (
                  <option key={item.slug} value={item.slug}>{item.label}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-[#404040]">
              Faculty
              <select value={facultyId} onChange={(event) => {
                setFacultyId(event.target.value)
                setDepartmentId('')
                setProgramId('')
              }} className="mt-1.5 h-10 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm">
                <option value="">All faculties</option>
                {structure?.faculties.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-[#404040]">
              Department
              <select value={departmentId} onChange={(event) => {
                setDepartmentId(event.target.value)
                setProgramId('')
              }} className="mt-1.5 h-10 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm">
                <option value="">All departments</option>
                {departments.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-[#404040]">
              Academic program
              <select value={programId} onChange={(event) => setProgramId(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm">
                <option value="">All programs</option>
                {programs.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-[#404040]">
              Academic year
              <select value={academicYearId} onChange={(event) => setAcademicYearId(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm">
                <option value="">All academic years</option>
                {academicYears.map((year) => <option key={year.id} value={year.id}>{year.name}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-[#404040]">
              Issue date
              <input type="date" value={issueDate} onChange={(event) => setIssueDate(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-[#d4d4d4] px-3 text-sm" />
            </label>
            <label className="text-xs font-semibold text-[#404040]">
              Verification status
              <select value={status} onChange={(event) => setStatus(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm">
                <option value="">All statuses</option>
                <option value="pending_verification">Pending University Verification</option>
                <option value="verified_official">Verified Official</option>
                <option value="rejected">Rejected</option>
                <option value="revoked">Revoked</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-[#404040]">
              Destination
              <select value={destination} onChange={(event) => setDestination(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm">
                <option value="">All destinations</option>
                <option value="student_linked">Student linked</option>
                <option value="university_repository">University repository</option>
              </select>
            </label>
            <div className="flex items-end gap-2">
              <Button type="submit" disabled={loading}><Search size={15} /> Apply filters</Button>
              <Button type="button" variant="secondary" disabled={loading} onClick={() => {
                setSearch('')
                setCategory('')
                setFacultyId('')
                setDepartmentId('')
                setProgramId('')
                setAcademicYearId('')
                setIssueDate('')
                setStatus(view === 'verification' ? 'pending_verification' : '')
                setDestination('')
                const defaultFilters: Record<string, string> = view === 'verification' ? { status: 'pending_verification' } : {}
                void loadDocuments(defaultFilters).catch((err: unknown) => setError(messageForError(err, 'Unable to reload the register')))
              }}>Clear</Button>
            </div>
          </form>
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-center gap-2 border-b border-[#e7e7e7] px-5 py-4">
            <FileText size={18} className="text-[#16834A]" />
            <h2 className="font-bold text-[#111111]">{view === 'verification' ? 'Verification queue' : 'Registered documents'}</h2>
            {!loading && <span className="text-xs text-[#737373]">({documents.length})</span>}
          </div>
          {loading ? <p className="p-5 text-sm text-[#737373]">Loading official documents…</p> : documents.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-[#fafafa] text-xs text-[#737373]">
                  <tr>{['Document', 'Student', 'Academic unit', 'Category / year', 'Issue date', 'Status', 'Actions'].map((heading) => <th key={heading} className="px-4 py-3 font-semibold">{heading}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-[#f0f0f0]">
                  {documents.map((document) => (
                    <tr key={document.id} className="align-top">
                      <td className="px-4 py-3"><p className="font-semibold">{document.title}</p><p className="mt-1 text-xs text-[#737373]">{document.referenceNumber || 'No reference'} · {document.filename}</p></td>
                      <td className="px-4 py-3"><p>{document.destination === 'university_repository' ? 'University repository' : document.studentName}</p><p className="mt-1 text-xs text-[#737373]">{document.studentUniversityId || document.issuingDepartment}</p></td>
                      <td className="px-4 py-3 text-xs">{document.studentFaculty || '—'}<p className="mt-1 text-[#737373]">{document.department} · {document.program || '—'}</p></td>
                      <td className="px-4 py-3 text-xs">{document.categoryLabel}<p className="mt-1 text-[#737373]">{document.academicYear}</p></td>
                      <td className="px-4 py-3 text-xs">{document.issueDate || '—'}</td>
                      <td className="px-4 py-3 text-xs">{formatVerificationStatus(document.status)}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          <Button type="button" variant="secondary" className="h-8 px-2 text-xs" onClick={() => void showDetails(document.id)}>Details</Button>
                          {document.status === 'pending_verification' && document.canVerify && <>
                            <Button type="button" className="h-8 px-2 text-xs" disabled={busyId === document.id} onClick={() => beginDecision(document, 'verified_official')}>Verify Official</Button>
                            <Button type="button" variant="secondary" className="h-8 px-2 text-xs" disabled={busyId === document.id} onClick={() => beginDecision(document, 'rejected')}>Reject</Button>
                          </>}
                          {document.status === 'pending_verification' && !document.canVerify && document.verificationActionReason && <span className="max-w-40 text-[11px] text-[#737373]">{document.verificationActionReason}</span>}
                          {document.status === 'verified_official' && document.canVerify && <Button type="button" variant="secondary" className="h-8 px-2 text-xs" disabled={busyId === document.id} onClick={() => beginDecision(document, 'revoked')}>Revoke</Button>}
                          {['pending_verification', 'verified_official'].includes(document.status) && <a className="inline-flex h-8 items-center gap-1 px-2 text-xs font-semibold text-[#16834A] hover:underline" href={apiUrl(`/official-documents/${encodeURIComponent(document.id)}/download`)}><FileCheck2 size={13} />Download</a>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="p-5 text-sm text-[#737373]">No official documents are available for the selected filters and authorized scope.</p>}
        </Card>
      </div>

      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setDetail(null)
        }}>
          <section role="dialog" aria-modal="true" aria-labelledby="official-document-detail-title" className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-xl">
            <header className="flex items-start justify-between border-b border-[#e7e7e7] p-5">
              <div><h2 id="official-document-detail-title" className="text-lg font-bold">{detail.title}</h2><p className="mt-1 text-xs text-[#737373]">{detail.referenceNumber} · {formatVerificationStatus(detail.status)}</p></div>
              <button type="button" aria-label="Close document details" onClick={() => setDetail(null)} className="rounded-md p-2 text-[#737373] hover:bg-[#f5f5f5]"><X size={18} /></button>
            </header>
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              {detail.status === 'pending_verification' && detail.canVerify && (
                <div className="flex flex-wrap gap-2 sm:col-span-2">
                  <Button type="button" disabled={busyId === detail.id} onClick={() => beginDecision(detail, 'verified_official')}>Verify Official</Button>
                  <Button type="button" variant="secondary" disabled={busyId === detail.id} onClick={() => beginDecision(detail, 'rejected')}>Reject</Button>
                </div>
              )}
              {detail.status === 'pending_verification' && !detail.canVerify && detail.verificationActionReason && (
                <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 sm:col-span-2">{detail.verificationActionReason}</p>
              )}
              {detail.status === 'verified_official' && detail.canVerify && (
                <div className="sm:col-span-2"><Button type="button" variant="secondary" disabled={busyId === detail.id} onClick={() => beginDecision(detail, 'revoked')}>Revoke document</Button></div>
              )}
              <DetailField label="Destination" value={detail.destination === 'university_repository' ? 'University repository' : 'Issue document to a student'} />
              {detail.studentName && <DetailField label="Student" value={`${detail.studentName} · ${detail.studentUniversityId}`} />}
              <DetailField label="Faculty / department / program" value={`${detail.studentFaculty || '—'} / ${detail.department} / ${detail.program || '—'}`} />
              <DetailField label="Category and document type" value={`${detail.categoryLabel} · ${detail.documentType}`} />
              <DetailField label="Academic year covered" value={detail.academicYear} />
              <DetailField label="Issue date and authority" value={`${detail.issueDate || '—'} · ${detail.issuingAuthority}`} />
              <DetailField label="Issuing unit" value={`${detail.issuingFaculty || '—'} / ${detail.issuingDepartment}`} />
              <DetailField label="Uploaded by" value={`${detail.uploadedByName || detail.uploadedBy || '—'} · ${new Date(detail.createdAt).toLocaleString()}`} />
              <DetailField label="Verification" value={`${detail.verifiedByName || 'Not verified'} · ${detail.verifiedAt ? new Date(detail.verifiedAt).toLocaleString() : '—'}`} />
              <DetailField label="File and security" value={`${detail.filename} · ${detail.format} · ${detail.byteSize.toLocaleString()} bytes · scan ${detail.scanResult} · ${detail.encryptionStatus} · compression ${detail.compressionStatus}`} />
              <DetailField label="SHA-256" value={detail.sha256} />
              <DetailField label="Internal notes" value={detail.description || '—'} />
              <DetailField label="Approval / revocation notes" value={detail.approvalNotes || detail.revocationReason || detail.rejectionReason || '—'} />
              <div className="sm:col-span-2">
                <h3 className="text-sm font-bold">Issue and audit history</h3>
                {detail.history.length ? <ol className="mt-2 space-y-2 border-l border-[#d4d4d4] pl-4">
                  {detail.history.map((event, index) => <li key={`${event.action}-${event.createdAt}-${index}`} className="text-xs">
                    <p className="font-semibold">{event.action.replace(/_/g, ' ')}</p>
                    <p className="mt-0.5 text-[#737373]">{event.actor || 'System'} · {new Date(event.createdAt).toLocaleString()}</p>
                  </li>)}
                </ol> : <p className="mt-2 text-xs text-[#737373]">No audit history is available.</p>}
              </div>
            </div>
          </section>
        </div>
      )}
      {decision && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="verification-decision-title" className="w-full max-w-lg rounded-xl bg-white shadow-xl">
            <form onSubmit={(event) => void submitDecision(event)}>
              <header className="border-b border-[#e7e7e7] p-5">
                <h2 id="verification-decision-title" className="text-lg font-bold text-[#111111]">
                  {decision.status === 'verified_official' ? 'Verify Official document?' : decision.status === 'rejected' ? 'Reject document?' : 'Revoke document?'}
                </h2>
                <p className="mt-1 text-sm text-[#737373]">{decision.document.title} · {decision.document.referenceNumber || decision.document.id}</p>
              </header>
              <div className="space-y-3 p-5">
                <p className="text-sm text-[#404040]">
                  {decision.status === 'verified_official'
                    ? 'Confirm that the document and issuing authority match university records. Verification releases student-linked documents to the student.'
                    : 'Add a reason for this decision. The reason will be recorded in the document history.'}
                </p>
                <label className="block text-xs font-semibold text-[#404040]">
                  {decision.status === 'verified_official' ? 'Verification comments (optional)' : decision.status === 'rejected' ? 'Rejection reason (required)' : 'Revocation reason (required)'}
                  <textarea
                    value={decisionComments}
                    onChange={(event) => setDecisionComments(event.target.value)}
                    required={decision.status !== 'verified_official'}
                    maxLength={decision.status === 'verified_official' ? 2000 : 1000}
                    rows={4}
                    className="mt-1.5 w-full rounded-lg border border-[#d4d4d4] p-3 text-sm"
                  />
                </label>
                {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
              </div>
              <footer className="flex justify-end gap-2 border-t border-[#e7e7e7] p-4">
                <Button type="button" variant="secondary" disabled={busyId === decision.document.id} onClick={() => { setDecision(null); setError('') }}>Cancel</Button>
                <Button type="submit" variant={decision.status === 'verified_official' ? 'primary' : 'secondary'} disabled={busyId === decision.document.id || (decision.status !== 'verified_official' && !decisionComments.trim())}>
                  {busyId === decision.document.id ? 'Submitting…' : decision.status === 'verified_official' ? 'Confirm Verify Official' : decision.status === 'rejected' ? 'Confirm Rejection' : 'Confirm Revocation'}
                </Button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </AppShell>
  )
}

function DetailField({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wide text-[#737373]">{label}</p><p className="mt-1 break-words text-sm text-[#222222]">{value}</p></div>
}
