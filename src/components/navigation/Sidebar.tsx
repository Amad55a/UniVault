import { useEffect, useState } from 'react'
import {
  Activity,
  Award,
  Bell,
  BookOpen,
  ClipboardCheck,
  FileClock,
  FilePlus2,
  FileText,
  HardDrive,
  KeyRound,
  LayoutDashboard,
  LockKeyhole,
  MessageCircle,
  Network,
  Search,
  Send,
  Settings,
  Shield,
  ShieldCheck,
  UserCog,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { UniVaultLogo } from '../ui/UniVaultLogo'

type NavigationItem = {
  label: string
  icon: LucideIcon
  route: string
}

const navigationByRole: Record<string, NavigationItem[]> = {
  Student: [
    { label: 'Overview', icon: LayoutDashboard, route: '/student' },
    { label: 'Document vault', icon: LockKeyhole, route: '/student/documents' },
    { label: 'Upload personal documents', icon: FilePlus2, route: '/student/documents/upload' },
    { label: 'Shared documents', icon: Users, route: '/student/documents/shared' },
    { label: 'Document version history', icon: FileClock, route: '/student/documents/versions' },
    { label: 'Official document requests', icon: Send, route: '/student/requests' },
    { label: 'Academic records', icon: BookOpen, route: '/student/records' },
    { label: 'Academic profile', icon: BookOpen, route: '/student/academic-profile' },
    { label: 'Certificates', icon: Award, route: '/student/certificates' },
    { label: 'Scholarship Center', icon: FileText, route: '/student/scholarships' },
    { label: 'UniVault Assistant', icon: MessageCircle, route: '/student/assistant' },
    { label: 'Notifications', icon: Bell, route: '/student/notifications' },
    { label: 'Account security', icon: Shield, route: '/student/security' },
  ],
  'University Staff': [
    { label: 'Overview', icon: LayoutDashboard, route: '/staff' },
    { label: 'Assigned students', icon: Users, route: '/staff/students' },
    { label: 'Student profiles', icon: Search, route: '/staff/student-profiles' },
    { label: 'Academic records', icon: BookOpen, route: '/staff/records' },
    { label: 'Create academic record', icon: FilePlus2, route: '/staff/records/create' },
    { label: 'Document register', icon: FileText, route: '/staff/documents' },
    { label: 'Document verification', icon: ShieldCheck, route: '/staff/verification' },
    { label: 'Upload official document', icon: FilePlus2, route: '/staff/documents/upload' },
    { label: 'Review queue', icon: ClipboardCheck, route: '/staff/reviews' },
    { label: 'Official document requests', icon: Send, route: '/staff/requests' },
    { label: 'Request issuance', icon: FilePlus2, route: '/staff/requests/issue' },
    { label: 'Certificate verification and issuance', icon: Award, route: '/staff/certificates' },
    { label: 'Scholarship management', icon: FileText, route: '/staff/scholarships' },
  ],
  Administrator: [
    { label: 'Overview', icon: LayoutDashboard, route: '/admin' },
    { label: 'User directory', icon: Users, route: '/admin/users' },
    { label: 'Create user', icon: UserPlus, route: '/admin/users/create' },
    { label: 'Role assignment', icon: UserCog, route: '/admin/roles' },
    { label: 'Permissions', icon: ShieldCheck, route: '/admin/permissions' },
    { label: 'Staff assignments', icon: Network, route: '/admin/assignments' },
    { label: 'Academic structure', icon: BookOpen, route: '/admin/structure' },
    { label: 'Academic records oversight', icon: BookOpen, route: '/admin/records' },
    { label: 'Certificate verification oversight', icon: Award, route: '/admin/certificates' },
    { label: 'Scholarship management', icon: FileText, route: '/admin/scholarships' },
    { label: 'System settings', icon: Settings, route: '/admin/settings' },
    { label: 'MFA recovery', icon: KeyRound, route: '/admin/mfa-recovery' },
    { label: 'Security audit', icon: Activity, route: '/admin/audit' },
    { label: 'Notifications', icon: Bell, route: '/admin/notifications' },
    { label: 'Document integrity', icon: ShieldCheck, route: '/admin/integrity' },
    { label: 'Storage operations', icon: HardDrive, route: '/admin/storage' },
    { label: 'Document register', icon: FileText, route: '/admin/documents' },
    { label: 'Official document upload', icon: FilePlus2, route: '/admin/documents/upload' },
    { label: 'Document categories', icon: FileText, route: '/admin/document-categories' },
  ],
}

type SidebarProps = {
  open?: boolean
  role?: string
  onNavigate?: () => void
}

export function Sidebar({ open = false, role = 'Student', onNavigate }: SidebarProps) {
  const [pathname, setPathname] = useState(() => window.location.pathname.toLowerCase())
  const navigation = navigationByRole[role] ?? navigationByRole.Student

  useEffect(() => {
    const handleLocationChange = () => setPathname(window.location.pathname.toLowerCase())
    window.addEventListener('popstate', handleLocationChange)
    window.addEventListener('hashchange', handleLocationChange)
    return () => {
      window.removeEventListener('popstate', handleLocationChange)
      window.removeEventListener('hashchange', handleLocationChange)
    }
  }, [])

  function navigate(item: NavigationItem) {
    window.history.pushState(null, '', item.route)
    window.dispatchEvent(new PopStateEvent('popstate'))
    onNavigate?.()
  }

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-30 flex w-[244px] flex-col bg-[#111111] text-white transition-transform lg:translate-x-0 ${
        open ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="flex h-20 items-center border-b border-white/10 px-6">
        <UniVaultLogo
          variant="horizontal-white"
          width={168}
          height={45}
          className="max-w-[168px]"
          alt="UniVault"
        />
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label={`${role} navigation`}>
        <p className="mb-2 px-3 text-[10px] font-medium uppercase tracking-[0.18em] text-white/40">
          Workspace
        </p>
        <div className="space-y-1">
          {navigation.map(({ label, icon: Icon, route }) => (
            <button
              key={route}
              type="button"
              onClick={() => navigate({ label, icon: Icon, route })}
              aria-current={pathname === route ? 'page' : undefined}
              className={`sidebar-navigation-item flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-normal transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                pathname === route
                  ? 'bg-[#16834A] text-white'
                  : 'text-white/70 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon size={16} strokeWidth={1.8} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </nav>

      <div className="border-t border-white/10 px-6 py-4">
        <p className="text-xs font-normal text-white/60">{role}</p>
        <p className="mt-1 text-[11px] text-white/40">UniVault workspace</p>
      </div>
    </aside>
  )
}
