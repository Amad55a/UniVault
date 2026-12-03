import {
  ClipboardList,
  KeyRound,
  LockKeyhole,
  Share2,
  ShieldCheck,
  UsersRound,
} from 'lucide-react'

const securityFeatures = [
  {
    icon: LockKeyhole,
    title: 'Private document management',
    description:
      'Keep academic records organized with privacy and care at the center of the experience.',
  },
  {
    icon: UsersRound,
    title: 'Role-based access',
    description:
      'University roles help shape which information and workflows are appropriate for each person.',
  },
  {
    icon: KeyRound,
    title: 'Secure account access',
    description:
      'University sign-in and multi-factor authentication help confirm a user’s identity.',
  },
  {
    icon: Share2,
    title: 'Controlled document sharing',
    description:
      'Prepare academic records for sharing with the right people and institutions.',
  },
  {
    icon: ShieldCheck,
    title: 'Document verification',
    description:
      'Clear verification steps help students and university teams understand credential status.',
  },
  {
    icon: ClipboardList,
    title: 'Activity tracking',
    description:
      'A clear history of important actions supports responsible handling of academic information.',
  },
]

export function SecuritySection() {
  return (
    <section id="security" className="scroll-mt-20 bg-[#18231d] py-20 text-white sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#a6d7b8]">
              Security and privacy
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Your Academic Information Deserves the Highest Level of Care
            </h2>
            <p className="mt-4 text-sm leading-6 text-white/75 sm:text-base">
              Academic information deserves care at every step. Secure sign-in and multi-factor
              authentication help protect account access. University roles give shape to the experience,
              while private records, approved sharing, and clear document history remain central to how
              UniVault approaches academic privacy.
            </p>
          </div>
          <img
            src="/images/homepage/security-privacy.webp"
            alt="Server racks with status lights in a data center."
            width={720}
            height={480}
            loading="lazy"
            decoding="async"
            className="aspect-[3/2] w-full rounded-xl border border-white/10 object-cover shadow-[0_18px_48px_rgba(0,0,0,0.22)]"
          />
        </div>

        <div className="mt-10 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
          {securityFeatures.map(({ icon: Icon, title, description }) => (
            <article key={title} className="border-t border-white/15 py-5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-[#a6d7b8]">
                <Icon size={18} aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-white">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-white/70">{description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
