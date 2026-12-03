import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Activity, Bell, HardDrive, RefreshCw, ShieldCheck } from 'lucide-react'
import { AppShell } from '../../layouts/AppShell'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { api } from '../../services/api'

type AdminPage = 'permissions' | 'notifications' | 'integrity' | 'storage' | 'categories'
type RolePermissions = { id: string; name: string; permissions: string[] }
type PermissionItem = { name: string; description: string }
type AdminNotification = {
  id: string
  title: string
  message: string
  read: boolean
  createdAt: string
}
type IntegrityResult = {
  id: string
  documentId: string
  title: string
  version: number | null
  kind: 'document' | 'version'
  status: 'verified' | 'missing' | 'failed'
  checkedAt: string
}
type StorageMetrics = {
  status: string
  encryptedObjectFiles: number
  encryptedBytes: number
  databaseDocuments: number
  databaseVersions: number
  plaintextBytes: number
  officialDocuments: number
  pendingOfficialDocuments: number
  verifiedOfficialDocuments: number
  officialDocumentBytes: number
  officialSecurityEvents: number
  officialStorage?: {
    provider: string
    bucketConfigured: boolean
    endpointConfigured: boolean
    accountIdConfigured: boolean
    credentialsConfigured: boolean
    privateBucketConfirmed: boolean
    scannerConfigured: boolean
    encryptionKeyVersion: string
    maxUploadBytes: number
    estimatedStoredBytes: number
    r2StandardFreeAllowanceBytes: number
    estimatedAllowancePercent: number
    usageEstimateNotice: string
    credentialsEditableInDashboard: boolean
    uploadsEnabled: boolean
  }
}
type Category = { slug: string; label: string; parentSlug: string | null; active: boolean }

const pageDetails: Record<AdminPage, { title: string; description: string }> = {
  permissions: {
    title: 'Role permissions',
    description: 'Review and update the permission set assigned to each platform role.',
  },
  notifications: {
    title: 'Administrator notifications',
    description: 'Review security alerts and system events assigned to your administrator account.',
  },
  integrity: {
    title: 'Document integrity',
    description: 'Validate encrypted files and SHA-256 digests without exposing document contents.',
  },
  storage: {
    title: 'Storage operations',
    description: 'Review private cloud storage, scanner, and encryption configuration without exposing credentials.',
  },
  categories: {
    title: 'Official document categories',
    description: 'Manage the categories staff can assign to official university documents.',
  },
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
}

