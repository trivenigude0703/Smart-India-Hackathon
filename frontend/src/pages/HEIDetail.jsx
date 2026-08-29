import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

const API = 'http://localhost:8000';

const splitSemicolon = (str) => str ? str.split(';').map(s => s.trim()).filter(Boolean) : [];

function TagList({ items, color = 'var(--accent)' }) {
    return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {items.map((item, i) => (
                <span key={i} style={{
                    background: color + '18', color,
                    border: `1px solid ${color}33`,
                    borderRadius: '6px', padding: '3px 10px', fontSize: '12px', fontWeight: 500,
                }}>
                    {item}
                </span>
            ))}
        </div>
    );
}

function Section({ icon, title, children }) {
    return (
        <div style={{
            background: 'var(--bg-secondary)', border: '1px solid var(--border)',
            borderRadius: '14px', padding: '20px', marginBottom: '16px',
        }}>
            <h3 style={{ fontSize: '14px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '14px' }}>
                {icon} {title}
            </h3>
            {children}
        </div>
    );
}

function HEIDetail() {
    const { hei_id } = useParams();
    const navigate = useNavigate();
    const [hei, setHei] = useState(null);
    const [faculty, setFaculty] = useState([]);
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [projects, setProjects] = useState([]);

    useEffect(() => {
        Promise.all([
            axios.get(`${API}/api/heis/${hei_id}`),
            axios.get(`${API}/api/faculty/?hei_id=${hei_id}`).catch(() => ({ data: [] })),
            axios.get(`${API}/api/students/?hei_id=${hei_id}`).catch(() => ({ data: [] })),
            axios.get(`${API}/api/projects/`).catch(() => ({ data: { projects: [] } })),
        ])
            .then(([heiRes, facRes, stuRes, projRes]) => {
                setHei(heiRes.data);
                setFaculty(facRes.data);
                setStudents(stuRes.data);
                const allProj = projRes.data.projects || [];
                setProjects(allProj.filter(p => p.assigned_hei_id === hei_id || p.assigned_hei_id === heiRes.data?.name));
            })
            .catch(() => setError('Could not load HEI profile.'))
            .finally(() => setLoading(false));
    }, [hei_id]);

    if (loading) return <div className="loading"><div className="spinner"></div> Loading institution profile...</div>;

    if (error || !hei) {
        return (
            <div style={{ textAlign: 'center', padding: '60px 20px' }}>
                <div style={{ fontSize: '48px', marginBottom: '12px' }}>❌</div>
                <h2 style={{ color: 'var(--text-primary)' }}>{error || 'Institution not found'}</h2>
                <button className="btn btn-secondary" onClick={() => navigate('/heis')} style={{ marginTop: '16px' }}>
                    ← Back to HEIs
                </button>
            </div>
        );
    }

    const domains = splitSemicolon(hei.research_domains);
    const techs = splitSemicolon(hei.technologies);
    const depts = splitSemicolon(hei.departments);

    return (
        <>
            <div className="page-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '4px' }}>
                    <button className="btn btn-secondary" onClick={() => navigate('/heis')} style={{ padding: '4px 12px', fontSize: '12px' }}>
                        ← Back
                    </button>
                    <span className="badge badge-status">{hei.hei_id}</span>
                </div>
                <h1>{hei.name}</h1>
                <p>
                    <span className="badge badge-district">📍 {hei.district}</span>
                    <span style={{ marginLeft: '8px', fontSize: '13px', color: 'var(--text-muted)' }}>
                        {depts.length} Departments · {faculty.length} Faculty · {students.length} Students
                    </span>
                </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                {/* Left column */}
                <div>
                    <Section icon="🔬" title="Research Domains">
                        <TagList items={domains} color="#6366f1" />
                    </Section>

                    <Section icon="⚙️" title="Technologies">
                        <TagList items={techs} color="#06b6d4" />
                    </Section>

                    <Section icon="🏢" title="Departments">
                        <TagList items={depts} color="#8b5cf6" />
                    </Section>
                </div>

                {/* Right column */}
                <div>
                    {faculty.length > 0 && (
                        <Section icon="👨‍🏫" title={`Faculty (${faculty.length})`}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '280px', overflowY: 'auto' }}>
                                {faculty.slice(0, 15).map(f => (
                                    <div key={f.faculty_id} style={{ background: 'rgba(255,255,255,0.04)', borderRadius: '8px', padding: '10px 12px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                            <div>
                                                <span style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '13px' }}>{f.name}</span>
                                                <span style={{ marginLeft: '8px', fontSize: '11px', color: 'var(--text-muted)' }}>{f.faculty_id}</span>
                                            </div>
                                        </div>
                                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px' }}>{f.department}</div>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '6px' }}>
                                            {splitSemicolon(f.expertise).slice(0, 3).map((e, i) => (
                                                <span key={i} style={{ background: 'rgba(99,102,241,0.12)', color: '#6366f1', borderRadius: '4px', padding: '1px 7px', fontSize: '11px' }}>{e}</span>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </Section>
                    )}

                    {students.length > 0 && (
                        <Section icon="👨‍🎓" title={`Students (${students.length})`}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '220px', overflowY: 'auto' }}>
                                {students.slice(0, 10).map(s => (
                                    <div key={s.student_id} style={{ background: 'rgba(255,255,255,0.04)', borderRadius: '8px', padding: '8px 12px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <span style={{ color: 'var(--text-primary)', fontSize: '13px', fontWeight: 500 }}>{s.name}</span>
                                            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{s.student_id}</span>
                                        </div>
                                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>{s.department}</div>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '5px' }}>
                                            {splitSemicolon(s.skills).slice(0, 3).map((sk, i) => (
                                                <span key={i} style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981', borderRadius: '4px', padding: '1px 7px', fontSize: '11px' }}>{sk}</span>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </Section>
                    )}

                    {projects.length > 0 && (
                        <Section icon="📥" title={`Assigned Projects (${projects.length})`}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                {projects.map(p => (
                                    <div key={p.project_id} style={{ background: 'rgba(255,255,255,0.04)', borderRadius: '8px', padding: '12px', borderLeft: '3px solid var(--accent)' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                            <div>
                                                <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '13px' }}>{p.title}</div>
                                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>{p.project_id} · Stage: <strong style={{ color: 'var(--accent)' }}>{p.stage}</strong></div>
                                            </div>
                                            <Link to={`/projects/${p.project_id}`} className="btn btn-primary" style={{ padding: '3px 8px', fontSize: '11px' }}>
                                                Manage →
                                            </Link>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </Section>
                    )}

                    <Section icon="🤝" title="Quick Actions">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            <Link to="/match" className="btn btn-primary" style={{ textAlign: 'center' }}>
                                🤝 Find Matching Challenges
                            </Link>
                            <Link to="/challenges" className="btn btn-secondary" style={{ textAlign: 'center' }}>
                                🎯 Browse All Challenges
                            </Link>
                        </div>
                    </Section>
                </div>
            </div>
        </>
    );
}

export default HEIDetail;
