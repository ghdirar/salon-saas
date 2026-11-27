import { Route, Routes } from 'react-router-dom'

import { DashboardLayout } from '../../components/DashboardLayout'
import { AgendaPage } from './AgendaPage'
import { ClientsPage } from './ClientsPage'
import { DashboardNav } from './DashboardNav'
import { SalonProvider } from './SalonContext'
import { ServicesPage } from './ServicesPage'
import { SettingsPage } from './SettingsPage'
import { StatsPage } from './StatsPage'
import { TeamPage } from './TeamPage'

/** Authenticated salon dashboard (owner/staff/reception). */
export function SalonDashboardPage() {
  return (
    <DashboardLayout>
      <SalonProvider>
        <DashboardNav />
        <Routes>
          <Route index element={<AgendaPage />} />
          <Route path="services" element={<ServicesPage />} />
          <Route path="team" element={<TeamPage />} />
          <Route path="clients" element={<ClientsPage />} />
          <Route path="stats" element={<StatsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Routes>
      </SalonProvider>
    </DashboardLayout>
  )
}
