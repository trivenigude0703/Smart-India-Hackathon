import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getChallenge } from '../services/api';
import axios from 'axios';

import { useAuth } from '../context/AuthContext';

const API = 'http://localhost:8000';

function ChallengeDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [challenge, setChallenge] = useState(null);
    const [priority, setPriority] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getChallenge(id)
            .then(res => {
                setChallenge(res.data);
                // Fetch priority score in parallel
                return axios.get(`${API}/api/priority/${res.data.challenge_id}`);
            })
            .then(res => setPriority(res.data))
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [id]);

    if (loading) {
        return <div className="loading"><div className="spinner"></div> Loading challenge...</div>;
    }

    if (!challenge) {
        return (
            <div className="empty-state">
                <div className="empty-icon">❌</div>
                <h3>Challenge not found</h3>
                <Link to="/challenges" className="btn btn-secondary" style={{ marginTop: '16px' }}>← Back to Challenges</Link>
            </div>
        );
    }

    const getSeverityClass = (severity) => {
        switch (severity?.toLowerCase()) {
            case 'high': return 'badge-severity-high';
            case 'medium': return 'badge-severity-medium';
            case 'low': return 'badge-severity-low';
            default: return 'badge-domain';
        }
    };

    const tierColors = { Critical: '#ef4444', High: '#f87171', Medium: '#fbbf24', Low: '#34d399' };
    const tierColor = tierColors[priority?.tier] || 'var(--accent)';

    return (
        <>
            <div className="detail-header">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: 8 }}>
                    <Link to="/challenges" className="back-link">← Back to Challenges</Link>
                    {user?.role !== 'Citizen' && (
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            <button className="btn btn-primary" onClick={() => navigate(`/match/${challenge.challenge_id}`)} style={{ fontSize: '13px', padding: '9px 20px' }}>
                                🤝 Find Matches
                            </button>
                        </div>
                    )}
                </div>
                <h1 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
                    {challenge.title}
                </h1>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <span className="badge badge-status">{challenge.challenge_id}</span>
                    <span className={`badge ${getSeverityClass(challenge.severity)}`}>● {challenge.severity} Severity</span>
                    <span className={`badge ${getSeverityClass(challenge.urgency)}`}>⚡ {challenge.urgency} Urgency</span>
                    <span className="badge badge-domain">{challenge.domain}</span>
                    <span className="badge badge-district">📍 {challenge.district}</span>
                    {priority && (
                        <span style={{ padding: '2px 10px', borderRadius: 12, fontSize: 12, fontWeight: 700, background: tierColor + '20', color: tierColor, border: `1px solid ${tierColor}40` }}>
                            🎯 Priority: {priority.tier} ({priority.priority_score}/100)
                        </span>
                    )}
                </div>

                {(challenge.assigned_hei_name || (challenge.status && challenge.status.includes('Assigned'))) && (
                    <div style={{
                        marginTop: 16,
                        padding: '12px 16px',
                        background: 'linear-gradient(135deg, rgba(52,211,153,0.15) 0%, rgba(14,165,233,0.15) 100%)',
                        border: '1px solid rgba(52,211,153,0.35)',
                        borderRadius: 12,
                        color: 'var(--text-primary)',
                        fontSize: 14,
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10
                    }}>
                        <span style={{ fontSize: 20 }}>🎓</span>
                        <div>
                            <div style={{ fontSize: 11, color: '#34d399', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px' }}>
                                Assigned Higher Education Institution
                            </div>
                            <div style={{ fontSize: 15, fontWeight: 700, marginTop: 2 }}>
                                {challenge.assigned_hei_name || challenge.status.replace('Assigned to ', '').split(' (')[0]}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <div className="detail-grid">
                <div className="detail-main">
                    <h3 style={{ fontSize: '14px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '14px' }}>
                        Problem Description
                    </h3>
                    <p style={{ fontSize: '15px', lineHeight: 1.8, color: 'var(--text-secondary)' }}>
                        {challenge.description}
                    </p>

                    {/* Priority Breakdown */}
                    {priority && (
                        <div style={{ marginTop: 24, padding: '16px', background: 'var(--bg-glass)', borderRadius: 10, border: '1px solid var(--border)' }}>
                            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 12 }}>🎯 Priority Score Breakdown</div>
                            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                                {Object.entries(priority.breakdown).map(([key, val]) => (
                                    <div key={key} style={{ flex: 1, minWidth: 100, textAlign: 'center' }}>
                                        <div style={{ fontSize: 22, fontWeight: 800, color: tierColor }}>{val}</div>
                                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{key.replace(/_/g, ' ').replace('score', '').trim()}</div>
                                    </div>
                                ))}
                                <div style={{ flex: 1, minWidth: 100, textAlign: 'center' }}>
                                    <div style={{ fontSize: 22, fontWeight: 800, color: tierColor }}>{priority.priority_score}</div>
                                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Total Score</div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Quick Actions (Hidden for Citizen role) */}
                    {user?.role !== 'Citizen' && (
                        <div style={{ marginTop: 24, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                            <Link to={`/blueprint/${challenge.challenge_id}`} className="btn btn-secondary" style={{ flex: 1, textAlign: 'center' }}>
                                🔮 View AI Blueprint
                            </Link>
                            <Link to={`/match/${challenge.challenge_id}`} className="btn btn-secondary" style={{ flex: 1, textAlign: 'center' }}>
                                🤝 View AI Matches
                            </Link>
                        </div>
                    )}
                </div>

                <div className="detail-sidebar">
                    <div className="info-card">
                        <h4>Status</h4>
                        <div className="info-value">
                            <span className="badge badge-status">{challenge.status}</span>
                        </div>
                    </div>
                    <div className="info-card">
                        <h4>Affected Population</h4>
                        <div className="info-value">{challenge.affected_population?.toLocaleString()}</div>
                    </div>
                    <div className="info-card">
                        <h4>District</h4>
                        <div className="info-value">{challenge.district}</div>
                    </div>
                    <div className="info-card">
                        <h4>Domain</h4>
                        <div className="info-value">{challenge.domain}</div>
                    </div>
                    <div className="info-card">
                        <h4>Severity</h4>
                        <div className="info-value">
                            <span className={`badge ${getSeverityClass(challenge.severity)}`}>{challenge.severity}</span>
                        </div>
                    </div>
                    <div className="info-card">
                        <h4>Urgency</h4>
                        <div className="info-value">
                            <span className={`badge ${getSeverityClass(challenge.urgency)}`}>{challenge.urgency}</span>
                        </div>
                    </div>
                    {challenge.created_at && (
                        <div className="info-card">
                            <h4>Submitted</h4>
                            <div className="info-value" style={{ fontSize: 13 }}>{new Date(challenge.created_at).toLocaleDateString()}</div>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

export default ChallengeDetail;
