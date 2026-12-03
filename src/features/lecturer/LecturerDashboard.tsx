import { useCallback, useEffect, useState } from 'react'
import { BookOpen, Check, ClipboardCheck, FileText, Users, X } from 'lucide-react'
import { AppShell } from '../../layouts/AppShell'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { api } from '../../services/api'

type Summary = { stats: Record<string, number> }
type Course = { id: string; code: string; title: string; academicYear: string; term: string }
type RecordItem = { id: string; studentId: string; studentName?: string; title: string; type: string; createdAt: string }
type DocumentItem = { id: string; title: string; filename: string; category: string }
type Review = { id: string; documentId: string; document: DocumentItem; requestedBy: string; createdAt: string }
type AssignedStudent = { id: string; firstName: string; lastName: string; email: string; courseTitle: string }

export function LecturerDashboard() {
  const [summary, setSummary] = useState<Summary>({ stats: {} })
  const [courses, setCourses] = useState<Course[]>([])
  const [records, setRecords] = useState<RecordItem[]>([])
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [students, setStudents] = useState<AssignedStudent[]>([])
  const [reviews, setReviews] = useState<Review[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')

  const loadWorkspace = useCallback(async () => {
    const [dashboard, loadedCourses, loadedRecords, loadedDocuments, loadedReviews] = await Promise.all([
      api.workspaceDashboard(),
      api.courses(),
      api.academicRecords(),
      api.documents(),
      api.reviews(),
    ])
    const enrolledLists = await Promise.all(
      loadedCourses.map((course: Course) => api.courseStudents(course.id)),
    )
    setSummary(dashboard)
    setCourses(loadedCourses)
    setRecords(loadedRecords)
    setDocuments(loadedDocuments)
    setReviews(loadedReviews)
    setStudents(enrolledLists.flatMap((items: Omit<AssignedStudent, 'courseTitle'>[], index: number) =>
      items.map((student) => ({ ...student, courseTitle: loadedCourses[index].title })),
    ))
    setError('')
  }, [])

  useEffect(() => {
    let active = true
    loadWorkspace()
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load lecturer workspace')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [loadWorkspace])

  async function resolveReview(reviewId: string, status: 'approved' | 'rejected') {
    setBusyId(reviewId)
    setError('')
    try {
      await api.resolveReview(reviewId, status)
      await loadWorkspace()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update review')
    } finally {
      setBusyId('')
    }
  }

  const stats = [
    { label: 'Assigned courses', value: summary.stats.courses, icon: BookOpen },
    { label: 'Assigned students', value: summary.stats.students, icon: Users },
    { label: 'Pending reviews', value: summary.stats.pendingReviews, icon: ClipboardCheck },
  ]

  return (
    <AppShell role="Lecturer">
      <div id="dashboard-overview" className="scroll-mt-24">
        <p className="mb-1 text-sm font-medium text-[#737373]">Teaching workspace</p>
        <h1 className="text-2xl font-bold tracking-tight text-[#111111] sm:text-3xl">Academic overview</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#737373]">Review materials and records only for courses assigned to your account.</p>
      </div>
      {error && <p className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p>}

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon }) => (
          <Card key={label} className="p-5">
            <div className="flex items-center justify-between">
              <div><p className="text-sm text-[#737373]">{label}</p><p className="mt-2 text-3xl font-bold">{loading ? '—' : value ?? 0}</p></div>
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-[#edf6f0] text-[#16834A]"><Icon size={20} /></span>
            </div>
          </Card>
        ))}
      </div>

      <Card id="assigned-courses" className="mt-6 scroll-mt-24 overflow-hidden">
        <div className="border-b border-[#e7e7e7] px-5 py-4">
          <h2 className="font-bold text-[#111111]">Assigned courses</h2>
          <p className="mt-1 text-xs text-[#737373]">Course access is managed by your university administrator.</p>
        </div>
        <div className="grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <div key={course.id} className="rounded-lg border border-[#e7e7e7] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#16834A]">{course.code}</p>
              <h3 className="mt-2 font-semibold text-[#111111]">{course.title}</h3>
              <p className="mt-1 text-xs text-[#737373]">{course.academicYear} · {course.term}</p>
            </div>
          ))}
          {!loading && courses.length === 0 && <p className="text-sm text-[#737373]">No courses are assigned to your account.</p>}
        </div>
      </Card>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card id="student-records" className="scroll-mt-24 overflow-hidden">
          <div className="border-b border-[#e7e7e7] px-5 py-4">
            <h2 className="font-bold text-[#111111]">Authorized student records</h2>
            <p className="mt-1 text-xs text-[#737373]">Limited to your assigned courses.</p>
          </div>
          <div className="divide-y divide-[#f0f0f0]">
            {records.map((record) => (
              <div key={record.id} className="flex items-start gap-3 px-5 py-4">
                <FileText size={18} className="mt-0.5 shrink-0 text-[#16834A]" />
                <div><p className="text-sm font-semibold text-[#111111]">{record.title}</p><p className="mt-1 text-xs text-[#737373]">{record.studentName || `Student ${record.studentId.slice(0, 8)}`} · {record.type} · {new Date(record.createdAt).toLocaleDateString()}</p></div>
              </div>
            ))}
            {!loading && records.length === 0 && <p className="px-5 py-6 text-sm text-[#737373]">No academic records are available for your assigned courses.</p>}
          </div>
        </Card>

        <Card id="assigned-students" className="scroll-mt-24 overflow-hidden">
          <div className="border-b border-[#e7e7e7] px-5 py-4">
            <h2 className="font-bold text-[#111111]">Assigned students</h2>
            <p className="mt-1 text-xs text-[#737373]">Active students enrolled in your assigned courses.</p>
          </div>
          <div className="divide-y divide-[#f0f0f0]">
            {students.map((student, index) => (
              <div key={`${student.id}-${student.courseTitle}-${index}`} className="px-5 py-4">
                <p className="text-sm font-semibold text-[#111111]">{student.firstName} {student.lastName}</p>
                <p className="mt-1 text-xs text-[#737373]">{student.email} · {student.courseTitle}</p>
              </div>
            ))}
            {!loading && students.length === 0 && <p className="px-5 py-6 text-sm text-[#737373]">No students are enrolled in your assigned courses.</p>}
          </div>
        </Card>

        <Card id="review-queue" className="scroll-mt-24 overflow-hidden">
          <div className="border-b border-[#e7e7e7] px-5 py-4">
            <h2 className="font-bold text-[#111111]">Document review queue</h2>
            <p className="mt-1 text-xs text-[#737373]">Requests assigned to you.</p>
          </div>
          <div className="divide-y divide-[#f0f0f0]">
            {reviews.map((review) => (
              <div key={review.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div><p className="text-sm font-semibold text-[#111111]">{review.document?.title || 'Document review'}</p><p className="mt-1 text-xs text-[#737373]">Requested {new Date(review.createdAt).toLocaleDateString()}</p></div>
                <div className="flex gap-2">
                  <Button variant="secondary" disabled={busyId === review.id} onClick={() => void resolveReview(review.id, 'approved')}><Check size={15} />Approve</Button>
                  <button type="button" disabled={busyId === review.id} onClick={() => void resolveReview(review.id, 'rejected')} className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#d4d4d4] px-3 text-sm font-semibold text-[#525252] hover:border-red-300 hover:text-red-700 disabled:opacity-50"><X size={15} />Decline</button>
                </div>
              </div>
            ))}
            {!loading && reviews.length === 0 && <p className="px-5 py-6 text-sm text-[#737373]">No pending reviews assigned to you.</p>}
          </div>
        </Card>
      </div>

      <Card id="authorized-documents" className="mt-6 scroll-mt-24 overflow-hidden">
        <div className="border-b border-[#e7e7e7] px-5 py-4">
          <h2 className="font-bold text-[#111111]">Authorized documents</h2>
          <p className="mt-1 text-xs text-[#737373]">Files attached to your assigned courses or explicitly shared with you.</p>
        </div>
        <div className="divide-y divide-[#f0f0f0]">
          {documents.map((document) => (
            <div key={document.id} className="flex items-center gap-3 px-5 py-4">
              <FileText size={18} className="text-[#16834A]" />
              <div><p className="text-sm font-semibold">{document.title}</p><p className="text-xs text-[#737373]">{document.filename} · {document.category}</p></div>
            </div>
          ))}
          {!loading && documents.length === 0 && <p className="px-5 py-6 text-sm text-[#737373]">No shared or course-linked documents are available.</p>}
        </div>
      </Card>
    </AppShell>
  )
}
