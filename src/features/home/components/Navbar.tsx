import { ChevronDown, Menu, X, ArrowRight, User } from 'lucide-react'
import { useState, type MouseEvent } from 'react'
import { UniVaultLogo } from '../../../components/ui/UniVaultLogo'

type NavbarProps = {
  sessionUser?: {
    id: string
    status: string
    roles: string[]
  } | null
  onNavigateLogin: () => void
  onNavigateDashboard?: () => void
}

const platformLinks = [
  { label: 'Academic Records', href: '#academic-records' },
  { label: 'Official Document Requests', href: '#document-requests' },
  { label: 'Document Vault', href: '#document-vault' },
  { label: 'Certificate Verification', href: '/verify-certificate' },
]

const featureLinks = [
  { label: 'All Platform Features', href: '#platform' },
  { label: 'Secure Document Storage', href: '#document-vault' },
  { label: 'Official Document Requests', href: '#document-requests' },
  { label: 'Scholarship Packages', href: '#scholarship-applications' },
]

export function Navbar({ sessionUser, onNavigateLogin, onNavigateDashboard }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  function closeMenus(event: MouseEvent<HTMLAnchorElement>) {
    const disclosure = event.currentTarget.closest('details')
    if (disclosure) disclosure.open = false
    setMobileMenuOpen(false)
  }

  function renderDropdown(label: string, links: typeof platformLinks, mobile = false) {
    return (
      <details
        name={mobile ? 'mobile-nav-menu' : 'desktop-nav-menu'}
        className={mobile ? 'group' : 'group relative'}
      >
        <summary
          className={`flex cursor-pointer list-none items-center gap-1 rounded-md font-medium text-[#526158] transition-colors hover:text-[#176b42] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#176b42] [&::-webkit-details-marker]:hidden ${
            mobile ? 'px-3 py-2.5 text-base' : 'px-1 py-2 text-sm'
          }`}
        >
          {label}
          <ChevronDown
            size={15}
            className="transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div
          className={`z-50 rounded-xl border border-[#e3e8e4] bg-white p-2 ${
            mobile
              ? 'ml-3 mt-1 border-0 border-l-2 border-l-[#e3e8e4] pl-3'
              : 'absolute left-0 top-full mt-2 w-64 shadow-lg'
          }`}
        >
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={closeMenus}
              className="block rounded-lg px-3 py-2.5 text-sm text-[#526158] transition-colors hover:bg-[#f3f7f4] hover:text-[#176b42] focus-visible:outline-2 focus-visible:outline-[#176b42]"
            >
              {link.label}
            </a>
          ))}
        </div>
      </details>
    )
  }

  function renderHomeLink(mobile = false) {
    return (
      <a
        href="#home"
        onClick={() => setMobileMenuOpen(false)}
        className={`font-medium text-[#526158] transition-colors hover:text-[#176b42] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#176b42] ${
          mobile ? 'rounded-md px-3 py-2.5 text-base' : 'px-1 py-2 text-sm'
        }`}
      >
        Home
      </a>
    )
  }

  function renderSecurityLink(mobile = false) {
    return (
      <a
        href="#security"
        onClick={() => setMobileMenuOpen(false)}
        className={`font-medium text-[#526158] transition-colors hover:text-[#176b42] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#176b42] ${
          mobile ? 'rounded-md px-3 py-2.5 text-base' : 'px-1 py-2 text-sm'
        }`}
      >
        Security
      </a>
    )
  }

  function renderAboutLink(mobile = false) {
    return (
      <a
        href="#about"
        onClick={() => setMobileMenuOpen(false)}
        className={`font-medium text-[#526158] transition-colors hover:text-[#176b42] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#176b42] ${
          mobile ? 'rounded-md px-3 py-2.5 text-base' : 'px-1 py-2 text-sm'
        }`}
      >
        About UniVault
      </a>
    )
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#e3e8e4] bg-white">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <a
          href="#home"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-3 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#176b42]"
          aria-label="UniVault Home"
        >
          <UniVaultLogo
            variant="horizontal-black"
            width={160}
            height={42}
            className="h-9 w-auto object-contain sm:h-10"
            alt="UniVault"
          />
        </a>

        <nav className="hidden items-center gap-5 lg:flex xl:gap-7" aria-label="Main navigation">
          {renderHomeLink()}
          {renderDropdown('Platform', platformLinks)}
          {renderDropdown('Features', featureLinks)}
          {renderSecurityLink()}
          {renderAboutLink()}
        </nav>

        <div className="hidden items-center gap-4 lg:flex">
          {sessionUser ? (
            <button
              type="button"
              onClick={onNavigateDashboard}
              className="inline-flex items-center gap-2 rounded-lg bg-[#176b42] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#125735] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b42]"
            >
              <User size={16} aria-hidden="true" />
              <span>Go to Dashboard</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onNavigateLogin}
              className="inline-flex items-center rounded-lg bg-[#176b42] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#125735] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b42]"
            >
              Sign In
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((open) => !open)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#e3e8e4] text-[#24352b] transition-colors hover:bg-[#f3f7f4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b42] lg:hidden"
          aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation"
        >
          {mobileMenuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>
      </div>

      <nav
        id="mobile-navigation"
        className={`border-t border-[#e3e8e4] bg-white px-4 py-3 pb-5 lg:hidden ${
          mobileMenuOpen ? 'block' : 'hidden'
        }`}
        aria-label="Mobile navigation"
      >
        <div className="flex flex-col">
          {renderHomeLink(true)}
          {renderDropdown('Platform', platformLinks, true)}
          {renderDropdown('Features', featureLinks, true)}
          {renderSecurityLink(true)}
          {renderAboutLink(true)}
        </div>
        <div className="mt-4 border-t border-[#e7e7e7] pt-4">
          {sessionUser ? (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false)
                onNavigateDashboard?.()
              }}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#176b42] px-4 text-sm font-medium text-white transition-colors hover:bg-[#125735] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b42]"
            >
              <User size={18} aria-hidden="true" />
              <span>Go to Dashboard</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false)
                onNavigateLogin()
              }}
              className="flex min-h-11 w-full items-center justify-center rounded-lg bg-[#176b42] px-4 text-sm font-medium text-white transition-colors hover:bg-[#125735] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b42]"
            >
              Sign In
            </button>
          )}
        </div>
      </nav>
    </header>
  )
}
