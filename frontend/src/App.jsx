import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Navigate,
} from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { getHealth } from "./services/api";
import Dashboard from "./pages/Dashboard";
import Challenges from "./pages/Challenges";
import ChallengeDetail from "./pages/ChallengeDetail";
import HEIs from "./pages/HEIs";
import HEIDetail from "./pages/HEIDetail";
import Industry from "./pages/Industry";
import Faculty from "./pages/Faculty";
import FacultyWorkspace from "./pages/FacultyWorkspace";
import Students from "./pages/Students";
import Analytics from "./pages/Analytics";
import SubmitChallenge from "./pages/SubmitChallenge";
import Matching from "./pages/Matching";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Validation from "./pages/Validation";
import Blueprint from "./pages/Blueprint";
import Projects from "./pages/Projects";
import ProjectDetail from "./pages/ProjectDetail";
import Impact from "./pages/Impact";
import "./index.css";

const API = "http://localhost:8000";

// Role badge colors
const ROLE_COLORS = {
  Admin: "#ef4444",
  Government: "#8b5cf6",
  HEI: "#3b82f6",
  Faculty: "#06b6d4",
  Student: "#10b981",
  Industry: "#f59e0b",
  Citizen: "#6b7280",
};

const NOTIF_TYPE_COLORS = {
  info: "#38bdf8",
  success: "#34d399",
  warning: "#fbbf24",
  alert: "#f87171",
};

