import { useEffect, useState, type FormEvent } from 'react'
import { AppShell } from '../../layouts/AppShell'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { api, type OfficialDocumentAcademicUnit, type OfficialDocumentAcademicYear } from '../../services/api'

const roles = [
  'Student',
  'University Staff',
  'Administrator',
]

type ManagedUser = {
  id: string
  universityId: string
  email: string
  firstName: string
  lastName: string
  status: 'active' | 'suspended' | 'deactivated'
  roles: string[]
  mfaEnabled: boolean
  lastLoginAt: string | null
}

type StaffAssignment = {
  id: string
  staffId: string
  staffName: string
  studentId: string
  studentName: string
}

export type AdminUserPage = 'directory' | 'create-user' | 'roles' | 'assignments' | 'mfa-recovery'

const pageTitles: Record<AdminUserPage, string> = {
  directory: 'User directory',
  'create-user': 'Create user',
  roles: 'Role assignment',
  assignments: 'Staff assignments',
  'mfa-recovery': 'MFA recovery',
}

export function UserManagementPage({ page = 'directory' }: { page?: AdminUserPage }) {
  const [universityId, setUniversityId] = useState('')
  const [email, setEmail] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [temporaryPassword, setTemporaryPassword] = useState('')
  const [role, setRole] = useState('Student')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [users, setUsers] = useState<ManagedUser[]>([])
  const [assignments, setAssignments] = useState<StaffAssignment[]>([])
  const [academicUnits, setAcademicUnits] = useState<OfficialDocumentAcademicUnit[]>([])
  const [academicYears, setAcademicYears] = useState<OfficialDocumentAcademicYear[]>([])
  const [search, setSearch] = useState('')
  const [staffId, setStaffId] = useState('')
  const [studentId, setStudentId] = useState('')
  const [scopeStaffId, setScopeStaffId] = useState('')
  const [scopeFacultyId, setScopeFacultyId] = useState('')
  const [scopeDepartmentId, setScopeDepartmentId] = useState('')
  const [profileStudentId, setProfileStudentId] = useState('')
  const [profileFacultyId, setProfileFacultyId] = useState('')
  const [profileDepartmentId, setProfileDepartmentId] = useState('')
  const [profileProgramId, setProfileProgramId] = useState('')
  const [profileAcademicYearId, setProfileAcademicYearId] = useState('')
  const [profileEnrollmentYear, setProfileEnrollmentYear] = useState('')
  const [selectedUserId, setSelectedUserId] = useState('')
  const [selectedRoles, setSelectedRoles] = useState<string[]>(['Student'])

  async function refreshUsers() {
    try {
      setUsers(await api.users())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load users')
    }
  }

  async function refreshAssignments() {
    try {
      setAssignments(await api.staffAssignments())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load staff assignments')
    }
  }

  useEffect(() => {
    api.users()
      .then((loadedUsers: ManagedUser[]) => setUsers(loadedUsers))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load users'))
      .finally(() => setLoading(false))
    if (page === 'assignments') {
      api.staffAssignments()
        .then((loadedAssignments: StaffAssignment[]) => setAssignments(loadedAssignments))
        .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load staff assignments'))
      api.academicUnits()
        .then((loadedUnits: OfficialDocumentAcademicUnit[]) => setAcademicUnits(loadedUnits))
        .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load academic units'))
      api.officialDocumentAcademicYears()
        .then((loadedYears) => setAcademicYears(loadedYears))
        .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load academic years'))
    }
  }, [page])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setMessage('')
    setError('')
    try {
      const result = await api.createUser({
        universityId,
        email,
        firstName,
        lastName,
        temporaryPassword,
        roles: [role],
      })
      setMessage(`Account created: ${result.email}`)
      setUniversityId('')
      setEmail('')
      setFirstName('')
      setLastName('')
      setTemporaryPassword('')
      await refreshUsers()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account')
    }
  }

  async function createAssignment(event: FormEvent) {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      await api.createStaffAssignment(staffId, studentId)
      setMessage('Student assigned to staff member.')
      setStaffId('')
      setStudentId('')
      await refreshAssignments()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create assignment')
    }
  }

  async function selectScopeStaff(nextStaffId: string) {
    setScopeStaffId(nextStaffId)
    setScopeFacultyId('')
    setScopeDepartmentId('')
    if (!nextStaffId) return
    try {
      const scope = await api.staffAcademicScope(nextStaffId)
      setScopeFacultyId(scope.facultyId || '')
      setScopeDepartmentId(scope.departmentId || '')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load staff academic scope')
    }
  }

  async function saveStaffScope(event: FormEvent) {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      await api.updateStaffAcademicScope(scopeStaffId, scopeFacultyId, scopeDepartmentId)
      setMessage('Staff academic scope saved. Document access remains limited to that scope and explicit assignments.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save staff academic scope')
    }
  }

  async function selectProfileStudent(nextStudentId: string) {
    setProfileStudentId(nextStudentId)
    setProfileFacultyId('')
    setProfileDepartmentId('')
    setProfileProgramId('')
    setProfileAcademicYearId('')
    setProfileEnrollmentYear('')
    if (!nextStudentId) return
    try {
      const profile = await api.studentAcademicProfile(nextStudentId)
      setProfileFacultyId(profile.facultyId || '')
      setProfileDepartmentId(profile.departmentId || '')
      setProfileProgramId(profile.programId || '')
      setProfileAcademicYearId(profile.academicYearId || '')
      setProfileEnrollmentYear(profile.enrollmentYear || '')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load student academic profile')
    }
  }

  async function saveStudentAcademicProfile(event: FormEvent) {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      await api.updateStudentAcademicProfile(profileStudentId, {
        facultyId: profileFacultyId,
        departmentId: profileDepartmentId,
        programId: profileProgramId,
        academicYearId: profileAcademicYearId,
        enrollmentYear: profileEnrollmentYear,
      })
      setMessage('Student academic profile saved.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save student academic profile')
    }
  }

  const filteredUsers = users.filter((user) =>
    `${user.firstName} ${user.lastName} ${user.universityId} ${user.email}`.toLowerCase().includes(search.toLowerCase()),
  )
  const faculties = academicUnits.filter((unit) => unit.kind === 'faculty')
  const departments = academicUnits.filter((unit) => unit.kind === 'department' && unit.parentId === scopeFacultyId)
  const profileDepartments = academicUnits.filter((unit) => unit.kind === 'department' && unit.parentId === profileFacultyId)
  const profilePrograms = academicUnits.filter((unit) => unit.kind === 'program' && unit.parentId === profileDepartmentId)

  return (
    <AppShell role="Administrator">
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <p className="mb-1 text-sm font-medium text-[#737373]">Platform administration</p>
          <h1 className="text-2xl font-bold tracking-tight text-[#111111]">{pageTitles[page]}</h1>
        </div>
        {(error || message) && <p className={`rounded-lg border px-4 py-3 text-sm ${error ? 'border-red-200 bg-red-50 text-red-800' : 'border-green-200 bg-green-50 text-green-900'}`} role={error ? 'alert' : 'status'}>{error || message}</p>}
        {(page === 'create-user') && <Card className="p-6">
          <h2 className="text-lg font-bold text-[#111111]">Create account</h2>
          <p className="mt-1 text-sm text-[#737373]">New accounts must enroll in Google Authenticator before their first full login.</p>
          <form onSubmit={submit} className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-[#111111]">
              First name
              <input value={firstName} onChange={(event) => setFirstName(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] px-3 outline-none focus:border-[#16834A]" required />
            </label>
            <label className="text-sm font-semibold text-[#111111]">
              Last name
              <input value={lastName} onChange={(event) => setLastName(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] px-3 outline-none focus:border-[#16834A]" required />
            </label>
            <label className="text-sm font-semibold text-[#111111]">
              University ID
              <input value={universityId} onChange={(event) => setUniversityId(event.target.value.toUpperCase())} className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] px-3 outline-none focus:border-[#16834A]" placeholder="e.g. UV-2025-001" required />
            </label>
            <label className="text-sm font-semibold text-[#111111] sm:col-span-2">
              Institutional email
              <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] px-3 outline-none focus:border-[#16834A]" required />
            </label>
            <label className="text-sm font-semibold text-[#111111]">
              Temporary password
              <input type="password" value={temporaryPassword} onChange={(event) => setTemporaryPassword(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] px-3 outline-none focus:border-[#16834A]" required />
            </label>
            <label className="text-sm font-semibold text-[#111111]">
              Approved role
              <select value={role} onChange={(event) => setRole(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] px-3 outline-none focus:border-[#16834A]">
                {roles.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <div className="sm:col-span-2">
              <Button type="submit">Create account</Button>
            </div>
          </form>
        </Card>}

        {(page === 'directory' || page === 'roles' || page === 'mfa-recovery') && <Card className="overflow-hidden">
          <div className="border-b border-[#e7e7e7] px-6 py-4">
            <h2 className="text-lg font-bold text-[#111111]">{pageTitles[page]}</h2>
            <p className="mt-1 text-sm text-[#737373]">{users.length} accounts · search by name, University ID, or email.</p>
            <input value={search} onChange={(event) => setSearch(event.target.value)} type="search" aria-label="Search users" placeholder="Search users" className="mt-3 h-10 w-full rounded-lg border border-[#d4d4d4] px-3 text-sm sm:max-w-sm" />
            {loading && <p className="mt-3 text-sm text-[#737373]">Loading accounts…</p>}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left">
              <thead>
                <tr className="border-b border-[#e7e7e7] text-xs uppercase text-[#737373]">
                  <th className="px-6 py-3">Account</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Roles</th>
                  <th className="px-4 py-3">MFA</th>
                  <th className="px-6 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="border-b border-[#f0f0f0] last:border-0">
                    <td className="px-6 py-4">
                      <p className="text-sm font-semibold text-[#111111]">{user.firstName} {user.lastName}</p>
                      <p className="text-xs text-[#737373]">{user.universityId} · {user.email}</p>
                    </td>
                    <td className="px-4 py-4 text-sm">{user.status}</td>
                    <td className="px-4 py-4 text-sm">{user.roles.join(', ')}</td>
                    <td className="px-4 py-4 text-sm">{user.mfaEnabled ? 'Enabled' : 'Required'}</td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-2">
                        {page === 'directory' && <button type="button" className="rounded-lg border border-[#d4d4d4] px-3 py-2 text-xs font-semibold" onClick={() => void api.updateStatus(user.id, user.status === 'active' ? 'suspended' : 'active').then(() => refreshUsers()).catch((err) => setError(err instanceof Error ? err.message : 'Unable to update account'))}>
                          {user.status === 'active' ? 'Suspend' : 'Activate'}
                        </button>}
                        {page === 'roles' && <button type="button" className="rounded-lg border border-[#d4d4d4] px-3 py-2 text-xs font-semibold" onClick={() => { setSelectedUserId(user.id); setSelectedRoles([user.roles[0] ?? 'Student']) }}>
                          Assign role
                        </button>}
                        {page === 'mfa-recovery' && <button type="button" className="rounded-lg border border-[#d4d4d4] px-3 py-2 text-xs font-semibold" onClick={() => {
                          if (window.confirm(`Reset MFA for ${user.email}? This invalidates their sessions.`)) {
                            void api.resetMfa(user.id).then(() => { setMessage(`MFA reset for ${user.email}. They must re-enroll at next login.`); return refreshUsers() }).catch((err) => setError(err instanceof Error ? err.message : 'Unable to reset MFA'))
                          }
                        }}>
                          Reset MFA
                        </button>}
                      </div>
                    </td>
                  </tr>
                ))}
                    {!loading && !filteredUsers.length && <tr><td className="px-6 py-8 text-sm text-[#737373]" colSpan={5}>No users match this search.</td></tr>}
              </tbody>
            </table>
          </div>
        </Card>}

        {page === 'roles' && selectedUserId && <Card className="p-6">
            <h2 className="text-lg font-bold text-[#111111]">Assign roles</h2>
            <label className="mt-4 block text-sm font-semibold text-[#111111]">
              Primary role
              <select value={selectedRoles[0] ?? 'Student'} onChange={(event) => setSelectedRoles([event.target.value])} className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 sm:max-w-sm">
                {roles.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <div className="mt-4 flex gap-2">
              <Button onClick={() => void api.assignRoles(selectedUserId, selectedRoles).then(() => { setSelectedUserId(''); setMessage('Primary role updated.'); void refreshUsers() }).catch((err) => setError(err instanceof Error ? err.message : 'Unable to assign roles'))}>Save roles</Button>
              <Button variant="secondary" onClick={() => setSelectedUserId('')}>Cancel</Button>
            </div>
          </Card>

        }

        {page === 'assignments' && <Card className="p-6">
          <h2 className="text-lg font-bold text-[#111111]">Staff responsibility assignments</h2>
          <p className="mt-1 text-sm text-[#737373]">Staff can access records and requests only for students assigned here.</p>
          <form onSubmit={createAssignment} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <label className="text-sm font-semibold text-[#111111]">
              University staff
              <select value={staffId} onChange={(event) => setStaffId(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] bg-white px-3" required>
                <option value="">Select staff member</option>
                {users.filter((user) => user.status === 'active' && user.roles.includes('University Staff')).map((user) => (
                  <option key={user.id} value={user.id}>{user.firstName} {user.lastName} · {user.universityId}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-semibold text-[#111111]">
              Student
              <select value={studentId} onChange={(event) => setStudentId(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] bg-white px-3" required>
                <option value="">Select student</option>
                {users.filter((user) => user.status === 'active' && user.roles.includes('Student')).map((user) => (
                  <option key={user.id} value={user.id}>{user.firstName} {user.lastName} · {user.universityId}</option>
                ))}
              </select>
            </label>
            <div className="self-end"><Button type="submit">Assign student</Button></div>
          </form>
          <div className="mt-5 divide-y divide-[#eeeeee]">
            {assignments.map((assignment) => (
              <div key={assignment.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <p className="text-sm text-[#111111]"><span className="font-semibold">{assignment.staffName}</span> → {assignment.studentName}</p>
                <button type="button" className="rounded-lg border border-[#d4d4d4] px-3 py-2 text-xs font-semibold" onClick={() => void api.deleteStaffAssignment(assignment.id).then(() => refreshAssignments()).catch((err) => setError(err instanceof Error ? err.message : 'Unable to remove assignment'))}>Remove</button>
              </div>
            ))}
            {!assignments.length && <p className="py-4 text-sm text-[#737373]">No student responsibility assignments yet.</p>}
          </div>
          <div className="mt-7 border-t border-[#e7e7e7] pt-5">
            <h3 className="text-sm font-bold text-[#111111]">Faculty and department access scope</h3>
            <p className="mt-1 text-xs text-[#737373]">Optional academic scopes are enforced alongside explicit student and course assignments.</p>
            <form onSubmit={saveStaffScope} className="mt-4 grid gap-3 sm:grid-cols-3">
              <label className="text-sm font-semibold text-[#111111]">
                University staff
                <select value={scopeStaffId} onChange={(event) => void selectScopeStaff(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] bg-white px-3" required>
                  <option value="">Select staff member</option>
                  {users.filter((user) => user.status === 'active' && user.roles.includes('University Staff')).map((user) => (
                    <option key={user.id} value={user.id}>{user.firstName} {user.lastName} · {user.universityId}</option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-semibold text-[#111111]">
                Faculty
                <select value={scopeFacultyId} onChange={(event) => {
                  setScopeFacultyId(event.target.value)
                  setScopeDepartmentId('')
                }} className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] bg-white px-3" required>
                  <option value="">Select faculty</option>
                  {faculties.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
                </select>
              </label>
              <label className="text-sm font-semibold text-[#111111]">
                Department (optional)
                <select value={scopeDepartmentId} onChange={(event) => setScopeDepartmentId(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] bg-white px-3" disabled={!scopeFacultyId}>
                  <option value="">Entire faculty</option>
                  {departments.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
                </select>
              </label>
              <div className="sm:col-span-3"><Button type="submit" disabled={!scopeStaffId || !scopeFacultyId}>Save academic scope</Button></div>
            </form>
          </div>
          <div className="mt-7 border-t border-[#e7e7e7] pt-5">
            <h3 className="text-sm font-bold text-[#111111]">Student academic record</h3>
            <p className="mt-1 text-xs text-[#737373]">Maintain the student's faculty, department, program, and academic year used to validate official document registration.</p>
            <form onSubmit={saveStudentAcademicProfile} className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold text-[#111111] sm:col-span-2">
                Student
                <select value={profileStudentId} onChange={(event) => void selectProfileStudent(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] bg-white px-3" required>
                  <option value="">Select student</option>
                  {users.filter((user) => user.status === 'active' && user.roles.includes('Student')).map((user) => (
                    <option key={user.id} value={user.id}>{user.firstName} {user.lastName} · {user.universityId}</option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-semibold text-[#111111]">
                Faculty
                <select value={profileFacultyId} onChange={(event) => {
                  setProfileFacultyId(event.target.value)
                  setProfileDepartmentId('')
                  setProfileProgramId('')
                }} className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] bg-white px-3" required>
                  <option value="">Select faculty</option>
                  {faculties.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
                </select>
              </label>
              <label className="text-sm font-semibold text-[#111111]">
                Department
                <select value={profileDepartmentId} onChange={(event) => {
                  setProfileDepartmentId(event.target.value)
                  setProfileProgramId('')
                }} className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] bg-white px-3" disabled={!profileFacultyId} required>
                  <option value="">Select department</option>
                  {profileDepartments.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
                </select>
              </label>
              <label className="text-sm font-semibold text-[#111111]">
                Academic program
                <select value={profileProgramId} onChange={(event) => setProfileProgramId(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] bg-white px-3" disabled={!profileDepartmentId} required>
                  <option value="">Select program</option>
                  {profilePrograms.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
                </select>
              </label>
              <label className="text-sm font-semibold text-[#111111]">
                Academic year
                <select value={profileAcademicYearId} onChange={(event) => setProfileAcademicYearId(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] bg-white px-3" required>
                  <option value="">Select academic year</option>
                  {academicYears.map((year) => <option key={year.id} value={year.id}>{year.name}</option>)}
                </select>
              </label>
              <label className="text-sm font-semibold text-[#111111]">
                Enrollment year (optional)
                <input value={profileEnrollmentYear} onChange={(event) => setProfileEnrollmentYear(event.target.value)} maxLength={20} className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] px-3" placeholder="Defaults to academic year" />
              </label>
              <div className="sm:col-span-2"><Button type="submit" disabled={!profileStudentId || !profileFacultyId || !profileDepartmentId || !profileProgramId || !profileAcademicYearId}>Save student academic record</Button></div>
            </form>
          </div>
        </Card>}

      </div>
    </AppShell>
  )
}
