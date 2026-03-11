import { useNavigate } from "react-router-dom";

export default function HomePage() {
  const navigate = useNavigate();

  return (
    <div className="page onboarding">
      <div className="onboarding-logo">T</div>
      <h1 className="onboarding-title">Tutor4You</h1>
      <p className="onboarding-subtitle">1-to-1 online tutoring with real-time engagement tracking</p>

      <div className="onboarding-prompt">
        <p>Select your role</p>
      </div>

      <div className="role-cards">
        <button className="role-card" onClick={() => navigate("/tutor")}>
          <div className="role-icon">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
          <span className="role-name">Tutor</span>
          <span className="role-desc">Start a lesson and monitor student engagement</span>
        </button>

        <button className="role-card" onClick={() => navigate("/student")}>
          <div className="role-icon">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
            </svg>
          </div>
          <span className="role-name">Student</span>
          <span className="role-desc">Join a lesson with your tutor</span>
        </button>
      </div>
    </div>
  );
}
