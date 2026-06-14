import { useState } from 'react'
import { Link } from 'react-router-dom'
import { authAPI } from '../utils/api'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async e => {
    e.preventDefault()
    setLoading(true)
    try {
      await authAPI.forgotPassword({ email })
      setMessage('If the email exists, a reset link has been sent.')
    } catch {
      setMessage('If the email exists, a reset link has been sent.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f1f5f9', padding: '2rem' }}>
      <div className="card p-4" style={{ width: '100%', maxWidth: 440, borderRadius: 16 }}>
        <div className="text-center mb-4">
          <i className="bi bi-heart-fill text-primary" style={{ fontSize: '2.5rem' }}></i>
          <h2 className="fw-bold">NayePankh</h2>
          <p className="text-muted">Forgot Password</p>
        </div>
        {message && <div className="alert alert-success py-2">{message}</div>}
        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label">Email Address</label>
            <input type="email" className="form-control" value={email} onChange={e => setEmail(e.target.value)} required placeholder="Enter your registered email" />
          </div>
          <button type="submit" className="btn btn-primary w-100 btn-lg" disabled={loading}>
            {loading ? 'Sending...' : <><i className="bi bi-send"></i> Send Reset Link</>}
          </button>
        </form>
        <p className="text-center mt-3"><Link to="/login"><i className="bi bi-arrow-left"></i> Back to Login</Link></p>
      </div>
    </div>
  )
}
