import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Award, Check, ClipboardCheck, FileText, GraduationCap, X } from 'lucide-react'
import { AppShell } from '../../layouts/AppShell'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { api, apiUrl, type OfficialDocumentItem } from '../../services/api'

type Summary = { stats: Record<string, number> }
type RecordItem = { id: string; studentId: string; studentName?: string; title: string; type: string; details: Record<string, unknown>; courseId: string | null; createdAt: string }
type DocumentItem = { id: string; ownerId: string; title: string; filename: string; category: string; canDownload: boolean }
type Certificate = { id: string; ownerId: string; studentName?: string; studentUniversityId?: string; studentFaculty?: string; studentDepartment?: string; studentProgram?: string; academicRecords?: { title: string; type: string; createdAt: string }[]; verificationHistory?: { action: string; verifier: string | null; at: string; decision: string | null; comments: string | null }[]; title: string; issuer: string; serialNumber?: string | null; issueDate?: string | null; officialDocumentId?: string | null; decisionReason?: string | null; verificationStatus: string; verificationId: string | null; verificationQrCode: string | null; isOfficial: boolean; revoked: boolean }
type Review = { id: string; documentId: string; document: DocumentItem; createdAt: string }
type Student = { id: string; universityId: string; firstName: string; lastName: string; email: string; academicStatus: string | null; program: string | null }
type OfficialRequest = {
  id: string
  studentName: string
  requestTypeLabel: string
  description: string
  supportingInfo: string | null
  status: string
  resolutionReason: string | null
  issuedOfficialDocumentId: string | null
  issuanceStatus: string | null
  createdAt: string
}

export type StaffPage =
  | 'overview'
  | 'students'
  | 'profiles'
  | 'records'
  | 'create-record'
  | 'documents'
  | 'reviews'
  | 'requests'
  | 'issuance'
  | 'certificates'

