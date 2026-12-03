const features = [
  {
    id: 'academic-records',
    image: '/images/homepage/academic-records.webp',
    imageAlt: 'A student writing notes while reviewing academic paperwork.',
    imageHeight: 480,
    title: 'Academic Records',
    description:
      'Find the academic information available to your university role and keep important records organized.',
  },
  {
    id: 'document-requests',
    image: '/images/homepage/document-requests.webp',
    imageAlt: 'University students reviewing paperwork together beside a laptop.',
    imageHeight: 480,
    title: 'Online Document Requests',
    description:
      'Request transcripts, graduation certificates, enrollment confirmations, and other official university documents online.',
  },
  {
    id: 'certificate-verification',
    image: '/images/homepage/certificates.webp',
    imageAlt: 'Graduates celebrating together after commencement.',
    imageHeight: 480,
    title: 'Certificates and Verification',
    description:
      'University staff issue trusted certificates with unique IDs and QR codes for privacy-conscious public verification.',
  },
  {
    id: 'document-vault',
    image: '/images/homepage/secure-documents.webp',
    imageAlt: 'People reviewing paperwork together beside their laptops.',
    imageHeight: 480,
    title: 'Secure Document Storage',
    description:
      'Keep private academic documents in an organized vault, with access guided by university roles.',
  },
  {
    id: 'scholarship-applications',
    image: '/images/homepage/scholarships.webp',
    imageAlt: 'A small group working together on laptops in a shared workspace.',
    imageHeight: 1080,
    title: 'Scholarship Document Sharing',
    description:
      'Prepare relevant document packages for scholarship opportunities and share them with approved recipients.',
  },
  {
    id: 'ai-assistant',
    image: '/images/homepage/ai-assistant.webp',
    imageAlt: 'A student using a laptop to review academic information.',
    imageHeight: 480,
    title: 'AI Document Assistant (Planned)',
    description:
      'A planned assistant will explain document procedures and locate authorized records without issuing or approving official documents.',
  },
]

export function FeaturesSection() {
  return (
    <section id="platform" className="scroll-mt-20 bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <div id="about" className="max-w-3xl scroll-mt-24">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#176b42]">
            About UniVault
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#18231d] sm:text-4xl">
            University Documents, From Request to Verification
          </h2>
          <p className="mt-4 text-base leading-7 text-[#657269]">
            Securely store academic documents, request official records online, and verify university-issued certificates through trusted records.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ id, image, imageAlt, imageHeight, title, description }) => (
            <article
              key={id}
              id={id}
              className="scroll-mt-24 overflow-hidden rounded-xl border border-[#e3e8e4] bg-white transition-colors hover:border-[#b8cdbd]"
            >
              <div className="overflow-hidden bg-[#eff5f0]">
                <img
                  src={image}
                  alt={imageAlt}
                  width={720}
                  height={imageHeight}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[3/2] w-full object-cover"
                />
              </div>
              <div className="p-5 sm:p-6">
                <h3 className="text-base font-semibold text-[#24352b]">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#657269]">{description}</p>
              </div>
            </article>
          ))}
        </div>

        <p className="mt-6 max-w-3xl text-sm leading-6 text-[#526158]">
          UniVault keeps authorized university documents accessible while preserving privacy, integrity, and clear request history.
        </p>
      </div>
    </section>
  )
}
