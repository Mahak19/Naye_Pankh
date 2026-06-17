import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { authAPI, volunteerAPI, eventAPI } from '../utils/api'

function formatDate(d) {
  if (!d) return '-'
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

function Badge({ status }) {
  const map = {
    approved: 'bg-success', pending: 'bg-warning text-dark', rejected: 'bg-danger',
    upcoming: 'bg-primary', completed: 'bg-success', cancelled: 'bg-danger',
    assigned: 'bg-primary', attended: 'bg-success', absent: 'bg-danger',
    pending_completion: 'bg-info text-dark',
    removed: 'bg-secondary', deleted: 'bg-secondary'
  }
  return <span className={`badge ${map[status] || 'bg-secondary'}`}>{status?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || '-'}</span>
}

export default function VolunteerDashboard() {
  const { user, isLoggedIn, logout } = useAuth()
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [events, setEvents] = useState([])
  const [notifications, setNotifications] = useState([])
  const [activePage, setActivePage] = useState('overview')
  const [editing, setEditing] = useState(false)
  const [editForm, setEditForm] = useState({})
  const [error, setError] = useState('')
  const [completionModal, setCompletionModal] = useState(null)
  const [completionImage, setCompletionImage] = useState(null)
  const [completionNotes, setCompletionNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!isLoggedIn() || user?.role !== 'volunteer') {
      navigate('/login')
      return
    }
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [profileRes, eventsRes] = await Promise.all([
        authAPI.getMe(),
        volunteerAPI.getEvents(user.id)
      ])
      setProfile(profileRes.data.user)
      setEvents(eventsRes.data)
      const assigned = eventsRes.data.filter(e => e.participation_status === 'assigned')
      setNotifications(assigned.slice(0, 5))
    } catch (err) {
      console.error(err)
    }
  }

  const handleSubmitCompletion = async e => {
    e.preventDefault()
    if (!completionModal) return
    setSubmitting(true)
    try {
      const formData = new FormData()
      if (completionImage) formData.append('image', completionImage)
      if (completionNotes) formData.append('notes', completionNotes)
      await eventAPI.submitCompletion(completionModal._id, formData)
      setCompletionModal(null)
      setCompletionImage(null)
      setCompletionNotes('')
      loadData()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit completion')
    } finally {
      setSubmitting(false)
    }
  }

  const upcomingEvents = events.filter(e => e.status === 'upcoming' && (e.participation_status === 'assigned' || e.participation_status === 'pending_completion'))
  const historyEvents = events.filter(e => e.status !== 'upcoming')

  const startEdit = () => {
    setEditForm({ ...profile })
    setEditing(true)
  }

  const handleEditChange = e => setEditForm({ ...editForm, [e.target.name]: e.target.value })

  const toggleInterest = val => {
    const current = editForm.interest ? editForm.interest.split(', ') : []
    const updated = current.includes(val) ? current.filter(i => i !== val) : [...current, val]
    setEditForm({ ...editForm, interest: updated.join(', ') })
  }

  const saveProfile = async e => {
    e.preventDefault()
    try {
      await volunteerAPI.update(user.id, editForm)
      setProfile(editForm)
      setEditing(false)
    } catch (err) {
      setError(err.response?.data?.error || 'Update failed')
    }
  }

  const Sidebar = () => (
    <div className="dashboard-sidebar" style={{ background: '#0f172a', color: 'white', minHeight: '100vh', width: 250, position: 'fixed', left: 0, top: 0, zIndex: 1000, paddingTop: '1rem' }}>
      <div className="brand px-3 py-2 fs-5 fw-bold" style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
        <i className="bi bi-heart-fill"></i> NayePankh
      </div>
      {[
        { key: 'overview', icon: 'bi-house', label: 'Overview' },
        { key: 'profile', icon: 'bi-person', label: 'My Profile' },
        { key: 'events', icon: 'bi-calendar', label: 'My Events' }
      ].map(item => (
        <div key={item.key}
          className="nav-item px-3 py-2 d-flex align-items-center gap-2"
          style={{ cursor: 'pointer', color: activePage === item.key ? 'white' : 'rgba(255,255,255,0.7)', background: activePage === item.key ? 'rgba(255,255,255,0.1)' : 'transparent' }}
          onClick={() => setActivePage(item.key)}>
          <i className={`bi ${item.icon}`}></i> {item.label}
        </div>
      ))}
      <hr className="mx-3 text-white-50" />
      <div className="nav-item px-3 py-2 d-flex align-items-center gap-2" style={{ cursor: 'pointer', color: 'rgba(255,255,255,0.7)' }}
        onClick={() => { logout(); navigate('/') }}>
        <i className="bi bi-box-arrow-left"></i> Logout
      </div>
    </div>
  )

  return (
    <div className="d-flex">
      <Sidebar />
      <div className="dashboard-content" style={{ marginLeft: 250, padding: '2rem', width: '100%' }}>
        <div className="dashboard-header d-flex justify-content-between align-items-center mb-4">
          <h2 className="fw-bold">Volunteer Dashboard</h2>
          <div><span className="text-muted">Welcome, </span><strong>{profile?.full_name || 'Volunteer'}</strong></div>
        </div>

        {activePage === 'overview' && (
          <>
            <div className="row g-4 mb-4">
              <div className="col-md-4">
                <div className="stat-card p-3 text-white" style={{ background: 'linear-gradient(135deg, #2563eb, #1d4ed8)', borderRadius: 12 }}>
                  <div className="stat-number fs-2 fw-bold">{profile?.status ? <Badge status={profile.status} /> : '-'}</div>
                  <div className="stat-label">Account Status</div>
                </div>
              </div>
              <div className="col-md-4">
                <div className="stat-card p-3 text-white" style={{ background: 'linear-gradient(135deg, #16a34a, #15803d)', borderRadius: 12 }}>
                  <div className="stat-number fs-2 fw-bold">{upcomingEvents.length}</div>
                  <div className="stat-label">Upcoming Events</div>
                </div>
              </div>
              <div className="col-md-4">
                <div className="stat-card p-3 text-white" style={{ background: 'linear-gradient(135deg, #0891b2, #0e7490)', borderRadius: 12 }}>
                  <div className="stat-number fs-2 fw-bold">{events.length}</div>
                  <div className="stat-label">Total Events</div>
                </div>
              </div>
            </div>

            <div className="row g-4">
              <div className="col-lg-7">
                <div className="card"><div className="card-header fw-bold"><i className="bi bi-calendar-event"></i> Upcoming Events</div>
                  <div className="card-body p-0">
                    {upcomingEvents.length === 0 ? <p className="text-muted text-center py-3">No upcoming events</p> :
                      upcomingEvents.map(e => (
                        <div key={e._id} className="border-bottom p-3 d-flex justify-content-between align-items-center">
                          <div>
                            <strong>{e.event_name}</strong><br />
                            <small className="text-muted">{formatDate(e.event_date)} | {e.location || 'TBD'}</small>
                            {e.completion_image && <div className="mt-1"><a href={e.completion_image} target="_blank" className="small text-primary">View uploaded image</a></div>}
                          </div>
                          <div className="d-flex align-items-center gap-2">
                            <Badge status={e.participation_status} />
                            {e.participation_status === 'assigned' && (
                              <button className="btn btn-sm btn-success" onClick={() => setCompletionModal(e)}>
                                <i className="bi bi-check2-square"></i> Submit
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
              <div className="col-lg-5">
                <div className="card"><div className="card-header fw-bold"><i className="bi bi-bell"></i> Recent Notifications</div>
                  <div className="card-body p-0">
                    {notifications.length === 0 ? <p className="text-muted text-center py-3">No notifications</p> :
                      notifications.map((e, i) => (
                        <div key={i} className="p-3 border-bottom">
                          <div><strong>Event Assigned</strong></div>
                          <div className="small">{e.event_name} on {formatDate(e.event_date)}</div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {activePage === 'profile' && (
          <div className="card">
            <div className="card-header d-flex justify-content-between align-items-center">
              <span className="fw-bold"><i className="bi bi-person"></i> My Profile</span>
              {!editing && <button className="btn btn-primary btn-sm" onClick={startEdit}><i className="bi bi-pencil"></i> Edit</button>}
            </div>
            <div className="card-body">
              {error && <div className="alert alert-danger">{error}</div>}
              {!editing && profile ? (
                <div className="row">
                  <div className="col-md-6">
                    <table className="table table-borderless">
                      <tbody>
                        <tr><th>Name</th><td>{profile.full_name}</td></tr>
                        <tr><th>Email</th><td>{profile.email}</td></tr>
                        <tr><th>Mobile</th><td>{profile.mobile}</td></tr>
                        <tr><th>Gender</th><td>{profile.gender}</td></tr>
                        <tr><th>DOB</th><td>{formatDate(profile.dob)}</td></tr>
                        <tr><th>Status</th><td><Badge status={profile.status} /></td></tr>
                      </tbody>
                    </table>
                  </div>
                  <div className="col-md-6">
                    <table className="table table-borderless">
                      <tbody>
                        <tr><th>City</th><td>{profile.city || '-'}</td></tr>
                        <tr><th>State</th><td>{profile.state || '-'}</td></tr>
                        <tr><th>Qualification</th><td>{profile.qualification || '-'}</td></tr>
                        <tr><th>Occupation</th><td>{profile.occupation || '-'}</td></tr>
                        <tr><th>Availability</th><td>{profile.availability || '-'}</td></tr>
                        <tr><th>Interest</th><td>{profile.interest || '-'}</td></tr>
                      </tbody>
                    </table>
                  </div>
                  {profile.motivation && <div className="mt-3"><strong>Motivation:</strong><p>{profile.motivation}</p></div>}
                </div>
              ) : editing && (
                <form onSubmit={saveProfile}>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">Full Name</label>
                      <input type="text" className="form-control" name="full_name" value={editForm.full_name || ''} onChange={handleEditChange} />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label">Gender</label>
                      <select className="form-select" name="gender" value={editForm.gender || ''} onChange={handleEditChange}>
                        <option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option>
                      </select>
                    </div>
                    <div className="col-md-3">
                      <label className="form-label">DOB</label>
                      <input type="date" className="form-control" name="dob" value={editForm.dob ? editForm.dob.split('T')[0] : ''} onChange={handleEditChange} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Mobile</label>
                      <input type="tel" className="form-control" name="mobile" value={editForm.mobile || ''} onChange={handleEditChange} />
                    </div>
                    <div className="col-12">
                      <label className="form-label">Address</label>
                      <textarea className="form-control" name="address" rows="2" value={editForm.address || ''} onChange={handleEditChange}></textarea>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">City</label>
                      <input type="text" className="form-control" name="city" value={editForm.city || ''} onChange={handleEditChange} />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">State</label>
                      <input type="text" className="form-control" name="state" value={editForm.state || ''} onChange={handleEditChange} />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">PIN Code</label>
                      <input type="text" className="form-control" name="pincode" value={editForm.pincode || ''} onChange={handleEditChange} />
                    </div>
                    <div className="col-12">
                      <label className="form-label">Areas of Interest</label>
                      <div className="row">
                        {['Education', 'Food Distribution', 'Animal Welfare', 'Health Campaigns', 'Fundraising', 'Event Management'].map(opt => {
                          const interests = editForm.interest ? editForm.interest.split(', ') : []
                          return (
                            <div className="col-md-4" key={opt}>
                              <div className="form-check">
                                <input className="form-check-input" type="checkbox" checked={interests.includes(opt)} onChange={() => toggleInterest(opt)} />
                                <label className="form-check-label">{opt}</label>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Availability</label>
                      <select className="form-select" name="availability" value={editForm.availability || ''} onChange={handleEditChange}>
                        <option value="Weekdays">Weekdays</option><option value="Weekends">Weekends</option><option value="Both">Both</option>
                      </select>
                    </div>
                    <div className="col-12">
                      <label className="form-label">Experience</label>
                      <textarea className="form-control" name="experience" rows="2" value={editForm.experience || ''} onChange={handleEditChange}></textarea>
                    </div>
                    <div className="col-12">
                      <label className="form-label">Motivation</label>
                      <textarea className="form-control" name="motivation" rows="2" value={editForm.motivation || ''} onChange={handleEditChange}></textarea>
                    </div>
                  </div>
                  <div className="mt-3">
                    <button type="submit" className="btn btn-primary"><i className="bi bi-check-lg"></i> Save Changes</button>
                    <button type="button" className="btn btn-secondary ms-2" onClick={() => setEditing(false)}>Cancel</button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {activePage === 'events' && (
          <div className="card">
            <div className="card-header fw-bold"><i className="bi bi-calendar"></i> My Events</div>
            <div className="card-body">
              <ul className="nav nav-tabs mb-3">
                <li className="nav-item"><a className={`nav-link ${true}`} data-bs-toggle="tab" href="#upcomingTab" onClick={() => {}}>Upcoming</a></li>
                <li className="nav-item"><a className="nav-link" data-bs-toggle="tab" href="#historyTab">History</a></li>
              </ul>
              <div className="tab-content">
                <div className="tab-pane fade show active" id="upcomingTab">
                  {upcomingEvents.length === 0 ? <p className="text-muted text-center py-3">No upcoming events</p> :
                    <table className="table"><thead><tr><th>Event</th><th>Date</th><th>Location</th><th>Status</th><th>Action</th></tr></thead>
                      <tbody>{upcomingEvents.map(e => (
                        <tr key={e._id}>
                          <td>{e.event_name}</td>
                          <td>{formatDate(e.event_date)}</td>
                          <td>{e.location || '-'}</td>
                          <td><Badge status={e.participation_status} /></td>
                          <td>
                            {e.participation_status === 'assigned' && (
                              <button className="btn btn-sm btn-success" onClick={() => setCompletionModal(e)}>
                                <i className="bi bi-check2-square"></i> Mark Complete
                              </button>
                            )}
                            {e.participation_status === 'pending_completion' && <span className="text-info small">Awaiting approval</span>}
                            {e.completion_image && <a href={e.completion_image} target="_blank" className="ms-1 small">Image</a>}
                          </td>
                        </tr>
                      ))}</tbody></table>}
                </div>
                <div className="tab-pane fade" id="historyTab">
                  {historyEvents.length === 0 ? <p className="text-muted text-center py-3">No event history</p> :
                    <table className="table"><thead><tr><th>Event</th><th>Date</th><th>Location</th><th>Participation</th></tr></thead>
                      <tbody>{historyEvents.map(e => (
                        <tr key={e._id}><td>{e.event_name}</td><td>{formatDate(e.event_date)}</td><td>{e.location || '-'}</td><td><Badge status={e.participation_status} /></td></tr>
                      ))}</tbody></table>}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      {/* Completion Modal */}
      {completionModal && (
        <div className="modal fade show d-block" tabIndex="-1" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog"><div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Submit Completion</h5>
              <button type="button" className="btn-close" onClick={() => { setCompletionModal(null); setCompletionImage(null); setCompletionNotes('') }}></button>
            </div>
            <form onSubmit={handleSubmitCompletion}>
              <div className="modal-body">
                <p><strong>Event:</strong> {completionModal.event_name}</p>
                <p><strong>Date:</strong> {formatDate(completionModal.event_date)}</p>
                <div className="mb-3">
                  <label className="form-label">Upload Image (optional)</label>
                  <input type="file" className="form-control" accept="image/*" onChange={e => setCompletionImage(e.target.files[0])} />
                </div>
                <div className="mb-3">
                  <label className="form-label">Notes (optional)</label>
                  <textarea className="form-control" rows="3" value={completionNotes} onChange={e => setCompletionNotes(e.target.value)} placeholder="Describe what you did..."></textarea>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => { setCompletionModal(null); setCompletionImage(null); setCompletionNotes('') }}>Cancel</button>
                <button type="submit" className="btn btn-success" disabled={submitting}>
                  {submitting ? 'Submitting...' : <><i className="bi bi-check-lg"></i> Submit for Approval</>}
                </button>
              </div>
            </form>
          </div></div>
        </div>
      )}
    </div>
  )
}
