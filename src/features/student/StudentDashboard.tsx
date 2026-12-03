import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Award, Download, Eye, FileCheck2, FileClock, FileText, FolderLock, Plus, RefreshCw, Share2 } from 'lucide-react'
import { AppShell } from '../../layouts/AppShell'
import { AcademicProfilePage } from './AcademicProfilePage'
import { NotificationList } from '../../components/notifications/NotificationList'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { api, apiUrl, type OfficialDocumentItem } from '../../services/api'

type Summary = { stats: Record<string, number> }
type DocumentItem = {
  id: string
  title: string
  category: string
  filename: string
  contentType: string
  byteSize: number
  createdAt: string
  updatedAt: string
  versionNumber: number
  canView: boolean
  canDownload: boolean
  canShare: boolean
  canRequestReview: boolean
}
type DocumentVersion = {
  versionNumber: number
  filename: string
  contentType: string
  byteSize: number
  createdAt: string
  current: boolean
}
type AcademicRecord = {
  id: string
  title: string
  type: string
  details: Record<string, unknown>
  courseTitle?: string | null
  faculty?: string | null
  department?: string | null
  program?: string | null
  academicYear?: string | null
  academicStatus?: string | null
  enrollmentYear?: string | null
  graduationYear?: string | null
  createdAt: string
}
type Certificate = {
  id: string
  title: string
  issuer: string
  verificationStatus: string
  verificationId?: string | null
  verificationQrCode?: string | null
  officialDocumentId?: string | null
  decisionReason?: string | null
  serialNumber?: string | null
  issueDate?: string | null
  verifiedAt?: string | null
}
type ScholarshipPackage = {
  id: string
  title: string
  documents: { id: string; title: string }[]
}
type OfficialRequestType =
  | 'transcript'
  | 'graduation_certificate'
  | 'enrollment_confirmation'
  | 'student_status'
  | 'academic_completion'
  | 'official_letter'
  | 'duplicate_certificate'
  | 'other'
type OfficialDocumentRequest = {
  id: string
  requestTypeLabel: string
  description: string
  supportingInfo: string | null
  status: string
  resolutionReason: string | null
  issuedDocumentId: string | null
  issuedOfficialDocumentId: string | null
  issuanceStatus: string | null
  createdAt: string
}

const officialRequestTypes: { value: OfficialRequestType; label: string }[] = [
  { value: 'transcript', label: 'Academic transcript' },
  { value: 'graduation_certificate', label: 'Graduation certificate' },
  { value: 'enrollment_confirmation', label: 'Enrollment confirmation' },
  { value: 'student_status', label: 'Student status letter' },
  { value: 'academic_completion', label: 'Academic completion evidence' },
  { value: 'official_letter', label: 'Official university letter' },
  { value: 'duplicate_certificate', label: 'Replacement or duplicate certificate' },
  { value: 'other', label: 'Other official document' },
]

function isOfficialRequestType(value: string): value is OfficialRequestType {
  return officialRequestTypes.some((item) => item.value === value)
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  return `${(bytes / 1024).toFixed(1)} KB`
}

export type StudentPage =
  | 'overview'
  | 'vault'
  | 'upload'
  | 'shared'
  | 'versions'
  | 'requests'
  | 'records'
  | 'academic-profile'
  | 'certificates'
  | 'scholarships'
  | 'notifications'

