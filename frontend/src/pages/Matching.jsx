import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getMatches } from '../services/api';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const API = 'http://localhost:8000';

function ScoreBar({ score, max = 10 }) {
    const pct = Math.min((score / max) * 100, 100);
    const color = score >= 6 ? 'var(--success)' : score >= 3 ? 'var(--warning)' : 'var(--accent)';
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ flex: 1, height: '6px', background: 'var(--bg-input)', borderRadius: '3px', overflow: 'hidden' }}>
                <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: '3px', transition: 'width 0.6s ease' }} />
            </div>
            <span style={{ fontSize: '13px', fontWeight: 700, color, minWidth: '24px', textAlign: 'right' }}>{score}</span>
        </div>
    );
}

function KeywordTags({ keywords }) {
    if (!keywords?.length) return null;
    return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '10px' }}>
            {keywords.map(kw => (
                <span key={kw} className="match-keyword-tag">{kw}</span>
            ))}
        </div>
    );
}

function MatchSection({ title, icon, items, renderCard, emptyMsg }) {
    return (
        <div className="match-section">
            <div className="match-section-header">
                <span className="match-section-icon">{icon}</span>
                <h2 className="match-section-title">{title}</h2>
                <span className="match-count-badge">{items.length} matched</span>
            </div>
            {items.length === 0 ? (
                <div className="empty-state" style={{ padding: '40px 20px' }}>
                    <div className="empty-icon">🔍</div>
                    <p>{emptyMsg}</p>
                </div>
            ) : (
                <div className="match-cards-grid">
                    {items.map((item, i) => renderCard(item, i))}
                </div>
            )}
        </div>
    );
}

