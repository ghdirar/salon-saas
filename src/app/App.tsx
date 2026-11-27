import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'

import { AuthProvider } from '../features/auth/AuthContext'
import { LoginPage } from '../features/auth/LoginPage'
import { ProtectedRoute } from '../features/auth/ProtectedRoute'
import { PublicSalonPage } from '../features/public-booking/PublicSalonPage'
import { LandingPage } from '../routes/LandingPage'

// Authenticated dashboards are code-split: public visitors (the booking
// page, by far the most common entry point) never pay for their JS.
const BookingManagePage = lazy(() =>
  import('../features/public-booking/BookingManagePage').then((m) => ({
    default: m.BookingManagePage,
  })),
)
const SalonDashboardPage = lazy(() =>
  import('../features/salon-dashboard/SalonDashboardPage').then((m) => ({
    default: m.SalonDashboardPage,
  })),
)
const SuperAdminPage = lazy(() =>
  import('../features/super-admin/SuperAdminPage').then((m) => ({ default: m.SuperAdminPage })),
)

function RouteFallback() {
  return <div className="p-8 text-center text-gray-500">Chargement…</div>
}

export function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<RouteFallback />}>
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
      </Suspense>
    </AuthProvider>
  )
}
