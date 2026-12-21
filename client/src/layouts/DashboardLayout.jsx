import {
  Bell,
  ChevronDown,
  HelpCircle,
  LogOut,
  Menu,
  Search,
  UserCog,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/common/index.js';
import { ADMIN_NAV_ITEM, getInitials, SIDEBAR_NAV_ITEMS } from '../data/dashboardContent.js';
import { useAuth } from '../hooks/useAuth.js';

export function DashboardLayout({
  children,
  searchValue = '',
  onSearchChange,
  profileIncomplete = false,
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState(searchValue);

  const notifRef = useRef(null);
  const avatarRef = useRef(null);

  useEffect(() => {
    setLocalSearch(searchValue);
  }, [searchValue]);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
      if (avatarRef.current && !avatarRef.current.contains(event.target)) {
        setAvatarOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleLogout = async () => {
    setAvatarOpen(false);
    setMobileMenuOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const trimmed = localSearch.trim();
    if (onSearchChange) {
      onSearchChange(trimmed);
    } else {
      navigate(trimmed ? `/projects?q=${encodeURIComponent(trimmed)}` : '/projects');
    }
  };

  const handleSearchInput = (event) => {
    const val = event.target.value;
    setLocalSearch(val);
    if (onSearchChange) {
      onSearchChange(val);
    }
  };

  const initials = getInitials(user?.name);
  const firstName = user?.name?.trim()?.split(/\s+/)[0] || 'there';

  const sidebarContent = (
    <div className="flex h-full flex-col bg-forest-900 text-white">
      <div className="flex h-[68px] items-center justify-between border-b border-white/10 px-5">
        <Link
          to="/dashboard"
          onClick={() => setMobileMenuOpen(false)}
          className="rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-border/50"
        >
          <BrandLogo inverted size="sm" />
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close sidebar"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white lg:hidden cursor-pointer"
        >
          <X className="h-4.5 w-4.5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3.5 py-5" aria-label="Workspace navigation">
        {[
          ...SIDEBAR_NAV_ITEMS,
          ...(user?.role === 'admin' && !user?.isDemo ? [ADMIN_NAV_ITEM] : []),
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'border border-emerald-border/25 bg-emerald-brand/20 text-white shadow-2xs'
                    : 'border border-transparent text-white/72 hover:bg-white/8 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4 w-4 shrink-0 ${isActive ? 'text-emerald-border' : 'text-white/60'}`}
                  />
                  <span className="truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3.5">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl border border-transparent px-3.5 py-2.5 text-sm font-medium text-white/72 transition-colors hover:bg-white/8 hover:text-white cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0 text-white/60" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-ink lg:flex">
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-64 lg:shrink-0">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="absolute inset-0 bg-forest-950/55 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative h-full w-72 max-w-[82vw] shadow-2xl">{sidebarContent}</aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top navigation bar */}
        <header className="sticky top-0 z-30 border-b border-border-subtle bg-surface/95 backdrop-blur-md">
          <div className="flex h-[68px] items-center justify-between gap-3 px-4 sm:px-7">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface text-forest-900 hover:bg-surface-muted lg:hidden cursor-pointer"
              >
                <Menu className="h-4.5 w-4.5" />
              </button>

              <p className="hidden truncate text-sm font-medium text-ink-secondary xl:block">
                Hello, <span className="font-semibold text-forest-900">{firstName}</span>
              </p>

              {/* Project search bar */}
              <form onSubmit={handleSearchSubmit} className="relative w-full max-w-xs sm:w-64 md:w-72">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={localSearch}
                  onChange={handleSearchInput}
                  placeholder="Search projects..."
                  aria-label="Search projects"
                  className="w-full rounded-xl border border-border-subtle bg-canvas py-2 pr-3 pl-9 text-sm text-ink placeholder:text-ink-muted transition-colors focus:border-emerald-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-emerald-brand/20"
                />
              </form>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              {/* Notifications popover */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((prev) => !prev);
                    setAvatarOpen(false);
                  }}
                  aria-label="Notifications"
                  aria-expanded={notifOpen}
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-surface text-ink-secondary transition-colors hover:bg-surface-muted hover:text-forest-900 cursor-pointer"
                >
                  <Bell className="h-4 w-4" />
                  {profileIncomplete && (
                    <span
                      className="absolute top-2 right-2 h-2 w-2 rounded-full bg-emerald-brand ring-2 ring-surface"
                      aria-hidden="true"
                    />
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-border-subtle bg-surface p-3 shadow-lg">
                    <p className="px-2 pb-2 text-xs font-semibold text-forest-900">Notifications</p>
                    <div className="border-t border-border-subtle pt-2">
                      {profileIncomplete ? (
                        <Link
                          to="/profile-setup"
                          onClick={() => setNotifOpen(false)}
                          className="block rounded-xl bg-emerald-tint p-3 text-xs transition-colors hover:bg-emerald-soft"
                        >
                          <p className="font-semibold text-forest-900">Complete your profile</p>
                          <p className="mt-0.5 text-ink-secondary">
                            Add your skills and experience to improve future skill-to-scope matching.
                          </p>
                        </Link>
                      ) : (
                        <p className="px-2 py-3 text-xs text-ink-muted">
                          You&rsquo;re all caught up. No new notifications.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User avatar dropdown */}
              <div className="relative" ref={avatarRef}>
                <button
                  type="button"
                  onClick={() => {
                    setAvatarOpen((prev) => !prev);
                    setNotifOpen(false);
                  }}
                  aria-expanded={avatarOpen}
                  aria-label="User menu"
                  className="flex items-center gap-2 rounded-xl border border-border-subtle bg-surface p-1 pr-2.5 transition-colors hover:bg-surface-muted cursor-pointer"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-forest-900 font-display text-xs font-bold text-emerald-border">
                    {initials}
                  </span>
                  <span className="hidden max-w-[120px] truncate text-xs font-semibold text-forest-900 sm:inline">
                    {user?.name || 'Account'}
                  </span>
                  {user?.isDemo && (
                    <span className="hidden rounded border border-emerald-border bg-emerald-soft px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-emerald-hover uppercase sm:inline">
                      Demo
                    </span>
                  )}
                  <ChevronDown className="h-3.5 w-3.5 text-ink-muted" />
                </button>

                {avatarOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-border-subtle bg-surface p-2 shadow-lg">
                    <div className="border-b border-border-subtle px-3 py-2.5">
                      <p className="truncate text-sm font-semibold text-forest-900">
                        {user?.name || 'Account'}
                      </p>
                      <p className="truncate text-xs text-ink-muted">{user?.email}</p>
                    </div>
                    <div className="py-1.5">
                      <Link
                        to="/profile-setup"
                        onClick={() => setAvatarOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-surface-muted hover:text-forest-900"
                      >
                        <UserCog className="h-3.5 w-3.5" />
                        Profile Settings
                      </Link>
                      <Link
                        to="/help"
                        onClick={() => setAvatarOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-surface-muted hover:text-forest-900"
                      >
                        <HelpCircle className="h-3.5 w-3.5" />
                        Help and Support
                      </Link>
                    </div>
                    <div className="border-t border-border-subtle pt-1.5">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-status-red-text hover:bg-status-red-bg cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Log Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Unmistakable Demo Mode Indicator Banner */}
        {user?.isDemo && (
          <div
            role="status"
            className="border-b border-emerald-border bg-emerald-soft px-4 py-2.5 sm:px-7"
          >
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-forest-900">
                <span className="inline-flex items-center rounded-md bg-forest-900 px-2 py-0.5 text-[10px] font-bold tracking-wider text-emerald-border uppercase">
                  Demo Mode
                </span>
                <span className="text-ink-secondary">
                  Exploring with isolated sample project data. Changes will not affect real accounts.
                </span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    navigate('/signup', { replace: true });
                  }}
                  className="font-semibold text-emerald-hover hover:text-forest-900 hover:underline cursor-pointer"
                >
                  Create Real Account
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="font-medium text-ink-secondary hover:text-forest-900 hover:underline cursor-pointer"
                >
                  Exit Demo
                </button>
              </div>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-7 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
