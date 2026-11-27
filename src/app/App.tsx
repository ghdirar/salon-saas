import { Route, Routes } from 'react-router-dom'

import { AuthProvider } from '../features/auth/AuthContext'
import { LoginPage } from '../features/auth/LoginPage'
import { ProtectedRoute } from '../features/auth/ProtectedRoute'
import { BookingManagePage } from '../features/public-booking/BookingManagePage'
import { PublicSalonPage } from '../features/public-booking/PublicSalonPage'
import { SalonDashboardPage } from '../features/salon-dashboard/SalonDashboardPage'
import { SuperAdminPage } from '../features/super-admin/SuperAdminPage'
import { LandingPage } from '../routes/LandingPage'

export function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/s/:slug" element={<PublicSalonPage />} />
        <Route path="/b/:token" element={<BookingManagePage />} />
        <Route
          path="/app/*"
          element={
            <ProtectedRoute requireSalonMember>
              <SalonDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/*"
          element={
            <ProtectedRoute requireSuperAdmin>
              <SuperAdminPage />
            </ProtectedRoute>
          }
        />
      </Routes>
    </AuthProvider>
  )
}
