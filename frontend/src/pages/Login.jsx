import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ROLES = [
  { value: "Citizen", label: "🧑 Citizen" },
  { value: "HEI", label: "🎓 HEI" },
  { value: "Faculty", label: "👨‍🏫 Faculty" },
  { value: "Student", label: "👨‍🎓 Student" },
  { value: "Industry", label: "🏭 Industry" },
  { value: "Government", label: "🏛️ Government" },
];

function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: "",
    password: "",
    role: "Citizen",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(form.email, form.password, form.role);
      navigate("/");
    } catch (err) {
      setError(
        err.response?.data?.detail || "Login failed. Check your credentials.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-center">
        {/* Site name */}
        <h1 className="auth-site-name">Jharkhand Innovation Platform</h1>

        {/* Form box */}
        <div className="auth-box">
          <h2 className="auth-form-title">Sign In</h2>
          <p className="auth-form-sub">Enter your credentials to continue</p>

          <form onSubmit={handleSubmit} style={{ marginTop: 24 }}>
            {error && (
              <div
                style={{
                  padding: "10px 14px",
                  background: "rgba(244,63,94,0.12)",
                  border: "1px solid rgba(244,63,94,0.25)",
                  borderRadius: 10,
                  color: "#fb7185",
                  fontSize: 13,
                  marginBottom: 18,
                }}
              >
                {error}
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Login as</label>
              <select
                name="role"
                className="form-input"
                value={form.role}
                onChange={handleChange}
              >
                {ROLES.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                name="email"
                className="form-input"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                required
                autoFocus
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                type="password"
                name="password"
                className="form-input"
                placeholder="••••••••"
                value={form.password}
                onChange={handleChange}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{
                width: "100%",
                padding: "12px",
                marginTop: 8,
                fontSize: 14,
              }}
            >
              {loading ? (
                <span
                  className="spinner"
                  style={{ width: 18, height: 18, borderWidth: 2 }}
                />
              ) : (
                "🔐 Sign In"
              )}
            </button>
          </form>

          <p
            style={{
              marginTop: 20,
              textAlign: "center",
              fontSize: 13,
              color: "var(--text-muted)",
            }}
          >
            Don't have an account?{" "}
            <Link
              to="/register"
              style={{
                color: "var(--accent)",
                textDecoration: "none",
                fontWeight: 600,
              }}
            >
              Register here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
