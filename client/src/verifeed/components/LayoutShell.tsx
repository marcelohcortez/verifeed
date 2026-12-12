import React, { useEffect, useRef, useState } from 'react';
import {
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  Rss,
  Settings,
  Sun,
  Tags,
  UserCog,
  X,
} from 'lucide-react';
import { RouteKey, ThemeMode } from '../types';
import { BrandLogo, PWAInstallButton } from './ui';

interface NavItem {
  key: RouteKey;
  label: string;
  icon: React.ReactNode;
}

const PRIMARY_NAV: NavItem[] = [
  { key: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4 shrink-0" /> },
  { key: 'topics', label: 'Topics', icon: <Tags className="w-4 h-4 shrink-0" /> },
  { key: 'stories', label: 'Stories', icon: <Newspaper className="w-4 h-4 shrink-0" /> },
  { key: 'sources', label: 'Sources', icon: <Rss className="w-4 h-4 shrink-0" /> },
  { key: 'run-history', label: 'Run history', icon: <History className="w-4 h-4 shrink-0" /> },
  { key: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4 shrink-0" /> },
  { key: 'admin', label: 'Admin', icon: <UserCog className="w-4 h-4 shrink-0" /> },
];

interface LayoutShellProps {
  activeRoute: RouteKey;
  onNavigate: (route: RouteKey) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSignOut: () => void;
  adminUsername: string;
  children: React.ReactNode;
}

export const LayoutShell: React.FC<LayoutShellProps> = ({
  activeRoute,
  onNavigate,
  theme,
  onToggleTheme,
  onSignOut,
  adminUsername,
  children,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(248);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isDragging = useRef(false);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging.current) return;
      const next = Math.min(320, Math.max(216, e.clientX));
      setSidebarWidth(next);
    };
    const onPointerUp = () => {
      if (isDragging.current) {
        isDragging.current = false;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const startResize = (e: React.PointerEvent) => {
    if (collapsed) return;
    e.preventDefault();
    isDragging.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  const isNavActive = (key: RouteKey) => {
    if (key === 'stories' && activeRoute === 'story-detail') return true;
    return activeRoute === key;
  };

  const currentPageLabel =
    activeRoute === 'story-detail'
      ? 'Story'
      : activeRoute === 'not-found'
      ? 'Not found'
      : PRIMARY_NAV.find((n) => n.key === activeRoute)?.label ?? 'VeriFeed';

  const handleMobileNavigate = (route: RouteKey) => {
    onNavigate(route);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#FAF9F6] dark:bg-[#0C0D10] text-[#141413] dark:text-[#F3F4F6]">
      {/* ------------------------------------------------------------------ */}
      {/*                        Desktop Persistent Sidebar                  */}
      {/* ------------------------------------------------------------------ */}
      <aside
        style={{ width: collapsed ? 72 : sidebarWidth }}
        className="hidden md:flex flex-col shrink-0 sticky top-0 h-screen bg-white dark:bg-[#14161B] border-r border-[#E6E4DF] dark:border-[#232730] relative transition-[width] duration-150 ease-out"
        aria-label="Primary navigation"
      >
        {/* Sidebar Header */}
        <div
          className={`flex items-center h-16 px-4 border-b border-[#E6E4DF] dark:border-[#232730] ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <button
            type="button"
            onClick={() => onNavigate('overview')}
            className="flex items-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-md"
            title="VeriFeed Overview"
          >
            <BrandLogo compact={collapsed} />
          </button>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="p-1.5 rounded-md text-[#5E5C56] hover:text-[#141413] hover:bg-[#F2F0EB] dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6] dark:hover:bg-[#1E2128] cursor-pointer"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Expand trigger when collapsed */}
        {collapsed && (
          <div className="flex justify-center pt-3">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="p-2 rounded-md text-[#5E5C56] hover:text-[#141413] hover:bg-[#F2F0EB] dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6] dark:hover:bg-[#1E2128] cursor-pointer"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Six Primary Navigation Items */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {PRIMARY_NAV.map((item) => {
            const active = isNavActive(item.key);
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onNavigate(item.key)}
                title={collapsed ? item.label : undefined}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-3 min-h-[40px] px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                  collapsed ? 'justify-center px-0' : ''
                } ${
                  active
                    ? 'bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#172554]/55 dark:text-[#60A5FA]'
                    : 'text-[#5E5C56] hover:text-[#141413] hover:bg-[#F2F0EB]/70 dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6] dark:hover:bg-[#1E2128]'
                }`}
              >
                {item.icon}
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Bottom User Menu & Theme / Sign Out */}
        <div className="p-3 border-t border-[#E6E4DF] dark:border-[#232730] space-y-2">
          {!collapsed && (
            <div className="px-1">
              <PWAInstallButton />
            </div>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className={`w-full flex items-center gap-3 min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium text-[#5E5C56] hover:text-[#141413] hover:bg-[#F2F0EB]/70 dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6] dark:hover:bg-[#1E2128] cursor-pointer ${
              collapsed ? 'justify-center px-0' : ''
            }`}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 shrink-0" />
            ) : (
              <Moon className="w-4 h-4 shrink-0" />
            )}
            {!collapsed && (
              <span>{theme === 'dark' ? 'Light theme' : 'Dark theme'}</span>
            )}
          </button>

          <div
            className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg bg-[#FAF9F6] dark:bg-[#0F1115] border border-[#E6E4DF] dark:border-[#232730] ${
              collapsed ? 'justify-center px-1' : 'justify-between'
            }`}
          >
            {!collapsed && (
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-md bg-[#141413] dark:bg-[#272B34] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                  {adminUsername.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#141413] dark:text-[#F3F4F6] truncate">
                    {adminUsername}
                  </p>
                  <p className="text-[11px] text-[#5E5C56] dark:text-[#9CA3AF] truncate">
                    Single admin
                  </p>
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Log out"
              title="Log out"
              className="inline-flex items-center gap-1.5 p-1.5 rounded-md text-xs font-medium text-[#5E5C56] hover:text-[#B91C1C] hover:bg-[#FEF2F2] dark:text-[#9CA3AF] dark:hover:text-[#F87171] dark:hover:bg-[#450A0A]/40 cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
              {!collapsed && <span>Log out</span>}
            </button>
          </div>
        </div>

        {/* Resize Handle */}
        {!collapsed && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize sidebar"
            onPointerDown={startResize}
            className="absolute top-0 right-0 w-1.5 h-full cursor-col-resize hover:bg-[#1D4ED8]/30 dark:hover:bg-[#3B82F6]/40 transition-colors"
          />
        )}
      </aside>

      {/* ------------------------------------------------------------------ */}
      {/*                           Mobile Top Bar                           */}
      {/* ------------------------------------------------------------------ */}
      <header className="md:hidden sticky top-0 z-30 h-14 flex items-center justify-between gap-4 px-4 bg-white/95 dark:bg-[#14161B]/95 backdrop-blur-md border-b border-[#E6E4DF] dark:border-[#232730]">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-lg text-[#141413] dark:text-[#F3F4F6] hover:bg-[#F2F0EB] dark:hover:bg-[#1E2128] cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('overview')}
            className="flex items-center gap-2 min-w-0 cursor-pointer"
          >
            <span className="font-serif text-lg font-semibold tracking-tight text-[#141413] dark:text-[#F3F4F6] whitespace-nowrap">
              VeriFeed
            </span>
            <span aria-hidden="true" className="text-[#8C8982] dark:text-[#6B7280] text-sm">
              /
            </span>
            <span className="text-sm font-medium text-[#5E5C56] dark:text-[#9CA3AF] truncate">
              {currentPageLabel}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-lg text-[#5E5C56] dark:text-[#9CA3AF] hover:bg-[#F2F0EB] dark:hover:bg-[#1E2128] cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-[280px] max-w-[85vw] h-full bg-white dark:bg-[#14161B] border-r border-[#E6E4DF] dark:border-[#232730] flex flex-col">
            <div className="h-14 flex items-center justify-between px-4 border-b border-[#E6E4DF] dark:border-[#232730]">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-lg text-[#5E5C56] dark:text-[#9CA3AF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {PRIMARY_NAV.map((item) => {
                const active = isNavActive(item.key);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleMobileNavigate(item.key)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full flex items-center gap-3 min-h-[44px] px-3 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#EFF6FF] text-[#1D4ED8] dark:bg-[#172554]/55 dark:text-[#60A5FA]'
                        : 'text-[#5E5C56] dark:text-[#9CA3AF] hover:bg-[#F2F0EB]/70 dark:hover:bg-[#1E2128]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-4 border-t border-[#E6E4DF] dark:border-[#232730] space-y-3">
              <PWAInstallButton />
              <div className="flex items-center justify-between pt-1">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#141413] dark:text-[#F3F4F6] truncate">
                    {adminUsername}
                  </p>
                  <p className="text-xs text-[#5E5C56] dark:text-[#9CA3AF]">Single admin</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSignOut();
                  }}
                  className="min-h-[44px] px-3 flex items-center gap-2 rounded-lg text-sm font-medium text-[#B91C1C] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#450A0A]/40 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Log out</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/*                           Main Content Area                        */}
      {/* ------------------------------------------------------------------ */}
      <main className="flex-1 min-w-0">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </div>
      </main>
    </div>
  );
};
