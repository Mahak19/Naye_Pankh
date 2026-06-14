import { Link } from 'react-router-dom'

export default function Home() {
  return (
    <>
      <section className="hero-section" style={{ background: 'linear-gradient(135deg, #0f172a, #1d4ed8)', color: 'white', padding: '5rem 0', textAlign: 'center' }}>
        <div className="container">
          <h1 style={{ fontSize: '3rem', fontWeight: 800 }}><i className="bi bi-heart-fill"></i> NayePankh Foundation</h1>
          <p style={{ fontSize: '1.2rem', opacity: 0.9, maxWidth: 600, margin: '0 auto 2rem' }}>
            Join us in making a difference. Register as a volunteer and be part of our mission to create positive change in communities.
          </p>
          <Link to="/register" className="btn btn-light btn-lg px-5 me-2">Register Now</Link>
          <Link to="/login" className="btn btn-outline-light btn-lg px-5">Volunteer Login</Link>
        </div>
      </section>

      <section className="py-5">
        <div className="container">
          <div className="text-center mb-5">
            <h2 className="fw-bold">Our Focus Areas</h2>
            <p className="text-muted">Choose how you want to contribute</p>
          </div>
          <div className="row g-4">
            {[
              { icon: 'bi-book', title: 'Education', desc: 'Provide quality education to underprivileged children' },
              { icon: 'bi-basket', title: 'Food Distribution', desc: 'Help distribute meals to those in need' },
              { icon: 'bi-tree', title: 'Animal Welfare', desc: 'Care for and protect animals' },
              { icon: 'bi-heart-pulse', title: 'Health Campaigns', desc: 'Support health and wellness initiatives' },
              { icon: 'bi-cash-coin', title: 'Fundraising', desc: 'Help raise funds for our causes' },
              { icon: 'bi-calendar-event', title: 'Event Management', desc: 'Organize and manage community events' }
            ].map((f, i) => (
              <div className="col-md-4" key={i}>
                <div className="card border text-center p-4 h-100" style={{ borderRadius: 12 }}>
                  <div className="card-body">
                    <i className={`bi ${f.icon} text-primary`} style={{ fontSize: '2.5rem' }}></i>
                    <h5 className="mt-3">{f.title}</h5>
                    <p className="text-muted">{f.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-5 bg-white">
        <div className="container">
          <div className="row align-items-center">
            <div className="col-lg-6 mb-4 mb-lg-0">
              <h2 className="fw-bold mb-3">Why Volunteer With Us?</h2>
              {[
                { title: 'Make a Real Impact', desc: 'Your time and skills can transform lives' },
                { title: 'Flexible Schedule', desc: 'Choose weekdays, weekends, or both' },
                { title: 'Build Skills', desc: 'Gain experience in event management, leadership, and more' },
                { title: 'Community', desc: 'Join a network of passionate change-makers' }
              ].map((item, i) => (
                <div className="d-flex mb-3" key={i}>
                  <div className="me-3 text-primary fs-4"><i className="bi bi-check-circle-fill"></i></div>
                  <div><h6>{item.title}</h6><p className="text-muted">{item.desc}</p></div>
                </div>
              ))}
            </div>
            <div className="col-lg-6 text-center">
              <div className="p-5 bg-light rounded-4">
                <i className="bi bi-people-fill text-primary" style={{ fontSize: '5rem' }}></i>
                <h3 className="fw-bold mt-3">Together We Can</h3>
                <p className="text-muted">Every small act of kindness creates ripples of change</p>
                <Link to="/register" className="btn btn-primary btn-lg px-5">Join Us Today</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-5 text-center">
        <div className="container">
          <h2 className="fw-bold mb-4">Ready to Make a Difference?</h2>
          <p className="text-muted mb-4">Sign up now and start your volunteering journey with NayePankh Foundation.</p>
          <Link to="/register" className="btn btn-primary btn-lg px-5 me-2"><i className="bi bi-person-plus"></i> Register Now</Link>
          <Link to="/login" className="btn btn-outline-primary btn-lg px-5"><i className="bi bi-box-arrow-in-right"></i> Login</Link>
        </div>
      </section>
    </>
  )
}
