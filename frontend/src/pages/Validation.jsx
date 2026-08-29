import { useState, useEffect } from 'react';
import axios from 'axios';

const API = 'http://localhost:8000';

const STATUS_COLORS = {
    Submitted: '#6366f1',
    Validated: '#22c55e',
    Rejected: '#ef4444',
    'More Info Needed': '#f97316',
    'In Progress': '#3b82f6',
};

const TIER_COLORS = {
    Critical: '#ef4444',
    High: '#f97316',
    Medium: '#eab308',
    Low: '#22c55e',
};

function StatusBadge({ status }) {
    const color = STATUS_COLORS[status] || '#6b7280';
    return (
        <span style={{ background: color + '22', color, border: `1px solid ${color}44`, borderRadius: '6px', padding: '2px 8px', fontSize: '12px', fontWeight: 600 }}>
            {status}
        </span>
    );
}

function PriorityBadge({ score, tier }) {
    const color = TIER_COLORS[tier] || '#6b7280';
    return (
        <span style={{ background: color + '22', color, border: `1px solid ${color}44`, borderRadius: '6px', padding: '2px 8px', fontSize: '12px', fontWeight: 700 }}>
            {tier} · {score}
        </span>
    );
}

function Validation() {
    const [challenges, setChallenges] = useState([]);
    const [priorities, setPriorities] = useState({});
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('Submitted');
    const [actionLoading, setActionLoading] = useState(null);
    const [toast, setToast] = useState(null);
    const [rejectModal, setRejectModal] = useState(null); // { challenge_id, reason }

    const showToast = (msg, ok = true) => {
        setToast({ msg, ok });
        setTimeout(() => setToast(null), 3000);
    };

    const loadData = async () => {
        try {
            const [valRes, priRes] = await Promise.all([
                axios.get(`${API}/api/validation/all`),
                axios.post(`${API}/api/priority/bulk`),
            ]);
            setChallenges(valRes.data.challenges || []);
            const priMap = {};
            (priRes.data.results || []).forEach(p => { priMap[p.challenge_id] = p; });
            setPriorities(priMap);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadData(); }, []);

    const doAction = async (challengeId, action, reason = '') => {
        setActionLoading(challengeId + action);
        try {
            if (action === 'approve') {
                await axios.post(`${API}/api/validation/${challengeId}/approve`);
            } else if (action === 'reject') {
                await axios.post(`${API}/api/validation/${challengeId}/reject`, { reason });
            } else if (action === 'info') {
                await axios.post(`${API}/api/validation/${challengeId}/request-info`, { note: reason });
            }
            showToast(`✅ ${challengeId} — action applied`);
            await loadData();
        } catch (e) {
            showToast('❌ Action failed. Please try again.', false);
        } finally {
            setActionLoading(null);
        }
    };

    const displayed = filter === 'All' ? challenges : challenges.filter(c => c.status === filter);
    const statusCounts = challenges.reduce((acc, c) => { acc[c.status] = (acc[c.status] || 0) + 1; return acc; }, {});

    const filterTabs = ['All', 'Submitted', 'Validated', 'Rejected', 'More Info Needed'];

    if (loading) return <div className="loading"><div className="spinner"></div> Loading validation queue...</div>;

    return (
        <>
            {/* Toast */}
            {toast && (
                <div style={{
                    position: 'fixed', top: '20px', right: '24px', zIndex: 9999,
                    background: toast.ok ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
                    border: `1px solid ${toast.ok ? '#22c55e' : '#ef4444'}44`,
                    borderRadius: '10px', padding: '12px 20px', color: toast.ok ? '#22c55e' : '#ef4444',
                    fontSize: '14px', fontWeight: 600, backdropFilter: 'blur(12px)',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                }}>
                    {toast.msg}
                </div>
            )}

            {/* Reject Modal */}
            {rejectModal && (
                <div style={{
                    position: 'fixed', inset: 0, zIndex: 9998, background: 'rgba(0,0,0,0.7)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(4px)',
                }} onClick={() => setRejectModal(null)}>
                    <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '16px', padding: '28px', width: '100%', maxWidth: '440px' }}
                        onClick={e => e.stopPropagation()}>
                        <h3 style={{ color: '#ef4444', marginBottom: '12px' }}>Reject Challenge</h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '16px' }}>
                            Rejecting <strong style={{ color: 'var(--accent)' }}>{rejectModal.challenge_id}</strong>. Optionally provide a reason.
                        </p>
                        <textarea
                            className="form-textarea"
                            placeholder="Reason for rejection (optional)..."
                            value={rejectModal.reason}
                            onChange={e => setRejectModal({ ...rejectModal, reason: e.target.value })}
                            style={{ marginBottom: '16px', minHeight: '80px' }}
                        />
                        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                            <button className="btn btn-secondary" onClick={() => setRejectModal(null)}>Cancel</button>
                            <button className="btn" style={{ background: '#ef4444', color: '#fff' }}
                                onClick={() => { doAction(rejectModal.challenge_id, 'reject', rejectModal.reason); setRejectModal(null); }}>
                                Confirm Reject
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="page-header">
                <h1>🛡️ Challenge Validation</h1>
                <p>Review, approve, reject or request more info for submitted challenges</p>
            </div>

            {/* Summary cards */}
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '24px' }}>
                {Object.entries(STATUS_COLORS).map(([status, color]) => (
                    <div key={status} style={{ background: color + '11', border: `1px solid ${color}33`, borderRadius: '10px', padding: '12px 18px', minWidth: '120px' }}>
                        <div style={{ fontSize: '22px', fontWeight: 800, color }}>{statusCounts[status] || 0}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>{status}</div>
                    </div>
                ))}
            </div>

            {/* Filter tabs */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
                {filterTabs.map(tab => (
                    <button key={tab} onClick={() => setFilter(tab)}
                        style={{
                            padding: '6px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer',
                            background: filter === tab ? 'var(--accent)' : 'rgba(255,255,255,0.06)',
                            color: filter === tab ? '#fff' : 'var(--text-secondary)',
                            border: `1px solid ${filter === tab ? 'var(--accent)' : 'rgba(255,255,255,0.1)'}`,
                        }}>
                        {tab} {tab !== 'All' ? `(${statusCounts[tab] || 0})` : `(${challenges.length})`}
                    </button>
                ))}
            </div>

            {displayed.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
                    <div style={{ fontSize: '48px', marginBottom: '12px' }}>🎉</div>
                    <p>No challenges with status "{filter}"</p>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {displayed.map((c) => {
                        const p = priorities[c.challenge_id];
                        const isLoading = actionLoading?.startsWith(c.challenge_id);
                        return (
                            <div key={c.challenge_id} style={{
                                background: 'var(--bg-secondary)', border: '1px solid var(--border)',
                                borderRadius: '14px', padding: '20px',
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                                    <div>
                                        <span className="badge badge-status" style={{ marginRight: '8px' }}>{c.challenge_id}</span>
                                        <strong style={{ color: 'var(--text-primary)', fontSize: '15px' }}>{c.title}</strong>
                                    </div>
                                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                                        <StatusBadge status={c.status} />
                                        {p && <PriorityBadge score={p.priority_score} tier={p.tier} />}
                                    </div>
                                </div>

                                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '12px', lineHeight: '1.5' }}>
                                    {c.description?.slice(0, 200)}{c.description?.length > 200 ? '...' : ''}
                                </p>

                                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
                                    <span className="badge badge-district">📍 {c.district}</span>
                                    <span className="badge badge-domain">{c.domain}</span>
                                    <span className={`badge badge-severity-${c.severity?.toLowerCase()}`}>{c.severity}</span>
                                    <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}>
                                        👥 {c.affected_population?.toLocaleString() || 0} affected
                                    </span>
                                </div>

                                {c.status === 'Submitted' && (
                                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                        <button className="btn btn-primary" disabled={isLoading}
                                            style={{ padding: '6px 16px', fontSize: '13px', background: '#22c55e', borderColor: '#22c55e' }}
                                            onClick={() => doAction(c.challenge_id, 'approve')}>
                                            ✅ Approve
                                        </button>
                                        <button className="btn" disabled={isLoading}
                                            style={{ padding: '6px 16px', fontSize: '13px', background: '#ef444422', color: '#ef4444', border: '1px solid #ef444444' }}
                                            onClick={() => setRejectModal({ challenge_id: c.challenge_id, reason: '' })}>
                                            ❌ Reject
                                        </button>
                                        <button className="btn btn-secondary" disabled={isLoading}
                                            style={{ padding: '6px 16px', fontSize: '13px' }}
                                            onClick={() => doAction(c.challenge_id, 'info', 'Please provide supporting documents or more context.')}>
                                            📋 Request Info
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </>
    );
}

export default Validation;
