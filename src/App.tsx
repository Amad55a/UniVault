import { useEffect, useState, useCallback } from 'react'
import { HomePage } from './features/home/HomePage'
import { StudentDashboard, type StudentPage } from './features/student/StudentDashboard'
import { RegistrarDashboard, type StaffPage } from './features/registrar/RegistrarDashboard'
import { AdministratorDashboard, type AdministratorPage } from './features/administrator/AdministratorDashboard'
import { LoginPage } from './features/authentication/LoginPage'
import { MfaPage } from './features/authentication/MfaPage'
import { RecoveryPage } from './features/authentication/RecoveryPage'
import { ResetPasswordPage } from './features/authentication/ResetPasswordPage'
import { SecuritySettingsPage } from './features/authentication/SecuritySettingsPage'
import { UserManagementPage, type AdminUserPage } from './features/administrator/UserManagementPage'
import { AdministratorOperationsPage } from './features/administrator/AdministratorOperationsPage'
import { OfficialDocumentUploadPage } from './features/registrar/OfficialDocumentUploadPage'
import { OfficialDocumentRegisterPage } from './features/registrar/OfficialDocumentRegisterPage'
import { PublicVerificationPage } from './features/verification/PublicVerificationPage'
import { ScholarshipCenterPage } from './features/student/ScholarshipCenterPage'
import { AssistantPage } from './features/student/AssistantPage'
import { ScholarshipManagementPage } from './features/registrar/ScholarshipManagementPage'
import { NotificationsPage } from './components/notifications/NotificationsPage'
import { ProfilePage } from './features/profile/ProfilePage'
import { api } from './services/api'

type SessionUser = {
  id: string
  status: string
  roles: string[]
}

function hasDashboardRole(user: SessionUser) {
  return user.roles.some((role) => [
    'Student',
    'University Staff',
    'Administrator',
    'System Administrator',
    'Registrar / Document Officer',
    'Lecturer',
  ].includes(role))
}

function dashboardPathForUser(user: SessionUser) {
  if (user.status !== 'active') return '/login'
  if (user.roles.includes('Administrator') || user.roles.includes('System Administrator')) return '/admin'
  if (user.roles.includes('University Staff') || user.roles.includes('Registrar / Document Officer') || user.roles.includes('Lecturer')) return '/staff'
  if (user.roles.includes('Student')) return '/student'
  return '/login'
}

function dashboardRoleForUser(user: SessionUser) {
  if (user.roles.includes('Administrator') || user.roles.includes('System Administrator')) return 'Administrator'
  if (user.roles.includes('University Staff') || user.roles.includes('Registrar / Document Officer') || user.roles.includes('Lecturer')) return 'University Staff'
  return 'Student'
}

function allowedProtectedRoute(route: string, user: SessionUser) {
  if (['/notifications', '/profile'].includes(route)) return true
  if (['#users', '/users'].includes(route)) {
    return user.roles.includes('Administrator') || user.roles.includes('System Administrator')
  }
  if (route.startsWith('/admin') || ['/administrator', '#administrator'].includes(route)) {
    return user.roles.includes('Administrator') || user.roles.includes('System Administrator')
  }
  if (
    route.startsWith('/staff')
    || ['/registrar', '/lecturer', '#registrar', '#lecturer'].includes(route)
  ) {
    return user.roles.includes('University Staff') || user.roles.includes('Registrar / Document Officer') || user.roles.includes('Lecturer')
  }
  if (['/security-settings', '#security-settings', '#security'].includes(route)) return true
  if (route.startsWith('/student') || route === '#student') return user.roles.includes('Student')
  return true
}

const studentPages: Record<string, StudentPage> = {
  '/student': 'overview',
  '/student/documents': 'vault',
  '/student/documents/upload': 'upload',
  '/student/documents/shared': 'shared',
  '/student/documents/versions': 'versions',
  '/student/requests': 'requests',
  '/student/records': 'records',
  '/student/academic-profile': 'academic-profile',
  '/student/certificates': 'certificates',
  '/student/scholarships': 'scholarships',
  '/student/notifications': 'notifications',
}

const staffPages: Record<string, StaffPage> = {
  '/staff': 'overview',
  '/staff/students': 'students',
  '/staff/student-profiles': 'profiles',
  '/staff/records': 'records',
  '/staff/records/create': 'create-record',
  '/staff/documents': 'documents',
  '/staff/verification': 'documents',
  '/staff/reviews': 'reviews',
  '/staff/requests': 'requests',
  '/staff/requests/issue': 'issuance',
  '/staff/certificates': 'certificates',
}

