import { Route, Routes } from 'react-router-dom'

import { DashboardLayout } from '../../components/DashboardLayout'
import { NewSalonPage } from './NewSalonPage'
import { SalonsListPage } from './SalonsListPage'

export function SuperAdminPage() {
  return (
    <DashboardLayout>
      <Routes>
        <Route index element={<SalonsListPage />} />
        <Route path="new" element={<NewSalonPage />} />
      </Routes>
    </DashboardLayout>
  )
}
