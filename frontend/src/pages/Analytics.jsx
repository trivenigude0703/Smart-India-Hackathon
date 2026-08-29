import { useState, useEffect } from 'react';
import axios from 'axios';

const API = 'http://localhost:8000';

const STATUS_COLORS = {
    Validated: '#34d399',
    Submitted: '#38bdf8',
    Rejected: '#f87171',
    'More Info Needed': '#fbbf24',
    Draft: '#a78bfa',
};

const SEVERITY_COLORS = {
    High: '#f87171',
    Medium: '#fbbf24',
    Low: '#34d399',
};

function BarChart({ data, colorKey = 'domain', label = 'count' }) {
    if (!data.length) return null;
    const max = Math.max(...data.map(d => d[label]));

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {data.map((item, i) => {
                const key = item[colorKey];
                const pct = Math.round((item[label] / max) * 100);
                const colors = ['#38bdf8', '#a78bfa', '#34d399', '#fbbf24', '#f87171', '#fb923c', '#818cf8', '#2dd4bf', '#f472b6', '#60a5fa'];
                const color = colors[i % colors.length];
                return (
                    <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 130, fontSize: 12, color: 'var(--text-secondary)', textAlign: 'right', flexShrink: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {key}
                        </div>
                        <div style={{ flex: 1, background: 'var(--bg-glass)', borderRadius: 6, height: 22, overflow: 'hidden' }}>
                            <div style={{
                                width: `${pct}%`, height: '100%',
                                background: `linear-gradient(90deg, ${color}bb, ${color})`,
                                borderRadius: 6,
                                transition: 'width 0.6s ease',
                                display: 'flex', alignItems: 'center', paddingLeft: 8,
                            }}>
                                <span style={{ fontSize: 11, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap' }}>{item[label]}</span>
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

function StatCard({ icon, label, value, color = 'var(--accent)' }) {
    return (
        <div className="stat-card" style={{ minWidth: 120 }}>
            <div className="stat-icon">{icon}</div>
            <div className="stat-value" style={{ color }}>{value}</div>
            <div className="stat-label">{label}</div>
        </div>
    );
}

function Analytics() {
    const [byDomain, setByDomain] = useState([]);
    const [byDistrict, setByDistrict] = useState([]);
    const [byStatus, setByStatus] = useState([]);
    const [bySeverity, setBySeverity] = useState([]);
    const [overview, setOverview] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([
            axios.get(`${API}/api/stats/overview`),
            axios.get(`${API}/api/stats/by-domain`),
            axios.get(`${API}/api/stats/by-district`),
            axios.get(`${API}/api/stats/by-status`),
            axios.get(`${API}/api/stats/by-severity`),
        ])
            .then(([ov, dom, dist, stat, sev]) => {
                setOverview(ov.data);
                setByDomain(dom.data);
                setByDistrict(dist.data);
                setByStatus(stat.data);
                setBySeverity(sev.data);
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    }, []);

    if (loading) return <div className="loading"><div className="spinner" /> Loading analytics...</div>;

    const totalChallenges = overview?.total_challenges || 0;

    return (
        <>
            <div className="page-header">
                <h1>📈 Analytics & Reports</h1>
                <p>Platform-wide statistics and challenge distribution across Jharkhand</p>
            </div>

            {/* Overview Cards */}
            <div className="stats-grid" style={{ marginBottom: 24 }}>
                <StatCard icon="🎯" label="Challenges" value={totalChallenges} />
                <StatCard icon="🎓" label="HEIs" value={overview?.total_heis} color="#a78bfa" />
                <StatCard icon="👨‍🏫" label="Faculty" value={overview?.total_faculty} color="#34d399" />
                <StatCard icon="👨‍🎓" label="Students" value={overview?.total_students} color="#fbbf24" />
                <StatCard icon="🏭" label="Industries" value={overview?.total_industries} color="#fb923c" />
                <StatCard icon="📍" label="Districts" value={overview?.districts} color="#f87171" />
                <StatCard icon="🔬" label="Domains" value={overview?.domains} color="#818cf8" />
            </div>

            {/* Two-column layout */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>

                {/* Challenges by Status */}
                <div className="card">
                    <h3 style={{ color: 'var(--text-primary)', marginBottom: 16, fontSize: 15 }}>📋 Challenges by Status</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {byStatus.map(item => {
                            const color = STATUS_COLORS[item.status] || '#94a3b8';
                            const pct = Math.round((item.count / totalChallenges) * 100);
                            return (
                                <div key={item.status}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                        <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{item.status}</span>
                                        <span style={{ fontSize: 13, fontWeight: 700, color }}>{item.count} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>({pct}%)</span></span>
                                    </div>
                                    <div style={{ background: 'var(--bg-glass)', borderRadius: 6, height: 8 }}>
                                        <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 6, transition: 'width 0.6s ease' }} />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Severity Distribution */}
                <div className="card">
                    <h3 style={{ color: 'var(--text-primary)', marginBottom: 16, fontSize: 15 }}>⚠️ Severity Distribution</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {bySeverity.map(item => {
                            const color = SEVERITY_COLORS[item.severity] || '#94a3b8';
                            const pct = Math.round((item.count / totalChallenges) * 100);
                            return (
                                <div key={item.severity}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                        <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{item.severity}</span>
                                        <span style={{ fontSize: 13, fontWeight: 700, color }}>{item.count} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>({pct}%)</span></span>
                                    </div>
                                    <div style={{ background: 'var(--bg-glass)', borderRadius: 6, height: 8 }}>
                                        <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 6, transition: 'width 0.6s ease' }} />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    <div style={{ marginTop: 20, display: 'flex', gap: 12, justifyContent: 'center' }}>
                        {bySeverity.map(item => {
                            const color = SEVERITY_COLORS[item.severity] || '#94a3b8';
                            return (
                                <div key={item.severity} style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: 28, fontWeight: 800, color }}>{item.count}</div>
                                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{item.severity}</div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Domain Bar Chart */}
            <div className="card" style={{ marginBottom: 20 }}>
                <h3 style={{ color: 'var(--text-primary)', marginBottom: 20, fontSize: 15 }}>🔬 Challenges by Domain</h3>
                <BarChart data={byDomain} colorKey="domain" label="count" />
            </div>

            {/* District Table */}
            <div className="card">
                <h3 style={{ color: 'var(--text-primary)', marginBottom: 16, fontSize: 15 }}>📍 Top Districts by Challenge Count</h3>
                <div className="table-wrap" style={{ marginTop: 0 }}>
                    <table className="table">
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>District</th>
                                <th>Challenges</th>
                                <th>Share</th>
                            </tr>
                        </thead>
                        <tbody>
                            {byDistrict.map((item, i) => {
                                const pct = Math.round((item.count / totalChallenges) * 100);
                                return (
                                    <tr key={item.district}>
                                        <td style={{ color: 'var(--text-muted)', fontWeight: 700, width: 36 }}>{i + 1}</td>
                                        <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>📍 {item.district}</td>
                                        <td>
                                            <span style={{ fontWeight: 700, color: 'var(--accent)' }}>{item.count}</span>
                                        </td>
                                        <td style={{ minWidth: 140 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                <div style={{ flex: 1, background: 'var(--bg-glass)', borderRadius: 4, height: 6 }}>
                                                    <div style={{ width: `${pct}%`, height: '100%', background: 'var(--accent-gradient)', borderRadius: 4 }} />
                                                </div>
                                                <span style={{ fontSize: 11, color: 'var(--text-muted)', width: 32 }}>{pct}%</span>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
}

export default Analytics;
