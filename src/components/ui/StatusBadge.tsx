type StatusBadgeProps = {
  label: string
  tone?: 'green' | 'neutral'
}

export function StatusBadge({ label, tone = 'neutral' }: StatusBadgeProps) {
  const tones = {
    green: 'bg-[#16834A] text-white',
    neutral: 'bg-[#eeeeee] text-[#525252]',
  }

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]}`}>
      {label}
    </span>
  )
}