function Matching() {
    const { challenge_id } = useParams();
    const { user } = useAuth();
    const isGovt = user?.role === 'Government' || user?.role === 'Admin';
    const isHEI = ['HEI', 'Faculty', 'Student'].includes(user?.role);
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [requestingIndId, setRequestingIndId] = useState(null);
    const [requestedInds, setRequestedInds] = useState({});
    const [toastMessage, setToastMessage] = useState('');

    // Faculty selection & team/task state
    const [selectedFacultyId, setSelectedFacultyId] = useState(null);
    const [selectedFacultyObj, setSelectedFacultyObj] = useState(null);
    const [assigningFacultyId, setAssigningFacultyId] = useState(null);

    const [teamMembers, setTeamMembers] = useState([]);
    const [studentName, setStudentName] = useState('');
    const [studentRole, setStudentRole] = useState('Lead Developer');

    const [tasks, setTasks] = useState([]);
    const [taskTitle, setTaskTitle] = useState('');
    const [assignedToMember, setAssignedToMember] = useState('');
    const [dueDate, setDueDate] = useState('');
    const [actionLoading, setActionLoading] = useState(false);

    useEffect(() => {
        getMatches(challenge_id)
            .then(res => setData(res.data))
            .catch(() => setError('Failed to fetch matches. Make sure the backend is running.'))
            .finally(() => setLoading(false));
    }, [challenge_id]);

    const handleSelectFaculty = async (faculty) => {
        setAssigningFacultyId(faculty.faculty_id);
        try {
            const projRes = await axios.get(`${API}/api/projects/`).catch(() => ({ data: { projects: [] } }));
            let proj = (projRes.data.projects || []).find(p => p.challenge_id === challenge_id);
            let projId = proj ? proj.project_id : null;

            if (!projId) {
                const createRes = await axios.post(`${API}/api/projects/`, {
                    challenge_id: challenge_id,
                    title: data?.challenge?.title || 'Project for ' + challenge_id,
                    description: data?.challenge?.description || '',
                    stage: 'Team Formed'
                });
                projId = createRes.data.project?.project_id || createRes.data.project_id;
            }

            await axios.patch(`${API}/api/projects/${projId}/resources`, {
                lead_faculty_id: faculty.faculty_id
            });

            setSelectedFacultyId(faculty.faculty_id);
            setSelectedFacultyObj(faculty);
            setToastMessage(`✅ ${faculty.name} assigned as Lead Faculty Mentor! Team workspace unlocked.`);
            setTimeout(() => setToastMessage(''), 6000);
        } catch (err) {
            alert('Failed to select lead faculty.');
        } finally {
            setAssigningFacultyId(null);
        }
    };

    const handleAddTeamMember = async () => {
        if (!studentName.trim()) return;
        setActionLoading(true);
        try {
            const projRes = await axios.get(`${API}/api/projects/`).catch(() => ({ data: { projects: [] } }));
            let proj = (projRes.data.projects || []).find(p => p.challenge_id === challenge_id);
            if (proj) {
                await axios.post(`${API}/api/projects/${proj.project_id}/team`, {
                    name: studentName.trim(),
                    role: studentRole,
                    entity_type: 'student'
                });
            }
            setTeamMembers(prev => [...prev, { name: studentName.trim(), role: studentRole }]);
            setStudentName('');
            setToastMessage(`✅ Added team member '${studentName.trim()}' (${studentRole})!`);
            setTimeout(() => setToastMessage(''), 5000);
        } catch (err) {
            alert('Failed to add team member.');
        } finally {
            setActionLoading(false);
        }
    };

    const handleAddTask = async () => {
        if (!taskTitle.trim()) return;
        setActionLoading(true);
        try {
            const projRes = await axios.get(`${API}/api/projects/`).catch(() => ({ data: { projects: [] } }));
            let proj = (projRes.data.projects || []).find(p => p.challenge_id === challenge_id);
            if (proj) {
                await axios.post(`${API}/api/projects/${proj.project_id}/milestones`, {
                    title: taskTitle.trim(),
                    description: `Assigned to ${assignedToMember || 'Team'}`,
                    due_date: dueDate || '2026-09-30'
                });
            }
            setTasks(prev => [...prev, {
                id: Date.now(),
                title: taskTitle.trim(),
                assigned_to: assignedToMember || 'Team Member',
                due_date: dueDate || '2026-09-30',
                status: 'Pending'
            }]);
            setTaskTitle('');
            setToastMessage(`✅ Task '${taskTitle.trim()}' assigned to ${assignedToMember || 'Team Member'}!`);
            setTimeout(() => setToastMessage(''), 5000);
        } catch (err) {
            alert('Failed to assign task.');
        } finally {
            setActionLoading(false);
        }
    };

    const handleSendCollaborationRequest = async (industryId, industryName) => {
        setRequestingIndId(industryId);
        try {
            const projRes = await axios.get(`${API}/api/projects/`).catch(() => ({ data: { projects: [] } }));
            let proj = (projRes.data.projects || []).find(p => p.challenge_id === challenge_id);
            let projId = proj ? proj.project_id : null;

            const heiIdToUse = challenge?.assigned_hei_id || user?.hei_id || 'HEI001';

            if (!projId) {
                const createRes = await axios.post(`${API}/api/projects/`, {
                    challenge_id: challenge_id,
                    title: challenge?.title || 'Project for ' + challenge_id,
                    description: challenge?.description || '',
                    assigned_hei_id: heiIdToUse,
                    stage: 'Industry Collaboration'
                });
                projId = createRes.data.project?.project_id || createRes.data.project_id;
            }

            await axios.post(`${API}/api/projects/${projId}/collaboration-request`, {
                hei_id: heiIdToUse,
                industry_id: industryId,
                message: `Academic R&D collaboration request for problem statement ${challenge_id}: ${challenge?.title || ''}`
            });

            setRequestedInds(prev => ({ ...prev, [industryId]: true }));
            setToastMessage(`✅ Collaboration request successfully sent to ${industryName} (${industryId})! Check Industry Portal to view & accept.`);
            setTimeout(() => setToastMessage(''), 7000);
        } catch (err) {
            console.error('Collaboration request error:', err);
            alert('Failed to send collaboration request. Please try again.');
        } finally {
            setRequestingIndId(null);
        }
    };

    if (loading) return <div className="loading"><div className="spinner" /> Finding best matches...</div>;
    if (error) return <div className="alert alert-error">⚠️ {error}</div>;
    if (!data) return null;

    const { challenge, matched_heis, matched_faculty, matched_industry } = data;
    const rawStatus = challenge?.status || '';
    const assignedHeiName = challenge?.assigned_hei_name || (rawStatus.startsWith('Assigned to ') ? rawStatus.replace('Assigned to ', '').split(' (')[0] : null);
    const assignedFacultyName = selectedFacultyObj?.name || challenge?.lead_faculty_name || (rawStatus.includes('(') && rawStatus.includes(')') ? rawStatus.split('(')[1].split(')')[0] : null);

    const institutionFaculty = assignedHeiName
        ? matched_faculty.filter(f => f.hei_name?.toLowerCase().includes(assignedHeiName.toLowerCase()) || assignedHeiName.toLowerCase().includes(f.hei_name?.toLowerCase()))
        : matched_faculty;
    const displayFaculty = (institutionFaculty && institutionFaculty.length > 0) ? institutionFaculty : matched_faculty;

    const maxScore = Math.max(
        ...matched_heis.map(h => h.match_score),
        ...(isGovt ? [] : matched_faculty.map(f => f.match_score)),
        ...matched_industry.map(i => i.match_score),
        1,
    );

    return (
        <>
            {/* Notification Toast */}
            {toastMessage && (
                <div style={{
                    position: 'fixed', top: 20, right: 24, zIndex: 9999,
                    padding: '14px 20px', background: 'rgba(34,197,94,0.15)',
                    border: '1px solid rgba(34,197,94,0.4)', borderRadius: 12,
                    color: '#4ade80', fontWeight: 600, fontSize: 14,
                    boxShadow: '0 10px 30px rgba(0,0,0,0.5)', backdropFilter: 'blur(10px)',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16
                }}>
                    <span>{toastMessage}</span>
                    <button className="btn btn-ghost" onClick={() => setToastMessage('')} style={{ color: '#4ade80', padding: '2px 6px' }}>✕</button>
                </div>
            )}

            {/* Allocated Institution & Lead Faculty Banner */}
            {(assignedHeiName || assignedFacultyName) && (
                <div style={{
                    background: 'linear-gradient(135deg, rgba(52,211,153,0.15) 0%, rgba(139,92,246,0.15) 100%)',
                    border: '1px solid rgba(52,211,153,0.35)',
                    borderRadius: 16,
                    padding: '20px 24px',
                    marginBottom: 20,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 16
                }}>
                    <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'center' }}>
                        {assignedHeiName && (
                            <div>
                                <div style={{ fontSize: 11, color: '#34d399', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 2 }}>
                                    🏛️ Allocated Institution
                                </div>
                                <h3 style={{ fontSize: 17, color: 'var(--text-primary)', margin: 0, fontWeight: 700 }}>
                                    🎓 {assignedHeiName}
                                </h3>
                            </div>
                        )}
                        {assignedFacultyName && (
                            <div style={{ borderLeft: '1px solid rgba(255,255,255,0.15)', paddingLeft: 20 }}>
                                <div style={{ fontSize: 11, color: '#a78bfa', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 2 }}>
                                    👨‍🏫 Assigned Lead Faculty
                                </div>
                                <h3 style={{ fontSize: 17, color: 'var(--text-primary)', margin: 0, fontWeight: 700 }}>
                                    👨‍🏫 {assignedFacultyName}
                                </h3>
                            </div>
                        )}
                    </div>
                    <span style={{ background: '#34d39922', color: '#34d399', border: '1px solid #34d39944', borderRadius: 20, padding: '4px 14px', fontSize: 12, fontWeight: 700 }}>
                        ✓ {assignedFacultyName ? 'Faculty & HEI Assigned' : 'HEI Assigned'}
                    </span>
                </div>
            )}

            {/* Header */}
            <div className="match-page-header">
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 4 }}>
                    <Link to={`/challenges/${challenge_id}`} className="back-link" style={{ marginBottom: 0 }}>← Back to Challenge</Link>
                </div>
                <div className="match-challenge-info">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                        <span className="badge badge-status">{challenge.challenge_id}</span>
                        <span className="badge badge-domain">{challenge.domain}</span>
                        <span className="badge badge-district">📍 {challenge.district}</span>
                    </div>
                    <h1 className="match-page-title">AI Match Results</h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>{challenge.title}</p>
                </div>

                {/* Summary stats */}
                <div className="match-summary-row">
                    {!isHEI && (
                        <div className="match-summary-card">
                            <div className="match-summary-num">{data.summary.heis_matched}</div>
                            <div className="match-summary-label">HEIs Matched</div>
                        </div>
                    )}
                    {!isGovt && (
                        <div className="match-summary-card">
                            <div className="match-summary-num">{displayFaculty.length}</div>
                            <div className="match-summary-label">Faculty Experts</div>
                        </div>
                    )}
                    <div className="match-summary-card">
                        <div className="match-summary-num">{data.summary.industry_matched}</div>
                        <div className="match-summary-label">Industry Matched</div>
                    </div>
                    <div className="match-summary-card">
                        <div className="match-summary-num">{challenge.keywords_used?.length || 0}</div>
                        <div className="match-summary-label">Keywords Used</div>
                    </div>
                </div>

                {/* Keywords bubble */}
                {challenge.keywords_used?.length > 0 && (
                    <div style={{ marginTop: '14px' }}>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>
                            Matching keywords
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                            {challenge.keywords_used.map(kw => (
                                <span key={kw} style={{
                                    padding: '3px 10px', borderRadius: '12px', fontSize: '11px',
                                    background: 'rgba(14,165,233,0.08)', color: 'var(--accent)',
                                    border: '1px solid rgba(14,165,233,0.2)', fontWeight: 500,
                                }}>{kw}</span>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* ── HEI Matches — hidden for HEI role since Government already assigned HEI ── */}
            {!isHEI && (
                <MatchSection
                    title="Matched HEI Institutions"
                    icon="🎓"
                    items={matched_heis}
                    emptyMsg="No HEIs matched this challenge's domain."
                    renderCard={(hei, i) => (
                        <div key={hei.hei_id} className="match-card">
                            <div className="match-card-rank">#{i + 1}</div>
                            <div className="match-card-body">
                                <div className="match-card-top">
                                    <div>
                                        <div className="match-card-id">{hei.hei_id}</div>
                                        <div className="match-card-name">{hei.name}</div>
                                        <span className="badge badge-district" style={{ marginTop: '4px' }}>📍 {hei.district}</span>
                                    </div>
                                    <div style={{ minWidth: '140px', textAlign: 'right' }}>
                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px' }}>Match Score</div>
                                        <ScoreBar score={hei.match_score} max={maxScore} />
                                    </div>
                                </div>
                                <KeywordTags keywords={hei.matched_keywords} />
                                <div className="match-card-tags-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                        {hei.research_domains?.slice(0, 4).map(d => (
                                            <span key={d} className="tag">{d}</span>
                                        ))}
                                    </div>
                                    {isGovt && (
                                        <button
                                            className="btn btn-primary"
                                            style={{ fontSize: 11, padding: '6px 12px', whiteSpace: 'nowrap' }}
                                            onClick={async () => {
                                                try {
                                                    // Save to shared global localStorage so HEI Portal picks it up across logins
                                                    const existingGovAssigned = JSON.parse(localStorage.getItem('sih_gov_assignments_global') || '[]');
                                                    const newAssignedItem = {
                                                        hei_id: hei.hei_id,
                                                        hei_name: hei.name,
                                                        challenge_id: challenge.challenge_id,
                                                        title: challenge.title,
                                                        district: challenge.district || 'Jharkhand',
                                                        domain: challenge.domain || 'State Challenge',
                                                        assigned_at: new Date().toISOString()
                                                    };
                                                    // Filter duplicates
                                                    const filtered = existingGovAssigned.filter(item => item.challenge_id !== challenge.challenge_id);
                                                    const updatedList = [newAssignedItem, ...filtered];
                                                    localStorage.setItem('sih_gov_assignments_global', JSON.stringify(updatedList));

                                                    const res = await fetch(`http://localhost:8000/api/challenges/${challenge.challenge_id}/assign`, {
                                                        method: 'PATCH',
                                                        headers: { 'Content-Type': 'application/json' },
                                                        body: JSON.stringify({ hei_id: hei.hei_id, hei_name: hei.name })
                                                    }).catch(() => { });

                                                    alert(`✅ Challenge '${challenge.title}' successfully assigned to ${hei.name}! Saved across logins.`);
                                                    window.location.reload();
                                                } catch (err) {
                                                    alert('Failed to assign HEI.');
                                                }
                                            }}
                                        >
                                            📤 Assign Challenge to HEI
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                />
            )}

            {/* Faculty Matches — hidden for Government / Admin */}
            {!isGovt && (
                <MatchSection
                    title={assignedHeiName ? `👨‍🏫 Faculty Experts at ${assignedHeiName}` : "Matched Faculty Experts"}
                    icon="👨‍🏫"
                    items={displayFaculty}
                    emptyMsg="No faculty matched this challenge."
                    renderCard={(f, i) => (
                        <div key={f.faculty_id} className="match-card">
                            <div className="match-card-rank">#{i + 1}</div>
                            <div className="match-card-body">
                                <div className="match-card-top">
                                    <div>
                                        <div className="match-card-id">{f.faculty_id}</div>
                                        <div className="match-card-name">{f.name}</div>
                                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '3px' }}>
                                            {f.department} · <span style={{ color: 'var(--accent)' }}>{f.hei_name}</span>
                                        </div>
                                    </div>
                                    <div style={{ minWidth: '140px' }}>
                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px' }}>Match Score</div>
                                        <ScoreBar score={f.match_score} max={maxScore} />
                                    </div>
                                </div>
                                <KeywordTags keywords={f.matched_keywords} />
                                <div className="match-card-tags-row">
                                    {f.expertise?.slice(0, 4).map(e => (
                                        <span key={e} className="tag">{e}</span>
                                    ))}
                                </div>

                                <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                                    <button
                                        className="btn btn-primary"
                                        disabled={assigningFacultyId === f.faculty_id || selectedFacultyId === f.faculty_id || f.name === assignedFacultyName}
                                        onClick={() => handleSelectFaculty(f)}
                                        style={{
                                            fontSize: 12,
                                            padding: '6px 14px',
                                            background: (selectedFacultyId === f.faculty_id || f.name === assignedFacultyName) ? '#10b981' : 'var(--accent)',
                                            borderColor: (selectedFacultyId === f.faculty_id || f.name === assignedFacultyName) ? '#10b981' : 'var(--accent)',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: 6
                                        }}
                                    >
                                        {assigningFacultyId === f.faculty_id
                                            ? <span className="spinner" style={{ width: 14, height: 14 }} />
                                            : (selectedFacultyId === f.faculty_id || f.name === assignedFacultyName)
                                            ? '✓ Lead Faculty Assigned'
                                            : '👨‍🏫 Select as Lead Faculty'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                />
            )}



            {/* ── Industry Matches — hidden for Government ── */}
            {!isGovt && (
                <MatchSection
                    title="Matched Industry Partners"
                    icon="🏭"
                    items={matched_industry}
                    emptyMsg="No industry partners matched this challenge."
                    renderCard={(ind, i) => (
                        <div key={ind.industry_id} className="match-card">
                            <div className="match-card-rank">#{i + 1}</div>
                            <div className="match-card-body">
                                <div className="match-card-top">
                                    <div>
                                        <div className="match-card-id">{ind.industry_id}</div>
                                        <div className="match-card-name">{ind.name}</div>
                                        <div style={{ display: 'flex', gap: '6px', marginTop: '4px', flexWrap: 'wrap' }}>
                                            <span className="badge badge-domain">{ind.domain}</span>
                                            <span className="badge badge-district">📍 {ind.location}</span>
                                        </div>
                                    </div>
                                    <div style={{ minWidth: '140px' }}>
                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px' }}>Match Score</div>
                                        <ScoreBar score={ind.match_score} max={maxScore} />
                                    </div>
                                </div>
                                <KeywordTags keywords={ind.matched_keywords} />
                                <div className="match-card-tags-row">
                                    {ind.collaboration_types?.slice(0, 3).map(c => (
                                        <span key={c} className="tag">{c}</span>
                                    ))}
                                </div>

                                <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                                    <button
                                        className="btn btn-primary"
                                        disabled={requestingIndId === ind.industry_id || requestedInds[ind.industry_id]}
                                        onClick={() => handleSendCollaborationRequest(ind.industry_id, ind.name)}
                                        style={{
                                            fontSize: 12,
                                            padding: '6px 14px',
                                            background: requestedInds[ind.industry_id] ? '#10b981' : '#f59e0b',
                                            borderColor: requestedInds[ind.industry_id] ? '#10b981' : '#f59e0b',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: 6
                                        }}
                                    >
                                        {requestingIndId === ind.industry_id
                                            ? <span className="spinner" style={{ width: 14, height: 14 }} />
                                            : requestedInds[ind.industry_id]
                                            ? '✓ Request Sent'
                                            : '📩 Send Collaboration Request'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                />
            )}
        </>
    );
}

export default Matching;
