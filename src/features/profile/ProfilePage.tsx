import { useEffect, useState } from 'react'
import { LoaderCircle, Shield, UserRound } from 'lucide-react'
import { AppShell } from '../../layouts/AppShell'
import { Card } from '../../components/ui/Card'
import { api } from '../../services/api'

type Profile = {
  universityId: string
  email: string
  firstName: string
  lastName: string
  fullName: string
  roles: string[]
  status: string
  studentProfile?: {
    enrollmentYear: number | null
    graduationYear: number | null
    academicStatus: string | null
    faculty: string | null
    department: string | null
    program: string | null
  } | null
  staffProfile?: {
    title: string | null
    department: string | null
  } | null
}

export function ProfilePage({ role }: { role: string }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api.me()
      .then((result: Profile) => {
        if (active) setProfile(result)
      })
      .catch((requestError) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Unable to load your profile.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  return (
    <AppShell role={role}>
      <div className="mx-auto max-w-3xl">
        <div className="mb-5">
          <p className="flex items-center gap-2 text-xs font-medium text-[#16834A]"><UserRound size={14} /> Account</p>
          <h1 className="mt-1 text-2xl font-semibold text-[#111111]">My Profile</h1>
          <p className="mt-1 text-sm text-[#737373]">Your identity and university account details.</p>
        </div>
        <Card className="overflow-hidden">
          <div className="flex items-center gap-4 border-b border-[#e7e7e7] p-5 sm:p-6">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#e6f3eb] text-lg font-semibold text-[#16834A]">
              {profile ? `${profile.firstName[0] || ''}${profile.lastName[0] || ''}` : <UserRound size={22} />}
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold text-[#111111]">{profile?.fullName || (loading ? 'Loading profile...' : 'Profile')}</h2>
              <p className="mt-1 text-sm text-[#737373]">{profile?.roles.join(' · ') || role}</p>
            </div>
          </div>

          {loading && <p className="flex items-center gap-2 p-6 text-sm text-[#737373]"><LoaderCircle size={16} className="animate-spin" /> Loading account details...</p>}
          {error && <p role="alert" className="p-5 text-sm text-red-700">{error}</p>}
          {profile && (
            <div className="grid gap-x-8 gap-y-5 p-5 sm:grid-cols-2 sm:p-6">
              <ProfileField label="University ID" value={profile.universityId} />
              <ProfileField label="University email" value={profile.email} />
              <ProfileField label="Account status" value={profile.status} />
              {profile.studentProfile && (
                <>
                  <ProfileField label="Academic status" value={profile.studentProfile.academicStatus} />
                  <ProfileField label="Faculty" value={profile.studentProfile.faculty} />
                  <ProfileField label="Department" value={profile.studentProfile.department} />
                  <ProfileField label="Program" value={profile.studentProfile.program} />
                  <ProfileField label="Enrollment year" value={profile.studentProfile.enrollmentYear} />
                  <ProfileField label="Expected graduation" value={profile.studentProfile.graduationYear} />
                </>
              )}
              {profile.staffProfile && (
                <>
                  <ProfileField label="Position" value={profile.staffProfile.title} />
                  <ProfileField label="Department" value={profile.staffProfile.department} />
                </>
              )}
            </div>
          )}
          <div className="flex items-start gap-2 border-t border-[#e7e7e7] bg-[#fafafa] px-5 py-4 text-xs leading-5 text-[#737373]">
            <Shield size={15} className="mt-0.5 shrink-0 text-[#16834A]" />
            <p>Authenticator, password, and session settings are available under Account Settings.</p>
          </div>
        </Card>
      </div>
    </AppShell>
  )
}

function ProfileField({ label, value }: { label: string; value: string | number | null | undefined }) {
  return (
    <div>
      <p className="text-[11px] font-medium text-[#737373]">{label}</p>
      <p className="mt-1 break-words text-sm text-[#111111]">{value === null || value === undefined || value === '' ? 'Not provided' : value}</p>
    </div>
  )
}
