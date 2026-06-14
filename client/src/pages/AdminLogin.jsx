import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { authAPI } from '../utils/api'

export default function AdminLogin() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await authAPI.adminLogin({ username, password })
      login(res.data.token, res.data.user)
      navigate('/admin/dashboard')
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f1f5f9', padding: '2rem' }}>
      <div className="card p-4" style={{ width: '100%', maxWidth: 440, borderRadius: 16 }}>
        <div className="text-center mb-4">
          <i className="bi bi-shield-lock text-primary" style={{ fontSize: '2.5rem' }}></i>
          <h2 className="fw-bold">NayePankh</h2>
          <p className="text-muted">Admin Login</p>
        </div>
        {error && <div className="alert alert-danger py-2">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label">Username / Email</label>
            <input type="text" className="form-control" value={username} onChange={e => setUsername(e.target.value)} required placeholder="Enter admin username" />
          </div>
          <div className="mb-3">
            <label className="form-label">Password</label>
            <input type="password" className="form-control" value={password} onChange={e => setPassword(e.target.value)} required placeholder="Enter password" />
          </div>
          <button type="submit" className="btn btn-primary w-100 btn-lg" disabled={loading}>
            {loading ? 'Logging in...' : <><i className="bi bi-box-arrow-in-right"></i> Login as Admin</>}
          </button>
        </form>
        <p className="text-center mt-3"><Link to="/"><i className="bi bi-arrow-left"></i> Back to Home</Link></p>
      </div>
    </div>
  )
}