export function StudentDashboard({ page = 'overview' }: { page?: StudentPage }) {
  const [summary, setSummary] = useState<Summary>({ stats: {} })
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [officialDocuments, setOfficialDocuments] = useState<OfficialDocumentItem[]>([])
  const [records, setRecords] = useState<AcademicRecord[]>([])
  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [packages, setPackages] = useState<ScholarshipPackage[]>([])
  const [documentRequests, setDocumentRequests] = useState<OfficialDocumentRequest[]>([])
  const [versions, setVersions] = useState<Record<string, DocumentVersion[]>>({})
  const [expandedDocumentId, setExpandedDocumentId] = useState('')
  const [sharingId, setSharingId] = useState('')
  const [replacingId, setReplacingId] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadWorkspace = useCallback(async () => {
    const loaders: Promise<void>[] = []
    if (page === 'overview') {
      loaders.push(api.workspaceDashboard().then((data) => { setSummary(data) }))
    }
    if (['vault', 'upload', 'shared', 'versions'].includes(page)) {
      loaders.push(api.documents().then((data) => { setDocuments(data) }))
    }
    if (page === 'vault') {
      loaders.push(api.officialDocuments().then((data) => { setOfficialDocuments(data) }))
    }
    if (page === 'requests') {
      loaders.push(
        api.documentRequests().then((data) => { setDocumentRequests(data) }),
        api.documents().then((data) => { setDocuments(data) }),
      )
    }
    if (page === 'records') {
      loaders.push(api.academicRecords().then((data) => { setRecords(data) }))
    }
    if (page === 'certificates') {
      loaders.push(
        api.certificates().then((data) => { setCertificates(data) }),
        api.documents().then((data) => { setDocuments(data) }),
      )
    }
    if (page === 'scholarships') {
      loaders.push(
        api.scholarshipPackages().then((data) => { setPackages(data) }),
        api.documents().then((data) => { setDocuments(data) }),
      )
    }
    await Promise.all(loaders)
  }, [page])

  useEffect(() => {
    let active = true
    loadWorkspace()
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load your workspace')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [loadWorkspace])

  useEffect(() => {
    if (page !== 'versions' || !documents.length) return
    let active = true
    Promise.all(documents.filter((item) => item.canShare).map(async (document) => ({
      documentId: document.id,
      items: await api.documentVersions(document.id) as DocumentVersion[],
    })))
      .then((loaded) => {
        if (active) setVersions(Object.fromEntries(loaded.map(({ documentId, items }) => [documentId, items])))
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load document history')
      })
    return () => { active = false }
  }, [documents, page])

  async function uploadDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await api.uploadDocument(new FormData(form))
      form.reset()
      setNotice('Document encrypted and added to your vault.')
      await loadWorkspace()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload document')
    } finally {
      setBusy(false)
    }
  }

  async function replaceDocument(event: FormEvent<HTMLFormElement>, documentId: string) {
    event.preventDefault()
    const form = event.currentTarget
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await api.replaceDocument(documentId, new FormData(form))
      form.reset()
      setReplacingId('')
      setNotice('A new encrypted version has been saved. Previous versions are retained.')
      await loadWorkspace()
      const loadedVersions = await api.documentVersions(documentId)
      setVersions((current) => ({ ...current, [documentId]: loadedVersions }))
      setExpandedDocumentId(documentId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to replace document')
    } finally {
      setBusy(false)
    }
  }

  async function loadVersions(documentId: string) {
    if (expandedDocumentId === documentId) {
      setExpandedDocumentId('')
      return
    }
    setError('')
    setExpandedDocumentId(documentId)
    try {
      const loadedVersions = await api.documentVersions(documentId)
      setVersions((current) => ({ ...current, [documentId]: loadedVersions }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load document history')
    }
  }

  async function shareDocument(event: FormEvent<HTMLFormElement>, documentId: string) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await api.shareDocument(
        documentId,
        String(values.get('recipientEmail') ?? ''),
        String(values.get('permission') ?? 'view') as 'view' | 'download',
      )
      form.reset()
      setSharingId('')
      setNotice('Document access granted.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to share document')
    } finally {
      setBusy(false)
    }
  }

  async function requestReview(documentId: string) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await api.requestDocumentReview(documentId)
      setNotice('Document review requested.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to request review')
    } finally {
      setBusy(false)
    }
  }

  async function submitDocumentRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const requestType = values.get('requestType')
    if (
      typeof requestType !== 'string'
      || !isOfficialRequestType(requestType)
    ) {
      setError('Choose a supported official document type.')
      return
    }
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await api.createOfficialDocumentRequest({
        requestType,
        description: String(values.get('description') ?? ''),
        supportingInfo: String(values.get('supportingInfo') ?? ''),
      })
      form.reset()
      setNotice('Your official document request has been submitted.')
      await loadWorkspace()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit document request')
    } finally {
      setBusy(false)
    }
  }

  async function downloadFile(documentId: string, versionNumber: number, filename: string, current: boolean) {
    setError('')
    try {
      const blob = current
        ? await api.downloadDocument(documentId)
        : await api.downloadDocumentVersion(documentId, versionNumber)
      const url = URL.createObjectURL(blob)
      const link = window.document.createElement('a')
      link.href = url
      link.download = filename
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to download document')
    }
  }

  async function addCertificate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await api.uploadOfficialDocument(values, () => {}, '/official-documents/student-certificates')
      form.reset()
      setNotice('Certificate submitted for verification.')
      await loadWorkspace()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit certificate')
    } finally {
      setBusy(false)
    }
  }

  async function addScholarshipPackage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await api.createScholarshipPackage(String(values.get('title') ?? ''))
      form.reset()
      setNotice('Scholarship package created.')
      await loadWorkspace()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create package')
    } finally {
      setBusy(false)
    }
  }

  async function attachPackageDocuments(event: FormEvent<HTMLFormElement>, packageId: string) {
    event.preventDefault()
    const selectedIds = new FormData(event.currentTarget).getAll('documentIds').map(String)
    if (!selectedIds.length) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await api.addPackageDocuments(packageId, selectedIds)
      setNotice('Documents added to the scholarship package.')
      await loadWorkspace()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add package documents')
    } finally {
      setBusy(false)
    }
  }

  const statCards = [
    { label: 'Private documents', key: 'documents', icon: FolderLock },
    { label: 'Academic records', key: 'academicRecords', icon: FileText },
    { label: 'Certificates', key: 'certificates', icon: Award },
    { label: 'Scholarship packages', key: 'scholarshipPackages', icon: Plus },
  ]
  const visibleDocuments = documents.filter((document) => {
    if (page === 'shared') return !document.canShare
    if (page === 'vault' || page === 'upload' || page === 'versions') return document.canShare
    return true
  })

  return (
    <AppShell role="Student">
      {page === 'overview' && <div id="dashboard-overview" className="scroll-mt-24">
        <p className="mb-1 text-sm font-medium text-[#737373]">Student document service</p>
        <h1 className="text-2xl font-bold tracking-tight text-[#111111] sm:text-3xl">Your academic documents</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#737373]">
          Access your university records, securely store supporting documents, and track official document requests.
        </p>
      </div>}
      {(error || notice) && (
        <div className={`mt-5 rounded-lg border px-4 py-3 text-sm ${error ? 'border-red-200 bg-red-50 text-red-800' : 'border-green-200 bg-green-50 text-green-900'}`} role={error ? 'alert' : 'status'}>
          {error || notice}
        </div>
      )}
      {loading && page !== 'notifications' && <p className="mt-4 text-sm text-[#737373]">Loading your authorized records…</p>}

      {page === 'overview' && <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map(({ label, key, icon: Icon }) => (
          <Card key={key} className="p-5">
            <div className="flex items-start justify-between">
              <div><p className="text-sm text-[#737373]">{label}</p><p className="mt-2 text-3xl font-bold">{loading ? '—' : summary.stats[key] ?? 0}</p></div>
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-[#edf6f0] text-[#16834A]"><Icon size={20} /></span>
            </div>
          </Card>
        ))}
      </div>}

      {page === 'notifications' && <div className="mt-6"><NotificationList limit={200} /></div>}

      {page === 'academic-profile' && <AcademicProfilePage />}

      {['vault', 'upload', 'shared', 'versions'].includes(page) && <div id="document-vault" className="mt-6 grid scroll-mt-24 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="overflow-hidden">
          <div className="border-b border-[#e7e7e7] px-5 py-4">
            <h2 className="font-bold text-[#111111]">Secure document vault</h2>
            <p className="mt-1 text-xs text-[#737373]">Private files are encrypted before they are stored.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left">
              <thead><tr className="border-b border-[#e7e7e7] text-xs uppercase tracking-wide text-[#737373]">
                <th className="px-5 py-3 font-semibold">Document</th><th className="px-5 py-3 font-semibold">Category</th><th className="px-5 py-3 font-semibold">Version</th><th className="px-5 py-3 font-semibold">Updated</th><th className="px-5 py-3 font-semibold">Actions</th>
              </tr></thead>
              <tbody>
                {visibleDocuments.map((document) => (
                  <tr key={document.id} className="border-b border-[#f0f0f0] last:border-0 align-top">
                    <td className="px-5 py-4"><p className="text-sm font-semibold text-[#111111]">{document.title}</p><p className="mt-1 text-xs text-[#737373]">{document.filename} · {formatBytes(document.byteSize)}</p></td>
                    <td className="px-5 py-4 text-sm capitalize text-[#737373]">{document.category}</td>
                    <td className="px-5 py-4 text-sm text-[#737373]">v{document.versionNumber}</td>
                    <td className="px-5 py-4 text-sm text-[#737373]">{new Date(document.updatedAt).toLocaleDateString()}</td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1">
                        {document.canView && ['application/pdf', 'image/png', 'image/jpeg', 'text/plain'].includes(document.contentType) && <a href={apiUrl(`/workspace/documents/${document.id}/view`)} target="_blank" rel="noreferrer" className="rounded-md p-2 text-[#16834A] hover:bg-[#edf6f0]" aria-label={`View ${document.title}`}><Eye size={16} /></a>}
                        {document.canDownload && <button type="button" onClick={() => void downloadFile(document.id, document.versionNumber, document.filename, true)} className="rounded-md p-2 text-[#16834A] hover:bg-[#edf6f0]" aria-label={`Download ${document.title}`}><Download size={16} /></button>}
                        {document.canShare && <button type="button" onClick={() => setSharingId((current) => current === document.id ? '' : document.id)} className="rounded-md p-2 text-[#525252] hover:bg-[#f5f5f5]" aria-label={`Share ${document.title}`}><Share2 size={16} /></button>}
                        {document.canRequestReview && <button type="button" onClick={() => void requestReview(document.id)} disabled={busy} className="rounded-md px-2 py-1 text-xs font-semibold text-[#16834A] hover:bg-[#edf6f0]">Request review</button>}
                        {document.canShare && <button type="button" onClick={() => setReplacingId((current) => current === document.id ? '' : document.id)} className="rounded-md p-2 text-[#525252] hover:bg-[#f5f5f5]" aria-label={`Replace ${document.title}`}><RefreshCw size={16} /></button>}
                        <button type="button" onClick={() => void loadVersions(document.id)} className="rounded-md p-2 text-[#525252] hover:bg-[#f5f5f5]" aria-label={`View versions of ${document.title}`}><FileClock size={16} /></button>
                      </div>
                      {sharingId === document.id && document.canShare && (
                        <form onSubmit={(event) => void shareDocument(event, document.id)} className="mt-2 min-w-56 space-y-2">
                          <input name="recipientEmail" type="email" required placeholder="Recipient university email" className="h-9 w-full rounded-md border border-[#d4d4d4] px-2 text-xs" />
                          <select name="permission" className="h-9 w-full rounded-md border border-[#d4d4d4] bg-white px-2 text-xs"><option value="view">View only</option><option value="download">View and download</option></select>
                          <Button type="submit" disabled={busy} className="h-9 px-3 text-xs">Grant access</Button>
                        </form>
                      )}
                      {replacingId === document.id && document.canShare && (
                        <form onSubmit={(event) => void replaceDocument(event, document.id)} className="mt-2 min-w-56 space-y-2">
                          <input name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,.docx,.txt" required className="block w-full text-xs" />
                          <Button type="submit" disabled={busy} className="h-9 px-3 text-xs">Save new version</Button>
                        </form>
                      )}
                      {(expandedDocumentId === document.id || page === 'versions') && (
                        <div className="mt-2 min-w-60 rounded-lg border border-[#e7e7e7] bg-[#fafafa] p-3">
                          <p className="mb-2 text-xs font-semibold text-[#404040]">Version history</p>
                          {(versions[document.id] ?? []).map((version) => (
                            <div key={version.versionNumber} className="flex items-center justify-between gap-3 border-t border-[#e7e7e7] py-2 text-xs">
                              <span>v{version.versionNumber} · {formatBytes(version.byteSize)}{version.current ? ' · Current' : ''}</span>
                              {document.canDownload && <button type="button" onClick={() => void downloadFile(document.id, version.versionNumber, version.filename, version.current)} className="font-semibold text-[#16834A]">Download</button>}
                            </div>
                          ))}
                          {!versions[document.id]?.length && <p className="text-xs text-[#737373]">No version history available.</p>}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {!loading && visibleDocuments.length === 0 && <tr><td className="px-5 py-8 text-sm text-[#737373]" colSpan={5}>{page === 'shared' ? 'No documents have been shared with you.' : 'Your vault is empty. Add a document to store it securely.'}</td></tr>}
              </tbody>
            </table>
          </div>
        </Card>

        {page === 'upload' && <Card className="p-5">
          <h2 className="font-bold text-[#111111]">Add to your personal vault</h2>
          <p className="mt-1 text-sm leading-5 text-[#737373]">These are private supporting files, not official university documents. PDF, PNG/JPEG, DOCX, or UTF-8 text. Maximum size: 10 MB.</p>
          <form onSubmit={uploadDocument} className="mt-4 space-y-3">
            <label className="block text-xs font-semibold text-[#404040]">Document title<input name="title" maxLength={180} className="mt-1.5 h-10 w-full rounded-lg border border-[#d4d4d4] px-3 text-sm" placeholder="e.g. Transcript" /></label>
            <label className="block text-xs font-semibold text-[#404040]">Document type<select name="category" className="mt-1.5 h-10 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm"><option value="transcript">Academic transcript</option><option value="certificate">Certificate</option><option value="enrollment">Enrollment confirmation</option><option value="student_status">Student status letter</option><option value="completion">Academic completion evidence</option><option value="official_letter">Official university letter</option><option value="supporting">Supporting document</option><option value="other">Other</option></select></label>
            <label className="block text-xs font-semibold text-[#404040]">Choose a file<input name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,.docx,.txt" required className="mt-1.5 block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-[#edf6f0] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#16834A]" /></label>
            <Button type="submit" disabled={busy} className="w-full"><Plus size={16} />{busy ? 'Encrypting…' : 'Add to vault'}</Button>
          </form>
        </Card>}
      </div>}

      {page === 'vault' && <Card className="mt-6 overflow-hidden">
        <div className="border-b border-[#e7e7e7] px-5 py-4">
          <h2 className="font-bold text-[#111111]">Verified university documents</h2>
          <p className="mt-1 text-xs text-[#737373]">Official documents are issued by authorized staff and shown here only after university verification.</p>
        </div>
        {officialDocuments.length ? (
          <div className="divide-y divide-[#f0f0f0]">
            {officialDocuments.map((document) => (
              <div key={document.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <FileCheck2 size={18} className="text-[#16834A]" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#111111]">{document.title}</p>
                  <p className="mt-1 text-xs text-[#737373]">{document.filename} · {document.category} · {document.academicYear}</p>
                </div>
                <a href={apiUrl(`/official-documents/${encodeURIComponent(document.id)}/download`)} className="inline-flex items-center gap-2 text-xs font-semibold text-[#16834A] hover:underline">
                  <Download size={15} /> Download
                </a>
              </div>
            ))}
          </div>
        ) : <p className="px-5 py-6 text-sm text-[#737373]">No verified official documents are available in your account.</p>}
      </Card>}

      {page === 'requests' && <Card id="document-requests" className="mt-6 scroll-mt-24 overflow-hidden">
        <div className="border-b border-[#e7e7e7] px-5 py-4">
          <h2 className="font-bold text-[#111111]">Official document requests</h2>
          <p className="mt-1 text-xs text-[#737373]">Request university-issued documents and follow each request through review and secure delivery.</p>
        </div>
        <div className="grid gap-6 p-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <form onSubmit={submitDocumentRequest} className="space-y-3">
            <label className="block text-xs font-semibold text-[#404040]">Document type
              <select name="requestType" required className="mt-1.5 h-10 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm">
                {officialRequestTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
            <label className="block text-xs font-semibold text-[#404040]">Request details
              <textarea name="description" required maxLength={2000} rows={3} className="mt-1.5 w-full rounded-lg border border-[#d4d4d4] px-3 py-2 text-sm" placeholder="Explain what you need and any relevant dates." />
            </label>
            <label className="block text-xs font-semibold text-[#404040]">Supporting information (optional)
              <textarea name="supportingInfo" maxLength={2000} rows={2} className="mt-1.5 w-full rounded-lg border border-[#d4d4d4] px-3 py-2 text-sm" placeholder="Add details that may help the registrar process your request." />
            </label>
            <Button type="submit" disabled={busy}><Plus size={16} />Submit official request</Button>
          </form>
          <div className="space-y-3">
            {documentRequests.map((item) => {
              const issuedDocument = item.issuedDocumentId
                ? documents.find((document) => document.id === item.issuedDocumentId)
                : undefined
              const statusColor = item.status === 'rejected'
                ? 'bg-red-50 text-red-700'
                : item.status === 'pending'
                  ? 'bg-amber-50 text-amber-800'
                  : 'bg-[#edf6f0] text-[#16834A]'
              return (
                <article key={item.id} className="rounded-lg border border-[#e7e7e7] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div><h3 className="text-sm font-semibold text-[#111111]">{item.requestTypeLabel}</h3><p className="mt-1 text-xs text-[#737373]">Submitted {new Date(item.createdAt).toLocaleDateString()}</p></div>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusColor}`}>{item.status.replaceAll('_', ' ')}</span>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm text-[#525252]">{item.description}</p>
                  {item.supportingInfo && <p className="mt-2 whitespace-pre-wrap text-xs text-[#737373]">Supporting information: {item.supportingInfo}</p>}
                  {item.resolutionReason && <p className="mt-2 rounded-md bg-[#fafafa] px-3 py-2 text-xs text-[#525252]">Registrar note: {item.resolutionReason}</p>}
                  {issuedDocument?.canDownload && <button type="button" onClick={() => void downloadFile(issuedDocument.id, issuedDocument.versionNumber, issuedDocument.filename, true)} className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-[#16834A]"><Download size={15} />Download issued document</button>}
                  {item.issuedOfficialDocumentId && item.issuanceStatus === 'verified_official' && <a href={apiUrl(`/official-documents/${encodeURIComponent(item.issuedOfficialDocumentId)}/download`)} className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-[#16834A]"><Download size={15} />Download verified document</a>}
                </article>
              )
            })}
            {!loading && documentRequests.length === 0 && <p className="rounded-lg border border-dashed border-[#d4d4d4] px-4 py-8 text-center text-sm text-[#737373]">You have no official document requests yet.</p>}
          </div>
        </div>
      </Card>}

      {page === 'records' && <Card id="academic-records" className="mt-6 scroll-mt-24 overflow-hidden">
          <div className="border-b border-[#e7e7e7] px-5 py-4"><h2 className="font-bold text-[#111111]">Academic history</h2><p className="mt-1 text-xs text-[#737373]">Official records released to your account.</p></div>
          <div className="divide-y divide-[#f0f0f0]">
            {records.map((record) => <div key={record.id} className="px-5 py-4"><p className="text-sm font-semibold text-[#111111]">{record.title}</p><p className="mt-1 text-xs capitalize text-[#737373]">{record.type.replaceAll('_', ' ')} · {new Date(record.createdAt).toLocaleDateString()}</p><p className="mt-1 text-xs text-[#737373]">{[record.courseTitle, record.faculty, record.department, record.program, record.academicYear, record.academicStatus, record.enrollmentYear && `Enrolled ${record.enrollmentYear}`, record.graduationYear && `Graduation ${record.graduationYear}`].filter(Boolean).join(' · ')}</p>{Object.entries(record.details ?? {}).filter(([, value]) => ['string', 'number', 'boolean'].includes(typeof value)).slice(0, 12).length > 0 && <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">{Object.entries(record.details ?? {}).filter(([, value]) => ['string', 'number', 'boolean'].includes(typeof value)).slice(0, 12).map(([key, value]) => <div key={key}><dt className="font-semibold capitalize text-[#737373]">{key.replaceAll('_', ' ')}</dt><dd className="mt-0.5 text-[#222222]">{String(value)}</dd></div>)}</dl>}</div>)}
            {!loading && records.length === 0 && <p className="px-5 py-6 text-sm text-[#737373]">No academic records have been issued to your account yet.</p>}
          </div>
      </Card>}

      {page === 'certificates' && <Card id="certificate-list" className="mt-6 scroll-mt-24 overflow-hidden">
          <div className="border-b border-[#e7e7e7] px-5 py-4"><h2 className="font-bold text-[#111111]">Certificates</h2><p className="mt-1 text-xs text-[#737373]">Track university verification status.</p></div>
          <div className="divide-y divide-[#f0f0f0]">
            {certificates.filter((certificate) => certificate.verificationStatus === 'verified').map((certificate) => <div key={certificate.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div><p className="text-sm font-semibold text-[#111111]">{certificate.title}</p><p className="mt-1 text-xs text-[#737373]">{certificate.issuer} · {certificate.serialNumber || 'No serial number'} · Verified {certificate.verifiedAt ? new Date(certificate.verifiedAt).toLocaleDateString() : ''}</p><p className="mt-1 font-mono text-xs text-[#525252]">ID: {certificate.verificationId}</p>{certificate.verificationQrCode && <img className="mt-2 h-24 w-24" alt="Public certificate verification QR code" src={certificate.verificationQrCode} />}</div><div className="flex gap-2"><a className="rounded-lg border px-3 py-2 text-sm font-semibold" target="_blank" rel="noreferrer" href={apiUrl(`/official-documents/${certificate.officialDocumentId}/preview`)}>View PDF</a><a className="rounded-lg border px-3 py-2 text-sm font-semibold" href={apiUrl(`/official-documents/${certificate.officialDocumentId}/download`)}>Download</a></div></div>)}
            {certificates.filter((certificate) => certificate.verificationStatus !== 'verified').map((certificate) => <div key={certificate.id} className="px-5 py-4"><div className="flex items-center justify-between gap-3"><div><p className="text-sm font-semibold text-[#111111]">{certificate.title}</p><p className="mt-1 text-xs text-[#737373]">{certificate.issuer}</p></div><span className="rounded-full bg-[#f5f5f5] px-2.5 py-1 text-xs capitalize text-[#525252]">{certificate.verificationStatus.replaceAll('_', ' ')}</span></div>{certificate.decisionReason && <p className="mt-2 text-sm text-amber-800">Staff request: {certificate.decisionReason}</p>}{certificate.verificationStatus === 'more_info_required' && <form className="mt-3 flex flex-wrap items-center gap-2" onSubmit={async (event) => { event.preventDefault(); const data = new FormData(event.currentTarget); try { await api.resubmitCertificate(certificate.id, String(data.get('supportingDocumentId') || '') || undefined); setNotice('Certificate resubmitted for review.'); await loadWorkspace() } catch (err) { setError(err instanceof Error ? err.message : 'Unable to resubmit certificate') } }}><select name="supportingDocumentId" className="h-10 rounded-lg border px-3 text-sm"><option value="">Add supporting document (optional)</option>{documents.filter((document) => document.canShare).map((document) => <option key={document.id} value={document.id}>{document.title}</option>)}</select><Button type="submit" variant="secondary">Resubmit</Button></form>}</div>)}
            {!loading && certificates.length === 0 && <p className="px-5 py-6 text-sm text-[#737373]">No certificate records are associated with your account.</p>}
          </div>
          <form onSubmit={addCertificate} className="grid gap-3 border-t border-[#e7e7e7] p-5 sm:grid-cols-2">
            <select name="certificateType" required className="h-10 rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm"><option value="">Select certificate type</option><option value="graduation_certificate">Graduation certificate</option><option value="duplicate_certificate">Replacement certificate</option></select>
            <input name="issuer" required maxLength={180} placeholder="Issuing university" className="h-10 rounded-lg border border-[#d4d4d4] px-3 text-sm" />
            <input name="serialNumber" required maxLength={100} placeholder="Certificate serial/reference number" className="h-10 rounded-lg border border-[#d4d4d4] px-3 text-sm" />
            <input name="issueDate" type="date" aria-label="Certificate issue date (optional)" className="h-10 rounded-lg border border-[#d4d4d4] px-3 text-sm" />
            <input name="file" type="file" required accept="application/pdf,.pdf" className="h-10 text-sm sm:col-span-2" />
            <select name="supportingDocumentId" className="h-10 rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm sm:col-span-2"><option value="">Attach supporting document (optional)</option>{documents.filter((document) => document.canShare).map((document) => <option key={document.id} value={document.id}>{document.title}</option>)}</select>
            <div className="sm:col-span-2"><Button type="submit" variant="secondary" disabled={busy}>{busy ? 'Uploading securely…' : 'Submit for verification'}</Button></div>
          </form>
      </Card>}

      {page === 'scholarships' && <Card id="scholarship-packages" className="mt-6 scroll-mt-24 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[#e7e7e7] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="font-bold text-[#111111]">Scholarship document packages</h2><p className="mt-1 text-xs text-[#737373]">Group your own files for an application.</p></div>
          <form onSubmit={addScholarshipPackage} className="flex w-full gap-2 sm:w-auto"><input name="title" required maxLength={180} placeholder="Package name" className="h-10 min-w-0 flex-1 rounded-lg border border-[#d4d4d4] px-3 text-sm sm:w-56" /><Button type="submit" variant="secondary" disabled={busy}>Create</Button></form>
        </div>
        <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
          {packages.map((item) => <div key={item.id} className="rounded-lg border border-[#e7e7e7] p-4"><p className="font-semibold text-[#111111]">{item.title}</p><p className="mt-1 text-xs text-[#737373]">{item.documents.length} attached documents</p><form onSubmit={(event) => void attachPackageDocuments(event, item.id)} className="mt-3 space-y-2"><label className="block text-xs font-semibold text-[#525252]">Add vault documents<select name="documentIds" multiple className="mt-1.5 h-20 w-full rounded-md border border-[#d4d4d4] bg-white p-2 text-xs">{documents.filter((document) => document.canShare).map((document) => <option key={document.id} value={document.id}>{document.title}</option>)}</select></label><Button type="submit" variant="secondary" disabled={busy} className="h-9 px-3 text-xs">Add selected</Button></form></div>)}
          {!loading && packages.length === 0 && <p className="text-sm text-[#737373]">No scholarship packages created yet.</p>}
        </div>
      </Card>}
    </AppShell>
  )
}
