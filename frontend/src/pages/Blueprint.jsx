import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const API = 'http://localhost:8000';

function SectionCard({ title, children }) {
    return (
        <div className="card" style={{ marginBottom: 20 }}>
            <h3 style={{ color: 'var(--text-primary)', marginBottom: 16, fontSize: 15, borderBottom: '1px solid var(--border)', paddingBottom: 10 }}>
                {title}
            </h3>
            {children}
        </div>
    );
}

function Tag({ label, color = 'var(--accent)' }) {
    return (
        <span style={{
            padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 500,
            background: color + '15', color, border: `1px solid ${color}33`,
            display: 'inline-block', margin: '2px 4px 2px 0',
        }}>{label}</span>
    );
}

function StepItem({ num, text }) {
    return (
        <div style={{ display: 'flex', gap: 12, marginBottom: 12, alignItems: 'flex-start' }}>
            <div style={{
                flexShrink: 0, width: 26, height: 26, borderRadius: '50%',
                background: 'var(--accent-gradient)', color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 11, fontWeight: 700,
            }}>{num}</div>
            <div style={{ color: 'var(--text-secondary)', fontSize: 14, paddingTop: 4 }}>{text}</div>
        </div>
    );
}

function Blueprint() {
    const { challenge_id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const isGovt = user?.role === 'Government' || user?.role === 'Admin';
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState(false);
    const [error, setError] = useState('');
    const [assignedHei, setAssignedHei] = useState(null);   // { hei_id, name }
    const [assignedInd, setAssignedInd] = useState(null);   // { industry_id, name }
    const [assignedFac, setAssignedFac] = useState(null);   // { faculty_id, name }
    const [projectId, setProjectId] = useState(null);       // if already converted

    useEffect(() => {
        axios.get(`${API}/api/blueprint/${challenge_id}`)
            .then(res => setData(res.data))
            .catch(() => setError('Failed to load blueprint. Make sure the challenge exists.'))
            .finally(() => setLoading(false));
    }, [challenge_id]);

    const createProject = async () => {
        setCreating(true);
        setError('');
        try {
            // Auto-pick top recommended HEI / Faculty / Industry if user hasn't manually chosen
            const topHei = assignedHei?.hei_id || data.recommended_resources?.heis?.[0]?.hei_id || null;
            const topFac = isGovt ? null : (assignedFac?.faculty_id || data.recommended_resources?.faculty?.[0]?.faculty_id || null);
            const topInd = assignedInd?.industry_id || data.recommended_resources?.industry_partners?.[0]?.industry_id || null;
            const res = await axios.post(`${API}/api/projects/`, {
                challenge_id: data.challenge.challenge_id,
                title: data.challenge.title,
                description: data.blueprint.problem_definition,
                assigned_hei_id: topHei,
                lead_faculty_id: topFac,
                industry_partner_id: topInd,
            });
            const pid = res.data.project.project_id;
            setProjectId(pid);
            await axios.post(`${API}/api/notifications/`, {
                title: 'New Project Created',
                message: `Project "${data.challenge.title}" created${topHei ? ` — HEI: ${topHei}` : ''}${topFac ? `, Faculty: ${topFac}` : ''}`,
                type: 'success',
                related_id: pid,
            }).catch(() => { });
            navigate(`/projects/${pid}`);
        } catch (err) {
            const msg = err?.response?.data?.detail || 'Failed to create project. Please try again.';
            setError(msg);
        } finally {
            setCreating(false);
        }
    };

    if (loading) return <div className="loading"><div className="spinner" /> Generating AI Blueprint...</div>;
    if (!data && error) return <div className="alert alert-error">⚠️ {error}</div>;
    if (!data) return null;

    const { challenge, blueprint, recommended_resources } = data;
    const tagColors = ['#38bdf8', '#a78bfa', '#34d399', '#fbbf24', '#f87171', '#fb923c'];

    return (
        <>
            {/* Header */}
            <div className="page-header">
                <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                    <Link to={`/challenges/${challenge_id}`} className="btn btn-ghost" style={{ fontSize: 13, padding: '6px 12px' }}>
                        ← Back to Challenge
                    </Link>
                    <Link to={`/match/${challenge_id}`} className="btn btn-ghost" style={{ fontSize: 13, padding: '6px 12px' }}>
                        🤝 View Matches
                    </Link>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
                    <div>
                        <div style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
                            <span className="badge badge-status">{challenge.challenge_id}</span>
                            <span className="badge badge-domain">{challenge.domain}</span>
                            <span className="badge badge-district">📍 {challenge.district}</span>
                            <span className={`badge badge-${challenge.severity?.toLowerCase()}`}>{challenge.severity} Severity</span>
                        </div>
                        <h1 style={{ fontSize: 22, marginBottom: 4 }}>🔮 AI Solution Blueprint</h1>
                        <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>{challenge.title}</p>
                    </div>
                    <button
                        className="btn btn-primary"
                        onClick={createProject}
                        disabled={creating}
                    >
                        {creating ? '⏳ Creating...' : '🚀 Convert to Project'}
                    </button>
                </div>
                {/* Warning if not yet validated */}
                {challenge.status === 'Submitted' && (
                    <div style={{
                        marginTop: 12, padding: '10px 16px', borderRadius: 8,
                        background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.3)',
                        color: '#fbbf24', fontSize: 13,
                    }}>
                        ⚠️ This challenge has not been validated yet. You can still create a project, but consider validating it first via the <Link to="/validation" style={{ color: '#fbbf24', textDecoration: 'underline' }}>Validation</Link> page.
                    </div>
                )}
                {/* Inline error */}
                {error && (
                    <div style={{
                        marginTop: 12, padding: '10px 16px', borderRadius: 8,
                        background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
                        color: '#f87171', fontSize: 13,
                    }}>⚠️ {error}</div>
                )}
            </div>

            <SectionCard title="🎯 Problem Definition">
                <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: 14 }}>
                    {blueprint.problem_definition}
                </p>
            </SectionCard>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
                <SectionCard title="🔍 Possible Causes">
                    <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                        {blueprint.possible_causes.map((c, i) => (
                            <li key={i} style={{ display: 'flex', gap: 10, marginBottom: 10, fontSize: 14, color: 'var(--text-secondary)' }}>
                                <span style={{ color: '#f87171', flexShrink: 0 }}>▸</span> {c}
                            </li>
                        ))}
                    </ul>
                </SectionCard>

                <SectionCard title="💡 Proposed Solution">
                    <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: 14, marginBottom: 16 }}>
                        {blueprint.proposed_solution}
                    </p>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>TECHNOLOGIES REQUIRED</div>
                    <div>
                        {blueprint.technologies_required.map((t, i) => (
                            <Tag key={t} label={t} color={tagColors[i % tagColors.length]} />
                        ))}
                    </div>
                </SectionCard>
            </div>

            <SectionCard title="📋 Implementation Steps">
                <div style={{ columns: 2, columnGap: 24 }}>
                    {blueprint.implementation_steps.map((step, i) => (
                        <div key={i} style={{ breakInside: 'avoid' }}>
                            <StepItem num={i + 1} text={step} />
                        </div>
                    ))}
                </div>
            </SectionCard>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
                <SectionCard title="👥 Team Requirements">
                    <div style={{ marginBottom: 12 }}>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>TEAM SIZE</div>
                        <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{blueprint.team_requirements.student_team_size}</div>
                    </div>
                    <div style={{ marginBottom: 12 }}>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>ROLES NEEDED</div>
                        {blueprint.team_requirements.suggested_roles.map(r => (
                            <div key={r} style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 4 }}>✦ {r}</div>
                        ))}
                    </div>
                    {!isGovt && blueprint.team_requirements.faculty_mentors?.length > 0 && (
                        <div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>SUGGESTED FACULTY MENTORS</div>
                            {blueprint.team_requirements.faculty_mentors.map(f => (
                                <div key={f.name} style={{ fontSize: 13, color: 'var(--accent)', marginBottom: 4 }}>
                                    👨‍🏫 {f.name} — {f.expertise}
                                </div>
                            ))}
                        </div>
                    )}
                </SectionCard>

                <SectionCard title="🎯 Success Metrics & Timeline">
                    <div style={{ marginBottom: 12 }}>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>ESTIMATED TIMELINE</div>
                        <div style={{ color: '#34d399', fontWeight: 600, fontSize: 14 }}>⏱ {blueprint.estimated_timeline}</div>
                    </div>
                    <div style={{ marginBottom: 12 }}>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>ESTIMATED BUDGET</div>
                        <div style={{ color: '#fbbf24', fontWeight: 600, fontSize: 14 }}>💰 {blueprint.estimated_budget_range}</div>
                    </div>
                    <div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>SUCCESS METRICS</div>
                        {blueprint.success_metrics.map(m => (
                            <div key={m} style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 4 }}>✓ {m}</div>
                        ))}
                    </div>
                </SectionCard>
            </div>

            <SectionCard title="🏫 Pilot Plan">
                <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: 14 }}>
                    {blueprint.pilot_plan}
                </p>
            </SectionCard>

            {/* Recommended Resources */}
            {recommended_resources?.heis?.length > 0 && (
                <div style={{ marginBottom: 20 }}>
                    <SectionCard title="🎓 Recommended HEIs">
                        {recommended_resources.heis.map((hei, i) => {
                            const isAssigned = assignedHei?.hei_id === hei.hei_id;
                            return (
                                <div key={hei.hei_id} style={{
                                    marginBottom: 12, paddingBottom: 12, borderBottom: '1px solid var(--border)',
                                    borderLeft: isAssigned ? '3px solid #34d399' : '3px solid transparent',
                                    paddingLeft: isAssigned ? 8 : 0, transition: 'all 0.3s',
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                                        <div>
                                            <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 14 }}>
                                                {i === 0 && <span style={{ fontSize: 10, background: '#34d39920', color: '#34d399', borderRadius: 4, padding: '1px 5px', marginRight: 6 }}>TOP MATCH</span>}
                                                {hei.name}
                                            </div>
                                            <div style={{ fontSize: 11, color: 'var(--text-muted)', margin: '3px 0' }}>📍 {hei.district} · <span style={{ color: 'var(--accent)' }}>{hei.hei_id}</span></div>
                                            <div>{hei.key_domains.map(d => <Tag key={d} label={d} />)}</div>
                                        </div>
                                        <button
                                            className="btn btn-ghost"
                                            style={{ fontSize: 11, padding: '4px 10px', whiteSpace: 'nowrap', color: isAssigned ? '#34d399' : 'var(--text-secondary)', borderColor: isAssigned ? '#34d399' : undefined }}
                                            onClick={() => setAssignedHei(isAssigned ? null : hei)}
                                        >
                                            {isAssigned ? '✓ Selected' : '+ Select'}
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                        {assignedHei && (
                            <div style={{ fontSize: 12, color: '#34d399', marginTop: 4 }}>
                                ✓ <strong>{assignedHei.name}</strong> will be assigned when you convert to project
                            </div>
                        )}
                    </SectionCard>
                </div>
            )}

            {/* Faculty — hidden for Government / Admin */}
            {!isGovt && recommended_resources?.faculty?.length > 0 && (
                <SectionCard title="👨‍🏫 Recommended Faculty Mentors">
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
                        {recommended_resources.faculty.map((fac, i) => {
                            const isAssigned = assignedFac?.faculty_id === fac.faculty_id;
                            return (
                                <div key={fac.faculty_id} style={{
                                    background: isAssigned ? 'rgba(99,102,241,0.1)' : 'var(--bg-glass)',
                                    border: isAssigned ? '1px solid rgba(99,102,241,0.5)' : '1px solid var(--border)',
                                    borderRadius: 10, padding: '12px 14px', transition: 'all 0.3s',
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                                        <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 13 }}>
                                            {i === 0 && <span style={{ fontSize: 10, background: 'rgba(99,102,241,0.2)', color: 'var(--accent)', borderRadius: 4, padding: '1px 5px', marginRight: 4 }}>TOP</span>}
                                            {fac.name}
                                        </div>
                                        <button
                                            className="btn btn-ghost"
                                            style={{ fontSize: 10, padding: '2px 8px', color: isAssigned ? 'var(--accent)' : 'var(--text-muted)', borderColor: isAssigned ? 'var(--accent)' : undefined }}
                                            onClick={() => setAssignedFac(isAssigned ? null : fac)}
                                        >
                                            {isAssigned ? '✓' : '+'}
                                        </button>
                                    </div>
                                    <div style={{ fontSize: 11, color: 'var(--accent)', marginBottom: 4 }}>{fac.expertise}</div>
                                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>HEI: {fac.hei_id} · <span style={{ color: 'var(--text-secondary)' }}>{fac.faculty_id}</span></div>
                                    <div>{(fac.technologies || []).map(t => <Tag key={t} label={t} color="#818cf8" />)}</div>
                                </div>
                            );
                        })}
                    </div>
                    {assignedFac && (
                        <div style={{ fontSize: 12, color: 'var(--accent)', marginTop: 10 }}>
                            ✓ <strong>{assignedFac.name}</strong> ({assignedFac.faculty_id}) will be set as Lead Faculty when you convert to project
                        </div>
                    )}
                </SectionCard>
            )}
        </>
    );
}

export default Blueprint;
