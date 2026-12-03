import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api } from '../../services/api'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { AppShell } from '../../layouts/AppShell'

type Item = {
  id: string; name: string; provider: string; country: string; studyLevel: string; eligiblePrograms: string[]
  requiredDocuments: string[]; academicRequirements: string; eligibilityConditions: string | null; minimumGpa: number | null
  fundingAmount: string | null; fundingCoverage: string | null; applicationDeadline: string | null; status: string; applicationUrl: string
}
type Application = { id: string; studentName: string; universityId: string; scholarshipName: string; status: string; submissionEvidence: string | null }
type OpportunityFormProps = { item?: Item; busy: boolean; onSubmit: (event: FormEvent<HTMLFormElement>) => void; onCancel?: () => void }

function OpportunityForm({ item, busy, onSubmit, onCancel }: OpportunityFormProps) {
  return <form onSubmit={onSubmit} className="mt-3 grid gap-3 sm:grid-cols-2">
    <input required name="name" defaultValue={item?.name} placeholder="Scholarship name" className="rounded border p-2 text-sm" />
    <input required name="provider" defaultValue={item?.provider} placeholder="Provider / university" className="rounded border p-2 text-sm" />
    <input required name="country" defaultValue={item?.country} placeholder="Country" className="rounded border p-2 text-sm" />
    <input required name="studyLevel" defaultValue={item?.studyLevel} placeholder="Study level" className="rounded border p-2 text-sm" />
    <textarea name="eligiblePrograms" defaultValue={item?.eligiblePrograms.join('\n')} placeholder="Eligible programmes, one per line" className="rounded border p-2 text-sm" />
    <textarea name="requiredDocuments" defaultValue={item?.requiredDocuments.join('\n')} placeholder="Required documents, one per line" className="rounded border p-2 text-sm" />
    <textarea name="academicRequirements" defaultValue={item?.academicRequirements} placeholder="Academic requirements" className="rounded border p-2 text-sm" />
    <input name="minimumGpa" type="number" min="0" max="5" step="0.01" defaultValue={item?.minimumGpa ?? ''} placeholder="Minimum GPA" className="rounded border p-2 text-sm" />
    <input name="fundingAmount" defaultValue={item?.fundingAmount ?? ''} placeholder="Funding amount" className="rounded border p-2 text-sm" />
    <input name="fundingCoverage" defaultValue={item?.fundingCoverage ?? ''} placeholder="Funding coverage" className="rounded border p-2 text-sm" />
    <textarea name="eligibilityConditions" defaultValue={item?.eligibilityConditions ?? ''} placeholder="Other eligibility conditions" className="rounded border p-2 text-sm" />
    <input name="applicationDeadline" type="date" defaultValue={item?.applicationDeadline ?? ''} className="rounded border p-2 text-sm" />
    <input required name="applicationUrl" type="url" defaultValue={item?.applicationUrl} placeholder="Official HTTPS application URL" className="rounded border p-2 text-sm" />
    <select name="status" defaultValue={item?.status ?? 'draft'} className="rounded border p-2 text-sm">
      <option value="draft">Draft</option><option value="open">Open and published</option><option value="closing_soon">Closing soon</option><option value="closed">Closed</option>
    </select>
    <div className="flex flex-wrap gap-2 sm:col-span-2">
      <Button type="submit" disabled={busy}>{busy ? 'Saving…' : item ? 'Save changes' : 'Save opportunity'}</Button>
      {onCancel && <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>}
    </div>
  </form>
}

function payloadFromForm(form: HTMLFormElement) {
  const values = new FormData(form)
  return {
    name: values.get('name'), provider: values.get('provider'), country: values.get('country'), studyLevel: values.get('studyLevel'),
    eligiblePrograms: String(values.get('eligiblePrograms') ?? '').split('\n').map(value => value.trim()).filter(Boolean),
    requiredDocuments: String(values.get('requiredDocuments') ?? '').split('\n').map(value => value.trim()).filter(Boolean),
    academicRequirements: values.get('academicRequirements'), minimumGpa: values.get('minimumGpa') || null,
    fundingAmount: values.get('fundingAmount'), fundingCoverage: values.get('fundingCoverage'),
    eligibilityConditions: values.get('eligibilityConditions'), applicationDeadline: values.get('applicationDeadline') || null,
    applicationUrl: values.get('applicationUrl'), status: values.get('status'),
  }
}

