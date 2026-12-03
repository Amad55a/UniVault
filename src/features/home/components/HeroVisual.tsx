export function HeroVisual() {
  return (
    <figure className="mx-auto w-full max-w-[620px] overflow-hidden rounded-xl border border-[#dce3dd] bg-white shadow-[0_24px_70px_rgba(24,35,29,0.10)]">
      <img
        src="/images/homepage/hero-students.webp"
        alt="University students collaborating around a laptop in a library."
        width={1200}
        height={800}
        fetchPriority="high"
        decoding="async"
        className="aspect-[3/2] w-full object-cover"
      />
      <figcaption className="border-t border-[#e8ede9] px-4 py-3 text-sm font-medium text-[#526158] sm:px-5">
        A clearer home for your university journey.
      </figcaption>
    </figure>
  )
}
