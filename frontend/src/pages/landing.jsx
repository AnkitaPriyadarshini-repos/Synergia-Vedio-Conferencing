import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import VideoCallIcon from '@mui/icons-material/VideoCall';
import LockIcon from '@mui/icons-material/Lock';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import SpeedIcon from '@mui/icons-material/Speed';
import '../styles/landingCustom.css';

export default function LandingPage() {
  const router = useNavigate();

  const handleGuestJoin = () => {
    const randomRoom = 'synergia-' + Math.random().toString(36).substring(2, 9);
    router(`/${randomRoom}`);
  };

  return (
    <div className="synergia-landing-root">
      {/* Navbar */}
      <nav className="landing-navbar">
        <div className="nav-brand">
          <div className="brand-icon">
            <VideoCallIcon fontSize="large" style={{ color: '#6366f1' }} />
          </div>
          <h2>Synergia Video</h2>
        </div>

        <div className="nav-actions">
          <button onClick={handleGuestJoin} className="nav-guest-btn">
            Quick Guest Meeting
          </button>
          <button onClick={() => router('/auth')} className="nav-login-btn">
            Sign In / Register
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="landing-hero-section">
        <div className="hero-content">
          <div className="badge-pill">
            <span className="pill-dot"></span> Next-Gen WebRTC Engine
          </div>
          <h1 className="hero-title">
            Seamless <span className="gradient-text">HD Video Calls</span> & Real-Time Collaboration
          </h1>
          <p className="hero-description">
            Engineered with P2P WebRTC mesh topology, sub-100ms signaling, client-side AI background blur, and end-to-end encryption for Google & Microsoft FAANG-level video meeting performance.
          </p>

          <div className="hero-cta-group">
            <button onClick={handleGuestJoin} className="cta-primary-btn">
              <VideoCallIcon /> Start Instant Meeting
            </button>
            <Link to="/auth" className="cta-secondary-btn">
              Create Account
            </Link>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="features-container">
          <div className="feature-card">
            <div className="feature-icon"><SpeedIcon style={{ color: '#38bdf8' }} /></div>
            <h3>Sub-100ms Latency</h3>
            <p>Direct peer-to-peer WebRTC audio/video mesh for instantaneous real-time response.</p>
          </div>

          <div className="feature-card">
            <div className="feature-icon"><AutoAwesomeIcon style={{ color: '#a855f7' }} /></div>
            <h3>AI Background Blur</h3>
            <p>Smart canvas shader background blurring and virtual background image replacement.</p>
          </div>

          <div className="feature-card">
            <div className="feature-icon"><LockIcon style={{ color: '#10b981' }} /></div>
            <h3>Encrypted Signaling</h3>
            <p>Secure JWT authentication and WebRTC Datachannel encryption out of the box.</p>
          </div>
        </div>
      </main>

      <footer className="landing-footer">
        <p>© 2026 Synergia Video Conferencing System. Handcrafted by Ankita Priyadarshini.</p>
      </footer>
    </div>
  );
}