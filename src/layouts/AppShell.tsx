import { useState, type ReactNode } from 'react'
import { Sidebar } from '../components/navigation/Sidebar'
import { GlobalHeader } from '../components/layout/GlobalHeader'

type AppShellProps = {
  children: ReactNode
  role?: string
}

export function AppShell({ children, role = 'Student' }: AppShellProps) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="min-h-screen bg-[#f5f5f5]">
      <Sidebar open={menuOpen} role={role} onNavigate={() => setMenuOpen(false)} />
      {menuOpen && (
        <button
          type="button"
          className="fixed inset-0 z-20 bg-black/40 lg:hidden"
          onClick={() => setMenuOpen(false)}
          aria-label="Close navigation"
        />
      )}
      <div className="lg:pl-[244px]">
        <GlobalHeader onMenuClick={() => setMenuOpen((open) => !open)} role={role} />
        <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  )
}
