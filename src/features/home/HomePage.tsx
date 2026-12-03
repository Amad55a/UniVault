import { Navbar } from './components/Navbar'
import { HeroSection } from './components/HeroSection'
import { FeaturesSection } from './components/FeaturesSection'
import { SecuritySection } from './components/SecuritySection'
import { Footer } from './components/Footer'

type HomePageProps = {
  sessionUser?: {
    id: string
    status: string
    roles: string[]
  } | null
  onNavigateLogin: () => void
  onNavigateDashboard?: () => void
}

export function HomePage({
  sessionUser,
  onNavigateLogin,
  onNavigateDashboard,
}: HomePageProps) {
  return (
    <div className="min-h-screen bg-white text-[#111111] antialiased selection:bg-[#16834A] selection:text-white">
      <Navbar
        sessionUser={sessionUser}
        onNavigateLogin={onNavigateLogin}
        onNavigateDashboard={onNavigateDashboard}
      />

      <main>
        <HeroSection onNavigateLogin={onNavigateLogin} />
        <FeaturesSection />
        <SecuritySection />
      </main>

      <Footer onNavigateLogin={onNavigateLogin} />
    </div>
  )
}