const administratorPages: Record<string, AdministratorPage> = {
  '/admin': 'overview',
  '/admin/structure': 'structure',
  '/admin/settings': 'settings',
  '/admin/audit': 'audit',
}

const administratorOperationPages: Record<string, 'permissions' | 'notifications' | 'integrity' | 'storage' | 'categories'> = {
  '/admin/permissions': 'permissions',
  '/admin/notifications': 'notifications',
  '/admin/integrity': 'integrity',
  '/admin/storage': 'storage',
  '/admin/document-categories': 'categories',
}

const administratorUserPages: Record<string, AdminUserPage> = {
  '/admin/users': 'directory',
  '/admin/users/create': 'create-user',
  '/admin/roles': 'roles',
  '/admin/assignments': 'assignments',
  '/admin/mfa-recovery': 'mfa-recovery',
}

export function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname.toLowerCase())
  const [hash, setHash] = useState(() => window.location.hash.toLowerCase())
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null)
  const [sessionChecked, setSessionChecked] = useState(false)

  useEffect(() => {
    const handleLocationChange = () => {
      setPathname(window.location.pathname.toLowerCase())
      setHash(window.location.hash.toLowerCase())
    }

    window.addEventListener('hashchange', handleLocationChange)
    window.addEventListener('popstate', handleLocationChange)
    return () => {
      window.removeEventListener('hashchange', handleLocationChange)
      window.removeEventListener('popstate', handleLocationChange)
    }
  }, [])

  useEffect(() => {
    let active = true
    api.me()
      .then((user: SessionUser) => {
        if (!active) return
        setSessionUser(user)
        setSessionChecked(true)
      })
      .catch(() => {
        if (!active) return
        setSessionUser(null)
        setSessionChecked(true)
      })
    return () => {
      active = false
    }
  }, [])

  const navigateToLogin = useCallback(() => {
    window.history.pushState(null, '', '/login')
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, [])

  const navigateToDashboard = useCallback(() => {
    if (sessionUser) {
      window.history.pushState(null, '', dashboardPathForUser(sessionUser))
      window.dispatchEvent(new PopStateEvent('popstate'))
    } else {
      navigateToLogin()
    }
  }, [sessionUser, navigateToLogin])

  const isLoginPage = hash === '#login' || (pathname === '/login' && !hash)
  const isMfaPage = pathname === '/mfa' || hash === '#mfa'
  const isRecoveryPage = pathname === '/recovery' || hash === '#recovery'
  const isResetPage = pathname === '/reset' || hash === '#reset'
  const isVerificationPage = /^\/verify-certificate(?:\/[^/]+)?$/.test(pathname) || pathname === '/verify'
  const isProtectedDashboardRoute =
    ['#administrator', '#registrar', '#lecturer', '#student', '#users', '#security-settings', '#security'].includes(hash) ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/staff') ||
    pathname.startsWith('/student') ||
    ['/administrator', '/registrar', '/lecturer', '/security-settings', '/users', '/notifications', '/profile'].includes(pathname)

  useEffect(() => {
    if (isLoginPage && sessionUser && hasDashboardRole(sessionUser)) {
      window.history.replaceState(null, '', dashboardPathForUser(sessionUser))
      window.dispatchEvent(new PopStateEvent('popstate'))
    }
  }, [isLoginPage, sessionUser])

  useEffect(() => {
    if (sessionChecked && !sessionUser && isProtectedDashboardRoute) {
      window.history.replaceState(null, '', '/login')
      window.dispatchEvent(new PopStateEvent('popstate'))
    }
  }, [sessionChecked, sessionUser, isProtectedDashboardRoute])

  useEffect(() => {
    if (sessionChecked && sessionUser && isProtectedDashboardRoute) {
      const currentRoute = pathname === '/' ? hash || pathname : pathname
      if (!allowedProtectedRoute(currentRoute, sessionUser)) {
        window.history.replaceState(null, '', dashboardPathForUser(sessionUser))
        window.dispatchEvent(new PopStateEvent('popstate'))
      }
    }
  }, [sessionChecked, sessionUser, isProtectedDashboardRoute, hash, pathname])

  if (isLoginPage) {
    if (sessionUser) {
      if (!hasDashboardRole(sessionUser)) {
        return (
          <main className="flex min-h-screen items-center justify-center bg-[#f5f5f5] px-5">
            <div className="max-w-md rounded-xl border border-[#e7e7e7] bg-white p-6 text-center">
              <h1 className="text-xl font-bold text-[#111111]">Workspace access is not assigned</h1>
              <p className="mt-2 text-sm leading-6 text-[#737373]">Contact a UniVault administrator to assign your account a primary role.</p>
            </div>
          </main>
        )
      }
      return (
        <main className="flex min-h-screen items-center justify-center bg-[#f5f5f5] text-sm font-semibold text-[#737373]">
          Redirecting to authorized dashboard...
        </main>
      )
    }
    return <LoginPage />
  }

  if (isMfaPage) return <MfaPage />
  if (isRecoveryPage) return <RecoveryPage />
  if (isResetPage) return <ResetPasswordPage />
  if (isVerificationPage) return <PublicVerificationPage />
  if (sessionUser && !hasDashboardRole(sessionUser)) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f5f5] px-5">
        <div className="max-w-md rounded-xl border border-[#e7e7e7] bg-white p-6 text-center">
          <h1 className="text-xl font-bold text-[#111111]">Workspace access is not assigned</h1>
          <p className="mt-2 text-sm leading-6 text-[#737373]">Contact a UniVault administrator to assign your account a primary role.</p>
        </div>
      </main>
    )
  }

  if (isProtectedDashboardRoute) {
    if (!sessionChecked) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-[#f5f5f5] text-sm font-semibold text-[#737373]">
          Checking authorization...
        </main>
      )
    }
    if (!sessionUser) return <LoginPage />
    const currentRoute = pathname === '/' ? hash || pathname : pathname
    if (!allowedProtectedRoute(currentRoute, sessionUser)) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-[#f5f5f5] text-sm font-semibold text-[#737373]">
          Redirecting to your authorized dashboard...
        </main>
      )
    }
    const dashboardRole = dashboardRoleForUser(sessionUser)
    if (pathname === '/staff/documents') {
      return <OfficialDocumentRegisterPage role="University Staff" />
    }
    if (pathname === '/staff/verification') {
      return <OfficialDocumentRegisterPage role="University Staff" view="verification" />
    }
    if (pathname === '/staff/documents/upload') {
      return <OfficialDocumentUploadPage role="University Staff" />
    }
    if (pathname === '/admin/records') {
      return <RegistrarDashboard page="records" oversight />
    }
    if (pathname === '/admin/certificates') {
      return <RegistrarDashboard page="certificates" oversight />
    }
    if (pathname === '/admin/documents') {
      return <OfficialDocumentRegisterPage role="Administrator" />
    }
    if (pathname === '/admin/documents/upload') {
      return <OfficialDocumentUploadPage role="Administrator" />
    }
    if (pathname === '/student/scholarships') return <ScholarshipCenterPage />
    if (pathname === '/student/assistant') return <AssistantPage />
    if (pathname === '/staff/scholarships') return <ScholarshipManagementPage role="University Staff" />
    if (pathname === '/admin/scholarships') return <ScholarshipManagementPage role="Administrator" />
    if (pathname === '/notifications') return <NotificationsPage role={dashboardRole} />
    if (pathname === '/profile') return <ProfilePage role={dashboardRole} />
    if (pathname === '/student/security' || ['/security-settings', '#security-settings', '#security'].includes(currentRoute)) return <SecuritySettingsPage role={dashboardRole} />
    if (administratorOperationPages[pathname]) return <AdministratorOperationsPage key={pathname} page={administratorOperationPages[pathname]} />
    if (administratorUserPages[pathname]) return <UserManagementPage key={pathname} page={administratorUserPages[pathname]} />
    if (hash === '#users' || pathname === '/users') return <UserManagementPage key={pathname} page="directory" />
    if (pathname in administratorPages || ['/administrator', '#administrator'].includes(currentRoute)) {
      return <AdministratorDashboard key={pathname} page={administratorPages[pathname] ?? 'overview'} />
    }
    if (pathname in staffPages || ['#registrar', '#lecturer'].includes(hash)) {
      return <RegistrarDashboard key={pathname} page={staffPages[pathname] ?? 'overview'} />
    }
    if (pathname in studentPages || hash === '#student') {
      return <StudentDashboard key={pathname} page={studentPages[pathname] ?? 'overview'} />
    }
    if (pathname === '/admin/audit') return <AdministratorDashboard page="audit" />
    return <StudentDashboard />
  }

  return (
    <HomePage
      sessionUser={sessionUser}
      onNavigateLogin={navigateToLogin}
      onNavigateDashboard={navigateToDashboard}
    />
  )
}

export default App
