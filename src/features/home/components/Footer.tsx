import { UniVaultLogo } from '../../../components/ui/UniVaultLogo'

type FooterProps = {
  onNavigateLogin: () => void
}

export function Footer({ onNavigateLogin }: FooterProps) {
  return (
    <footer className="border-t border-[#e3e8e4] bg-white text-[#24352b]">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-md">
            <a href="#home" className="inline-block" aria-label="UniVault Home">
              <UniVaultLogo
                variant="horizontal-black"
                width={160}
                height={42}
                className="h-9 w-auto object-contain"
                alt="UniVault"
              />
            </a>
            <p className="mt-3 text-sm leading-6 text-[#657269]">
              A secure service for university documents, official requests, and certificate verification.
            </p>
          </div>

          <nav className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm" aria-label="Footer navigation">
            <a href="#platform" className="text-[#526158] hover:text-[#176b42]">Platform</a>
            <a href="#security" className="text-[#526158] hover:text-[#176b42]">Security</a>
            <button
              type="button"
              onClick={onNavigateLogin}
              className="font-semibold text-[#176b42] hover:text-[#125735]"
            >
              Sign in
            </button>
          </nav>
        </div>

        <div className="mt-8 border-t border-[#e3e8e4] pt-5">
          <p className="text-xs text-[#7b887f]">© UniVault. University academic document platform.</p>
        </div>
      </div>
    </footer>
  )
}
