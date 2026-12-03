import type { ReactNode } from 'react'
import { UniVaultLogo } from '../../components/ui/UniVaultLogo'

export function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f5f5] px-4 py-10">
      <section className="w-full max-w-md rounded-xl border border-[#e7e7e7] bg-white p-6 shadow-sm sm:p-8">
        <UniVaultLogo
          variant="horizontal-black"
          width={190}
          height={51}
          className="mx-auto"
          alt="UniVault"
        />
        <h1 className="mt-7 text-center text-2xl font-bold text-[#111111]">{title}</h1>
        <div className="mt-6">{children}</div>
      </section>
    </main>
  )
}
