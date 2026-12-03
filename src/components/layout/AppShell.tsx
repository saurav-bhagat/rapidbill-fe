import { useCompactWorkspace } from '@/lib/useCompactWorkspace'
import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LocalDataUpload } from '@/auth/LocalDataUpload'
import { apiEnabled } from '@/services/http/client'
import { useHotkey } from '@/lib/hotkeys'
import { useUI } from '@/store/ui'
import { LicenseBanner } from '@/license/LicenseBanner'
import { SwitchGuard } from '@/businesses/SwitchGuard'
import { AddBusinessWizard } from '@/businesses/AddBusinessWizard'
import { DeviceWarnings } from './DeviceWarnings'
import { ShortcutsOverlay } from './ShortcutsOverlay'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'

function GlobalHotkeys({ toggleSidebar }: { toggleSidebar: () => void }) {
  const navigate = useNavigate()
  const { setShortcutsOpen } = useUI()
  useHotkey('alt+h', () => navigate('/'))
  useHotkey('alt+k', () => navigate('/issue/new'))
  useHotkey('alt+r', () => navigate('/issues'))
  useHotkey('alt+i', () => navigate('/inventory'))
  useHotkey('alt+p', () => navigate('/parties'))
  useHotkey('alt+e', () => { if (apiEnabled) navigate('/earn') }) // the page sends staff back home
  useHotkey('alt+g', () => { if (apiEnabled) navigate('/reports') })
  useHotkey('alt+l', () => { if (apiEnabled) navigate('/license') })
  useHotkey('alt+s', () => navigate('/settings'))
  useHotkey('alt+shift+b', () => navigate('/businesses'))
  useHotkey('shift+/', () => setShortcutsOpen(true), { allowInInput: false })
  useHotkey('mod+b', () => toggleSidebar())
  return null
}


export function AppShell() {
  const { t } = useTranslation()
  const compact = useCompactWorkspace()
  const { sidebarCollapsed, toggleSidebar } = useUI()
  const [compactExpanded, setCompactExpanded] = useState(false)
  const { key: locationKey } = useLocation()
  // Links outside the main nav (businesses, license, shortcuts and browser Back)
  // must dismiss temporary navigation too, without changing the wide preference.
  useEffect(() => { setCompactExpanded(false) }, [locationKey, compact])
  const collapsed = compact ? !compactExpanded : sidebarCollapsed
  const toggle = () => compact ? setCompactExpanded((v) => !v) : toggleSidebar()
  return (
    <div className="app-shell flex h-full" data-compact={compact}>
      <a href="#main" className="no-print sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-primary focus:px-3 focus:py-2 focus:text-white">{t('layout.skipToContent')}</a>
      <GlobalHotkeys toggleSidebar={toggle} />
      {compact && !collapsed && <button className="sidebar-dimmer" aria-label={t('layout.collapseSidebar')} onClick={() => setCompactExpanded(false)} />}
      <Sidebar collapsed={collapsed} onToggle={toggle} onNavigate={() => { if (compact) setCompactExpanded(false) }} />
      <div className="app-workspace flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main id="main" tabIndex={-1} className="app-canvas flex min-h-0 flex-1 flex-col overflow-auto p-4 outline-none lg:p-6">
          <LicenseBanner />
          <DeviceWarnings />
          {apiEnabled && <LocalDataUpload variant="banner" />}
          <div className="workspace-content min-h-0 min-w-0 flex-1"><Outlet /></div>
        </main>
      </div>
      <ShortcutsOverlay />
      {apiEnabled && <AddBusinessWizard />}
      {apiEnabled && <SwitchGuard />}
    </div>
  )
}
