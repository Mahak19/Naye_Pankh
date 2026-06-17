import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { volunteerAPI, eventAPI, reportAPI } from '../utils/api'
import { Chart, BarController, BarElement, CategoryScale, LinearScale, DoughnutController, ArcElement, Tooltip, Legend } from 'chart.js'

Chart.register(BarController, BarElement, CategoryScale, LinearScale, DoughnutController, ArcElement, Tooltip, Legend)

function formatDate(d) {
  if (!d) return '-'
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

function Badge({ status }) {
  const map = {
    approved: 'bg-success', pending: 'bg-warning text-dark', rejected: 'bg-danger',
    upcoming: 'bg-primary', completed: 'bg-success', cancelled: 'bg-danger',
    assigned: 'bg-primary', attended: 'bg-success', absent: 'bg-danger',
    pending_completion: 'bg-info text-dark'
  }
  return <span className={`badge ${map[status] || 'bg-secondary'}`}>{status?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || '-'}</span>
}

export default function AdminDashboard() {
  const { user, isLoggedIn, isAdmin, logout } = useAuth()
  const navigate = useNavigate()
  const [activePage, setActivePage] = useState('overview')
  const [stats, setStats] = useState(null)
  const [volunteers, setVolunteers] = useState([])
  const [volPage, setVolPage] = useState(1)
  const [volTotal, setVolTotal] = useState(0)
  const [volPages, setVolPages] = useState(0)
  const [volSearch, setVolSearch] = useState('')
  const [volStatus, setVolStatus] = useState('')
  const [events, setEvents] = useState([])
  const [evPage, setEvPage] = useState(1)
  const [evTotal, setEvTotal] = useState(0)
  const [evPages, setEvPages] = useState(0)
  const [evFilter, setEvFilter] = useState('all')
  const [monthlyData, setMonthlyData] = useState([])
  const [reportData, setReportData] = useState(null)
  const [error, setError] = useState('')

  const monthlyChartRef = useRef(null)
  const interestChartRef = useRef(null)
  const monthlyInstance = useRef(null)
  const interestInstance = useRef(null)

  useEffect(() => {
    if (!isLoggedIn() || !isAdmin()) { navigate('/admin/login'); return }
    loadStats()
  }, [])

  const loadStats = async () => {
    try {
      const s = await volunteerAPI.getStats()
      setStats(s.data)
    } catch (e) { console.error(e) }
  }

  const loadVolunteers = async (page = 1) => {
    setVolPage(page)
    try {
      const params = { page, limit: 15 }
      if (volSearch) params.search = volSearch
      if (volStatus) params.status = volStatus
      const res = await volunteerAPI.getAll(params)
      setVolunteers(res.data.volunteers)
      setVolTotal(res.data.total)
      setVolPages(res.data.pages)
    } catch (e) { console.error(e) }
  }

  const loadEvents = async (page = 1, filter) => {
    setEvPage(page)
    const f = filter || evFilter
    try {
      const params = { page, limit: 15 }
      if (f !== 'all') params.status = f
      const res = await eventAPI.getAll(params)
      setEvents(res.data.events)
      setEvTotal(res.data.total)
      setEvPages(res.data.pages)
    } catch (e) { console.error(e) }
  }

  const loadReports = async () => {
    try {
      const res = await reportAPI.getMonthly()
      setReportData(res.data)
    } catch (e) { console.error(e) }
  }

  useEffect(() => {
    if (activePage === 'volunteers') loadVolunteers()
  }, [activePage, volSearch, volStatus])

  useEffect(() => {
    if (activePage === 'events') loadEvents()
  }, [activePage])

  useEffect(() => {
    if (activePage === 'reports') loadReports()
  }, [activePage])

  useEffect(() => {
    if (activePage === 'overview' && stats) {
      if (monthlyInstance.current) { monthlyInstance.current.destroy(); monthlyInstance.current = null }
      if (interestInstance.current) { interestInstance.current.destroy(); interestInstance.current = null }

      volunteerAPI.getAll({ limit: 100 }).then(res => {
        const vols = res.data.volunteers
        const monthMap = {}
        vols.forEach(v => {
          if (v.registration_date) {
            const m = new Date(v.registration_date).toISOString().slice(0, 7)
            monthMap[m] = (monthMap[m] || 0) + 1
          }
        })
        const months = Object.keys(monthMap).sort().slice(-12)
        const counts = months.map(m => monthMap[m])

        if (monthlyChartRef.current) {
          monthlyInstance.current = new Chart(monthlyChartRef.current, {
            type: 'bar',
            data: { labels: months, datasets: [{ label: 'Registrations', data: counts, backgroundColor: '#2563eb', borderRadius: 6 }] },
            options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
          })
        }

        const intMap = {}
        vols.forEach(v => {
          if (v.interest) {
            v.interest.split(', ').forEach(i => { if (i) intMap[i] = (intMap[i] || 0) + 1 })
          }
        })
        const labels = Object.keys(intMap)
        const data = Object.values(intMap)
        const colors = ['#2563eb', '#16a34a', '#d97706', '#dc2626', '#0891b2', '#7c3aed', '#db2777']

        if (interestChartRef.current) {
          interestInstance.current = new Chart(interestChartRef.current, {
            type: 'doughnut',
            data: { labels, datasets: [{ data, backgroundColor: colors.slice(0, labels.length) }] },
            options: { responsive: true, plugins: { legend: { position: 'bottom', labels: { font: { size: 10 } } } } }
          })
        }
      })
    }
    return () => {
      if (monthlyInstance.current) monthlyInstance.current.destroy()
      if (interestInstance.current) interestInstance.current.destroy()
    }
  }, [activePage, stats])

  const updateStatus = async (id, status) => {
    if (!confirm(`Are you sure you want to ${status} this volunteer?`)) return
    try {
      await volunteerAPI.updateStatus(id, status)
      showAlert(`Volunteer ${status} successfully`)
      loadVolunteers(volPage)
      loadStats()
    } catch (e) { setError(e.response?.data?.error || 'Failed') }
  }

  const deleteVolunteer = async id => {
    if (!confirm('Delete this volunteer permanently?')) return
    try {
      await volunteerAPI.delete(id)
      showAlert('Volunteer deleted')
      loadVolunteers(volPage)
      loadStats()
    } catch (e) { setError(e.response?.data?.error || 'Failed') }
  }

  const [showEventModal, setShowEventModal] = useState(false)
  const [editingEvent, setEditingEvent] = useState(null)
  const [eventForm, setEventForm] = useState({ event_name: '', event_date: '', location: '', description: '', status: 'upcoming' })

  const openEventModal = (ev = null) => {
    if (ev) {
      setEditingEvent(ev)
      setEventForm({ event_name: ev.event_name, event_date: ev.event_date?.split('T')[0] || '', location: ev.location || '', description: ev.description || '', status: ev.status || 'upcoming' })
    } else {
      setEditingEvent(null)
      setEventForm({ event_name: '', event_date: '', location: '', description: '', status: 'upcoming' })
    }
    setShowEventModal(true)
  }

  const saveEvent = async () => {
    try {
      if (editingEvent) {
        await eventAPI.update(editingEvent._id, eventForm)
        showAlert('Event updated')
      } else {
        await eventAPI.create(eventForm)
        showAlert('Event created')
      }
      setShowEventModal(false)
      loadEvents(evPage)
    } catch (e) { setError(e.response?.data?.error || 'Failed') }
  }

  const deleteEvent = async id => {
    if (!confirm('Delete this event?')) return
    try {
      await eventAPI.delete(id)
      showAlert('Event deleted')
      loadEvents(evPage)
    } catch (e) { setError(e.response?.data?.error || 'Failed') }
  }

  const [showAssignModal, setShowAssignModal] = useState(false)
  const [assignEventId, setAssignEventId] = useState(null)
  const [availableVolunteers, setAvailableVolunteers] = useState([])
  const [selectedVolunteers, setSelectedVolunteers] = useState([])

  const openAssign = async eventId => {
    setAssignEventId(eventId)
    setSelectedVolunteers([])
    try {
      const res = await volunteerAPI.getAll({ limit: 200, status: 'approved' })
      setAvailableVolunteers(res.data.volunteers)
      setShowAssignModal(true)
    } catch (e) { console.error(e) }
  }

  const toggleVolSelection = id => {
    setSelectedVolunteers(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  const assignVolunteers = async () => {
    if (selectedVolunteers.length === 0) { showAlert('Select at least one volunteer', 'warning'); return }
    try {
      await eventAPI.assign(assignEventId, selectedVolunteers)
      showAlert('Volunteers assigned')
      setShowAssignModal(false)
      loadEvents(evPage)
    } catch (e) { setError(e.response?.data?.error || 'Failed') }
  }

  const [viewingEvent, setViewingEvent] = useState(null)

  const viewParticipants = async eventId => {
    try {
      const res = await eventAPI.getById(eventId)
      setViewingEvent(res.data)
    } catch (e) { console.error(e) }
  }

  const [volunteerDetail, setVolunteerDetail] = useState(null)

  const viewVolunteer = async id => {
    try {
      const res = await volunteerAPI.getById(id)
      setVolunteerDetail(res.data)
    } catch (e) { console.error(e) }
  }

  function showAlert(msg, type = 'success') {
    setError('')
    const div = document.createElement('div')
    div.className = `alert alert-${type} alert-dismissible fade show position-fixed top-0 start-50 translate-middle-x mt-3`
    div.style.zIndex = '9999'
    div.style.maxWidth = '500px'
    div.innerHTML = `${msg}<button type="button" class="btn-close" data-bs-dismiss="alert"></button>`
    document.body.appendChild(div)
    setTimeout(() => div.remove(), 4000)
  }

  const Sidebar = () => (
    <div className="dashboard-sidebar" style={{ background: '#0f172a', color: 'white', minHeight: '100vh', width: 250, position: 'fixed', left: 0, top: 0, zIndex: 1000, paddingTop: '1rem' }}>
      <div className="brand px-3 py-2 fs-5 fw-bold" style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
        <i className="bi bi-shield-lock"></i> Admin Panel
      </div>
      {[
        { key: 'overview', icon: 'bi-house', label: 'Dashboard' },
        { key: 'volunteers', icon: 'bi-people', label: 'Volunteers' },
        { key: 'events', icon: 'bi-calendar', label: 'Events' },
        { key: 'reports', icon: 'bi-file-text', label: 'Reports' }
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
          <h2 className="fw-bold">Admin Dashboard</h2>
          <div><span className="text-muted">Welcome, </span><strong>{user?.name || 'Admin'}</strong></div>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        {activePage === 'overview' && (
          <>
            <div className="row g-4 mb-4">
              <div className="col-md-3">
                <div className="stat-card p-3 text-white" style={{ background: 'linear-gradient(135deg, #2563eb, #1d4ed8)', borderRadius: 12 }}>
                  <div className="stat-number fs-2 fw-bold">{stats?.total || '-'}</div>
                  <div className="stat-label">Total Volunteers</div>
                </div>
              </div>
              <div className="col-md-3">
                <div className="stat-card p-3 text-white" style={{ background: 'linear-gradient(135deg, #16a34a, #15803d)', borderRadius: 12 }}>
                  <div className="stat-number fs-2 fw-bold">{stats?.active || '-'}</div>
                  <div className="stat-label">Active Volunteers</div>
                </div>
              </div>
              <div className="col-md-3">
                <div className="stat-card p-3 text-white" style={{ background: 'linear-gradient(135deg, #d97706, #b45309)', borderRadius: 12 }}>
                  <div className="stat-number fs-2 fw-bold">{stats?.pending || '-'}</div>
                  <div className="stat-label">Pending Approval</div>
                </div>
              </div>
              <div className="col-md-3">
                <div className="stat-card p-3 text-white" style={{ background: 'linear-gradient(135deg, #0891b2, #0e7490)', borderRadius: 12 }}>
                  <div className="stat-number fs-2 fw-bold">{stats?.newThisMonth || '-'}</div>
                  <div className="stat-label">New This Month</div>
                </div>
              </div>
            </div>
            <div className="row g-4">
              <div className="col-lg-8">
                <div className="card"><div className="card-header fw-bold"><i className="bi bi-bar-chart"></i> Monthly Registrations</div>
                  <div className="card-body"><canvas ref={monthlyChartRef} height="200"></canvas></div>
                </div>
              </div>
              <div className="col-lg-4">
                <div className="card"><div className="card-header fw-bold"><i className="bi bi-pie-chart"></i> Interest Areas</div>
                  <div className="card-body"><canvas ref={interestChartRef} height="200"></canvas></div>
                </div>
              </div>
            </div>
          </>
        )}

        {activePage === 'volunteers' && (
          <div className="card">
            <div className="card-header d-flex justify-content-between align-items-center flex-wrap gap-2">
              <span className="fw-bold"><i className="bi bi-people"></i> Volunteer Management</span>
              <div>
                <a href={reportAPI.volunteersPDF({ status: volStatus })} className="btn btn-danger btn-sm me-1" target="_blank"><i className="bi bi-file-earmark-pdf"></i> PDF</a>
                <a href={reportAPI.volunteersExcel({ status: volStatus })} className="btn btn-success btn-sm" target="_blank"><i className="bi bi-file-earmark-excel"></i> Excel</a>
              </div>
            </div>
            <div className="card-body">
              <div className="filter-bar d-flex gap-2 flex-wrap mb-3">
                <input type="text" className="form-control" placeholder="Search name, email..." value={volSearch} onChange={e => setVolSearch(e.target.value)} style={{ maxWidth: 200 }} />
                <select className="form-select" value={volStatus} onChange={e => setVolStatus(e.target.value)} style={{ maxWidth: 150 }}>
                  <option value="">All Status</option>
                  <option value="approved">Approved</option>
                  <option value="pending">Pending</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              <div className="table-responsive">
                <table className="table">
                  <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Mobile</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>
                    {volunteers.length === 0 ? <tr><td colSpan="6" className="text-center text-muted py-4">No volunteers found</td></tr> :
                      volunteers.map(v => (
                        <tr key={v._id}>
                          <td><code>{v.volunteerId || `NP${String(v._id).slice(-5)}`}</code></td>
                          <td>{v.full_name}</td>
                          <td>{v.email}</td>
                          <td>{v.mobile}</td>
                          <td><Badge status={v.status} /></td>
                          <td>
                            <button className="btn btn-sm btn-outline-primary me-1" onClick={() => viewVolunteer(v._id)}><i className="bi bi-eye"></i></button>
                            {v.status === 'pending' && (
                              <>
                                <button className="btn btn-sm btn-outline-success me-1" onClick={() => updateStatus(v._id, 'approved')}><i className="bi bi-check-lg"></i></button>
                                <button className="btn btn-sm btn-outline-danger me-1" onClick={() => updateStatus(v._id, 'rejected')}><i className="bi bi-x-lg"></i></button>
                              </>
                            )}
                            <button className="btn btn-sm btn-outline-danger" onClick={() => deleteVolunteer(v._id)}><i className="bi bi-trash"></i></button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
              {volPages > 1 && (
                <nav><ul className="pagination justify-content-center">
                  {Array.from({ length: volPages }, (_, i) => i + 1).map(p => (
                    <li key={p} className={`page-item ${p === volPage ? 'active' : ''}`}>
                      <button className="page-link" onClick={() => loadVolunteers(p)}>{p}</button>
                    </li>
                  ))}
                </ul></nav>
              )}
            </div>
          </div>
        )}

        {activePage === 'events' && (
          <div className="card">
            <div className="card-header d-flex justify-content-between align-items-center">
              <span className="fw-bold"><i className="bi bi-calendar"></i> Event Management</span>
              <button className="btn btn-primary btn-sm" onClick={() => openEventModal()}><i className="bi bi-plus-lg"></i> Create Event</button>
            </div>
            <div className="card-body">
              <ul className="nav nav-tabs mb-3">
                {[
                  { key: 'all', label: 'All' },
                  { key: 'upcoming', label: 'Upcoming' },
                  { key: 'completed', label: 'Completed' },
                  { key: 'cancelled', label: 'Cancelled' }
                ].map(tab => (
                  <li className="nav-item" key={tab.key}>
                    <a className={`nav-link ${evFilter === tab.key ? 'active' : ''}`}
                      style={{ cursor: 'pointer' }}
                      onClick={() => { setEvFilter(tab.key); loadEvents(1, tab.key) }}>
                      {tab.label}
                    </a>
                  </li>
                ))}
              </ul>
              <div className="table-responsive">
                <table className="table">
                  <thead><tr><th>ID</th><th>Event Name</th><th>Date</th><th>Location</th><th>Status</th><th>Participants</th><th>Actions</th></tr></thead>
                  <tbody>
                    {events.length === 0 ? <tr><td colSpan="7" className="text-center text-muted py-4">No events found</td></tr> :
                      events.map(e => (
                        <tr key={e._id}>
                          <td>{String(e._id).slice(-6)}</td>
                          <td><strong>{e.event_name}</strong></td>
                          <td>{formatDate(e.event_date)}</td>
                          <td>{e.location || '-'}</td>
                          <td><Badge status={e.status} /></td>
                          <td>{e.participant_count || 0}</td>
                          <td>
                            <button className="btn btn-sm btn-outline-primary me-1" onClick={() => openEventModal(e)}><i className="bi bi-pencil"></i></button>
                            <button className="btn btn-sm btn-outline-info me-1" onClick={() => viewParticipants(e._id)}><i className="bi bi-people"></i></button>
                            <button className="btn btn-sm btn-outline-success me-1" onClick={() => openAssign(e._id)}><i className="bi bi-person-plus"></i></button>
                            <button className="btn btn-sm btn-outline-danger" onClick={() => deleteEvent(e._id)}><i className="bi bi-trash"></i></button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
              {evPages > 1 && (
                <nav><ul className="pagination justify-content-center">
                  {Array.from({ length: evPages }, (_, i) => i + 1).map(p => (
                    <li key={p} className={`page-item ${p === evPage ? 'active' : ''}`}>
                      <button className="page-link" onClick={() => loadEvents(p)}>{p}</button>
                    </li>
                  ))}
                </ul></nav>
              )}
            </div>
          </div>
        )}

        {activePage === 'reports' && (
          <div className="row g-4">
            <div className="col-md-6">
              <div className="card"><div className="card-header fw-bold"><i className="bi bi-file-earmark-text"></i> Volunteer Reports</div>
                <div className="card-body">
                  <p className="text-muted">Generate comprehensive volunteer reports</p>
                  <div className="d-grid gap-2">
                    <a href={reportAPI.volunteersPDF({})} className="btn btn-outline-primary" target="_blank"><i className="bi bi-file-earmark-pdf"></i> Download PDF Report</a>
                    <a href={reportAPI.volunteersExcel({})} className="btn btn-outline-success" target="_blank"><i className="bi bi-file-earmark-excel"></i> Download Excel Report</a>
                  </div>
                </div>
              </div>
            </div>
            <div className="col-md-6">
              <div className="card"><div className="card-header fw-bold"><i className="bi bi-calendar"></i> Event Reports</div>
                <div className="card-body">
                  <p className="text-muted">Generate event participation reports</p>
                  <div className="d-grid gap-2">
                    <a href={reportAPI.eventsPDF()} className="btn btn-outline-primary" target="_blank"><i className="bi bi-file-earmark-pdf"></i> Download PDF Report</a>
                    <a href={reportAPI.eventsExcel()} className="btn btn-outline-success" target="_blank"><i className="bi bi-file-earmark-excel"></i> Download Excel Report</a>
                  </div>
                </div>
              </div>
            </div>
            <div className="col-12">
              <div className="card"><div className="card-header fw-bold"><i className="bi bi-graph-up"></i> Monthly Registration Summary</div>
                <div className="card-body">
                  <div className="table-responsive">
                    <table className="table">
                      <thead><tr><th>Month</th><th>Registrations</th></tr></thead>
                      <tbody>
                        {reportData ? reportData.monthly.map(m => (
                          <tr key={m.month}><td>{m.month}</td><td>{m.count}</td></tr>
                        )) : <tr><td colSpan="2" className="text-center text-muted">Loading...</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Event Modal */}
      {showEventModal && (
        <div className="modal fade show d-block" tabIndex="-1" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg"><div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">{editingEvent ? 'Edit Event' : 'Create Event'}</h5>
              <button type="button" className="btn-close" onClick={() => setShowEventModal(false)}></button>
            </div>
            <div className="modal-body">
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Event Name <span className="text-danger">*</span></label>
                  <input type="text" className="form-control" value={eventForm.event_name} onChange={e => setEventForm({ ...eventForm, event_name: e.target.value })} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Event Date <span className="text-danger">*</span></label>
                  <input type="date" className="form-control" value={eventForm.event_date} onChange={e => setEventForm({ ...eventForm, event_date: e.target.value })} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Location</label>
                  <input type="text" className="form-control" value={eventForm.location} onChange={e => setEventForm({ ...eventForm, location: e.target.value })} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={eventForm.status} onChange={e => setEventForm({ ...eventForm, status: e.target.value })}>
                    <option value="upcoming">Upcoming</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
                <div className="col-12">
                  <label className="form-label">Description</label>
                  <textarea className="form-control" rows="3" value={eventForm.description} onChange={e => setEventForm({ ...eventForm, description: e.target.value })}></textarea>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEventModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={saveEvent}><i className="bi bi-check-lg"></i> Save Event</button>
            </div>
          </div></div>
        </div>
      )}

      {/* Assign Modal */}
      {showAssignModal && (
        <div className="modal fade show d-block" tabIndex="-1" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg"><div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Assign Volunteers to Event</h5>
              <button type="button" className="btn-close" onClick={() => setShowAssignModal(false)}></button>
            </div>
            <div className="modal-body">
              <div className="row g-2">
                {availableVolunteers.length === 0 ? <p className="text-muted">No approved volunteers available</p> :
                  availableVolunteers.map(v => (
                    <div className="col-md-4" key={v._id}>
                      <div className="form-check">
                        <input className="form-check-input" type="checkbox" checked={selectedVolunteers.includes(v._id)} onChange={() => toggleVolSelection(v._id)} id={`vc-${v._id}`} />
                        <label className="form-check-label" htmlFor={`vc-${v._id}`}>{v.full_name} ({v.city || 'N/A'})</label>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={assignVolunteers}><i className="bi bi-check-lg"></i> Assign Selected</button>
            </div>
          </div></div>
        </div>
      )}

      {/* Participants Modal */}
      {viewingEvent && (
        <div className="modal fade show d-block" tabIndex="-1" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg"><div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Participants - {viewingEvent.event_name}</h5>
              <button type="button" className="btn-close" onClick={() => setViewingEvent(null)}></button>
            </div>
            <div className="modal-body">
              {viewingEvent.participants?.length === 0 ? <p className="text-muted">No participants assigned yet</p> : (
                <table className="table">
                  <thead><tr><th>Name</th><th>Email</th><th>City</th><th>Status</th><th>Evidence</th><th>Action</th></tr></thead>
                  <tbody>
                    {viewingEvent.participants?.map(p => (
                      <tr key={p._id}>
                        <td>{p.full_name}</td>
                        <td>{p.email}</td>
                        <td>{p.city || '-'}</td>
                        <td><Badge status={p.participation_status} /></td>
                        <td>
                          {p.completion_image ? (
                            <a href={p.completion_image} target="_blank" className="btn btn-sm btn-outline-info"><i className="bi bi-image"></i> View</a>
                          ) : '-'}
                          {p.completion_notes && <div className="small text-muted mt-1">{p.completion_notes}</div>}
                        </td>
                        <td>
                          {p.participation_status === 'pending_completion' ? (
                            <div className="d-flex gap-1">
                              <button className="btn btn-sm btn-success" onClick={async () => {
                                try {
                                  await eventAPI.approveCompletion(viewingEvent._id, p._id, 'approve')
                                  showAlert('Completion approved')
                                  viewParticipants(viewingEvent._id)
                                } catch (e) { showAlert(e.response?.data?.error || 'Failed', 'danger') }
                              }}><i className="bi bi-check-lg"></i></button>
                              <button className="btn btn-sm btn-danger" onClick={async () => {
                                try {
                                  await eventAPI.approveCompletion(viewingEvent._id, p._id, 'reject')
                                  showAlert('Completion rejected')
                                  viewParticipants(viewingEvent._id)
                                } catch (e) { showAlert(e.response?.data?.error || 'Failed', 'danger') }
                              }}><i className="bi bi-x-lg"></i></button>
                            </div>
                          ) : p.participation_status === 'completed' ? (
                            <span className="text-success small"><i className="bi bi-check-circle"></i> Approved</span>
                          ) : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setViewingEvent(null)}>Close</button>
            </div>
          </div></div>
        </div>
      )}

      {/* Volunteer Detail Modal */}
      {volunteerDetail && (
        <div className="modal fade show d-block" tabIndex="-1" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg"><div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Volunteer Details</h5>
              <button type="button" className="btn-close" onClick={() => setVolunteerDetail(null)}></button>
            </div>
            <div className="modal-body">
              <div className="row">
                <div className="col-md-6">
                  <strong>ID:</strong> {volunteerDetail.volunteerId || `NP${String(volunteerDetail._id).slice(-5)}`}<br />
                  <strong>Name:</strong> {volunteerDetail.full_name}<br />
                  <strong>Email:</strong> {volunteerDetail.email}<br />
                  <strong>Mobile:</strong> {volunteerDetail.mobile}<br />
                  <strong>Gender:</strong> {volunteerDetail.gender}<br />
                  <strong>DOB:</strong> {formatDate(volunteerDetail.dob)}<br />
                  <strong>Status:</strong> <Badge status={volunteerDetail.status} /><br />
                </div>
                <div className="col-md-6">
                  <strong>City:</strong> {volunteerDetail.city || '-'}<br />
                  <strong>State:</strong> {volunteerDetail.state || '-'}<br />
                  <strong>Qualification:</strong> {volunteerDetail.qualification || '-'}<br />
                  <strong>Occupation:</strong> {volunteerDetail.occupation || '-'}<br />
                  <strong>Interest:</strong> {volunteerDetail.interest || '-'}<br />
                  <strong>Availability:</strong> {volunteerDetail.availability || '-'}<br />
                </div>
              </div>
              <hr />
              <strong>Address:</strong> {volunteerDetail.address || '-'}<br />
              <strong>Experience:</strong> {volunteerDetail.experience || 'None'}<br />
              <strong>Motivation:</strong> {volunteerDetail.motivation || '-'}<br />
              <strong>Emergency:</strong> {volunteerDetail.emergency_name || '-'} ({volunteerDetail.emergency_relationship || '-'}) - {volunteerDetail.emergency_phone || '-'}<br />
              <strong>Registered:</strong> {formatDate(volunteerDetail.registration_date)}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setVolunteerDetail(null)}>Close</button>
            </div>
          </div></div>
        </div>
      )}
    </div>
  )
}
