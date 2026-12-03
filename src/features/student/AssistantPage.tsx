import { useState, type FormEvent } from 'react'
import { api } from '../../services/api'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { AppShell } from '../../layouts/AppShell'

type ScholarshipResult = {
  id: string; name: string; provider: string; country: string; studyLevel: string; eligiblePrograms: string[]
  fundingAmount: string | null; fundingCoverage: string | null; deadline: string | null; minimumGpa: number | null
  academicRequirements: string; eligibilityConditions: string | null; requiredDocuments: string[]; applicationUrl: string; status: string
}
type ChatMessage = { role: 'user' | 'assistant'; content: string; source?: string; scholarships?: ScholarshipResult[] }
type AssistantResponse = { answer: string; source: string; scholarships?: ScholarshipResult[] }

export function AssistantPage() {
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const text = message.trim()
    if (!text || busy) return
    const previousMessages = messages.slice(-10).map(({ role, content }) => ({ role, content }))
    setMessage('')
    setMessages(current => [...current, { role: 'user', content: text }])
    setBusy(true)
    setError('')
    try {
      const result = await api.scholarshipAssistant(text, previousMessages) as AssistantResponse
      setMessages(current => [...current, {
        role: 'assistant',
        content: result.answer,
        source: result.source,
        scholarships: result.scholarships,
      }])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to answer this question')
    } finally {
      setBusy(false)
    }
  }

  return <AppShell role="Student"><div className="mx-auto max-w-3xl">
    <Card className="flex min-h-[70vh] flex-col overflow-hidden">
      <header className="border-b p-5 sm:p-6">
        <h1 className="text-2xl font-bold">UniVault Assistant</h1>
        <p className="mt-2 text-sm text-neutral-600">Ask about your recorded GPA, current scholarships, verified certificates, or document requests. Answers use your authorized UniVault records and scholarship listings. Check important details against official records.</p>
      </header>

      <section className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6" aria-label="Chat messages" aria-live="polite">
        {!messages.length && <div className="rounded-lg bg-neutral-50 p-4 text-sm text-neutral-600">
          Ask a question to start. You can continue with follow-up messages in this chat.
        </div>}
        {messages.map((item, index) => <div key={`${index}-${item.role}`} className={`flex ${item.role === 'user' ? 'justify-end' : 'justify-start'}`}>
          <article className={`max-w-[90%] rounded-2xl px-4 py-3 ${item.role === 'user' ? 'bg-green-800 text-white' : 'bg-neutral-100 text-neutral-900'}`}>
            <p className="mb-1 text-xs font-semibold opacity-75">{item.role === 'user' ? 'You' : 'UniVault Assistant'}</p>
            <p className="whitespace-pre-wrap text-sm leading-6">{item.content}</p>
            {item.scholarships?.map(opportunity => <section key={opportunity.id} className="mt-3 rounded-xl border bg-white p-3 text-neutral-900">
              <h3 className="font-semibold">{opportunity.name}</h3>
              <p className="mt-1 text-xs text-neutral-600">Provider: {opportunity.provider} · {opportunity.country} · {opportunity.studyLevel}</p>
              <dl className="mt-2 grid gap-1 text-xs sm:grid-cols-2">
                <div><dt className="inline font-semibold">Funding: </dt><dd className="inline">{[opportunity.fundingAmount, opportunity.fundingCoverage].filter(Boolean).join(' · ') || 'Not listed'}</dd></div>
                <div><dt className="inline font-semibold">Deadline: </dt><dd className="inline">{opportunity.deadline || 'Not listed'}</dd></div>
                <div><dt className="inline font-semibold">Minimum GPA: </dt><dd className="inline">{opportunity.minimumGpa ?? 'Not specified'}</dd></div>
                <div><dt className="inline font-semibold">Programs: </dt><dd className="inline">{opportunity.eligiblePrograms.join(', ') || 'Not limited'}</dd></div>
              </dl>
              {opportunity.academicRequirements && <p className="mt-2 text-xs"><b>Academic requirements:</b> {opportunity.academicRequirements}</p>}
              {opportunity.eligibilityConditions && <p className="mt-1 text-xs"><b>Eligibility:</b> {opportunity.eligibilityConditions}</p>}
              <p className="mt-1 text-xs"><b>Required documents:</b> {opportunity.requiredDocuments.join(', ') || 'Not listed'}</p>
              <a href={opportunity.applicationUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-semibold text-green-800 underline">Official application link</a>
            </section>)}
            {item.source && <p className="mt-2 text-xs opacity-70">Source: {item.source}</p>}
          </article>
        </div>)}
        {busy && <div className="text-sm text-neutral-500" role="status">Preparing your answer…</div>}
      </section>

      {error && <p role="alert" className="mx-4 mb-2 rounded bg-red-50 p-3 text-sm text-red-800 sm:mx-6">{error}</p>}
      <form className="border-t p-4 sm:p-6" onSubmit={submit}>
        <label htmlFor="assistant-message" className="sr-only">Message UniVault Assistant</label>
        <div className="flex items-end gap-3">
          <textarea id="assistant-message" required maxLength={2000} rows={2} value={message} onChange={e => setMessage(e.target.value)} className="min-h-12 flex-1 resize-y rounded-lg border p-3 text-sm" placeholder="Write a message…" />
          <Button disabled={busy || !message.trim()}>{busy ? 'Sending…' : 'Send'}</Button>
        </div>
        <p className="mt-2 text-xs text-neutral-500">Sending clears the input. Recent chat turns provide follow-up context.</p>
      </form>
    </Card>
  </div></AppShell>
}
