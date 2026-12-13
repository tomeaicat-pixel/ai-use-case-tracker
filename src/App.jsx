import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import LoadingScreen from './components/LoadingScreen'
import { useAuth } from './context/AuthContext'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import MyUseCasesPage from './pages/MyUseCasesPage'
import UseCaseFormPage from './pages/UseCaseFormPage'
import ReviewPage from './pages/ReviewPage'
import DashboardPage from './pages/DashboardPage'
import NotFoundPage from './pages/NotFoundPage'

// Log-in and sign-up are for logged-out visitors only.
function PublicOnly({ children }) {
  const { session, loading } = useAuth()
  if (loading) return <LoadingScreen />
  if (session) return <Navigate to="/my-use-cases" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<LandingPage />} />
        <Route path="login" element={<PublicOnly><LoginPage /></PublicOnly>} />
        <Route path="signup" element={<PublicOnly><SignupPage /></PublicOnly>} />
        <Route path="my-use-cases" element={<ProtectedRoute><MyUseCasesPage /></ProtectedRoute>} />
        <Route path="my-use-cases/new" element={<ProtectedRoute><UseCaseFormPage /></ProtectedRoute>} />
        <Route path="my-use-cases/:id/edit" element={<ProtectedRoute><UseCaseFormPage /></ProtectedRoute>} />
        <Route path="review" element={<ProtectedRoute requiredRole="manager"><ReviewPage /></ProtectedRoute>} />
        <Route path="dashboard" element={<ProtectedRoute requiredRole="manager"><DashboardPage /></ProtectedRoute>} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
