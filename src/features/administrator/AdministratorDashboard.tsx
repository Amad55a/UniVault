import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Activity, BookOpen, Settings, Shield, Users } from 'lucide-react'
import { AppShell } from '../../layouts/AppShell'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { api, type OfficialDocumentAcademicYear } from '../../services/api'

type Summary = { stats: Record<string, number> }
type Unit = { id: string; name: string; kind: 'faculty' | 'department' | 'program'; parentId: string | null }
type AuditEntry = { id: string; action: string; createdAt: string; targetUserId: string | null }
type Setting = { key: string; value: unknown; updatedAt: string }

export type AdministratorPage = 'overview' | 'structure' | 'settings' | 'audit'

export function AdministratorDashboard({ page = 'overview' }: { page?: AdministratorPage }) {
  const [summary, setSummary] = useState<Summary>({ stats: {} })
  const [units, setUnits] = useState<Unit[]>([])
  const [academicYears, setAcademicYears] = useState<OfficialDocumentAcademicYear[]>([])
  const [universityName, setUniversityName] = useState('')
  const [academicYearName, setAcademicYearName] = useState('')
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([])
  const [settings, setSettings] = useState<Setting[]>([])
  const [unitKind, setUnitKind] = useState<'faculty' | 'department' | 'program'>('faculty')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadWorkspace = useCallback(async () => {
    setError('')
    if (page === 'overview') {
      setSummary(await api.workspaceDashboard())
    } else if (page === 'structure') {
      const [loadedUnits, structure, years] = await Promise.all([
        api.academicUnits(),
        api.officialDocumentStructure(),
        api.officialDocumentAcademicYears(),
      ])
      setUnits(loadedUnits)
      setUniversityName(structure.university.name)
      setAcademicYears(years)
    } else if (page === 'settings') {
      setSettings(await api.systemSettings())
    } else if (page === 'audit') {
      setAuditEntries(await api.audit())
    }
  }, [page])

  useEffect(() => {
    let active = true
    loadWorkspace()
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load administrator workspace')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [loadWorkspace])

  async function createUnit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await api.createAcademicUnit({
        name: String(data.get('name') ?? ''),
        kind: unitKind,
        parentId: unitKind === 'faculty' ? undefined : String(data.get('parentId') ?? ''),
      })
      form.reset()
      setNotice(`${unitKind[0].toUpperCase()}${unitKind.slice(1)} added.`)
      await loadWorkspace()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create academic unit')
    } finally {
      setBusy(false)
    }
  }

  async function saveSetting(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const key = String(data.get('key') ?? '')
      const valueText = String(data.get('value') ?? '')
      const value: unknown = JSON.parse(valueText)
      await api.updateSystemSetting(key, value)
      form.reset()
      setNotice('Setting saved.')
      await loadWorkspace()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enter a setting value as valid JSON')
    } finally {
      setBusy(false)
    }
  }

  async function saveUniversity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await api.updateOfficialDocumentUniversity(universityName)
      setUniversityName(result.name)
      setNotice('University record updated.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update the university record')
    } finally {
      setBusy(false)
    }
  }

  async function createAcademicYear(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const created = await api.createOfficialDocumentAcademicYear(academicYearName)
      setAcademicYears((current) => [...current, created].sort((a, b) => b.name.localeCompare(a.name)))
      setAcademicYearName('')
      setNotice('Academic year added.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create academic year')
    } finally {
      setBusy(false)
    }
  }

  const parentKind = unitKind === 'program' ? 'department' : 'faculty'
  const parentUnits = units.filter((unit) => unit.kind === parentKind)
  const stats = [
    { label: 'Total accounts', key: 'users', icon: Users },
    { label: 'Active accounts', key: 'activeUsers', icon: Shield },
    { label: 'Academic units', key: 'academicUnits', icon: BookOpen },
    { label: 'Suspended accounts', key: 'suspendedUsers', icon: Activity },
  ]

  return (
    <AppShell role="Administrator">
      {page === 'overview' && <div id="dashboard-overview" className="scroll-mt-24">
        <p className="mb-1 text-sm font-medium text-[#737373]">System administration</p>
        <h1 className="text-2xl font-bold tracking-tight text-[#111111] sm:text-3xl">Platform overview</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#737373]">Manage accounts, academic structure, platform settings, and security activity.</p>
      </div>}
      {(error || notice) && <p className={`mt-5 rounded-lg border px-4 py-3 text-sm ${error ? 'border-red-200 bg-red-50 text-red-800' : 'border-green-200 bg-green-50 text-green-900'}`} role={error ? 'alert' : 'status'}>{error || notice}</p>}
      {loading && <p className="mt-4 text-sm text-[#737373]">Loading administrator data…</p>}

      {page === 'overview' && <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, key, icon: Icon }) => (
          <Card key={key} className="p-5">
            <div className="flex items-center justify-between">
              <div><p className="text-sm text-[#737373]">{label}</p><p className="mt-2 text-3xl font-bold">{loading ? '—' : summary.stats[key] ?? 0}</p></div>
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-[#edf6f0] text-[#16834A]"><Icon size={20} /></span>
            </div>
          </Card>
        ))}
      </div>}

      {page === 'overview' && <Card className="mt-6 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="font-bold text-[#111111]">Account administration</h2><p className="mt-1 text-sm text-[#737373]">{summary.stats.users ?? 0} accounts in the managed directory.</p></div>
          <Button onClick={() => { window.history.pushState(null, '', '/admin/users'); window.dispatchEvent(new PopStateEvent('popstate')) }}>Manage accounts and roles</Button>
        </div>
      </Card>}

      {page === 'structure' && <Card id="academic-structure" className="mt-6 scroll-mt-24 p-5">
          <h2 className="font-bold text-[#111111]">Academic structure</h2>
          <p className="mt-1 text-sm text-[#737373]">Maintain faculty, department, and program records.</p>
          <form onSubmit={saveUniversity} className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
            <label className="text-xs font-semibold text-[#404040]">University
              <input value={universityName} onChange={(event) => setUniversityName(event.target.value)} required maxLength={180} className="mt-1.5 h-10 w-full rounded-lg border border-[#d4d4d4] px-3 text-sm" />
            </label>
            <Button type="submit" variant="secondary" disabled={busy} className="mt-auto">Save university</Button>
          </form>
          <form onSubmit={createUnit} className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-[#404040]">Unit name<input name="name" required maxLength={160} className="mt-1.5 h-10 w-full rounded-lg border border-[#d4d4d4] px-3 text-sm" /></label>
            <label className="text-xs font-semibold text-[#404040]">Level<select value={unitKind} onChange={(event) => setUnitKind(event.target.value as typeof unitKind)} className="mt-1.5 h-10 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm"><option value="faculty">Faculty</option><option value="department">Department</option><option value="program">Program</option></select></label>
            {unitKind !== 'faculty' && <label className="text-xs font-semibold text-[#404040] sm:col-span-2">Parent {parentKind}<select name="parentId" required className="mt-1.5 h-10 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm"><option value="">Select parent</option>{parentUnits.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}</select></label>}
            <div className="sm:col-span-2"><Button type="submit" disabled={busy}>Add {unitKind}</Button></div>
          </form>
          <div className="mt-5 max-h-56 divide-y divide-[#f0f0f0] overflow-y-auto">
            {units.map((unit) => <div key={unit.id} className="flex justify-between gap-3 py-2 text-sm"><span className="text-[#111111]">{unit.name}</span><span className="capitalize text-[#737373]">{unit.kind}</span></div>)}
            {!loading && units.length === 0 && <p className="py-3 text-sm text-[#737373]">No academic units configured.</p>}
          </div>
          <div className="mt-6 border-t border-[#e7e7e7] pt-5">
            <h3 className="font-semibold text-[#111111]">Academic years</h3>
            <form onSubmit={createAcademicYear} className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]">
              <label className="text-xs font-semibold text-[#404040]">Add academic year
                <input value={academicYearName} onChange={(event) => setAcademicYearName(event.target.value)} required maxLength={20} pattern="[A-Za-z0-9][A-Za-z0-9 /_-]{0,19}" placeholder="2026-2027" className="mt-1.5 h-10 w-full rounded-lg border border-[#d4d4d4] px-3 text-sm" />
              </label>
              <Button type="submit" variant="secondary" disabled={busy} className="mt-auto">Add year</Button>
            </form>
            <div className="mt-3 flex flex-wrap gap-2">
              {academicYears.map((year) => <span key={year.id} className="rounded-full bg-[#f5f5f5] px-3 py-1 text-xs text-[#404040]">{year.name}</span>)}
              {!loading && !academicYears.length && <p className="text-xs text-[#737373]">No academic years configured.</p>}
            </div>
          </div>
      </Card>}

      {page === 'settings' && <Card id="system-settings" className="mt-6 scroll-mt-24 p-5">
          <div className="flex items-center gap-2"><Settings size={18} className="text-[#16834A]" /><h2 className="font-bold text-[#111111]">System settings</h2></div>
          <p className="mt-1 text-sm text-[#737373]">Store non-secret JSON configuration values.</p>
          <form onSubmit={saveSetting} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1.5fr_auto]">
            <input name="key" required maxLength={120} placeholder="Setting key" className="h-10 rounded-lg border border-[#d4d4d4] px-3 text-sm" />
            <input name="value" required placeholder='JSON value, e.g. "enabled"' className="h-10 rounded-lg border border-[#d4d4d4] px-3 text-sm" />
            <Button type="submit" variant="secondary" disabled={busy}>Save</Button>
          </form>
          <div className="mt-4 divide-y divide-[#f0f0f0]">
            {settings.map((setting) => <div key={setting.key} className="flex justify-between gap-3 py-2 text-sm"><span className="font-medium">{setting.key}</span><span className="max-w-[60%] truncate text-[#737373]">{JSON.stringify(setting.value)}</span></div>)}
            {!loading && settings.length === 0 && <p className="py-3 text-sm text-[#737373]">No system settings configured.</p>}
          </div>
      </Card>}

      {page === 'audit' && <Card id="audit-log" className="mt-6 scroll-mt-24 overflow-hidden">
          <div className="flex items-center gap-2 border-b border-[#e7e7e7] px-5 py-4"><Activity size={18} className="text-[#16834A]" /><h2 className="font-bold text-[#111111]">Security activity</h2></div>
          <div className="max-h-[390px] divide-y divide-[#f0f0f0] overflow-y-auto">
            {auditEntries.map((entry) => <div key={entry.id} className="flex items-center justify-between gap-3 px-5 py-3"><div><p className="text-sm font-semibold text-[#111111]">{entry.action.replaceAll('_', ' ')}</p><p className="mt-1 text-xs text-[#737373]">{entry.targetUserId ? `Account ${entry.targetUserId.slice(0, 8)}` : 'System event'}</p></div><time className="shrink-0 text-xs text-[#737373]">{new Date(entry.createdAt).toLocaleString()}</time></div>)}
            {!loading && auditEntries.length === 0 && <p className="px-5 py-6 text-sm text-[#737373]">No security activity recorded.</p>}
          </div>
      </Card>}
    </AppShell>
  )
}
