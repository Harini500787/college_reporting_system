
import '../App.css';

function Home() {
  return (
    <div className="home">
      <nav className="navbar">
        <div className="logo">OneSpace</div>

        <div className="nav-links">
          <a href="/">Home</a>
          <a href="/login">Login</a>
          <a href="/register" className="register-btn">Register</a>
        </div>
      </nav>

      <section className="hero">
        <h1>Your Campus, One Space</h1>
        <p>
          A smarter way to report college issues, track complaints,
          manage events, book halls and stay updated with campus activities.
        </p>
        <a href="/register" className="primary-btn">Get Started</a>
      </section>

      <section className="features">
        <h2>What You Can Do</h2>

        <div className="feature-container">
          <div className="feature-card">
            <h3>Issue Reporting</h3>
            <p>Submit college complaints and track their progress easily.</p>
          </div>

          <div className="feature-card">
            <h3>Complaint Tracking</h3>
            <p>Stay updated on the status of your reported issues.</p>
          </div>

          <div className="feature-card">
            <h3>Hall Booking</h3>
            <p>Check availability and request halls for college events.</p>
          </div>

          <div className="feature-card">
            <h3>Timetable Updates</h3>
            <p>View schedules and receive classroom change updates.</p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