export function ScholarshipManagementPage({ role = 'University Staff' }: { role?: 'University Staff' | 'Administrator' }) {
  const [items, setItems] = useState<Item[]>([])
  const [applications, setApplications] = useState<Application[]>([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyId, setBusyId] = useState('')
  const [editingId, setEditingId] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const [opportunities, reviews] = await Promise.all([api.scholarships({ includeDrafts: true }), api.assignedScholarshipApplications()])
    setItems(opportunities as Item[])
    setApplications(reviews as Application[])
  }, [])

  useEffect(() => {
    let active = true
    load().catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : 'Unable to load scholarship management') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [load])

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    setBusyId('create'); setError(''); setNotice('')
    try {
      await api.createScholarship(payloadFromForm(form))
      form.reset(); setNotice('Scholarship opportunity saved.'); await load()
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to save scholarship') }
    finally { setBusyId('') }
  }

  async function update(event: FormEvent<HTMLFormElement>, item: Item) {
    event.preventDefault()
    const form = event.currentTarget
    setBusyId(item.id); setError(''); setNotice('')
    try {
      await api.updateScholarship(item.id, payloadFromForm(form))
      setEditingId(''); setNotice('Scholarship opportunity updated.'); await load()
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to update scholarship') }
    finally { setBusyId('') }
  }

  async function close(item: Item) {
    setBusyId(item.id); setError(''); setNotice('')
    try { await api.updateScholarship(item.id, { status: 'closed' }); setNotice('Opportunity closed. Existing applications were preserved.'); await load() }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to close opportunity') }
    finally { setBusyId('') }
  }

  async function removeDraft(item: Item) {
    if (!window.confirm(`Delete the unpublished draft “${item.name}”?`)) return
    setBusyId(item.id); setError(''); setNotice('')
    try { await api.deleteScholarship(item.id); setNotice('Draft opportunity deleted.'); await load() }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to delete draft') }
    finally { setBusyId('') }
  }

  async function review(application: Application, status: 'under_review' | 'accepted' | 'rejected') {
    setBusyId(application.id); setError(''); setNotice('')
    try { await api.reviewScholarshipApplication(application.id, status); setNotice('Application status updated.'); await load() }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to review application') }
    finally { setBusyId('') }
  }

  return <AppShell role={role}><div className="mx-auto max-w-5xl space-y-5">
    <header><h1 className="text-2xl font-bold">Scholarship management</h1><p className="mt-1 text-sm text-neutral-600">Publish university-verified opportunity details and manage deadlines.</p></header>
    {error && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {notice && <p role="status" className="rounded bg-green-50 p-3 text-sm text-green-800">{notice}</p>}

    <Card className="p-5"><h2 className="font-bold">Create opportunity</h2><OpportunityForm busy={busyId === 'create'} onSubmit={event => void create(event)} /></Card>

    <section aria-label="Scholarship opportunities" className="grid gap-3">
      {loading && <p role="status" className="text-sm text-neutral-600">Loading opportunities…</p>}
      {!loading && !items.length && <p className="text-sm text-neutral-600">No scholarship opportunities are recorded.</p>}
      {items.map(item => <Card key={item.id} className="space-y-3 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><b>{item.name}</b><p className="text-xs text-neutral-600">{item.provider} · {item.country} · {item.studyLevel} · {item.status} · {item.applicationDeadline || 'No deadline'}</p></div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" disabled={Boolean(busyId)} onClick={() => { setError(''); setEditingId(editingId === item.id ? '' : item.id) }}>{editingId === item.id ? 'Hide edit form' : 'Edit opportunity'}</Button>
            {item.status !== 'closed' && <Button type="button" variant="secondary" disabled={Boolean(busyId)} onClick={() => void close(item)}>Close opportunity</Button>}
            {item.status === 'draft' && <Button type="button" variant="secondary" disabled={Boolean(busyId)} onClick={() => void removeDraft(item)}>Delete draft</Button>}
          </div>
        </div>
        {editingId === item.id && <OpportunityForm key={item.id} item={item} busy={busyId === item.id} onSubmit={event => void update(event, item)} onCancel={() => setEditingId('')} />}
      </Card>)}
    </section>

    <section><h2 className="mb-3 text-xl font-bold">Assigned application reviews</h2><div className="grid gap-3">
      {applications.filter(app => app.status === 'submitted' || app.status === 'under_review').map(app => <Card key={app.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div><b>{app.studentName}</b><p className="text-xs text-neutral-600">{app.universityId} · {app.scholarshipName} · {app.status}</p>{app.submissionEvidence && <p className="mt-1 text-xs">Student supplied evidence: {app.submissionEvidence}</p>}</div>
        {app.status === 'submitted' && <Button type="button" variant="secondary" disabled={Boolean(busyId)} onClick={() => void review(app, 'under_review')}>Start review</Button>}
        {app.status === 'under_review' && <div className="flex gap-2"><Button type="button" variant="secondary" disabled={Boolean(busyId)} onClick={() => void review(app, 'accepted')}>Accept</Button><Button type="button" variant="secondary" disabled={Boolean(busyId)} onClick={() => void review(app, 'rejected')}>Reject</Button></div>}
      </Card>)}
      {!applications.some(app => app.status === 'submitted' || app.status === 'under_review') && !loading && <p className="text-sm text-neutral-600">No assigned applications are waiting for review.</p>}
    </div></section>
  </div></AppShell>
}
