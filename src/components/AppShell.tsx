import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAlertQueue } from '../hooks/useAlertQueue';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../hooks/useSocket';
import type { Site } from '../types/api';

export interface AppShellProps {
  sites: Site[];
  selectedSite: Site | null;
  onSelectSite: (site: Site) => void;
  children: ReactNode;
}

export function AppShell({
  sites,
  selectedSite,
  onSelectSite,
  children,
}: AppShellProps): JSX.Element {
  const { logout } = useAuth();
  const { isConnected, isReconnecting } = useSocket();
  const { feedItems, clearFeed } = useAlertQueue();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [siteDropdownOpen, setSiteDropdownOpen] = useState<boolean>(false);
  const [feedOpen, setFeedOpen] = useState<boolean>(false);

  const handleLogout = (): void => {
    logout();
    navigate('/login', { replace: true });
  };

  const navItems = [
    {
      label: 'Overview',
      to: '/dashboard',
      icon: (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1v-9.5Z" strokeLinejoin="round" />
        </svg>
      ),
    },
    {
      label: 'Crowd Entries',
      to: '/entries',
      icon: (
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M8 9h8M8 13h5M8 17h3" strokeLinecap="round" />
        </svg>
      ),
    },
  ];

  const sidebarContent = (
    <div className="relative flex h-full w-[200px] flex-col justify-between overflow-hidden bg-gradient-to-b from-[#0b3d38] via-[#0d4a44] to-[#082d29] text-white">
      <svg
        aria-hidden="true"
        viewBox="0 0 200 400"
        className="pointer-events-none absolute bottom-0 left-0 h-80 w-full opacity-20"
        fill="none"
      >
        <path
          d="M-10 350 L55 295 L130 330 L205 265 M15 215 L95 250 L170 190 M55 295 L95 250 M130 330 L170 190 M0 120 L70 165 L140 105"
          stroke="#5eead4"
          strokeWidth="1"
        />
        <circle cx="55" cy="295" r="2.5" fill="#5eead4" />
        <circle cx="130" cy="330" r="2.5" fill="#5eead4" />
        <circle cx="95" cy="250" r="2.5" fill="#5eead4" />
        <circle cx="170" cy="190" r="2.5" fill="#5eead4" />
      </svg>

      <div className="relative z-10">
        <div className="flex h-[64px] items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <svg viewBox="0 0 32 32" className="h-6 w-6 shrink-0" fill="none" aria-hidden="true">
              <path
                d="M16 3C10.477 3 6 7.477 6 13c0 6.75 8.5 14.5 9.4 15.3a.9.9 0 0 0 1.2 0C17.5 27.5 26 19.75 26 13c0-5.523-4.477-10-10-10Z"
                fill="currentColor"
              />
              <circle cx="16" cy="13" r="2.2" fill="#0d4a44" />
              <path
                d="M12.2 10.6a4.8 4.8 0 0 1 7.6 0M10.4 8.5a7.2 7.2 0 0 1 11.2 0"
                stroke="#0d4a44"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            <span className="text-[17px] font-semibold tracking-tight">kloudspot</span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Toggle navigation"
            className="rounded p-1 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <nav className="mt-2 space-y-1 px-2" aria-label="Primary">
          {navItems.map((item) => {
            const isActive = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-l-[3px] border-white bg-white/20 text-white'
                    : 'border-l-[3px] border-transparent text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="relative z-10 p-3">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M12 3v8M6.3 6.3a8 8 0 1 0 11.4 0" strokeLinecap="round" />
          </svg>
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-[#f5f6f8] text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-slate-900 focus:shadow-lg"
      >
        Skip to main content
      </a>
      <aside className="hidden shrink-0 md:block">{sidebarContent}</aside>

      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div className="relative z-50">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/40"
          />
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[64px] shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 md:hidden"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            </button>

            <span className="text-sm font-medium text-slate-800">Crowd Solutions</span>
            <span className="h-5 w-px bg-slate-200" aria-hidden="true" />

            <div className="relative">
              <button
                type="button"
                onClick={() => setSiteDropdownOpen((prev) => !prev)}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:text-sm"
              >
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-slate-600" fill="currentColor" aria-hidden="true">
                  <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z" />
                </svg>
                <span>{selectedSite?.name ?? 'Loading site...'}</span>
                <svg viewBox="0 0 20 20" className="h-4 w-4 text-slate-500" fill="currentColor" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.168l3.71-3.938a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>

              {siteDropdownOpen ? (
                <div className="absolute left-0 z-30 mt-1.5 w-52 rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                  {sites.map((site) => (
                    <button
                      key={site.id}
                      type="button"
                      onClick={() => {
                        onSelectSite(site);
                        setSiteDropdownOpen(false);
                      }}
                      className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs sm:text-sm ${
                        site.id === selectedSite?.id
                          ? 'bg-teal-50 font-medium text-[#009688]'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span>{site.name}</span>
                      <span className="text-[11px] text-slate-400">{site.timezone}</span>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <span
              role="status"
              className="hidden items-center gap-1.5 text-xs text-slate-500 sm:flex"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isConnected
                    ? 'bg-emerald-500'
                    : isReconnecting
                      ? 'animate-pulse bg-amber-500'
                      : 'bg-slate-300'
                }`}
              />
              <span>{isConnected ? 'Connected' : isReconnecting ? 'Reconnecting' : 'Offline'}</span>
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="hidden items-center gap-1 rounded-full border border-slate-200 bg-slate-50 p-0.5 sm:flex">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2a9d8f] text-[11px] font-semibold text-white">
                En
              </span>
              <span className="px-1.5 text-xs text-slate-500">ع</span>
            </div>

            <button
              type="button"
              aria-label="Search"
              className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" strokeLinecap="round" />
              </svg>
            </button>

            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                aria-expanded={feedOpen}
                onClick={() => setFeedOpen((prev) => !prev)}
                className="relative rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9Z" strokeLinejoin="round" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" strokeLinecap="round" />
                </svg>
                {feedItems.length > 0 ? (
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-red-500" />
                ) : null}
              </button>

              {feedOpen ? (
                <div className="absolute right-0 z-40 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                  <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
                    <span className="text-xs font-semibold text-slate-800">
                      Alert Feed ({feedItems.length})
                    </span>
                    {feedItems.length > 0 ? (
                      <button
                        type="button"
                        onClick={clearFeed}
                        className="text-[11px] font-medium text-[#009688] hover:underline"
                      >
                        Clear
                      </button>
                    ) : null}
                  </div>
                  <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                    {feedItems.length === 0 ? (
                      <p className="px-4 py-6 text-center text-xs text-slate-500">
                        No alerts for this site yet.
                      </p>
                    ) : (
                      feedItems.map((item) => (
                        <div key={item.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                          <div className="min-w-0 pr-2">
                            <p className="font-medium text-slate-800">
                              {item.actionLabel} · <span className="truncate">{item.zoneLabel}</span>
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {new Date(item.timestamp).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                                second: '2-digit',
                              })}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              item.severity.toLowerCase() === 'high'
                                ? 'bg-red-100 text-red-700'
                                : item.severity.toLowerCase() === 'medium'
                                  ? 'bg-amber-100 text-amber-700'
                                  : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {item.severity}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            <div
              className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700"
              aria-label="User avatar"
            >
              CS
            </div>
          </div>
        </header>

        <main id="main-content" className="min-w-0 flex-1 overflow-x-hidden p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
