import { Outlet, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Navbar() {
  const { user, isLoggedIn, isAdmin, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <nav className="navbar navbar-expand-lg navbar-dark" style={{ background: 'linear-gradient(135deg, #0f172a, #1d4ed8)' }}>
      <div className="container">
        <Link className="navbar-brand" to="/"><i className="bi bi-heart-fill"></i> NayePankh</Link>
        <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav">
          <span className="navbar-toggler-icon"></span>
        </button>
        <div className="collapse navbar-collapse" id="navbarNav">
          <ul className="navbar-nav ms-auto">
            <li className="nav-item"><Link className="nav-link" to="/">Home</Link></li>
            {!isLoggedIn() && (
              <>
                <li className="nav-item"><Link className="nav-link" to="/register">Register</Link></li>
                <li className="nav-item"><Link className="nav-link" to="/login">Volunteer Login</Link></li>
                <li className="nav-item"><Link className="nav-link" to="/admin/login">Admin</Link></li>
              </>
            )}
            {isLoggedIn() && isAdmin() && (
              <li className="nav-item"><Link className="nav-link" to="/admin/dashboard">Dashboard</Link></li>
            )}
            {isLoggedIn() && !isAdmin() && (
              <li className="nav-item"><Link className="nav-link" to="/volunteer/dashboard">Dashboard</Link></li>
            )}
            {isLoggedIn() && (
              <li className="nav-item">
                <button className="nav-link btn btn-link text-white" onClick={handleLogout}>
                  <i className="bi bi-box-arrow-right"></i> Logout
                </button>
              </li>
            )}
          </ul>
        </div>
      </div>
    </nav>
  )
}

export default function Layout() {
  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar />
      <main className="flex-grow-1">
        <Outlet />
      </main>
      <footer className="footer" style={{ background: '#0f172a', color: 'rgba(255,255,255,0.7)', padding: '1.5rem 0', textAlign: 'center' }}>
        <div className="container">
          <p className="mb-0">&copy; 2026 NayePankh Foundation. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
