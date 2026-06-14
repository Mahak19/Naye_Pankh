import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import Layout from './components/Layout'
import Home from './pages/Home'
import VolunteerRegister from './pages/VolunteerRegister'
import VolunteerLogin from './pages/VolunteerLogin'
import VolunteerDashboard from './pages/VolunteerDashboard'
import AdminLogin from './pages/AdminLogin'
import AdminDashboard from './pages/AdminDashboard'
import ForgotPassword from './pages/ForgotPassword'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="register" element={<VolunteerRegister />} />
            <Route path="login" element={<VolunteerLogin />} />
            <Route path="forgot-password" element={<ForgotPassword />} />
            <Route path="volunteer/dashboard" element={<VolunteerDashboard />} />
            <Route path="admin/login" element={<AdminLogin />} />
            <Route path="admin/dashboard" element={<AdminDashboard />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
