import { Route, Routes } from 'react-router-dom'

import { PublicSalonPage } from '../features/public-booking/PublicSalonPage'
import { SalonDashboardPage } from '../features/salon-dashboard/SalonDashboardPage'
import { SuperAdminPage } from '../features/super-admin/SuperAdminPage'
import { LandingPage } from '../routes/LandingPage'

export function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/s/:slug" element={<PublicSalonPage />} />
      <Route path="/app/*" element={<SalonDashboardPage />} />
      <Route path="/admin/*" element={<SuperAdminPage />} />
    </Routes>
  )
}
