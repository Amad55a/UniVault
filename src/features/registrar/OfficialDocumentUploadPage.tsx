import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react'
import { Cloud, FilePlus2, LoaderCircle, Search, ShieldCheck, UploadCloud } from 'lucide-react'
import { AppShell } from '../../layouts/AppShell'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import {
  api,
  ApiError,
  type OfficialDocumentAcademicYear,
  type OfficialDocumentCategory,
  type OfficialDocumentStructure,
  type OfficialDocumentStudent,
} from '../../services/api'

const MAX_FILE_BYTES = 100 * 1024 * 1024
const ACCEPTED_FORMATS = '.pdf,.docx,.xlsx,.jpg,.jpeg,.png'

type Props = { role: 'University Staff' | 'Administrator' }

function messageForError(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Session expired. Sign in again to continue.'
    if (error.status === 403) return 'Access denied or official-document permission is missing.'
    if (error.status >= 500) return 'The server could not complete the request. Try again later.'
  }
  return error instanceof Error ? error.message : fallback
}

export function OfficialDocumentUploadPage({ role }: Props) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [categories, setCategories] = useState<OfficialDocumentCategory[]>([])
  const [structure, setStructure] = useState<OfficialDocumentStructure | null>(null)
  const [academicYears, setAcademicYears] = useState<OfficialDocumentAcademicYear[]>([])
  const [student, setStudent] = useState<OfficialDocumentStudent | null>(null)
  const [destination, setDestination] = useState<'student_linked' | 'university_repository'>('student_linked')
  const [universityId, setUniversityId] = useState('')
  const [issuingFacultyId, setIssuingFacultyId] = useState('')
  const [issuingDepartmentId, setIssuingDepartmentId] = useState('')
  const [academicYearId, setAcademicYearId] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [stage, setStage] = useState<'idle' | 'uploading' | 'scanning' | 'complete'>('idle')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function loadPage() {
    const [loadedCategories, loadedStructure, loadedAcademicYears] = await Promise.all([
      api.officialDocumentCategories(),
      api.officialDocumentStructure(),
      api.officialDocumentAcademicYears(),
    ])
    setCategories(loadedCategories)
    setStructure(loadedStructure)
    setAcademicYears(loadedAcademicYears)
  }

  useEffect(() => {
    let active = true
    loadPage()
      .catch((err) => {
        if (active) setError(messageForError(err, 'Unable to load the official document workspace'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  async function findStudent() {
    setStudent(null)
    setError('')
    setNotice('')
    try {
      const result = await api.lookupOfficialDocumentStudent(universityId.trim())
      setStudent(result)
      setIssuingFacultyId(result.facultyId || '')
      setIssuingDepartmentId(result.departmentId || '')
      setAcademicYearId(result.academicYearId || academicYears[0]?.id || '')
    } catch (err) {
      setError(messageForError(err, 'Unable to find that student within your authorized scope'))
    }
  }

  function chooseFile(nextFile?: File) {
    setError('')
    setNotice('')
    setStage('idle')
    setProgress(0)
    if (!nextFile) {
      setFile(null)
      return
    }
    if (nextFile.size > MAX_FILE_BYTES) {
      setFile(null)
      setError('File exceeds the 100 MB size limit.')
      return
    }
    setFile(nextFile)
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    chooseFile(event.dataTransfer.files[0])
  }

  async function submitUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    if ((destination === 'student_linked' && !student) || !file) {
      setError(destination === 'student_linked' ? 'Find the student and select a document before uploading.' : 'Select a document before uploading.')
      return
    }
    const data = new FormData(form)
    data.set('destination', destination)
    if (student) data.set('studentUniversityId', student.universityId)
    data.set('file', file)
    setBusy(true)
    setError('')
    setNotice('')
    setStage('uploading')
    setProgress(0)
    try {
      const uploaded = await api.uploadOfficialDocument(data, (value) => {
        setProgress(value)
        if (value >= 100) setStage('scanning')
      })
      setStage('complete')
      setNotice(`Document uploaded securely and is pending university verification. Reference ${uploaded.id.slice(0, 8)}.`)
      setFile(null)
      form.reset()
      setStudent(null)
      setDestination('student_linked')
      setUniversityId('')
      setIssuingFacultyId('')
      setIssuingDepartmentId('')
      setAcademicYearId('')
    } catch (err) {
      setStage('idle')
      setError(messageForError(err, 'Official document upload failed'))
    } finally {
      setBusy(false)
    }
  }

  const departments = structure?.departments.filter((department) => department.parentId === issuingFacultyId) ?? []
  const programs = structure?.programs.filter((program) => program.parentId === student?.departmentId) ?? []
  const activeCategories = categories.filter((category) => category.active)
  const categoryParents = activeCategories.filter((category) => !category.parentSlug && (
    activeCategories.some((child) => child.parentSlug === category.slug)
  ))
  const standaloneCategories = activeCategories.filter((category) => !category.parentSlug && (
    !activeCategories.some((child) => child.parentSlug === category.slug)
  ))

  return (
    <AppShell role={role}>
      <div className="mx-auto max-w-6xl space-y-6">
        <header>
          <p className="mb-1 text-sm font-medium text-[#737373]">Official university repository</p>
          <h1 className="text-2xl font-bold tracking-tight text-[#111111] sm:text-3xl">Create official document</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[#737373]">
            Uploads are restricted to authorized staff and administrators. Each file is validated and malware-scanned before encryption and private cloud storage; uploaded files remain pending until independently verified.
          </p>
          <button type="button" className="mt-3 text-sm font-semibold text-[#16834A] hover:underline" onClick={() => {
            const route = role === 'Administrator' ? '/admin/documents' : '/staff/documents'
            window.history.pushState(null, '', route)
            window.dispatchEvent(new PopStateEvent('popstate'))
          }}>Open document register</button>
        </header>

        {(error || notice) && (
          <p className={`rounded-lg border px-4 py-3 text-sm ${error ? 'border-red-200 bg-red-50 text-red-800' : 'border-green-200 bg-green-50 text-green-900'}`} role={error ? 'alert' : 'status'}>
            {error || notice}
          </p>
        )}

        <Card className="overflow-hidden">
          <div className="border-b border-[#e7e7e7] px-5 py-4">
            <h2 className="font-bold text-[#111111]">Registration details</h2>
            <p className="mt-1 text-xs text-[#737373]">Choose whether this document belongs to a student or the university repository.</p>
          </div>
          <form onSubmit={submitUpload} className="space-y-5 p-5">
            <label className="block text-xs font-semibold text-[#404040]">
              Document destination
              <select name="destination" value={destination} onChange={(event) => {
                setDestination(event.target.value as typeof destination)
                setStudent(null)
                setUniversityId('')
              }} required className="mt-1.5 h-11 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm">
                <option value="student_linked">Issue document to a student</option>
                <option value="university_repository">Save to university repository</option>
              </select>
            </label>
            {destination === 'student_linked' && <>
            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="min-w-0 flex-1 text-xs font-semibold text-[#404040]">
                Student University ID
                <input
                  value={universityId}
                  onChange={(event) => setUniversityId(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      void findStudent()
                    }
                  }}
                  autoComplete="off"
                  required
                  maxLength={40}
                  className="mt-1.5 h-11 w-full rounded-lg border border-[#d4d4d4] px-3 text-sm"
                  placeholder="Enter the exact University ID"
                />
              </label>
              <Button type="button" variant="secondary" disabled={!universityId.trim()} onClick={() => void findStudent()} className="mt-auto h-11">
                <Search size={16} /> Find student
              </Button>
            </div>

            {student && (
              <div className="rounded-lg border border-[#dceee2] bg-[#f7fbf8] p-4">
                <p className="text-sm font-semibold text-[#111111]">{student.firstName} {student.lastName}</p>
                <p className="mt-1 text-xs text-[#525252]">{student.universityId} · {student.faculty} · {student.department} · {student.program}</p>
                <p className="mt-1 text-xs text-[#737373]">{structure?.university.name} · Student academic year: {student.academicYear || 'Not assigned'}</p>
              </div>
            )}
            </>}

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-semibold text-[#404040]">
                Document category
                <select name="category" required defaultValue="" className="mt-1.5 h-11 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm">
                  <option value="" disabled>Select category</option>
                  {categoryParents.map((parent) => (
                    <optgroup key={parent.slug} label={parent.label}>
                      {activeCategories.filter((category) => category.parentSlug === parent.slug).map((category) => (
                        <option key={category.slug} value={category.slug}>{category.label}</option>
                      ))}
                    </optgroup>
                  ))}
                  {standaloneCategories.map((category) => <option key={category.slug} value={category.slug}>{category.label}</option>)}
                </select>
              </label>
              <label className="text-xs font-semibold text-[#404040]">
                Document title
                <input name="title" required maxLength={180} className="mt-1.5 h-11 w-full rounded-lg border border-[#d4d4d4] px-3 text-sm" />
              </label>
              <label className="text-xs font-semibold text-[#404040]">
                Document type
                <input name="documentType" required maxLength={100} className="mt-1.5 h-11 w-full rounded-lg border border-[#d4d4d4] px-3 text-sm" />
              </label>
              <label className="text-xs font-semibold text-[#404040]">
                Reference or serial number
                <input name="referenceNumber" required maxLength={100} className="mt-1.5 h-11 w-full rounded-lg border border-[#d4d4d4] px-3 text-sm" />
              </label>
              <label className="text-xs font-semibold text-[#404040]">
                Issue date
                <input name="issueDate" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} className="mt-1.5 h-11 w-full rounded-lg border border-[#d4d4d4] px-3 text-sm" />
              </label>
              <label className="text-xs font-semibold text-[#404040]">
                Academic year covered
                <select name="academicYearId" value={academicYearId} onChange={(event) => setAcademicYearId(event.target.value)} required className="mt-1.5 h-11 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm">
                  <option value="" disabled>Select academic year</option>
                  {academicYears.map((year) => <option key={year.id} value={year.id}>{year.name}</option>)}
                </select>
              </label>
              <label className="text-xs font-semibold text-[#404040]">
                Issuing faculty
                <select name="issuingFacultyId" value={issuingFacultyId} onChange={(event) => {
                  setIssuingFacultyId(event.target.value)
                  setIssuingDepartmentId('')
                }} required className="mt-1.5 h-11 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm">
                  <option value="" disabled>Select faculty</option>
                  {structure?.faculties.map((faculty) => <option key={faculty.id} value={faculty.id}>{faculty.name}</option>)}
                </select>
              </label>
              <label className="text-xs font-semibold text-[#404040] sm:col-span-2">
                Issuing department
                <select name="issuingDepartmentId" value={issuingDepartmentId} onChange={(event) => setIssuingDepartmentId(event.target.value)} required disabled={!issuingFacultyId} className="mt-1.5 h-11 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm">
                  <option value="" disabled>Select department</option>
                  {departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
                </select>
              </label>
              <label className="text-xs font-semibold text-[#404040]">
                Issuing authority
                <input name="issuingAuthority" required maxLength={180} className="mt-1.5 h-11 w-full rounded-lg border border-[#d4d4d4] px-3 text-sm" />
              </label>
              <label className="text-xs font-semibold text-[#404040]">
                Internal description or notes
                <input name="description" maxLength={2000} className="mt-1.5 h-11 w-full rounded-lg border border-[#d4d4d4] px-3 text-sm" />
              </label>
            </div>
            {student && <p className="text-xs text-[#737373]">Academic program: {programs.find((program) => program.id === student.programId)?.name || student.program || 'Not assigned'}</p>}

            <div
              onDragOver={(event) => event.preventDefault()}
              onDrop={handleDrop}
              className="rounded-xl border-2 border-dashed border-[#cbd5ce] bg-[#fbfdfb] p-6 text-center"
            >
              <UploadCloud size={28} className="mx-auto text-[#16834A]" />
              <p className="mt-2 text-sm font-semibold text-[#222222]">{file ? file.name : 'Drop a document here or browse files'}</p>
              <p className="mt-1 text-xs text-[#737373]">PDF, DOCX, XLSX, JPG, JPEG, or PNG · Maximum 100 MB</p>
              <input
                ref={fileInput}
                type="file"
                accept={ACCEPTED_FORMATS}
                className="sr-only"
                onChange={(event) => chooseFile(event.target.files?.[0])}
              />
              <Button type="button" variant="secondary" onClick={() => fileInput.current?.click()} className="mt-4">
                <FilePlus2 size={16} /> Browse files
              </Button>
            </div>

            {stage !== 'idle' && (
              <div className="space-y-3 rounded-lg border border-[#e7e7e7] p-4" aria-live="polite">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#404040]">{stage === 'uploading' ? 'Uploading file' : stage === 'scanning' ? 'Validating and scanning on the server' : 'Security checks passed'}</span>
                  <span className="text-[#737373]">{progress}%</span>
                </div>
                <progress value={progress} max="100" className="h-2 w-full accent-[#16834A]" />
                <div className="grid gap-2 text-xs text-[#525252] sm:grid-cols-3">
                  <span className="flex items-center gap-2"><ShieldCheck size={15} /> Security scan {stage === 'complete' ? 'passed' : stage === 'scanning' ? 'in progress' : 'pending'}</span>
                  <span className="flex items-center gap-2">AES-256-GCM {stage === 'complete' ? 'encrypted' : 'after scan'}</span>
                  <span className="flex items-center gap-2"><Cloud size={15} /> Private cloud {stage === 'complete' ? 'stored' : 'after encryption'}</span>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e7e7e7] pt-4">
              <p className="text-xs text-[#737373]">A second authorized staff member must verify the document before it becomes official.</p>
              <Button type="submit" disabled={busy || loading || !file || (destination === 'student_linked' && !student) || !activeCategories.some((item) => item.active) || !issuingDepartmentId || !academicYearId}>
                {busy ? <><LoaderCircle size={16} className="animate-spin" /> Secure upload in progress</> : <><UploadCloud size={16} /> Upload document</>}
              </Button>
            </div>
          </form>
        </Card>

      </div>
    </AppShell>
  )
}