export function AdministratorOperationsPage({ page }: { page: AdminPage }) {
  const [roles, setRoles] = useState<RolePermissions[]>([])
  const [permissionCatalog, setPermissionCatalog] = useState<PermissionItem[]>([])
  const [selectedRoleId, setSelectedRoleId] = useState('')
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([])
  const [notifications, setNotifications] = useState<AdminNotification[]>([])
  const [integrity, setIntegrity] = useState<IntegrityResult[]>([])
  const [storage, setStorage] = useState<StorageMetrics | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [categorySlug, setCategorySlug] = useState('')
  const [categoryLabel, setCategoryLabel] = useState('')
  const [categoryParentSlug, setCategoryParentSlug] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadPage = useCallback(async () => {
    if (page === 'permissions') {
      const data = await api.rolePermissions() as { roles: RolePermissions[]; availablePermissions: PermissionItem[] }
      setRoles(data.roles)
      setPermissionCatalog(data.availablePermissions)
      const currentRole = data.roles[0]
      setSelectedRoleId(currentRole?.id || '')
      setSelectedPermissions(currentRole?.permissions ?? [])
    } else if (page === 'notifications') {
      setNotifications(await api.adminNotifications() as AdminNotification[])
    } else if (page === 'storage') {
      const [metrics, officialStorage] = await Promise.all([
        api.storageOperations() as Promise<Omit<StorageMetrics, 'officialStorage'>>,
        api.officialDocumentStorageSettings(),
      ])
      setStorage({ ...metrics, officialStorage })
    } else if (page === 'categories') {
      setCategories(await api.officialDocumentCategories())
    }
  }, [page])

  useEffect(() => {
    let active = true
    loadPage()
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load administrator page')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [loadPage])

  const selectedRole = roles.find((role) => role.id === selectedRoleId) ?? roles[0]

  async function savePermissions() {
    if (!selectedRole) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const updated = await api.updateRolePermissions(selectedRole.id, selectedPermissions) as RolePermissions
      setRoles((current) => current.map((role) => role.id === updated.id ? updated : role))
      setNotice(`Permissions saved for ${updated.name}.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save role permissions')
    } finally {
      setBusy(false)
    }
  }

  async function runIntegrityCheck() {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await api.documentIntegrity() as {
        results: IntegrityResult[]
        failed: number
        total: number
        truncated: boolean
      }
      setIntegrity(result.results)
      const scannedCount = result.truncated ? `first ${result.results.length} of ${result.total}` : `${result.results.length}`
      setNotice(`Checked ${scannedCount} encrypted objects; ${result.failed} failed verification.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to verify document integrity')
    } finally {
      setBusy(false)
    }
  }

  async function createCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const created = await api.createOfficialDocumentCategory(categorySlug, categoryLabel, categoryParentSlug || undefined)
      setCategories((current) => [...current, created].sort((a, b) => a.label.localeCompare(b.label)))
      setCategorySlug('')
      setCategoryLabel('')
      setCategoryParentSlug('')
      setNotice('Official document category created.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create official document category')
    } finally {
      setBusy(false)
    }
  }

  async function toggleCategory(category: Category) {
    setError('')
    setNotice('')
    try {
      const updated = await api.updateOfficialDocumentCategory(category.slug, { active: !category.active })
      setCategories((current) => current.map((item) => item.slug === updated.slug ? updated : item))
      setNotice(`Category ${updated.active ? 'enabled' : 'disabled'}.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update official document category')
    }
  }

  async function toggleOfficialUploads(enabled: boolean) {
    setError('')
    setNotice('')
    try {
      const result = await api.updateOfficialDocumentStorageSettings(enabled)
      setStorage((current) => current?.officialStorage
        ? { ...current, officialStorage: { ...current.officialStorage, uploadsEnabled: result.uploadsEnabled } }
        : current)
      setNotice(`Official document uploads ${result.uploadsEnabled ? 'enabled' : 'disabled'}.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update official document storage settings')
    }
  }

  const { title, description } = pageDetails[page]

  return (
    <AppShell role="Administrator">
      <div className="mx-auto max-w-6xl space-y-5">
        <div>
          <p className="mb-1 text-sm font-medium text-[#737373]">Platform administration</p>
          <h1 className="text-2xl font-bold tracking-tight text-[#111111] sm:text-3xl">{title}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#737373]">{description}</p>
        </div>
        {(error || notice) && (
          <p className={`rounded-lg border px-4 py-3 text-sm ${error ? 'border-red-200 bg-red-50 text-red-800' : 'border-green-200 bg-green-50 text-green-900'}`} role={error ? 'alert' : 'status'}>
            {error || notice}
          </p>
        )}

        {page === 'permissions' && (
          <Card className="p-5">
            {loading ? <p className="text-sm text-[#737373]">Loading role permissions…</p> : roles.length === 0 ? (
              <p className="text-sm text-[#737373]">No active roles are configured.</p>
            ) : (
              <>
                <label className="block max-w-sm text-sm font-semibold text-[#404040]">
                  Role
                  <select value={selectedRole?.id ?? ''} onChange={(event) => {
                    setSelectedRoleId(event.target.value)
                    setSelectedPermissions(roles.find((role) => role.id === event.target.value)?.permissions ?? [])
                  }} className="mt-2 h-11 w-full rounded-lg border border-[#d4d4d4] bg-white px-3">
                    {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
                  </select>
                </label>
                <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {permissionCatalog.map((permission) => (
                    <label key={permission.name} className="flex items-start gap-3 rounded-lg border border-[#e7e7e7] p-3 text-sm">
                      <input
                        type="checkbox"
                        checked={selectedPermissions.includes(permission.name)}
                        onChange={(event) => setSelectedPermissions((current) => event.target.checked
                          ? [...current, permission.name]
                          : current.filter((value) => value !== permission.name))}
                        className="mt-0.5 accent-[#16834A]"
                      />
                      <span className="break-all text-[#404040]">{permission.name}<span className="mt-1 block break-normal text-xs font-normal text-[#737373]">{permission.description}</span></span>
                    </label>
                  ))}
                </div>
                <div className="mt-5"><Button onClick={() => void savePermissions()} disabled={busy || !selectedRole}>Save permissions</Button></div>
              </>
            )}
          </Card>
        )}

        {page === 'notifications' && (
          <Card className="overflow-hidden">
            <div className="flex items-center gap-2 border-b border-[#e7e7e7] px-5 py-4">
              <Bell size={18} className="text-[#16834A]" />
              <h2 className="font-bold text-[#111111]">Recent notifications for your account</h2>
            </div>
            <div className="divide-y divide-[#f0f0f0]">
              {loading && <p className="px-5 py-5 text-sm text-[#737373]">Loading platform notifications…</p>}
              {notifications.map((item) => (
                <article key={item.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#111111]">{item.title}</h3>
                    <time className="text-xs text-[#737373]">{new Date(item.createdAt).toLocaleString()}</time>
                  </div>
                  <p className="mt-1 text-sm text-[#525252]">{item.message}</p>
                  <p className="mt-1 text-xs text-[#737373]">{item.read ? 'Read' : 'Unread'}</p>
                </article>
              ))}
              {!loading && notifications.length === 0 && <p className="px-5 py-8 text-sm text-[#737373]">No platform notifications are available.</p>}
            </div>
          </Card>
        )}

        {page === 'integrity' && (
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e7e7e7] px-5 py-4">
              <div className="flex items-center gap-2"><ShieldCheck size={18} className="text-[#16834A]" /><h2 className="font-bold text-[#111111]">Encrypted object checks</h2></div>
              <Button onClick={() => void runIntegrityCheck()} disabled={busy}><RefreshCw size={15} />{busy ? 'Checking…' : 'Run integrity check'}</Button>
            </div>
            <div className="divide-y divide-[#f0f0f0]">
              {integrity.map((item) => (
                <div key={`${item.kind}-${item.id}`} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                  <div><p className="text-sm font-semibold text-[#111111]">{item.title}</p><p className="text-xs text-[#737373]">{item.kind}{item.version ? ` · version ${item.version}` : ''} · {item.documentId.slice(0, 8)}</p></div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.status === 'verified' ? 'bg-[#edf6f0] text-[#16834A]' : 'bg-red-50 text-red-700'}`}>{item.status}</span>
                </div>
              ))}
              {!integrity.length && <p className="px-5 py-8 text-sm text-[#737373]">Run a check to validate stored document encryption and SHA-256 digests.</p>}
            </div>
          </Card>
        )}

        {page === 'storage' && (
          <Card className="p-5">
            <div className="flex items-center gap-2"><HardDrive size={19} className="text-[#16834A]" /><h2 className="font-bold text-[#111111]">Encrypted storage overview</h2></div>
            {loading ? <p className="mt-4 text-sm text-[#737373]">Loading storage metrics…</p> : storage ? (
              <>
                <p className={`mt-4 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${storage.status === 'available' ? 'bg-[#edf6f0] text-[#16834A]' : 'bg-amber-50 text-amber-800'}`}>Storage {storage.status}</p>
                <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <Metric label="Encrypted objects" value={storage.encryptedObjectFiles.toLocaleString()} />
                  <Metric label="Encrypted disk usage" value={formatBytes(storage.encryptedBytes)} />
                  <Metric label="Database documents" value={storage.databaseDocuments.toLocaleString()} />
                  <Metric label="Historical versions" value={storage.databaseVersions.toLocaleString()} />
                  <Metric label="Recorded plaintext size" value={formatBytes(storage.plaintextBytes)} />
                  <Metric label="Official documents" value={storage.officialDocuments.toLocaleString()} />
                  <Metric label="Pending verification" value={storage.pendingOfficialDocuments.toLocaleString()} />
                  <Metric label="Verified official" value={storage.verifiedOfficialDocuments.toLocaleString()} />
                  <Metric label="Official document bytes" value={formatBytes(storage.officialDocumentBytes)} />
                  <Metric label="Official security events" value={storage.officialSecurityEvents.toLocaleString()} />
                </dl>
                {storage.officialStorage && (
                  <section className="mt-6 border-t border-[#e7e7e7] pt-5">
                    <h3 className="font-semibold text-[#111111]">Official repository configuration</h3>
                    <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
                      <SettingStatus label="Storage provider" value={storage.officialStorage.provider.toUpperCase()} />
                      <SettingStatus label="Private bucket confirmed" value={storage.officialStorage.privateBucketConfirmed ? 'Yes' : 'No'} />
                      <SettingStatus label="Bucket and endpoint" value={storage.officialStorage.bucketConfigured && storage.officialStorage.endpointConfigured ? 'Configured' : 'Incomplete'} />
                      <SettingStatus label="Cloudflare account ID" value={storage.officialStorage.accountIdConfigured ? 'Configured (hidden)' : 'Not configured'} />
                      <SettingStatus label="Backend credentials" value={storage.officialStorage.credentialsConfigured ? 'Configured (hidden)' : 'Missing'} />
                      <SettingStatus label="ClamAV scanning" value={storage.officialStorage.scannerConfigured ? 'Configured' : 'Not configured — uploads fail closed'} />
                      <SettingStatus label="Encryption key version" value={storage.officialStorage.encryptionKeyVersion} />
                      <SettingStatus label="Estimated R2 Standard allowance" value={`${formatBytes(storage.officialStorage.estimatedStoredBytes)} / ${formatBytes(storage.officialStorage.r2StandardFreeAllowanceBytes)} (${storage.officialStorage.estimatedAllowancePercent}%)`} />
                      <SettingStatus label="Official uploads" value={storage.officialStorage.uploadsEnabled ? 'Enabled' : 'Disabled'} />
                    </dl>
                    <p className="mt-4 text-xs leading-5 text-[#737373]">{storage.officialStorage.usageEstimateNotice} R2 storage and operation quotas are limited. Provider endpoints and credentials are managed in the deployment environment, never exposed in this dashboard.</p>
                    <Button type="button" variant="secondary" disabled={busy} onClick={() => void toggleOfficialUploads(!storage.officialStorage?.uploadsEnabled)} className="mt-3">
                      {storage.officialStorage.uploadsEnabled ? 'Disable official uploads' : 'Enable official uploads'}
                    </Button>
                  </section>
                )}
                <p className="mt-5 flex items-center gap-2 text-xs text-[#737373]"><Activity size={14} />Storage metrics are read-only; provider credentials are not displayed.</p>
              </>
            ) : <p className="mt-4 text-sm text-[#737373]">No storage metrics are available.</p>}
          </Card>
        )}

        {page === 'categories' && (
          <Card className="overflow-hidden">
            <form onSubmit={(event) => void createCategory(event)} className="grid gap-3 border-b border-[#e7e7e7] p-5 sm:grid-cols-2 xl:grid-cols-4">
              <label className="text-xs font-semibold text-[#404040]">Category key
                <input value={categorySlug} onChange={(event) => setCategorySlug(event.target.value)} required maxLength={40} pattern="[a-z][a-z0-9_]{2,39}" className="mt-1.5 h-10 w-full rounded-lg border border-[#d4d4d4] px-3 text-sm" placeholder="e.g. award_letter" />
              </label>
              <label className="text-xs font-semibold text-[#404040]">Display name
                <input value={categoryLabel} onChange={(event) => setCategoryLabel(event.target.value)} required maxLength={100} className="mt-1.5 h-10 w-full rounded-lg border border-[#d4d4d4] px-3 text-sm" placeholder="Award letter" />
              </label>
              <label className="text-xs font-semibold text-[#404040]">Parent category (optional)
                <select value={categoryParentSlug} onChange={(event) => setCategoryParentSlug(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-[#d4d4d4] bg-white px-3 text-sm">
                  <option value="">Top-level category</option>
                  {categories.filter((item) => item.active && !item.parentSlug).map((item) => <option key={item.slug} value={item.slug}>{item.label}</option>)}
                </select>
              </label>
              <Button type="submit" disabled={busy} className="mt-auto">Add category</Button>
            </form>
            {loading ? <p className="p-5 text-sm text-[#737373]">Loading categories…</p> : (
              <div className="divide-y divide-[#f0f0f0]">
                {categories.map((category) => (
                  <div key={category.slug} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div><p className="text-sm font-semibold text-[#111111]">{category.parentSlug ? `${categories.find((item) => item.slug === category.parentSlug)?.label || 'Category'} / ` : ''}{category.label}</p><p className="mt-1 text-xs text-[#737373]">{category.slug}</p></div>
                    <div className="flex items-center gap-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${category.active ? 'bg-[#edf6f0] text-[#16834A]' : 'bg-gray-100 text-gray-600'}`}>{category.active ? 'Active' : 'Inactive'}</span>
                      <Button type="button" variant="secondary" className="h-9 px-3 text-xs" onClick={() => void toggleCategory(category)}>{category.active ? 'Disable' : 'Enable'}</Button>
                    </div>
                  </div>
                ))}
                {!categories.length && <p className="p-5 text-sm text-[#737373]">No document categories are configured.</p>}
              </div>
            )}
          </Card>
        )}
      </div>
    </AppShell>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-[#e7e7e7] p-4">
      <dt className="text-xs font-medium text-[#737373]">{label}</dt>
      <dd className="mt-1 text-xl font-bold text-[#111111]">{value}</dd>
    </div>
  )
}

function SettingStatus({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg border border-[#e7e7e7] p-3"><dt className="text-[#737373]">{label}</dt><dd className="mt-1 font-semibold text-[#111111]">{value}</dd></div>
}
