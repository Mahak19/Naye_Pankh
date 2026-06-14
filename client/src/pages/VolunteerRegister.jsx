import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { authAPI } from '../utils/api'

export default function VolunteerRegister() {
  const [form, setForm] = useState({
    full_name: '', email: '', mobile: '', gender: '', dob: '',
    address: '', city: '', state: '', pincode: '',
    qualification: '', college: '', occupation: '',
    availability: '', experience: '', motivation: '',
    emergency_name: '', emergency_relationship: '', emergency_phone: '',
    password: '', confirm_password: ''
  })
  const [interests, setInterests] = useState([])
  const [success, setSuccess] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const interestOptions = ['Education', 'Food Distribution', 'Animal Welfare', 'Health Campaigns', 'Fundraising', 'Event Management', 'Social Media']

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value })

  const toggleInterest = val => {
    setInterests(prev => prev.includes(val) ? prev.filter(i => i !== val) : [...prev, val])
  }

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    if (form.password !== form.confirm_password) {
      setError('Passwords do not match')
      return
    }
    setLoading(true)
    try {
      const payload = { ...form, interest: interests.join(', '), dob: form.dob }
      delete payload.confirm_password
      const res = await authAPI.registerVolunteer(payload)
      setSuccess(res.data)
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="container py-5">
        <div className="row justify-content-center">
          <div className="col-lg-6">
            <div className="card p-5 text-center">
              <div style={{ width: 80, height: 80, borderRadius: '50%', background: '#16a34a', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.5rem', margin: '0 auto 1.5rem' }}>
                <i className="bi bi-check-lg"></i>
              </div>
              <h3 className="fw-bold">Registration Successful!</h3>
              <p className="text-muted">Welcome to NayePankh Foundation.</p>
              <p className="mb-3">Your Volunteer ID: <strong className="text-primary fs-5">{success.volunteer_id}</strong></p>
              <p>Your account is pending admin approval.</p>
              <div className="mt-4">
                <Link to="/login" className="btn btn-primary px-4">Login Now</Link>
                <Link to="/" className="btn btn-outline-primary px-4 ms-2">Back to Home</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container py-4">
      <div className="text-center mb-4">
        <h2 className="fw-bold">Volunteer Registration</h2>
        <p className="text-muted">Join NayePankh Foundation and make a difference</p>
      </div>

      <div className="row justify-content-center">
        <div className="col-lg-10">
          {error && <div className="alert alert-danger">{error}</div>}

          <form onSubmit={handleSubmit} className="card p-4" style={{ borderRadius: 12 }}>
            <h3 className="mb-3 pb-2" style={{ borderBottom: '2px solid #dbeafe' }}><i className="bi bi-person-badge"></i> Personal Information</h3>
            <div className="row g-3 mb-4">
              <div className="col-md-6">
                <label className="form-label">Full Name <span className="text-danger">*</span></label>
                <input type="text" className="form-control" name="full_name" required onChange={handleChange} />
              </div>
              <div className="col-md-3">
                <label className="form-label">Date of Birth <span className="text-danger">*</span></label>
                <input type="date" className="form-control" name="dob" required onChange={handleChange} />
              </div>
              <div className="col-md-3">
                <label className="form-label">Gender <span className="text-danger">*</span></label>
                <select className="form-select" name="gender" required onChange={handleChange}>
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label">Email Address <span className="text-danger">*</span></label>
                <input type="email" className="form-control" name="email" required onChange={handleChange} />
              </div>
              <div className="col-md-6">
                <label className="form-label">Mobile Number <span className="text-danger">*</span></label>
                <input type="tel" className="form-control" name="mobile" required onChange={handleChange} />
              </div>
              <div className="col-12">
                <label className="form-label">Address</label>
                <textarea className="form-control" name="address" rows="2" onChange={handleChange}></textarea>
              </div>
              <div className="col-md-4">
                <label className="form-label">City</label>
                <input type="text" className="form-control" name="city" onChange={handleChange} />
              </div>
              <div className="col-md-4">
                <label className="form-label">State</label>
                <input type="text" className="form-control" name="state" onChange={handleChange} />
              </div>
              <div className="col-md-4">
                <label className="form-label">PIN Code</label>
                <input type="text" className="form-control" name="pincode" onChange={handleChange} />
              </div>
            </div>

            <h3 className="mb-3 pb-2" style={{ borderBottom: '2px solid #dbeafe' }}><i className="bi bi-mortarboard"></i> Educational Information</h3>
            <div className="row g-3 mb-4">
              <div className="col-md-6">
                <label className="form-label">Highest Qualification</label>
                <select className="form-select" name="qualification" onChange={handleChange}>
                  <option value="">Select Qualification</option>
                  <option>High School</option><option>Intermediate</option>
                  <option>Bachelor's Degree</option><option>Master's Degree</option>
                  <option>PhD</option><option>Diploma</option><option>Other</option>
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label">Occupation</label>
                <select className="form-select" name="occupation" onChange={handleChange}>
                  <option value="">Select Occupation</option>
                  <option>Student</option><option>Employed</option>
                  <option>Self-Employed</option><option>Homemaker</option>
                  <option>Retired</option><option>Other</option>
                </select>
              </div>
            </div>

            <h3 className="mb-3 pb-2" style={{ borderBottom: '2px solid #dbeafe' }}><i className="bi bi-heart"></i> Volunteering Information</h3>
            <div className="row g-3 mb-4">
              <div className="col-12">
                <label className="form-label">Areas of Interest</label>
                <div className="row">
                  {interestOptions.map(opt => (
                    <div className="col-md-4" key={opt}>
                      <div className="form-check">
                        <input className="form-check-input" type="checkbox" checked={interests.includes(opt)} onChange={() => toggleInterest(opt)} />
                        <label className="form-check-label">{opt}</label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="col-md-6">
                <label className="form-label">Availability <span className="text-danger">*</span></label>
                <select className="form-select" name="availability" required onChange={handleChange}>
                  <option value="">Select Availability</option>
                  <option value="Weekdays">Weekdays</option>
                  <option value="Weekends">Weekends</option>
                  <option value="Both">Both</option>
                </select>
              </div>
              <div className="col-12">
                <label className="form-label">Why do you want to join? <span className="text-danger">*</span></label>
                <textarea className="form-control" name="motivation" rows="3" required onChange={handleChange}></textarea>
              </div>
            </div>

            <h3 className="mb-3 pb-2" style={{ borderBottom: '2px solid #dbeafe' }}><i className="bi bi-lock"></i> Account Security</h3>
            <div className="row g-3 mb-4">
              <div className="col-md-6">
                <label className="form-label">Password <span className="text-danger">*</span></label>
                <input type="password" className="form-control" name="password" required minLength="6" onChange={handleChange} />
              </div>
              <div className="col-md-6">
                <label className="form-label">Confirm Password <span className="text-danger">*</span></label>
                <input type="password" className="form-control" name="confirm_password" required onChange={handleChange} />
              </div>
            </div>

            <div className="text-center mt-4">
              <button type="submit" className="btn btn-primary btn-lg px-5" disabled={loading}>
                {loading ? <><span className="spinner-border spinner-border-sm"></span> Registering...</> : <><i className="bi bi-person-plus"></i> Register as Volunteer</>}
              </button>
            </div>

            <p className="text-center mt-3 mb-0">
              Already registered? <Link to="/login">Login here</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  )
}
