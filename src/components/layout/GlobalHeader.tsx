import { useEffect, useRef, useState } from 'react'
import {
  Bell,
  Check,
  CheckCheck,
  ChevronDown,
  LoaderCircle,
  LogOut,
  Menu,
  Search,
  Settings,
  Shield,
  UserRound,
  X,
} from 'lucide-react'
import { api, type WorkspaceNotification, type WorkspaceSearchResult } from '../../services/api'

type GlobalHeaderProps = {
  onMenuClick?: () => void
  role?: string
}

type Identity = {
  universityId: string
  email: string
  fullName: string
  firstName: string
  lastName: string
}

function navigateTo(path: string) {
  window.history.pushState(null, '', path)
  window.dispatchEvent(new PopStateEvent('popstate'))
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

function SearchResults({
  query,
  results,
  loading,
  error,
  onSelect,
  onRetry,
}: {
  query: string
  results: WorkspaceSearchResult[]
  loading: boolean
  error: string
  onSelect: (result: WorkspaceSearchResult) => void
  onRetry: () => void
}) {
  if (query.trim().length < 2) return null

  return (
    <div className="absolute left-0 right-0 top-full z-40 mt-2 max-h-[min(70vh,28rem)] overflow-y-auto rounded-xl border border-[#e7e7e7] bg-white py-2 shadow-xl">
      {loading && (
        <p className="flex items-center gap-2 px-4 py-4 text-sm text-[#737373]">
          <LoaderCircle size={16} className="animate-spin" /> Searching authorized records...
        </p>
      )}
      {!loading && error && (
        <div className="px-4 py-4">
          <p role="alert" className="text-sm text-red-700">{error}</p>
          <button type="button" onClick={onRetry} className="mt-2 text-xs font-medium text-[#16834A] hover:underline">
            Try again
          </button>
        </div>
      )}
      {!loading && !error && results.length === 0 && (
        <p className="px-4 py-4 text-sm text-[#737373]">No matching authorized records.</p>
      )}
      {!loading && !error && results.map((result) => (
        <button
          key={`${result.type}:${result.id}`}
          type="button"
          onClick={() => onSelect(result)}
          className="block w-full px-4 py-3 text-left hover:bg-[#f5f5f5]"
        >
          <span className="flex items-center justify-between gap-3">
            <span className="truncate text-sm font-medium text-[#111111]">{result.title}</span>
            <span className="shrink-0 rounded-full bg-[#f0f7f3] px-2 py-1 text-[10px] font-medium capitalize text-[#16834A]">
              {result.type}
            </span>
          </span>
          <span className="mt-1 block truncate text-xs text-[#737373]">{result.description}</span>
          <span className="mt-1 block text-[10px] text-[#8a8a8a]">
            {new Date(result.createdAt).toLocaleDateString()}
          </span>
        </button>
      ))}
    </div>
  )
}

export function GlobalHeader({ onMenuClick, role = 'Student' }: GlobalHeaderProps) {
  const [identity, setIdentity] = useState<Identity | null>(null)
  const [identityError, setIdentityError] = useState('')
  const [openPanel, setOpenPanel] = useState<'notifications' | 'profile' | null>(null)
  const [notifications, setNotifications] = useState<WorkspaceNotification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [notificationLoading, setNotificationLoading] = useState(false)
  const [notificationError, setNotificationError] = useState('')
  const [searchText, setSearchText] = useState('')
  const [searchResults, setSearchResults] = useState<WorkspaceSearchResult[]>([])
  const [searchLoading, setSearchLoading] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [searchVisible, setSearchVisible] = useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [logoutLoading, setLogoutLoading] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const headerRef = useRef<HTMLElement>(null)

  async function refreshUnreadCount() {
    try {
      const result = await api.notificationUnreadCount()
      setUnreadCount(result.unreadCount)
    } catch {
      // The panel displays request errors when opened; keep the header usable.
    }
  }

  async function loadNotifications() {
    setNotificationLoading(true)
    setNotificationError('')
    try {
      const [items, count] = await Promise.all([
        api.notifications(),
        api.notificationUnreadCount(),
      ])
      setNotifications(items)
      setUnreadCount(count.unreadCount)
    } catch (error) {
      setNotificationError(error instanceof Error ? error.message : 'Unable to load notifications.')
    } finally {
      setNotificationLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    api.me()
      .then((user) => {
        if (!active) return
        setIdentity({
          universityId: user.universityId,
          email: user.email,
          fullName: user.fullName || `${user.firstName} ${user.lastName}`,
          firstName: user.firstName,
          lastName: user.lastName,
        })
      })
      .catch((error) => {
        if (active) setIdentityError(error instanceof Error ? error.message : 'Unable to load account details.')
      })
    void refreshUnreadCount()
    const refreshOnFocus = () => { void refreshUnreadCount() }
    const intervalId = window.setInterval(refreshOnFocus, 30000)
    window.addEventListener('focus', refreshOnFocus)
    return () => {
      active = false
      window.clearInterval(intervalId)
      window.removeEventListener('focus', refreshOnFocus)
    }
  }, [])

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      const query = searchText.trim()
      if (query.length < 2) {
        setSearchResults([])
        setSearchError('')
        setSearchLoading(false)
        return
      }

      setSearchLoading(true)
      setSearchError('')
      api.searchWorkspace(query)
        .then((response) => {
          if (active) setSearchResults(response.results)
        })
        .catch((error) => {
          if (active) setSearchError(error instanceof Error ? error.message : 'Search is unavailable.')
        })
        .finally(() => {
          if (active) setSearchLoading(false)
        })
    }, searchText.trim().length >= 2 ? 250 : 0)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [searchText])

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setOpenPanel(null)
        setSearchVisible(false)
        setMobileSearchOpen(false)
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpenPanel(null)
        setSearchVisible(false)
        setMobileSearchOpen(false)
        if (!logoutLoading) setLogoutOpen(false)
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [logoutLoading])

  function openNotifications() {
    const nextOpen = openPanel !== 'notifications'
    setOpenPanel(nextOpen ? 'notifications' : null)
    setSearchVisible(false)
    if (nextOpen) void loadNotifications()
  }

  async function markNotificationRead(notification: WorkspaceNotification) {
    if (notification.read) return true
    try {
      await api.markNotificationRead(notification.id)
      setNotifications((items) => items.map((item) =>
        item.id === notification.id ? { ...item, read: true, readAt: new Date().toISOString() } : item,
      ))
      setUnreadCount((count) => Math.max(0, count - 1))
      return true
    } catch (error) {
      setNotificationError(error instanceof Error ? error.message : 'Unable to update notification.')
      return false
    }
  }

  async function markAllNotificationsRead() {
    try {
      await api.markAllNotificationsRead()
      setNotifications((items) => items.map((item) => ({
        ...item,
        read: true,
        readAt: item.readAt || new Date().toISOString(),
      })))
      setUnreadCount(0)
    } catch (error) {
      setNotificationError(error instanceof Error ? error.message : 'Unable to update notifications.')
    }
  }

  async function followNotification(notification: WorkspaceNotification) {
    if (await markNotificationRead(notification)) navigateTo(notification.targetPath)
    setOpenPanel(null)
  }

  function selectSearchResult(result: WorkspaceSearchResult) {
    navigateTo(result.targetPath)
    setSearchText('')
    setSearchVisible(false)
    setMobileSearchOpen(false)
  }

  async function confirmLogout() {
    setLogoutLoading(true)
    setLogoutError('')
    try {
      await api.logout()
      sessionStorage.removeItem('univault_mfa_setup_required')
      window.location.replace('/login')
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Unable to log out. Please try again.')
      setLogoutLoading(false)
    }
  }

  const fullName = identity?.fullName || 'My workspace'
  const searchResultsPanel = (
    <SearchResults
      query={searchText}
      results={searchResults}
      loading={searchLoading}
      error={searchError}
      onSelect={selectSearchResult}
      onRetry={() => setSearchText((text) => `${text} `)}
    />
  )

  return (
    <>
      <header
        ref={headerRef}
        className="sticky top-0 z-30 flex h-16 items-center border-b border-[#e7e7e7] bg-white px-3 sm:h-20 sm:px-5 lg:px-8"
      >
        <div className="flex w-full items-center gap-2 sm:gap-4">
          <button
            type="button"
            onClick={onMenuClick}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e7e7e7] text-[#525252] hover:bg-[#f5f5f5] lg:hidden"
            aria-label="Open navigation"
          >
            <Menu size={19} />
          </button>

          <div className="relative hidden min-w-0 max-w-[390px] flex-1 md:block">
            <label className="flex h-10 items-center gap-2 rounded-lg border border-[#e7e7e7] bg-[#fafafa] px-3 focus-within:border-[#16834A]">
              <Search size={16} className="shrink-0 text-[#737373]" />
              <input
                type="search"
                value={searchText}
                onChange={(event) => {
                  setSearchText(event.target.value)
                  setSearchVisible(true)
                }}
                onFocus={() => setSearchVisible(true)}
                placeholder="Search documents, records, requests..."
                aria-label="Search authorized UniVault records"
                className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-[#8a8a8a]"
              />
              {searchText && (
                <button
                  type="button"
                  onClick={() => setSearchText('')}
                  aria-label="Clear search"
                  className="text-[#737373] hover:text-[#111111]"
                >
                  <X size={15} />
                </button>
              )}
            </label>
            {searchVisible && searchResultsPanel}
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-3">
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen((open) => !open)
                setSearchVisible(!mobileSearchOpen)
                setOpenPanel(null)
              }}
              aria-label={mobileSearchOpen ? 'Close search' : 'Open search'}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-[#525252] hover:bg-[#f5f5f5] md:hidden"
            >
              {mobileSearchOpen ? <X size={19} /> : <Search size={19} />}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={openNotifications}
                aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
                aria-expanded={openPanel === 'notifications'}
                className="relative flex h-10 w-10 items-center justify-center rounded-lg text-[#525252] hover:bg-[#f5f5f5]"
              >
                <Bell size={19} />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-[#16834A] px-1 text-[9px] font-semibold leading-none text-white">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>
              {openPanel === 'notifications' && (
                <section
                  aria-label="Notifications"
                  className="absolute right-[-48px] top-full z-40 mt-2 w-[min(92vw,24rem)] overflow-hidden rounded-xl border border-[#e7e7e7] bg-white shadow-xl sm:right-0"
                >
                  <div className="flex items-center justify-between border-b border-[#e7e7e7] px-4 py-3">
                    <div>
                      <h2 className="text-sm font-semibold text-[#111111]">Notifications</h2>
                      <p className="mt-0.5 text-[11px] text-[#737373]">{unreadCount} unread</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void markAllNotificationsRead()}
                      disabled={unreadCount === 0 || notificationLoading}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#16834A] hover:underline disabled:cursor-not-allowed disabled:text-[#a3a3a3]"
                    >
                      <CheckCheck size={14} /> Mark all read
                    </button>
                  </div>
                  {notificationError && (
                    <div className="px-4 py-3">
                      <p role="alert" className="text-xs text-red-700">{notificationError}</p>
                      <button type="button" onClick={() => void loadNotifications()} className="mt-2 text-xs font-medium text-[#16834A] hover:underline">
                        Retry
                      </button>
                    </div>
                  )}
                  <div className="max-h-[min(60vh,26rem)] overflow-y-auto">
                    {notificationLoading && (
                      <p className="flex items-center gap-2 px-4 py-5 text-xs text-[#737373]">
                        <LoaderCircle size={15} className="animate-spin" /> Loading notifications...
                      </p>
                    )}
                    {!notificationLoading && !notificationError && notifications.length === 0 && (
                      <p className="px-4 py-6 text-center text-xs text-[#737373]">You are all caught up. No notifications yet.</p>
                    )}
                    {!notificationLoading && notifications.slice(0, 20).map((notification) => (
                      <div
                        key={notification.id}
                        className={`flex items-start gap-2 border-b border-[#f0f0f0] px-3 py-3 last:border-0 ${notification.read ? '' : 'bg-[#f7fbf8]'}`}
                      >
                        <button
                          type="button"
                          onClick={() => void followNotification(notification)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <span className="flex items-center gap-2">
                            {!notification.read && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#16834A]" />}
                            <span className="truncate text-xs font-medium text-[#111111]">{notification.title}</span>
                          </span>
                          <span className="mt-1 block text-[11px] leading-4 text-[#737373]">{notification.message}</span>
                          <span className="mt-1.5 flex items-center justify-between gap-2">
                            <span className="rounded-full bg-[#f0f0f0] px-2 py-0.5 text-[9px] capitalize text-[#525252]">
                              {notification.category}
                            </span>
                            <time dateTime={notification.createdAt} className="text-[10px] text-[#8a8a8a]">
                              {new Date(notification.createdAt).toLocaleString()}
                            </time>
                          </span>
                        </button>
                        {!notification.read && (
                          <button
                            type="button"
                            onClick={() => void markNotificationRead(notification)}
                            aria-label={`Mark ${notification.title} as read`}
                            title="Mark as read"
                            className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#737373] hover:bg-white hover:text-[#16834A]"
                          >
                            <Check size={15} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-[#e7e7e7] px-4 py-3 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        navigateTo('/notifications')
                        setOpenPanel(null)
                      }}
                      className="text-xs font-medium text-[#16834A] hover:underline"
                    >
                      View all notifications
                    </button>
                  </div>
                </section>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setOpenPanel(openPanel === 'profile' ? null : 'profile')
                  setSearchVisible(false)
                }}
                aria-expanded={openPanel === 'profile'}
                aria-label="Open user profile menu"
                className="flex items-center gap-2 rounded-lg p-1.5 text-left hover:bg-[#f5f5f5]"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e6f3eb] text-xs font-semibold text-[#16834A]">
                  {initials(fullName) || <UserRound size={17} />}
                </span>
                <span className="hidden min-w-0 sm:block">
                  <span className="block max-w-36 truncate text-xs font-medium text-[#111111]">{fullName}</span>
                  <span className="block max-w-36 truncate text-[10px] text-[#737373]">{identity?.universityId || role}</span>
                </span>
                <ChevronDown size={14} className="hidden text-[#737373] sm:block" />
              </button>
              {openPanel === 'profile' && (
                <section
                  aria-label="User profile menu"
                  className="absolute right-0 top-full z-40 mt-2 w-[min(88vw,18rem)] rounded-xl border border-[#e7e7e7] bg-white p-2 shadow-xl"
                >
                  <div className="border-b border-[#f0f0f0] px-3 py-3">
                    <p className="truncate text-sm font-medium text-[#111111]">{fullName}</p>
                    <p className="mt-0.5 truncate text-[11px] text-[#737373]">{identity?.universityId || identity?.email || 'Loading account...'}</p>
                    <p className="mt-1 text-[11px] text-[#16834A]">{role}</p>
                    {identityError && <p role="alert" className="mt-1 text-[10px] text-red-700">{identityError}</p>}
                  </div>
                  <button type="button" onClick={() => { navigateTo('/profile'); setOpenPanel(null) }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs text-[#404040] hover:bg-[#f5f5f5]">
                    <UserRound size={15} /> My Profile
                  </button>
                  <button type="button" onClick={() => { navigateTo('/security-settings'); setOpenPanel(null) }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs text-[#404040] hover:bg-[#f5f5f5]">
                    <Settings size={15} /> Account Settings
                  </button>
                  <button type="button" onClick={() => { navigateTo('/security-settings#authenticator'); setOpenPanel(null) }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs text-[#404040] hover:bg-[#f5f5f5]">
                    <Shield size={15} /> Security &amp; Authenticator
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLogoutError('')
                      setLogoutOpen(true)
                      setOpenPanel(null)
                    }}
                    className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-[#f0f0f0] px-3 py-2.5 text-left text-xs text-red-700 hover:bg-red-50"
                  >
                    <LogOut size={15} /> Sign Out
                  </button>
                </section>
              )}
            </div>
          </div>
        </div>

        {mobileSearchOpen && (
          <div className="absolute left-0 right-0 top-full z-30 bg-white px-3 pb-3 pt-1 shadow-md md:hidden">
            <div className="relative">
              <label className="flex h-10 items-center gap-2 rounded-lg border border-[#e7e7e7] bg-[#fafafa] px-3 focus-within:border-[#16834A]">
                <Search size={16} className="shrink-0 text-[#737373]" />
                <input
                  type="search"
                  autoFocus
                  value={searchText}
                  onChange={(event) => {
                    setSearchText(event.target.value)
                    setSearchVisible(true)
                  }}
                  placeholder="Search authorized records..."
                  aria-label="Search authorized UniVault records"
                  className="min-w-0 flex-1 bg-transparent text-xs outline-none"
                />
              </label>
              {searchVisible && searchResultsPanel}
            </div>
          </div>
        )}
      </header>

      {logoutOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4" role="presentation">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-dialog-title"
            className="w-full max-w-sm rounded-xl border border-[#e7e7e7] bg-white p-5 shadow-2xl"
          >
            <h2 id="logout-dialog-title" className="text-base font-semibold text-[#111111]">Sign out of UniVault?</h2>
            <p className="mt-2 text-sm leading-5 text-[#737373]">Your active server session will be invalidated and you will need to sign in again.</p>
            {logoutError && <p role="alert" className="mt-3 text-xs text-red-700">{logoutError}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={logoutLoading}
                onClick={() => setLogoutOpen(false)}
                className="h-9 rounded-lg border border-[#d4d4d4] px-3 text-xs font-medium text-[#404040] hover:bg-[#f5f5f5] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={logoutLoading}
                onClick={() => void confirmLogout()}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#16834A] px-3 text-xs font-medium text-white hover:bg-[#111111] disabled:opacity-50"
              >
                {logoutLoading && <LoaderCircle size={14} className="animate-spin" />}
                {logoutLoading ? 'Signing out...' : 'Sign out'}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  )
}
