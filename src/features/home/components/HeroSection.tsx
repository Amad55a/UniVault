import { ArrowRight, FileText, FolderKanban, ShieldCheck } from 'lucide-react'
import { HeroVisual } from './HeroVisual'

type HeroSectionProps = {
  onNavigateLogin: () => void
}

export function HeroSection({ onNavigateLogin }: HeroSectionProps) {
  return (
    <section id="home" className="bg-[#f7f8f6]">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:grid lg:grid-cols-2 lg:items-center lg:gap-16 lg:px-10 lg:py-24">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold tracking-wide text-[#176b42]">
            Secure university document services
          </p>
          <h1 className="mt-5 text-4xl font-bold leading-[1.12] tracking-tight text-[#18231d] sm:text-5xl lg:text-[3.5rem]">
            University Documents. Securely Within Reach.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-[#526158] sm:text-lg sm:leading-8">
            Store academic documents securely, request official records online, and verify university-issued certificates without repeated campus visits.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onNavigateLogin}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#176b42] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#125735] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b42]"
            >
              Sign in to UniVault
              <ArrowRight size={17} aria-hidden="true" />
            </button>
            <a
              href="#platform"
              className="inline-flex min-h-12 items-center justify-center rounded-lg border border-[#cbd4ce] bg-white px-5 text-sm font-semibold text-[#24352b] transition-colors hover:border-[#176b42] hover:bg-[#f3f7f4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b42]"
            >
              Explore platform
            </a>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 border-t border-[#dce3dd] pt-6">
            {[
              { icon: ShieldCheck, label: 'Multi-factor sign-in' },
              { icon: FolderKanban, label: 'Student and staff workspaces' },
              { icon: FileText, label: 'Online official document requests' },
            ].map(({ icon: Icon, label }) => (
              <span key={label} className="inline-flex items-center gap-2 text-xs font-medium text-[#526158]">
                <Icon size={16} className="text-[#176b42]" aria-hidden="true" />
                {label}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-14 lg:mt-0">
          <HeroVisual />
        </div>
      </div>
    </section>
  )
}