export function RegistrarDashboard({ page = 'overview', oversight = false }: { page?: StaffPage; oversight?: boolean }) {
  const [summary, setSummary] = useState<Summary>({ stats: {} })
  const [records, setRecords] = useState<RecordItem[]>([])
  const [officialDocuments, setOfficialDocuments] = useState<OfficialDocumentItem[]>([])
  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [reviews, setReviews] = useState<Review[]>([])
  const [documentRequests, setDocumentRequests] = useState<OfficialRequest[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [certificateStudentId, setCertificateStudentId] = useState('')
  const [studentSearch, setStudentSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadWorkspace = useCallback(async () => {
    const loaders: Promise<void>[] = []
    if (page === 'overview') {
      loaders.push(api.workspaceDashboard().then((data) => { setSummary(data) }))
    }
    if (page === 'students' || page === 'profiles' || page === 'create-record') {
      loaders.push(api.studentsForRegistrar().then((data) => { setStudents(data) }))
    }
    if (page === 'records') {
      loaders.push(api.academicRecords().then((data) => { setRecords(data) }))
    }
    if (page === 'documents') {
      loaders.push(api.officialDocuments().then((data) => { setOfficialDocuments(data) }))
    }
    if (page === 'reviews') {
      loaders.push(api.reviews().then((data) => { setReviews(data) }))
    }
    if (page === 'requests' || page === 'issuance') {
      loaders.push(api.documentRequests().then((data) => { setDocumentRequests(data) }))
    }
    if (page === 'certificates') {
      loaders.push(
        api.certificates().then((data) => { setCertificates(data) }),
        api.officialDocuments().then((data) => { setOfficialDocuments(data) }),
      )
      if (!oversight) loaders.push(api.studentsForRegistrar().then((data) => { setStudents(data) }))
    }
    await Promise.all(loaders)
    setError('')
  }, [page, oversight])

  useEffect(() => {
    let active = true
    loadWorkspace()
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load registrar workspace')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [loadWorkspace])

  async function resolveReview(reviewId: string, status: 'approved' | 'rejected') {
    setBusyId(reviewId)
    setError('')
    setNotice('')
    try {
      await api.resolveReview(reviewId, status)
      setNotice(`Review ${status}.`)
      await loadWorkspace()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update review')
    } finally {
      setBusyId('')
    }
  }

  async function verifyCertificate(certificateId: string, verificationStatus: 'verified' | 'rejected' | 'more_info_required') {
    if (verificationStatus === 'verified' && !window.confirm('Confirm the certificate PDF and issuing authority match official university records?')) return
    const reason = verificationStatus === 'rejected' || verificationStatus === 'more_info_required'
      ? window.prompt(verificationStatus === 'rejected' ? 'Required rejection reason:' : 'What additional information is required?')?.trim()
      : undefined
    if ((verificationStatus === 'rejected' || verificationStatus === 'more_info_required') && !reason) return
    const comments = verificationStatus === 'verified' ? window.prompt('Verification comments (optional):')?.trim() : undefined
    setBusyId(certificateId)
    setError('')
    setNotice('')
    try {
      await api.verifyCertificate(certificateId, verificationStatus, reason, comments)
      setNotice(`Certificate marked ${verificationStatus}.`)
      await loadWorkspace()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update certificate')
    } finally {
      setBusyId('')
    }
  }

  async function issueCertificate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setBusyId('issue-certificate')
    setError('')
    setNotice('')
    try {
      await api.issueOfficialCertificate({
        studentId: String(data.get('studentId') ?? ''),
        officialDocumentId: String(data.get('documentId') ?? ''),
      })
      setNotice('Official certificate issued with a public verification ID.')
      form.reset()
      setCertificateStudentId('')
      await loadWorkspace()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to issue official certificate')
    } finally {
      setBusyId('')
    }
  }

  async function revokeCertificate(certificateId: string) {
    const reason = window.prompt('Required revocation reason:')?.trim()
    if (!reason) return
    setBusyId(certificateId)
    setError('')
    setNotice('')
    try {
      await api.revokeOfficialCertificate(certificateId, reason)
      setNotice('Official certificate revoked.')
      await loadWorkspace()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to revoke certificate')
    } finally {
      setBusyId('')
    }
  }

  async function updateOfficialDocument(document: OfficialDocumentItem, status: 'verified_official' | 'rejected' | 'revoked') {
    const reason = status === 'verified_official'
      ? undefined
      : window.prompt(`Reason for ${status === 'rejected' ? 'rejection' : 'revocation'}:`)?.trim()
    if (status !== 'verified_official' && !reason) return
    setBusyId(document.id)
    setError('')
    setNotice('')
    try {
      await api.updateOfficialDocumentStatus(document.id, status, reason)
      setNotice(`Document marked ${status.replace(/_/g, ' ')}.`)
      await loadWorkspace()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update official document status')
    } finally {
      setBusyId('')
    }
  }

  async function updateDocumentRequest(
    requestId: string,
    status: 'under_review' | 'approved' | 'rejected',
    reason = '',
    action?: 'request_information',
  ) {
    setBusyId(requestId)
    setError('')
    setNotice('')
    try {
      await api.updateOfficialDocumentRequest(requestId, status, reason, action)
      setNotice(
        action === 'request_information'
          ? 'Additional information requested from the student.'
          : status === 'under_review'
            ? 'Request moved to review.'
            : `Request ${status}.`,
      )
      await loadWorkspace()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update document request')
    } finally {
      setBusyId('')
    }
  }

  async function issueDocument(event: FormEvent<HTMLFormElement>, requestId: string) {
    event.preventDefault()
    const form = event.currentTarget
    setBusyId(requestId)
    setError('')
    setNotice('')
    try {
      const payload = new FormData(form)
      payload.set('requestId', requestId)
      await api.uploadOfficialDocument(payload, () => {})
      form.reset()
      setNotice('The document passed scanning and was registered for university verification. It will be released after approval.')
      await loadWorkspace()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to issue document')
    } finally {
      setBusyId('')
    }
  }

  async function createRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    setBusyId('new-record')
    setError('')
    setNotice('')
    try {
      const detailsText = String(values.get('details') ?? '').trim()
      const details: Record<string, unknown> = detailsText ? JSON.parse(detailsText) : {}
      await api.createAcademicRecord({
        studentId: String(values.get('studentId') ?? ''),
        title: String(values.get('title') ?? ''),
        type: String(values.get('type') ?? ''),
        details,
      })
      form.reset()
      setNotice('Academic record created.')
      await loadWorkspace()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create academic record')
    } finally {
      setBusyId('')
    }
  }

  async function updateRecord(event: FormEvent<HTMLFormElement>, recordId: string) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    setBusyId(recordId)
    setError('')
    setNotice('')
    try {
      const detailsText = String(values.get('details') ?? '').trim()
      const details: Record<string, unknown> = detailsText ? JSON.parse(detailsText) : {}
      await api.updateAcademicRecord(recordId, {
        title: String(values.get('title') ?? ''),
        type: String(values.get('type') ?? ''),
        details,
        courseId: String(values.get('courseId') ?? '') || null,
      })
      setNotice('Academic record updated. The change was added to the audit history.')
      await loadWorkspace()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update academic record')
    } finally {
      setBusyId('')
    }
  }

  const stats = [
    { label: 'Pending document requests', key: 'pendingRequests', icon: ClipboardCheck },
    { label: 'Pending reviews', key: 'pendingReviews', icon: ClipboardCheck },
    { label: 'Certificates to verify', key: 'pendingCertificates', icon: Award },
    { label: 'Academic records', key: 'academicRecords', icon: GraduationCap },
    { label: 'Managed documents', key: 'documents', icon: FileText },
  ]
  const visibleRequests = page === 'issuance'
    ? documentRequests.filter((item) => item.status === 'approved')
    : documentRequests
  const visibleStudents = students.filter((student) =>
    `${student.firstName} ${student.lastName} ${student.universityId} ${student.email}`.toLowerCase().includes(studentSearch.toLowerCase()),
  )

  return (
    <AppShell role="University Staff">
      {page === 'overview' && <div id="dashboard-overview" className="scroll-mt-24">
        <p className="mb-1 text-sm font-medium text-[#737373]">Academic administration</p>
        <h1 className="text-2xl font-bold tracking-tight text-[#111111] sm:text-3xl">University staff workspace</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#737373]">Manage records, document requests, and certificate verification within your authorized remit.</p>
      </div>}
      {(error || notice) && <p className={`mt-5 rounded-lg border px-4 py-3 text-sm ${error ? 'border-red-200 bg-red-50 text-red-800' : 'border-green-200 bg-green-50 text-green-900'}`} role={error ? 'alert' : 'status'}>{error || notice}</p>}
      {loading && <p className="mt-4 text-sm text-[#737373]">Loading authorized staff data…</p>}

      {page === 'overview' && <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, key, icon: Icon }) => (
          <Card key={key} className="p-5">
            <div className="flex items-center justify-between">
              <div><p className="text-sm text-[#737373]">{label}</p><p className="mt-2 text-3xl font-bold">{loading ? '—' : summary.stats[key] ?? 0}</p></div>
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-[#edf6f0] text-[#16834A]"><Icon size={20} /></span>
            </div>
          </Card>
        ))}
      </div>}

      {(page === 'students' || page === 'profiles') && <Card id="assigned-students" className="mt-6 scroll-mt-24 overflow-hidden">
        <div className="border-b border-[#e7e7e7] px-5 py-4">
          <h2 className="font-bold text-[#111111]">{page === 'profiles' ? 'Authorized student profiles' : 'Assigned students'}</h2>
          <p className="mt-1 text-xs text-[#737373]">Your access is limited to these student records and documents.</p>
          {page === 'profiles' && <input value={studentSearch} onChange={(event) => setStudentSearch(event.target.value)} type="search" aria-label="Search assigned student profiles" placeholder="Search assigned students" className="mt-3 h-10 w-full rounded-lg border border-[#d4d4d4] px-3 text-sm sm:max-w-sm" />}
        </div>
        <div className="divide-y divide-[#f0f0f0]">
          {visibleStudents.map((student) => (
            <div key={student.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
              <div>
                <p className="text-sm font-semibold text-[#111111]">{student.firstName} {student.lastName}</p>
                <p className="mt-1 text-xs text-[#737373]">{student.universityId} · {student.email}</p>
              </div>
              <p className="text-xs text-[#737373]">{student.program ?? 'Program not recorded'} · {student.academicStatus ?? 'Status not recorded'}</p>
            </div>
          ))}
          {!loading && visibleStudents.length === 0 && <p className="px-5 py-5 text-sm text-[#737373]">{students.length ? 'No assigned student matches this search.' : 'No students are assigned yet. Ask an administrator to assign your student responsibilities.'}</p>}
        </div>
      </Card>}

      {(page === 'requests' || page === 'issuance') && <Card id="official-requests" className="mt-6 scroll-mt-24 overflow-hidden">
        <div className="border-b border-[#e7e7e7] px-5 py-4">
          <h2 className="font-bold text-[#111111]">{page === 'issuance' ? 'Approved requests awaiting issuance' : 'Official document requests'}</h2>
          <p className="mt-1 text-xs text-[#737373]">{page === 'issuance' ? 'Issue approved official documents directly into the student encrypted vault.' : 'Review student requests and progress approved records to secure issuance.'}</p>
        </div>
        <div className="divide-y divide-[#f0f0f0]">
          {visibleRequests.map((item) => (
            <article key={item.id} className="space-y-3 px-5 py-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-[#111111]">{item.requestTypeLabel} · {item.studentName}</p>
                  <p className="mt-1 text-xs text-[#737373]">Submitted {new Date(item.createdAt).toLocaleDateString()} · <span className="capitalize">{item.status.replaceAll('_', ' ')}</span></p>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-[#525252]">{item.description}</p>
                  {item.supportingInfo && <p className="mt-1 whitespace-pre-wrap text-xs text-[#737373]">Supporting information: {item.supportingInfo}</p>}
                  {item.resolutionReason && <p className="mt-2 text-xs text-[#737373]">Previous decision note: {item.resolutionReason}</p>}
                </div>
                {item.status === 'completed' && <span className="text-xs font-semibold text-[#16834A]">Verified and released to student vault</span>}
                {item.status === 'approved' && item.issuedOfficialDocumentId && item.issuanceStatus === 'pending_verification' && <span className="text-xs font-semibold text-amber-700">Issued securely · awaiting verification</span>}
              </div>
              {(item.status === 'pending' || item.status === 'under_review') && (
                <div className="flex flex-wrap gap-2">
                  {item.status === 'pending' && <Button variant="secondary" disabled={busyId === item.id} onClick={() => void updateDocumentRequest(item.id, 'under_review')}>Start review</Button>}
                  <form onSubmit={(event) => {
                    event.preventDefault()
                    const form = event.currentTarget
                    const reason = String(new FormData(form).get('information') ?? '').trim()
                    if (!reason) {
                      setError('Explain what additional information is needed.')
                      return
                    }
                    void updateDocumentRequest(item.id, 'under_review', reason, 'request_information')
                  }} className="flex min-w-0 flex-1 gap-2 sm:max-w-lg">
                    <input name="information" required maxLength={1000} aria-label={`Information requested for ${item.requestTypeLabel}`} placeholder="What information is needed?" className="h-10 min-w-0 flex-1 rounded-lg border border-[#d4d4d4] px-3 text-xs" />
                    <button type="submit" disabled={busyId === item.id} className="rounded-lg border border-[#d4d4d4] px-3 text-xs font-medium text-[#525252] hover:border-[#16834A] hover:text-[#16834A] disabled:opacity-50">Request info</button>
                  </form>
                  <Button disabled={busyId === item.id} onClick={() => void updateDocumentRequest(item.id, 'approved')}>Approve</Button>
                  <form onSubmit={(event) => {
                    event.preventDefault()
                    const form = event.currentTarget
                    const reason = String(new FormData(form).get('reason') ?? '').trim()
                    if (!reason) {
                      setError('A reason is required to reject a request.')
                      return
                    }
                    void updateDocumentRequest(item.id, 'rejected', reason)
                  }} className="flex min-w-0 flex-1 gap-2 sm:max-w-lg">
                    <input name="reason" required maxLength={1000} aria-label={`Reason for rejecting ${item.requestTypeLabel}`} placeholder="Reason if rejecting" className="h-10 min-w-0 flex-1 rounded-lg border border-[#d4d4d4] px-3 text-xs" />
                    <button type="submit" disabled={busyId === item.id} className="rounded-lg border border-[#d4d4d4] px-3 text-sm font-semibold text-[#525252] hover:border-red-300 hover:text-red-700 disabled:opacity-50">Reject</button>
                  </form>
                </div>
              )}
              {item.status === 'approved' && !item.issuedOfficialDocumentId && (
                <form onSubmit={(event) => void issueDocument(event, item.id)} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                  <input name="title" maxLength={180} placeholder="Issued document title (optional)" aria-label="Issued document title" className="h-10 rounded-lg border border-[#d4d4d4] px-3 text-xs" />
                  <input name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,.docx,.txt" required aria-label="Official document file" className="block h-10 w-full rounded-lg border border-[#d4d4d4] px-2 py-2 text-xs file:mr-2 file:border-0 file:bg-[#edf6f0] file:px-2 file:py-1 file:font-semibold file:text-[#16834A]" />
                  <Button type="submit" disabled={busyId === item.id}><FileText size={15} />Issue securely</Button>
                </form>
              )}
            </article>
          ))}
          {!loading && visibleRequests.length === 0 && <p className="px-5 py-8 text-sm text-[#737373]">{page === 'issuance' ? 'No approved requests are waiting for issuance.' : 'No official document requests are waiting for review.'}</p>}
        </div>
      </Card>}

      {page === 'reviews' && <Card id="review-queue" className="mt-6 scroll-mt-24 overflow-hidden">
          <div className="border-b border-[#e7e7e7] px-5 py-4">
              <h2 className="font-bold text-[#111111]">Pending document reviews</h2>
              <p className="mt-1 text-xs text-[#737373]">Review requests for students assigned to your responsibility.</p>
          </div>
          <div className="divide-y divide-[#f0f0f0]">
            {reviews.map((review) => (
              <div key={review.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div><p className="text-sm font-semibold text-[#111111]">{review.document?.title || 'Document review'}</p><p className="mt-1 text-xs text-[#737373]">Submitted {new Date(review.createdAt).toLocaleDateString()}</p></div>
                <div className="flex gap-2">
                  <Button variant="secondary" disabled={busyId === review.id} onClick={() => void resolveReview(review.id, 'approved')}><Check size={15} />Approve</Button>
                  <button type="button" disabled={busyId === review.id} onClick={() => void resolveReview(review.id, 'rejected')} className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#d4d4d4] px-3 text-sm font-semibold text-[#525252] hover:border-red-300 hover:text-red-700 disabled:opacity-50"><X size={15} />Decline</button>
                </div>
              </div>
            ))}
            {!loading && reviews.length === 0 && <p className="px-5 py-6 text-sm text-[#737373]">No pending document reviews.</p>}
          </div>
      </Card>}

      {page === 'certificates' && <Card id="certificate-verification" className="mt-6 scroll-mt-24 overflow-hidden">
          <div className="border-b border-[#e7e7e7] px-5 py-4">
            <h2 className="font-bold text-[#111111]">Certificate verification</h2>
            <p className="mt-1 text-xs text-[#737373]">Review submitted credentials or issue an official university certificate.</p>
          </div>
          {!oversight && <form onSubmit={issueCertificate} className="grid gap-3 border-b border-[#e7e7e7] p-5 sm:grid-cols-2">
            <label className="text-xs font-semibold text-[#404040]">Assigned student
              <select name="studentId" required value={certificateStudentId} onChange={(event) => setCertificateStudentId(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm">
                <option value="">Select student</option>
                {students.map((student) => <option key={student.id} value={student.id}>{student.firstName} {student.lastName} · {student.universityId}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-[#404040]">Verified official certificate
              <select name="documentId" required className="mt-1.5 h-10 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm">
                <option value="">Select a verified certificate</option>
                {officialDocuments.filter((document) => document.studentId === certificateStudentId && ['graduation_certificates', 'duplicate_certificates'].includes(document.category) && document.status === 'verified_official').map((document) => <option key={document.id} value={document.id}>{document.title} · {document.referenceNumber}</option>)}
              </select>
            </label>
            <div className="sm:col-span-2"><Button type="submit" disabled={busyId === 'issue-certificate' || !certificateStudentId}>Issue official certificate</Button></div>
          </form>}
          <div className="divide-y divide-[#f0f0f0]">
            {certificates.map((certificate) => (
              <div key={certificate.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div><p className="text-sm font-semibold text-[#111111]">{certificate.title}</p><p className="mt-1 text-xs text-[#737373]">{certificate.studentName} · {certificate.studentUniversityId} · {certificate.studentFaculty} · {certificate.studentDepartment} · {certificate.studentProgram} · {certificate.issuer} · {certificate.serialNumber || 'No serial number'} · {certificate.issueDate || 'Issue date unavailable'} · {certificate.isOfficial ? 'official' : 'submitted'} · {certificate.verificationStatus.replaceAll('_', ' ')}</p>
                  {(certificate.academicRecords?.length || certificate.verificationHistory?.length) ? <details className="mt-2 text-xs"><summary className="cursor-pointer font-semibold text-[#16834A]">Academic record and verification history</summary><div className="mt-2 space-y-1">{certificate.academicRecords?.map((record, index) => <p key={`record-${index}`}>Academic record: {record.title} ({record.type})</p>)}{certificate.verificationHistory?.map((event, index) => <p key={`history-${index}`}>{event.at} · {event.verifier || 'System'} · {event.decision || event.action}{event.comments ? ` · ${event.comments}` : ''}</p>)}</div></details> : null}
                  {certificate.officialDocumentId && <div className="mt-3 flex gap-3"><a className="text-xs font-semibold text-[#16834A] underline" target="_blank" rel="noreferrer" href={apiUrl(`/official-documents/${certificate.officialDocumentId}/preview`)}>Secure PDF preview</a><a className="text-xs font-semibold text-[#16834A] underline" href={apiUrl(`/official-documents/${certificate.officialDocumentId}/download`)}>Download PDF</a></div>}
                  {certificate.verificationId && (
                    <div className="mt-2 flex items-center gap-3">
                      {certificate.verificationQrCode && <img src={certificate.verificationQrCode} alt={`QR code to verify ${certificate.title}`} className="h-16 w-16 rounded border border-[#e7e7e7] bg-white p-1" />}
                      <a className="text-xs font-semibold text-[#16834A] hover:underline" href={`/verify-certificate/${encodeURIComponent(certificate.verificationId)}`} target="_blank" rel="noreferrer">Verify ID: {certificate.verificationId}</a>
                    </div>
                  )}
                </div>
                {!oversight && !certificate.isOfficial && certificate.verificationStatus === 'pending' && <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" disabled={busyId === certificate.id} onClick={() => void verifyCertificate(certificate.id, 'verified')}><Check size={15} />{busyId === certificate.id ? 'Saving…' : 'Verify Official'}</Button>
                  <button type="button" disabled={busyId === certificate.id} onClick={() => void verifyCertificate(certificate.id, 'rejected')} className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#d4d4d4] px-3 text-sm font-semibold text-[#525252] hover:border-red-300 hover:text-red-700 disabled:opacity-50"><X size={15} />{busyId === certificate.id ? 'Saving…' : 'Reject'}</button>
                  <button type="button" disabled={busyId === certificate.id} onClick={() => void verifyCertificate(certificate.id, 'more_info_required')} className="rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-50">{busyId === certificate.id ? 'Saving…' : 'Request more information'}</button>
                </div>}
                {certificate.isOfficial && !certificate.revoked && <button type="button" disabled={busyId === certificate.id} onClick={() => void revokeCertificate(certificate.id)} className="rounded-lg border border-[#d4d4d4] px-3 py-2 text-xs font-semibold text-red-700 disabled:opacity-50">Revoke</button>}
              </div>
            ))}
            {!loading && certificates.length === 0 && <p className="px-5 py-6 text-sm text-[#737373]">No certificates have been submitted.</p>}
          </div>
      </Card>}

      {(page === 'records' || page === 'create-record') && <Card id="registrar-records" className="mt-6 scroll-mt-24 overflow-hidden">
          <div className="border-b border-[#e7e7e7] px-5 py-4">
            <h2 className="font-bold text-[#111111]">Academic records</h2>
            <p className="mt-1 text-xs text-[#737373]">Access is recorded and restricted to registrar permissions.</p>
          </div>
          {page === 'records' && <div className="max-h-[420px] divide-y divide-[#f0f0f0] overflow-y-auto">
            {records.map((record) => (
              <div key={record.id} className="px-5 py-4">
                <p className="text-sm font-semibold text-[#111111]">{record.title}</p>
                {!oversight && <details className="mt-3">
                  <summary className="cursor-pointer text-xs font-semibold text-[#16834A]">Edit academic record</summary>
                  <form onSubmit={(event) => void updateRecord(event, record.id)} className="mt-3 grid gap-2 sm:grid-cols-2">
                    <input name="title" required maxLength={180} defaultValue={record.title} aria-label="Record title" className="h-9 rounded-lg border border-[#d4d4d4] px-3 text-xs" />
                    <input name="type" required maxLength={40} defaultValue={record.type} aria-label="Record type" className="h-9 rounded-lg border border-[#d4d4d4] px-3 text-xs" />
                    <input name="courseId" defaultValue={record.courseId ?? ''} aria-label="Course ID" placeholder="Course ID (optional)" className="h-9 rounded-lg border border-[#d4d4d4] px-3 text-xs" />
                    <textarea name="details" defaultValue={JSON.stringify(record.details ?? {})} aria-label="Academic record details JSON" rows={3} className="rounded-lg border border-[#d4d4d4] p-2 text-xs sm:col-span-2" />
                    <Button type="submit" disabled={busyId === record.id} className="sm:col-span-2">{busyId === record.id ? 'Saving...' : 'Save record changes'}</Button>
                  </form>
                </details>}
                <p className="mt-1 text-xs text-[#737373]">{record.studentName || `Student ${record.studentId.slice(0, 8)}`} · {record.type} · {new Date(record.createdAt).toLocaleDateString()}</p>
              </div>
            ))}
            {!loading && records.length === 0 && <p className="px-5 py-6 text-sm text-[#737373]">No academic records are on file.</p>}
          </div>}
          {page === 'create-record' && <form onSubmit={createRecord} className="grid gap-3 border-t border-[#e7e7e7] p-5 sm:grid-cols-2">
            <label className="text-xs font-semibold text-[#404040] sm:col-span-2">Student<select name="studentId" required className="mt-1.5 h-10 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm"><option value="">Select student</option>{students.map((student) => <option key={student.id} value={student.id}>{student.firstName} {student.lastName} · {student.universityId}</option>)}</select></label>
            <input name="title" required maxLength={180} placeholder="Record title" className="h-10 rounded-lg border border-[#d4d4d4] px-3 text-sm" />
            <input name="type" required maxLength={40} placeholder="Record type" className="h-10 rounded-lg border border-[#d4d4d4] px-3 text-sm" />
            <input name="details" placeholder='Optional details as JSON, e.g. {"grade":"A"}' className="h-10 rounded-lg border border-[#d4d4d4] px-3 text-sm sm:col-span-2" />
            <div className="sm:col-span-2"><Button type="submit" disabled={busyId === 'new-record' || students.length === 0}>Add academic record</Button></div>
          </form>}
      </Card>}

      {page === 'documents' && <Card id="registrar-documents" className="mt-6 scroll-mt-24 overflow-hidden">
          <div className="border-b border-[#e7e7e7] px-5 py-4">
            <h2 className="font-bold text-[#111111]">Document register</h2>
            <p className="mt-1 text-xs text-[#737373]">Documents belonging to students assigned to your responsibility.</p>
          </div>
          <div className="max-h-[420px] divide-y divide-[#f0f0f0] overflow-y-auto">
            {officialDocuments.map((document) => (
              <div key={document.id} className="flex items-center gap-3 px-5 py-4">
                <FileText size={18} className="text-[#16834A]" />
                <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{document.title}</p><p className="text-xs text-[#737373]">{document.studentUniversityId || 'University repository'} · {document.filename} · {document.category} · {document.status.replace(/_/g, ' ')}</p></div>
                {document.canVerify && document.status === 'pending_verification' && <Button type="button" className="h-9 px-3 text-xs" disabled={busyId === document.id} onClick={() => void updateOfficialDocument(document, 'verified_official')}>Verify official</Button>}
                {document.canVerify && document.status === 'pending_verification' && <Button type="button" variant="secondary" className="h-9 px-3 text-xs" disabled={busyId === document.id} onClick={() => void updateOfficialDocument(document, 'rejected')}>Reject</Button>}
                <a href={apiUrl(`/official-documents/${encodeURIComponent(document.id)}/download`)} className="text-xs font-semibold text-[#16834A] hover:underline">Download</a>
              </div>
            ))}
            {!loading && officialDocuments.length === 0 && <p className="px-5 py-6 text-sm text-[#737373]">No official documents are available.</p>}
          </div>
      </Card>}
    </AppShell>
  )
}
