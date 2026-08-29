import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ROLES = [
    { value: 'Citizen', label: '🧑 Citizen', desc: 'Submit societal challenges' },
    { value: 'HEI', label: '🎓 HEI', desc: 'Higher Education Institution' },
    { value: 'Faculty', label: '👨‍🏫 Faculty', desc: 'Research & mentorship' },
    { value: 'Student', label: '👨‍🎓 Student', desc: 'Join project teams' },
    { value: 'Industry', label: '🏭 Industry', desc: 'Industry & startup partner' },
    { value: 'Government', label: '🏛️ Government', desc: 'Jharkhand government official' },
];

function Register() {
    const { register } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ email: '', full_name: '', password: '', role: 'Citizen' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

    const handleSubmit = async e => {
        e.preventDefault();
        setError('');
        if (form.password.length < 6) { setError('Password must be at least 6 characters'); return; }
        setLoading(true);
        try {
            await register(form.email, form.full_name, form.password, form.role);
            navigate('/');
        } catch (err) {
            setError(err.response?.data?.detail || 'Registration failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-center" style={{ maxWidth: 500 }}>
                {/* Site name */}
                <h1 className="auth-site-name">Jharkhand Innovation Platform</h1>

                {/* Form box */}
                <div className="auth-box">
                    <h2 className="auth-form-title">Create Account</h2>
                    <p className="auth-form-sub">Join the platform to get started</p>

                    <form onSubmit={handleSubmit} style={{ marginTop: 24 }}>
                        {error && (
                            <div style={{
                                padding: '10px 14px',
                                background: 'rgba(244,63,94,0.12)',
                                border: '1px solid rgba(244,63,94,0.25)',
                                borderRadius: 10,
                                color: '#fb7185',
                                fontSize: 13,
                                marginBottom: 18,
                            }}>
                                {error}
                            </div>
                        )}

                        <div className="form-group">
                            <label className="form-label">Full Name</label>
                            <input
                                type="text" name="full_name" className="form-input"
                                placeholder="Your full name" value={form.full_name}
                                onChange={handleChange} required autoFocus
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Email Address</label>
                            <input
                                type="email" name="email" className="form-input"
                                placeholder="you@example.com" value={form.email}
                                onChange={handleChange} required
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Password</label>
                            <input
                                type="password" name="password" className="form-input"
                                placeholder="Min. 6 characters" value={form.password}
                                onChange={handleChange} required
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Your Role</label>
                            <div className="role-grid">
                                {ROLES.map(r => (
                                    <button
                                        key={r.value}
                                        type="button"
                                        className={`role-card ${form.role === r.value ? 'selected' : ''}`}
                                        onClick={() => setForm(f => ({ ...f, role: r.value }))}
                                    >
                                        <div className="role-icon">{r.label.split(' ')[0]}</div>
                                        <div className="role-name">{r.label.split(' ').slice(1).join(' ')}</div>
                                        <div className="role-desc">{r.desc}</div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={loading}
                            style={{ width: '100%', padding: '12px', marginTop: 8, fontSize: 14 }}
                        >
                            {loading
                                ? <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />
                                : '✅ Create Account'}
                        </button>
                    </form>

                    <p style={{ marginTop: 20, textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
                        Already have an account?{' '}
                        <Link to="/login" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>
                            Sign in
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}

export default Register;
