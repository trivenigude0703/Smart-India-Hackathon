import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

const API = 'http://localhost:8000';

const STAGE_ORDER = [
    'Challenge Submitted', 'Validated', 'AI Matching', 'HEI Assigned',
    'Team Formed', 'Industry Collaboration', 'In Progress', 'Community Feedback', 'Impact Evaluation'
];

const STAGE_COLORS = {
    'Impact Evaluation': '#34d399',
    'Community Feedback': '#38bdf8',
    'In Progress': '#a78bfa',
    'Industry Collaboration': '#fbbf24',
    'Team Formed': '#f472b6',
    'HEI Assigned': '#fb923c',
    'AI Matching': '#60a5fa',
    Validated: '#6ee7b7',
    'Challenge Submitted': '#94a3b8',
};

function StageProgress({ stage }) {
    const idx = STAGE_ORDER.indexOf(stage);
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 0, flexWrap: 'wrap', marginTop: 8 }}>
            {STAGE_ORDER.map((s, i) => {
                const done = i < idx;
                const active = i === idx;
                const color = active ? (STAGE_COLORS[s] || 'var(--accent)') : done ? '#4ade80' : 'var(--border)';
                return (
                    <div key={s} style={{ display: 'flex', alignItems: 'center' }}>
                        <div style={{
                            padding: '3px 8px', borderRadius: 4, fontSize: 10, fontWeight: active ? 700 : 500,
                            background: active ? color + '25' : done ? '#4ade8015' : 'var(--bg-glass)',
                            color: active ? color : done ? '#4ade80' : 'var(--text-muted)',
                            border: `1px solid ${active ? color + '50' : done ? '#4ade8030' : 'var(--border)'}`,
                            whiteSpace: 'nowrap',
                        }}>
                            {done ? '✓ ' : active ? '● ' : ''}{s}
                        </div>
                        {i < STAGE_ORDER.length - 1 && (
                            <div style={{ width: 12, height: 1, background: done ? '#4ade80' : 'var(--border)' }} />
                        )}
                    </div>
                );
            })}
        </div>
    );
}

function ProjectCard({ project }) {
    const stageColor = STAGE_COLORS[project.stage] || 'var(--accent)';
    return (
        <div className="card" style={{ marginBottom: 16, borderLeft: `3px solid ${stageColor}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                        <span className="badge badge-status">{project.project_id}</span>
                        <span style={{
                            padding: '2px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600,
                            background: stageColor + '20', color: stageColor, border: `1px solid ${stageColor}40`,
                        }}>{project.stage}</span>
                        <span className="badge badge-district">Challenge: {project.challenge_id}</span>
                    </div>
                    <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: 15, marginBottom: 4 }}>{project.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {project.team_members?.length > 0 ? `👥 ${project.team_members.length} team members` : '👤 No team assigned yet'} &nbsp;·&nbsp;
                        Created {new Date(project.created_at).toLocaleDateString()}
                    </div>
                    <StageProgress stage={project.stage} />
                </div>
                <Link to={`/projects/${project.project_id}`} className="btn btn-primary" style={{ padding: '8px 16px', whiteSpace: 'nowrap' }}>
                    View →
                </Link>
            </div>
        </div>
    );
}

function Projects() {
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('All');

    useEffect(() => {
        axios.get(`${API}/api/projects/`)
            .then(res => setProjects(res.data.projects))
            .catch(console.error)
            .finally(() => setLoading(false));
    }, []);

    const stages = ['All', ...new Set(projects.map(p => p.stage))];
    const filtered = filter === 'All' ? projects : projects.filter(p => p.stage === filter);

    if (loading) return <div className="loading"><div className="spinner" /> Loading projects...</div>;

    return (
        <>
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <h1>🚀 Projects</h1>
                    <p>Track challenges progressing through the innovation lifecycle</p>
                </div>
                <Link to="/challenges" className="btn btn-primary">+ Create from Challenge</Link>
            </div>

            {/* Stats */}
            <div className="stats-grid" style={{ marginBottom: 24 }}>
                {[
                    { label: 'Total', value: projects.length, icon: '📁' },
                    { label: 'Active', value: projects.filter(p => !['Deployed', 'Challenge'].includes(p.stage)).length, icon: '⚡', color: '#38bdf8' },
                    { label: 'Deployed', value: projects.filter(p => p.stage === 'Deployed').length, icon: '✅', color: '#34d399' },
                    { label: 'Pilot', value: projects.filter(p => p.stage === 'Pilot').length, icon: '🧪', color: '#a78bfa' },
                ].map(s => (
                    <div key={s.label} className="stat-card">
                        <div className="stat-icon">{s.icon}</div>
                        <div className="stat-value" style={{ color: s.color || 'var(--accent)' }}>{s.value}</div>
                        <div className="stat-label">{s.label}</div>
                    </div>
                ))}
            </div>

            {/* Filter */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
                {stages.map(s => (
                    <button key={s} onClick={() => setFilter(s)} className={`btn ${filter === s ? 'btn-primary' : 'btn-ghost'}`}
                        style={{ padding: '6px 14px', fontSize: 13 }}>
                        {s}
                    </button>
                ))}
            </div>

            {filtered.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-icon">🚀</div>
                    <p>No projects yet. Convert a validated challenge into a project to get started.</p>
                    <Link to="/challenges" className="btn btn-primary" style={{ marginTop: 12 }}>Go to Challenges</Link>
                </div>
            ) : (
                filtered.map(p => <ProjectCard key={p.project_id} project={p} />)
            )}
        </>
    );
}

export default Projects;
