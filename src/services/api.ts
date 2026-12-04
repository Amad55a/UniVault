const configuredApiBase = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '')

if (!configuredApiBase) {
  throw new Error('VITE_API_BASE_URL must be configured before making API requests')
}

const API_BASE = configuredApiBase === '/api'
  ? configuredApiBase
  : `${configuredApiBase}/api`

export function apiUrl(path: string) {
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`
}

export type WorkspaceNotification = {
  id: string
  title: string
  message: string
  category: 'requests' | 'certificates' | 'security' | 'system'
  read: boolean
  readAt: string | null
  createdAt: string
  targetPath: string
}

export type WorkspaceSearchResult = {
  id: string
  type: string
  title: string
  description: string
  createdAt: string
  targetPath: string
}

export type OfficialDocumentCategory = {
  slug: string
  label: string
  parentSlug: string | null
  active: boolean
}

export type OfficialDocumentItem = {
  id: string
  requestId: string | null
  destination: 'student_linked' | 'university_repository'
  studentId: string | null
  studentUniversityId: string | null
  studentName: string | null
  studentFacultyId: string | null
  studentFaculty: string | null
  academicRecordId: string | null
  academicRecordTitle: string | null
  departmentId: string
  department: string
  programId: string | null
  program: string | null
  category: string
  categoryLabel: string
  documentType: string
  referenceNumber: string | null
  issueDate: string | null
  academicYearId: string | null
  academicYear: string
  issuingDepartment: string
  issuingDepartmentId: string | null
  issuingFacultyId: string | null
  issuingFaculty: string | null
  issuingAuthority: string
  description: string
  approvalNotes: string
  rejectionReason: string
  revocationReason: string
  title: string
  filename: string
  contentType: string
  format: string
  byteSize: number
  sha256: string
  scanResult: string
  scanEngine: string
  compressionStatus: string
  encryptionStatus: string
  storageObjectId: string
  status: 'pending_verification' | 'verified_official' | 'rejected' | 'revoked'
  uploadedBy: string | null
  uploadedByName: string | null
  verifiedBy: string | null
  verifiedByName: string | null
  verifiedAt: string | null
  createdAt: string
  studentAcademicYear: string | null
  canVerify?: boolean
  verificationActionReason?: string | null
}

export type OfficialDocumentStudent = {
  id: string
  universityId: string
  firstName: string
  lastName: string
  universityIdRecord: string
  facultyId: string | null
  faculty: string | null
  departmentId: string | null
  department: string | null
  programId: string | null
  program: string | null
  academicYearId: string | null
  academicYear: string | null
}

export type OfficialDocumentAcademicUnit = {
  id: string
  name: string
  kind: 'faculty' | 'department' | 'program'
  parentId: string | null
}

export type OfficialDocumentStructure = {
  university: { id: string; name: string }
  faculties: { id: string; name: string; parentId: string | null }[]
  departments: { id: string; name: string; parentId: string | null }[]
  programs: { id: string; name: string; parentId: string | null }[]
}

export type OfficialDocumentAcademicYear = {
  id: string
  name: string
  active: boolean
}

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
    this.name = 'ApiError'
  }
}

function uploadResponseError(data: unknown) {
  if (typeof data === 'object' && data !== null && 'error' in data && typeof data.error === 'string') {
    return data.error
  }
  if (typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string') {
    return data.message
  }
  return 'Official document upload failed'
}

function isOfficialDocumentItem(value: unknown): value is OfficialDocumentItem {
  if (typeof value !== 'object' || value === null) return false
  return 'id' in value
    && typeof value.id === 'string'
    && 'studentId' in value
    && typeof value.studentId === 'string'
    && 'title' in value
    && typeof value.title === 'string'
    && 'filename' in value
    && typeof value.filename === 'string'
    && 'status' in value
    && (
      value.status === 'pending_verification'
      || value.status === 'verified_official'
      || value.status === 'rejected'
      || value.status === 'revoked'
    )
}

async function request(path: string, options: RequestInit = {}) {
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData
  let csrfHeader: Record<string, string> = {}
  if (options.method && options.method !== 'GET') {
    const csrfResponse = await fetch(apiUrl('/auth/csrf'), { credentials: 'include' })
    const data = await csrfResponse.json().catch(() => ({}))
    if (!csrfResponse.ok) {
      throw new ApiError(data.error || 'Unable to prepare a secure request', csrfResponse.status)
    }
    if (typeof data.csrfToken !== 'string') {
      throw new Error('Unable to prepare a secure request')
    }
    csrfHeader = { 'X-CSRFToken': data.csrfToken }
  }

  const response = await fetch(apiUrl(path), {
    ...options,
    credentials: 'include',
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...csrfHeader,
      ...options.headers,
    },
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new ApiError(data.error || data.message || 'Request failed', response.status)
  }
  return data
}

async function requestBlob(path: string) {
  const response = await fetch(apiUrl(path), { credentials: 'include' })
  if (!response.ok) {
    const data = await response.json().catch(() => ({})) as { error?: string }
    throw new ApiError(data.error || 'Unable to download file', response.status)
  }
  return response.blob()
}

export const api = {
  login: (universityId: string, password: string, rememberMe = false) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ universityId, password, rememberMe }),
    }),
  mfaChallenge: () => request('/auth/mfa/challenge'),
  mfaEnroll: () => request('/auth/mfa/enroll', { method: 'POST', body: '{}' }),
  mfaVerify: (code: string) =>
    request('/auth/mfa/verify', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),
  recovery: (universityId: string, code: string) =>
    request('/auth/password/recovery', {
      method: 'POST',
      body: JSON.stringify({ universityId, code }),
    }),
  mfaReset: (code: string) =>
    request('/auth/mfa/reset', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),
  resetPassword: (token: string, newPassword: string) =>
    request('/auth/password/reset', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
    }),
  changePassword: (currentPassword: string, newPassword: string) =>
    request('/auth/password/change', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
  me: () => request('/auth/me'),
  logout: () => request('/auth/logout', { method: 'POST', body: '{}' }),
  createUser: (payload: {
    universityId: string
    email: string
    firstName: string
    lastName: string
    temporaryPassword: string
    roles: string[]
  }) =>
    request('/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  audit: () => request('/admin/audit'),
  adminNotifications: () => request('/admin/notifications'),
  rolePermissions: () => request('/admin/permissions'),
  updateRolePermissions: (roleId: string, permissions: string[]) =>
    request(`/admin/roles/${roleId}/permissions`, {
      method: 'PUT',
      body: JSON.stringify({ permissions }),
    }),
  documentIntegrity: () => request('/admin/document-integrity'),
  storageOperations: () => request('/admin/storage-operations'),
  users: () => request('/admin/users'),
  updateStatus: (userId: string, status: 'active' | 'suspended' | 'deactivated') =>
    request(`/admin/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  assignRoles: (userId: string, roles: string[]) =>
    request(`/admin/users/${userId}/roles`, {
      method: 'PUT',
      body: JSON.stringify({ roles }),
    }),
  staffAssignments: () => request('/admin/staff-assignments'),
  createStaffAssignment: (staffId: string, studentId: string) =>
    request('/admin/staff-assignments', {
      method: 'POST',
      body: JSON.stringify({ staffId, studentId }),
    }),
  staffAcademicScope: (staffId: string) =>
    request(`/admin/staff-scopes/${encodeURIComponent(staffId)}`) as Promise<{
      staffId: string
      universityId: string | null
      facultyId: string | null
      departmentId: string | null
    }>,
  updateStaffAcademicScope: (staffId: string, facultyId: string, departmentId: string) =>
    request(`/admin/staff-scopes/${encodeURIComponent(staffId)}`, {
      method: 'PUT',
      body: JSON.stringify({ facultyId, departmentId }),
    }),
  studentAcademicProfile: (studentId: string) =>
    request(`/admin/students/${encodeURIComponent(studentId)}/academic-profile`) as Promise<{
      studentId: string
      universityId: string
      facultyId: string | null
      departmentId: string | null
      programId: string | null
      academicYearId: string | null
      enrollmentYear: string | null
    }>,
  updateStudentAcademicProfile: (studentId: string, payload: {
    facultyId: string
    departmentId: string
    programId: string
    academicYearId: string
    enrollmentYear: string
  }) =>
    request(`/admin/students/${encodeURIComponent(studentId)}/academic-profile`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteStaffAssignment: (assignmentId: string) =>
    request(`/admin/staff-assignments/${assignmentId}`, { method: 'DELETE' }),
  resetMfa: (userId: string) =>
    request(`/admin/users/${userId}/mfa/reset`, {
      method: 'POST',
      body: '{}',
    }),
  workspaceDashboard: () => request('/workspace/dashboard'),
  notifications: () => request('/workspace/notifications') as Promise<WorkspaceNotification[]>,
  notificationUnreadCount: () =>
    request('/workspace/notifications/unread-count') as Promise<{ unreadCount: number }>,
  markNotificationRead: (notificationId: string) =>
    request(`/workspace/notifications/${notificationId}/read`, { method: 'PATCH', body: '{}' }),
  markAllNotificationsRead: () =>
    request('/workspace/notifications/read-all', { method: 'PATCH', body: '{}' }) as Promise<{ updatedCount: number; unreadCount: number }>,
  searchWorkspace: (query: string) =>
    request(`/workspace/search?q=${encodeURIComponent(query)}`) as Promise<{
      query: string
      results: WorkspaceSearchResult[]
      count: number
    }>,
  documents: () => request('/workspace/documents'),
  async downloadDocument(documentId: string): Promise<Blob> {
    const response = await fetch(apiUrl(`/workspace/documents/${documentId}/download`), {
      credentials: 'include',
    })
    if (!response.ok) {
      const data = await response.json().catch(() => ({}))
      throw new Error(data.error || 'Unable to download document')
    }
    return response.blob()
  },
  documentVersions: (documentId: string) =>
    request(`/workspace/documents/${documentId}/versions`),
  replaceDocument: (documentId: string, formData: FormData) =>
    request(`/workspace/documents/${documentId}`, { method: 'PUT', body: formData }),
  async downloadDocumentVersion(documentId: string, versionNumber: number): Promise<Blob> {
    const response = await fetch(
      apiUrl(`/workspace/documents/${documentId}/versions/${versionNumber}/download`),
      { credentials: 'include' },
    )
    if (!response.ok) {
      const data = await response.json().catch(() => ({}))
      throw new Error(data.error || 'Unable to download document version')
    }
    return response.blob()
  },
  uploadDocument: (formData: FormData) =>
    request('/workspace/documents', { method: 'POST', body: formData }),
  officialDocumentCategories: () =>
    request('/official-documents/categories') as Promise<OfficialDocumentCategory[]>,
  createOfficialDocumentCategory: (slug: string, label: string, parentSlug?: string) =>
    request('/official-documents/categories', {
      method: 'POST',
      body: JSON.stringify({ slug, label, parentSlug }),
    }) as Promise<OfficialDocumentCategory>,
  updateOfficialDocumentCategory: (slug: string, updates: { label?: string; active?: boolean }) =>
    request(`/official-documents/categories/${encodeURIComponent(slug)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }) as Promise<OfficialDocumentCategory>,
  officialDocumentDepartments: () =>
    request('/official-documents/departments') as Promise<{ id: string; name: string }[]>,
  officialDocumentStructure: (facultyId?: string, departmentId?: string) => {
    const query = new URLSearchParams()
    if (facultyId) query.set('facultyId', facultyId)
    if (departmentId) query.set('departmentId', departmentId)
    return request(`/official-documents/structure${query.size ? `?${query.toString()}` : ''}`) as Promise<OfficialDocumentStructure>
  },
  officialDocumentAcademicYears: () =>
    request('/official-documents/academic-years') as Promise<OfficialDocumentAcademicYear[]>,
  updateOfficialDocumentUniversity: (name: string) =>
    request('/official-documents/university', {
      method: 'PUT',
      body: JSON.stringify({ name }),
    }) as Promise<{ id: string; name: string; active: boolean }>,
  createOfficialDocumentAcademicYear: (name: string) =>
    request('/official-documents/academic-years', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }) as Promise<OfficialDocumentAcademicYear>,
  lookupOfficialDocumentStudent: (universityId: string) =>
    request(`/official-documents/students/${encodeURIComponent(universityId)}`) as Promise<OfficialDocumentStudent>,
  officialDocuments: (filters?: Record<string, string>) => {
    const query = new URLSearchParams()
    Object.entries(filters ?? {}).forEach(([key, value]) => {
      if (value) query.set(key, value)
    })
    return request(`/official-documents${query.size ? `?${query.toString()}` : ''}`) as Promise<OfficialDocumentItem[]>
  },
  officialDocumentDetails: (documentId: string) =>
    request(`/official-documents/${encodeURIComponent(documentId)}`) as Promise<OfficialDocumentItem & {
      history: { action: string; actor: string | null; createdAt: string; metadata: Record<string, unknown> }[]
    }>,
  updateOfficialDocumentStatus: (
    documentId: string,
    status: 'verified_official' | 'rejected' | 'revoked',
    reason?: string,
    approvalNotes?: string,
  ) =>
    request(`/official-documents/${encodeURIComponent(documentId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, reason, approvalNotes }),
    }),
  officialDocumentStorageSettings: () =>
    request('/official-documents/storage-settings') as Promise<{
      provider: string
      bucketConfigured: boolean
      endpointConfigured: boolean
      accountIdConfigured: boolean
      credentialsConfigured: boolean
      privateBucketConfirmed: boolean
      scannerConfigured: boolean
      encryptionKeyVersion: string
      maxUploadBytes: number
      estimatedStoredBytes: number
      r2StandardFreeAllowanceBytes: number
      estimatedAllowancePercent: number
      usageEstimateNotice: string
      credentialsEditableInDashboard: boolean
      uploadsEnabled: boolean
    }>,
  updateOfficialDocumentStorageSettings: (uploadsEnabled: boolean) =>
    request('/official-documents/storage-settings', {
      method: 'PUT',
      body: JSON.stringify({ uploadsEnabled }),
    }) as Promise<{ uploadsEnabled: boolean }>,
  uploadOfficialDocument: async (
    formData: FormData,
    onProgress: (progress: number) => void,
    endpoint = '/official-documents',
  ): Promise<OfficialDocumentItem> => {
    const csrfResponse = await fetch(apiUrl('/auth/csrf'), { credentials: 'include' })
    const csrfData = await csrfResponse.json().catch(() => ({}))
    if (!csrfResponse.ok || typeof csrfData.csrfToken !== 'string') {
      throw new Error(csrfData.error || 'Unable to prepare a secure upload')
    }

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open('POST', apiUrl(endpoint))
      xhr.withCredentials = true
      xhr.setRequestHeader('X-CSRFToken', csrfData.csrfToken)
      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100))
      })
      xhr.addEventListener('load', () => {
        let data: unknown
        try {
          data = JSON.parse(xhr.responseText) as unknown
        } catch {
          reject(new Error('The server returned an invalid upload response'))
          return
        }
        if (xhr.status < 200 || xhr.status >= 300) {
          reject(new ApiError(uploadResponseError(data), xhr.status))
          return
        }
        if (!isOfficialDocumentItem(data)) {
          reject(new Error('The server returned an invalid official document record'))
          return
        }
        resolve(data)
      })
      xhr.addEventListener('error', () => reject(new Error('Network error during official document upload')))
      xhr.addEventListener('abort', () => reject(new Error('Official document upload was cancelled')))
      xhr.send(formData)
    })
  },
  shareDocument: (documentId: string, recipientEmail: string, permission: 'view' | 'download' | 'review') =>
    request(`/workspace/documents/${documentId}/shares`, {
      method: 'POST',
      body: JSON.stringify({ recipientEmail, permission }),
    }),
  requestDocumentReview: (documentId: string) =>
    request(`/workspace/documents/${documentId}/reviews`, {
      method: 'POST',
      body: '{}',
    }),
  documentRequests: () => request('/workspace/document-requests'),
  createOfficialDocumentRequest: (payload: {
    requestType: 'transcript' | 'graduation_certificate' | 'enrollment_confirmation' | 'student_status' | 'academic_completion' | 'official_letter' | 'duplicate_certificate' | 'other'
    description: string
    supportingInfo: string
  }) =>
    request('/workspace/document-requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateOfficialDocumentRequest: (
    requestId: string,
    status: 'under_review' | 'approved' | 'rejected',
    reason?: string,
    action?: 'request_information',
  ) =>
    request(`/workspace/document-requests/${requestId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, reason, action }),
    }),
  academicRecords: () => request('/workspace/academic-records'),
  academicProfile: () => request('/workspace/academic-profile'),
  updateAcademicProfile: (payload: { skills?: unknown[]; languages?: unknown[]; projects?: unknown[]; experience?: unknown[] }) =>
    request('/workspace/academic-profile', { method: 'PUT', body: JSON.stringify(payload) }),
  scholarshipCv: () => requestBlob('/workspace/academic-profile/cv'),
  academicPortfolio: () => requestBlob('/workspace/academic-profile/portfolio'),
  scholarships: (filters?: { country?: string; studyLevel?: string; program?: string; search?: string; includeDrafts?: boolean; deadlineWithinDays?: string }) => {
    const params = new URLSearchParams(Object.entries(filters ?? {}).filter(([, v]) => Boolean(v)) as [string, string][])
    return request(`/workspace/scholarships${params.size ? `?${params.toString()}` : ''}`)
  },
  createScholarship: (payload: Record<string, unknown>) => request('/workspace/scholarships', { method: 'POST', body: JSON.stringify(payload) }),
  updateScholarship: (id: string, payload: Record<string, unknown>) => request(`/workspace/scholarships/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteScholarship: (id: string) => request(`/workspace/scholarships/${id}`, { method: 'DELETE' }),
  saveScholarship: (id: string, saved: boolean) => request(`/workspace/scholarships/${id}/save`, { method: saved ? 'DELETE' : 'POST' }),
  checkScholarshipEligibility: (id: string) => request(`/workspace/scholarships/${id}/eligibility`),
  createScholarshipApplication: (scholarshipId: string) => request('/workspace/scholarship-applications', { method: 'POST', body: JSON.stringify({ scholarshipId }) }),
  scholarshipApplications: () => request('/workspace/scholarship-applications'),
  updateScholarshipApplication: (id: string, payload: Record<string, unknown>) => request(`/workspace/scholarship-applications/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  reviewScholarshipApplication: (id: string, status: string) => request(`/workspace/scholarship-applications/${id}/review`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  assignedScholarshipApplications: () => request('/workspace/scholarship-applications/assigned'),
  scholarshipAssistant: (message: string, history: { role: 'user' | 'assistant'; content: string }[] = []) => request('/workspace/assistant/query', { method: 'POST', body: JSON.stringify({ message, history }) }),
  studentsForRegistrar: () => request('/workspace/students'),
  createAcademicRecord: (payload: {
    studentId: string
    title: string
    type: string
    details: Record<string, unknown>
    courseId?: string
  }) =>
    request('/workspace/academic-records', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateAcademicRecord: (recordId: string, payload: {
    title: string
    type: string
    details: Record<string, unknown>
    courseId?: string | null
  }) => request(`/workspace/academic-records/${encodeURIComponent(recordId)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  }),
  courses: () => request('/workspace/courses'),
  courseStudents: (courseId: string) => request(`/workspace/courses/${courseId}/students`),
  createCourse: (payload: {
    code: string
    title: string
    academicYear: string
    term: string
    programId?: string
  }) =>
    request('/workspace/courses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  assignCourseMember: (courseId: string, userId: string, memberRole: 'lecturer' | 'student') =>
    request(`/workspace/courses/${courseId}/members`, {
      method: 'POST',
      body: JSON.stringify({ userId, memberRole }),
    }),
  certificates: () => request('/workspace/certificates'),
  issueOfficialCertificate: (payload: { studentId: string; officialDocumentId: string }) =>
    request('/workspace/certificates/issue', { method: 'POST', body: JSON.stringify(payload) }),
  revokeOfficialCertificate: (certificateId: string, reason: string) =>
    request(`/workspace/certificates/${certificateId}/revoke`, { method: 'POST', body: JSON.stringify({ reason }) }),
  createCertificate: (payload: { title: string; issuer: string; documentId?: string }) =>
    request('/workspace/certificates', { method: 'POST', body: JSON.stringify(payload) }),
  verifyCertificate: (certificateId: string, verificationStatus: 'verified' | 'rejected' | 'more_info_required', reason?: string, comments?: string) =>
    request(`/workspace/certificates/${certificateId}`, {
      method: 'PATCH',
      body: JSON.stringify({ verificationStatus, reason, comments }),
    }),
  resubmitCertificate: (certificateId: string, supportingDocumentId?: string) =>
    request(`/workspace/certificates/${certificateId}/resubmit`, {
      method: 'POST', body: JSON.stringify({ supportingDocumentId }),
    }),
  verifyPublicCertificate: (verificationId: string) =>
    request(`/workspace/public/certificates/${encodeURIComponent(verificationId)}`),
  reviews: () => request('/workspace/reviews'),
  resolveReview: (reviewId: string, status: 'approved' | 'rejected', comment?: string) =>
    request(`/workspace/reviews/${reviewId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, comment }),
    }),
  scholarshipPackages: () => request('/workspace/scholarship-packages'),
  createScholarshipPackage: (title: string, scholarshipId?: string) =>
    request('/workspace/scholarship-packages', {
      method: 'POST',
      body: JSON.stringify({ title, scholarshipId }),
    }),
  addPackageDocuments: (packageId: string, documentIds: string[]) =>
    request(`/workspace/scholarship-packages/${packageId}/documents`, {
      method: 'POST',
      body: JSON.stringify({ documentIds }),
    }),
  addVerifiedCertificatesToPackage: (packageId: string, officialDocumentIds: string[]) =>
    request(`/workspace/scholarship-packages/${packageId}/verified-certificates`, { method: 'POST', body: JSON.stringify({ officialDocumentIds }) }),
  downloadScholarshipPackage: (packageId: string) => requestBlob(`/workspace/scholarship-packages/${packageId}/download`),
  updateScholarshipPackage: (packageId: string, payload: Record<string, unknown>) => request(`/workspace/scholarship-packages/${packageId}`, { method: 'PUT', body: JSON.stringify(payload) }),
  academicUnits: () => request('/workspace/academic-units'),
  createAcademicUnit: (payload: { name: string; kind: 'faculty' | 'department' | 'program'; parentId?: string }) =>
    request('/workspace/academic-units', { method: 'POST', body: JSON.stringify(payload) }),
  systemSettings: () => request('/workspace/settings'),
  updateSystemSetting: (key: string, value: unknown) =>
    request(`/workspace/settings/${encodeURIComponent(key)}`, {
      method: 'PUT',
      body: JSON.stringify({ value }),
    }),
}
