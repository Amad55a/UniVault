import { useEffect, useState } from 'react'
import { api } from '../../services/api'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'

type AcademicProfile = {
  personal: { fullName: string; universityId: string; email: string }
  official: { university?: string; faculty?: string; department?: string; program?: string; academicYear?: string; semester?: string; enrollmentStatus?: string; enrollmentYear?: string; graduationYear?: string; gpa: number | null; cgpa: number | null; gpaSource?: string; courses: { title: string; code: string; term: string; grade?: string; credits?: number }[]; history: { id: string; title: string; type: string; createdAt: string }[] }
  editable: { skills: string[]; languages: string[]; projects: unknown[]; experience: unknown[] }
  verifiedCertificates: { id: string; title: string; issuer: string; verificationId: string }[]
  documents: { id: string; title: string; type: string; verified: boolean; source: string }[]
  achievements: { title: string; source: string; verified: boolean }[]
}

export function AcademicProfilePage() {
  const [profile, setProfile] = useState<AcademicProfile | null>(null)
  const [skills, setSkills] = useState('')
  const [languages, setLanguages] = useState('')
  const [projects, setProjects] = useState('')
  const [experience, setExperience] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const load = () => api.academicProfile().then((value) => {
    const result = value as AcademicProfile
    setProfile(result)
    setSkills(result.editable.skills.join('\n'))
    setLanguages(result.editable.languages.join('\n'))
    setProjects(result.editable.projects.map(String).join('\n'))
    setExperience(result.editable.experience.map(String).join('\n'))
  })
  useEffect(() => { load().catch((err: unknown) => setError(err instanceof Error ? err.message : 'Unable to load academic profile')) }, [])
  async function save() {
    setBusy(true); setError(''); setNotice('')
    try {
      const result = await api.updateAcademicProfile({ skills: skills.split('\n').map((v) => v.trim()).filter(Boolean), languages: languages.split('\n').map((v) => v.trim()).filter(Boolean), projects: projects.split('\n').map((v) => v.trim()).filter(Boolean), experience: experience.split('\n').map((v) => v.trim()).filter(Boolean) })
      setProfile(result as AcademicProfile); setNotice('Personal profile sections saved.')
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to save profile') } finally { setBusy(false) }
  }
  async function downloadCv() {
    try { const blob = await api.scholarshipCv() as Blob; const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'univault-academic-cv.txt'; link.click(); URL.revokeObjectURL(url) }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to generate CV') }
  }
  async function downloadPortfolio() {
    try { const blob = await api.academicPortfolio() as Blob; const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'univault-portfolio.html'; link.click(); URL.revokeObjectURL(url) }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to generate portfolio') }
  }
  if (!profile) return <div role={error ? 'alert' : 'status'} className="text-sm">{error || 'Loading academic profile…'}</div>
  const official = profile.official
  return <div className="mx-auto max-w-5xl space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">Academic Profile</h1><p className="mt-1 text-sm text-neutral-600">Official academic details come from university records. Only personal sections below are editable.</p></div><div className="flex gap-2"><Button onClick={() => void downloadCv()} variant="secondary">Download CV draft</Button><Button onClick={() => void downloadPortfolio()} variant="secondary">Download portfolio draft</Button></div></header>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}{notice && <p role="status" className="text-sm text-green-700">{notice}</p>}
    <Card className="p-5"><h2 className="font-bold">Official university profile</h2><dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">{Object.entries({ Name: profile.personal.fullName, 'University ID': profile.personal.universityId, University: official.university, Faculty: official.faculty, Department: official.department, Programme: official.program, 'Academic year': official.academicYear, Semester: official.semester, 'Enrollment status': official.enrollmentStatus, 'Enrollment year': official.enrollmentYear, 'Graduation year': official.graduationYear, GPA: official.gpa ?? 'Not present in official records', CGPA: official.cgpa ?? 'Not present in official records' }).map(([label, value]) => <div key={label}><dt className="text-xs font-semibold uppercase text-neutral-500">{label}</dt><dd className="mt-1">{value || 'Not recorded'}</dd></div>)}</dl><p className="mt-3 text-xs text-neutral-500">{official.gpaSource || 'GPA is not inferred when authoritative grade points and credits are missing.'}</p></Card>
    <Card className="p-5"><h2 className="font-bold">Academic history and course results</h2><div className="mt-3 divide-y">{official.history.map((record) => <p key={record.id} className="py-2 text-sm">{record.title} · {record.type} <span className="text-xs text-neutral-500">· University record · {new Date(record.createdAt).toLocaleDateString()}</span></p>)}{!official.history.length && <p className="py-3 text-sm text-neutral-500">No official records are available.</p>}</div><div className="mt-3 divide-y">{official.courses.map((course, i) => <p key={`${course.code}-${i}`} className="py-2 text-sm">{course.code} {course.title} · {course.term} · Grade {course.grade || 'not recorded'} · {course.credits ?? '—'} credits</p>)}</div></Card>
    <div className="grid gap-5 md:grid-cols-2"><Card className="p-5"><h2 className="font-bold">Verified certificates</h2>{profile.verifiedCertificates.map((c) => <p className="mt-3 text-sm" key={c.id}>{c.title} · {c.issuer} · {c.verificationId}</p>)}{!profile.verifiedCertificates.length && <p className="mt-3 text-sm text-neutral-500">No verified certificates yet.</p>}</Card><Card className="p-5"><h2 className="font-bold">Academic documents and achievements</h2>{profile.documents.map((d) => <p className="mt-3 text-sm" key={d.id}>{d.title} · {d.verified ? 'Verified official' : 'Personal vault'}</p>)}{profile.achievements.map((a, i) => <p className="mt-2 text-sm" key={i}>{a.title} · {a.source}</p>)}</Card></div>
    <Card className="space-y-3 p-5"><h2 className="font-bold">Personal profile sections</h2><p className="text-xs text-neutral-500">Enter one item per line. These are personal statements, not verified university credentials.</p>{[[skills,setSkills,'Skills'],[languages,setLanguages,'Languages'],[projects,setProjects,'Projects'],[experience,setExperience,'Experience']].map(([value,setter,label]) => <label key={label as string} className="block text-sm font-semibold">{label as string}<textarea className="mt-1 block w-full rounded border p-2 text-sm" rows={3} value={value as string} onChange={(e) => (setter as (v:string)=>void)(e.target.value)} /></label>)}<Button disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save personal sections'}</Button></Card>
  </div>
}