function NotificationPanel({ onClose }) {
  const [notifs, setNotifs] = useState([]);
  const [unread, setUnread] = useState(0);

  const load = () => {
    axios
      .get(`${API}/api/notifications/`)
      .then((res) => {
        setNotifs(res.data.notifications);
        setUnread(res.data.unread);
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id) => {
    await axios.patch(`${API}/api/notifications/${id}/read`);
    load();
  };

  const markAll = async () => {
    await axios.patch(`${API}/api/notifications/mark-all-read`);
    load();
  };

  return (
    <div
      style={{
        position: "absolute",
        right: 0,
        top: "110%",
        width: 340,
        maxHeight: 480,
        background: "var(--bg-card)",
        border: "1px solid var(--border)",
        borderRadius: 12,
        boxShadow: "0 20px 60px rgba(0,0,0,0.4)",
        zIndex: 1000,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          padding: "12px 16px",
          borderBottom: "1px solid var(--border)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span style={{ fontWeight: 700, color: "var(--text-primary)" }}>
          🔔 Notifications
        </span>
        <div style={{ display: "flex", gap: 8 }}>
          {unread > 0 && (
            <button
              className="btn btn-ghost"
              style={{ fontSize: 11, padding: "3px 8px" }}
              onClick={markAll}
            >
              Mark all read
            </button>
          )}
          <button
            className="btn btn-ghost"
            style={{ fontSize: 11, padding: "3px 8px" }}
            onClick={onClose}
          >
            ✕
          </button>
        </div>
      </div>
      <div style={{ overflowY: "auto", maxHeight: 400 }}>
        {notifs.length === 0 ? (
          <div
            style={{
              padding: 24,
              textAlign: "center",
              color: "var(--text-muted)",
              fontSize: 13,
            }}
          >
            No notifications
          </div>
        ) : (
          notifs.map((n) => {
            const color = NOTIF_TYPE_COLORS[n.type] || "#38bdf8";
            return (
              <div
                key={n.id}
                style={{
                  padding: "12px 16px",
                  borderBottom: "1px solid var(--border)",
                  background: n.is_read
                    ? "transparent"
                    : "rgba(255,255,255,0.03)",
                  cursor: "pointer",
                  borderLeft: `3px solid ${n.is_read ? "transparent" : color}`,
                }}
                onClick={() => markRead(n.id)}
              >
                <div
                  style={{
                    fontWeight: n.is_read ? 400 : 600,
                    color: "var(--text-primary)",
                    fontSize: 13,
                  }}
                >
                  {n.title}
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: "var(--text-secondary)",
                    marginTop: 2,
                  }}
                >
                  {n.message}
                </div>
                <div
                  style={{
                    fontSize: 10,
                    color: "var(--text-muted)",
                    marginTop: 4,
                  }}
                >
                  {new Date(n.created_at).toLocaleString()}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function AppShell() {
  const { user, logout, loading } = useAuth();
  const [apiStatus, setApiStatus] = useState("checking");
  const [showNotif, setShowNotif] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const notifRef = useRef(null);

  useEffect(() => {
    getHealth()
      .then(() => setApiStatus("online"))
      .catch(() => setApiStatus("offline"));
  }, []);

  useEffect(() => {
    if (!user) return;
    const poll = () => {
      axios
        .get(`${API}/api/notifications/`)
        .then((res) => setUnreadCount(res.data.unread))
        .catch(() => {});
    };
    poll();
    const iv = setInterval(poll, 30000);
    return () => clearInterval(iv);
  }, [user]);

  // Close notif panel on outside click
  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target))
        setShowNotif(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  if (loading) {
    return (
      <div className="loading" style={{ height: "100vh" }}>
        <div className="spinner" />
        Loading...
      </div>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  const roleColor = ROLE_COLORS[user.role] || "#6b7280";
  const isGovernment = user.role === "Government";
  const isAdmin = user.role === "Admin";
  const isHEI = ["HEI", "Faculty"].includes(user.role);
  const isStudent = user.role === "Student";
  const isIndustry = user.role === "Industry";
  const isCitizen = user.role === "Citizen";

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-icon">🏛️</div>
          <div>
            <h1>SIH Platform</h1>
            <span>Jharkhand Innovation</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {/* Citizen Role Navigation */}
          {isCitizen && (
            <>
              <div className="sidebar-section-title">Citizen Portal</div>
              <NavLink
                to="/challenges"
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                <span className="icon">📊</span> Challenges
              </NavLink>
              <NavLink
                to="/submit"
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                <span className="icon">➕</span> Submit Challenge
              </NavLink>
            </>
          )}

          {/* Industry Role Navigation */}
          {isIndustry && (
            <>
              <div className="sidebar-section-title">Industry Portal</div>
              <NavLink
                to="/industry"
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                <span className="icon">🏭</span> Industry Portal
              </NavLink>
            </>
          )}

          {/* HEI Role Navigation */}
          {user.role === "HEI" && (
            <>
              <div className="sidebar-section-title">HEI Portal</div>
              <NavLink
                to="/heis"
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                <span className="icon">🏛️</span> HEI Portal
              </NavLink>
              <NavLink
                to="/challenges"
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                <span className="icon">🎯</span> Challenges
              </NavLink>
            </>
          )}

          {/* Faculty / Student Role Navigation */}
          {(user.role === "Faculty" || isStudent || isHEI) && (
            <>
              <div className="sidebar-section-title">Academic Portals</div>
              <NavLink
                to="/faculty"
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                <span className="icon">👨‍🏫</span> Faculty Portal
              </NavLink>
              <NavLink
                to="/students"
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                <span className="icon">🎓</span> Student Portal
              </NavLink>
              <NavLink
                to="/challenges"
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                <span className="icon">🎯</span> Challenges
              </NavLink>
            </>
          )}

          {/* Admin / Government Portal Navigation */}
          {(isAdmin || user.role === "Government") && (
            <>
              <div className="sidebar-section-title">Government Overview</div>
              <NavLink
                to="/"
                end
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                <span className="icon">📊</span> Gov Dashboard
              </NavLink>

              <div className="sidebar-section-title">State Management</div>
              <NavLink
                to="/challenges"
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                <span className="icon">🎯</span> Challenges
              </NavLink>
              <NavLink
                to="/match"
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                <span className="icon">🤝</span> AI Matching
              </NavLink>
            </>
          )}
        </nav>

        {/* Sidebar user card */}
        <div className="sidebar-user">
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user.full_name}</div>
            <span
              className="sidebar-user-role"
              style={{
                background: roleColor + "22",
                color: roleColor,
                border: `1px solid ${roleColor}44`,
              }}
            >
              {user.role}
            </span>
          </div>
          <button className="logout-btn" onClick={logout} title="Sign out">
            ⏻
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="main-content">
        <header className="topbar">
          <h2>SIH Jharkhand Innovation Platform</h2>
          <div
            className="topbar-actions"
            style={{ display: "flex", alignItems: "center", gap: 12 }}
          >
            <div
              className={`status-badge ${apiStatus === "online" ? "online" : ""}`}
            >
              <span className="dot" />
              {apiStatus === "online"
                ? "API Connected"
                : apiStatus === "checking"
                  ? "Connecting..."
                  : "API Offline"}
            </div>

            {/* Notification Bell */}
            <div style={{ position: "relative" }} ref={notifRef}>
              <button
                onClick={() => setShowNotif((p) => !p)}
                style={{
                  background: "var(--bg-glass)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  padding: "6px 10px",
                  cursor: "pointer",
                  fontSize: 16,
                  position: "relative",
                  color: "var(--text-primary)",
                }}
              >
                🔔
                {unreadCount > 0 && (
                  <span
                    style={{
                      position: "absolute",
                      top: -4,
                      right: -4,
                      background: "#ef4444",
                      color: "#fff",
                      borderRadius: "50%",
                      width: 16,
                      height: 16,
                      fontSize: 10,
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>
              {showNotif && (
                <NotificationPanel onClose={() => setShowNotif(false)} />
              )}
            </div>
          </div>
        </header>

        <div className="page-content">
          <Routes>
            {isCitizen ? (
              <>
                <Route path="/challenges" element={<Challenges />} />
                <Route path="/challenges/:id" element={<ChallengeDetail />} />
                <Route path="/submit" element={<SubmitChallenge />} />
                <Route path="*" element={<Navigate to="/challenges" replace />} />
              </>
            ) : isIndustry ? (
              <>
                <Route path="/industry" element={<Industry />} />
                <Route path="*" element={<Navigate to="/industry" replace />} />
              </>
            ) : user.role === "HEI" ? (
              <>
                <Route path="/heis" element={<HEIs />} />
                <Route path="/heis/:hei_id" element={<HEIDetail />} />
                <Route path="/challenges" element={<Challenges />} />
                <Route path="/challenges/:id" element={<ChallengeDetail />} />
                <Route path="*" element={<Navigate to="/heis" replace />} />
              </>
            ) : (isStudent || user.role === "Faculty") ? (
              <>
                <Route path="/faculty" element={<Faculty />} />
                <Route path="/faculty/:faculty_id" element={<FacultyWorkspace />} />
                <Route path="/students" element={<Students />} />
                <Route path="/challenges" element={<Challenges />} />
                <Route path="/challenges/:id" element={<ChallengeDetail />} />
                <Route path="*" element={<Navigate to={user.role === "Faculty" ? "/faculty" : "/students"} replace />} />
              </>
            ) : (
              <>
                <Route path="/" element={<Dashboard />} />
                <Route path="/challenges" element={<Challenges />} />
                <Route path="/challenges/:id" element={<ChallengeDetail />} />
                <Route path="/match/:challenge_id" element={<Matching />} />
                <Route path="/match" element={<Challenges />} />
                <Route path="/validation" element={<Validation />} />
                <Route path="/blueprint/:challenge_id" element={<Blueprint />} />
                <Route path="/impact/:project_id" element={<Impact />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </>
            )}
          </Routes>
        </div>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
