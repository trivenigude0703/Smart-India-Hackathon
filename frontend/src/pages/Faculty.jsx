import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const API = 'http://localhost:8000';

function Faculty() {
    const navigate = useNavigate();
    const [faculty, setFaculty] = useState([]);
    const [loading, setLoading] = useState(true);
    const [toastMessage, setToastMessage] = useState('');

    // Assigned student tasks state
    const [studentTasks, setStudentTasks] = useState([
        {
            id: 'TASK-101',
            title: 'IoT Sensor Calibration & Firmware Flashing',
            assigned_to: 'Aman Verma (Lead Developer)',
            assigned_by: 'Lead Faculty Mentor',
            challenge_id: 'PRJ-17926',
            challenge_title: 'Water shortage and quality degradation in rural village',
            due_date: '2026-09-10',
            status: 'Completed',
            note: 'Flashed ESP32 telemetry firmware and calibrated nitrate sensors for Dumka water testing.',
            completed: true
        },
        {
            id: 'TASK-102',
            title: 'Rural Field Sampling & Water Quality Survey',
            assigned_to: 'Priya Sharma (Field Researcher)',
            assigned_by: 'Lead Faculty Mentor',
            challenge_id: 'PRJ-17926',
            challenge_title: 'Water shortage and quality degradation in rural village',
            due_date: '2026-09-15',
            status: 'In Progress',
            note: '',
            completed: false
        }
    ]);

    const [activeNoteInput, setActiveNoteInput] = useState({});

    useEffect(() => {
        loadAssignedFacultyOnly();
    }, []);

    const loadAssignedFacultyOnly = async () => {
        try {
            // Read HEI appointed faculty objects from localStorage across logins
            const globalAppointed = JSON.parse(localStorage.getItem('sih_appointed_faculty_global') || '[]');
            const heiLeadsMap = JSON.parse(localStorage.getItem('sih_hei_selected_leads') || '{}');
            const govAssignments = JSON.parse(localStorage.getItem('sih_gov_assignments_global') || '[]');

            // Master faculty roster mapping
            const allFacultyRoster = [
                { faculty_id: 'F001', name: 'Dr. Rajesh Kumar', department: 'Civil & Environmental Eng', hei_name: 'BIT Mesra', defaultChallenge: 'PRJ-17926', defaultTitle: 'Water shortage and quality degradation in rural village' },
                { faculty_id: 'F002', name: 'Dr. S. K. Gupta', department: 'Electrical & IoT Systems', hei_name: 'BIT Mesra', defaultChallenge: 'PRJ-88910', defaultTitle: 'IoT Micro-Telemetry for Tribal Agriculture' },
                { faculty_id: 'F003', name: 'Dr. Ananya Roy', department: 'Mining & Environmental Eng', hei_name: 'IIT (ISM) Dhanbad', defaultChallenge: 'PRJ-40281', defaultTitle: 'Soil Erosion Control & Bio-Engineering in Mining Zones' },
                { faculty_id: 'F004', name: 'Prof. Priya Sharma', department: 'Chemical Engineering', hei_name: 'BIT Mesra', defaultChallenge: 'PRJ-17926', defaultTitle: 'Water shortage and quality degradation in rural village' },
                { faculty_id: 'F006', name: 'Prof. S. K. Gupta', department: 'Electrical & Power Systems Eng', hei_name: 'NIT Jamshedpur', defaultChallenge: 'PRJ-59201', defaultTitle: 'Smart Agricultural Micro-Grid & Cold Storage' },
                { faculty_id: 'F008', name: 'Dr. Amit Hembrom', department: 'Rural Technology', hei_name: 'Dumka Engineering College', defaultChallenge: 'PRJ-77102', defaultTitle: 'Solar Water Pumping & Decentralized Purification Units' }
            ];

            const appointedMap = new Map();

            // 1. Read latest appointed faculty member if present
            const latestAppointed = JSON.parse(localStorage.getItem('sih_latest_lead_faculty') || 'null');
            if (latestAppointed && latestAppointed.assigned_challenge_id) {
                appointedMap.set(latestAppointed.assigned_challenge_id, latestAppointed);
            }

            // 2. Load global appointed objects saved from HEIs.jsx
            globalAppointed.forEach(item => {
                if (!appointedMap.has(item.assigned_challenge_id)) {
                    appointedMap.set(item.assigned_challenge_id, item);
                }
            });

            // 3. Process HEI Appointed Leads from localStorage map
            Object.entries(heiLeadsMap).forEach(([challengeId, facId]) => {
                if (!appointedMap.has(challengeId)) {
                    const facObj = allFacultyRoster.find(f => f.faculty_id === facId);
                    const govItem = govAssignments.find(g => g.challenge_id === challengeId);
                    if (facObj) {
                        appointedMap.set(challengeId, {
                            faculty_id: facObj.faculty_id,
                            name: facObj.name,
                            department: facObj.department,
                            hei_name: facObj.hei_name,
                            assigned_challenge_id: challengeId,
                            assigned_challenge_title: govItem ? govItem.title : facObj.defaultTitle,
                            role: 'HEI Appointed Lead Faculty Mentor'
                        });
                    }
                }
            });

            const finalList = Array.from(appointedMap.values());
            setFaculty(finalList);
        } catch (err) {
            console.error('Error loading assigned faculty:', err);
            setFaculty([]);
        } finally {
            setLoading(false);
        }
    };

    const handleCompleteTask = (taskId) => {
        const noteText = activeNoteInput[taskId] || 'Milestone deliverable completed successfully by student.';

        setStudentTasks(prev => prev.map(t => {
            if (t.id === taskId) {
                return {
                    ...t,
                    status: 'Completed',
                    completed: true,
                    note: noteText
                };
            }
            return t;
        }));

        setToastMessage(`✅ Task ${taskId} marked as Completed & Progress Report sent to Lead Faculty!`);
        setTimeout(() => setToastMessage(''), 5000);
    };

    if (loading) return <div className="loading"><div className="spinner" /> Loading faculty workspace...</div>;

    return (
        <div style={{ paddingBottom: 40 }}>
            {/* Toast Notification */}
            {toastMessage && (
                <div style={{
                    position: 'fixed', top: 20, right: 24, zIndex: 9999,
                    padding: '14px 20px', background: 'rgba(34,197,94,0.15)',
                    border: '1px solid rgba(34,197,94,0.4)', borderRadius: 12,
                    color: '#4ade80', fontWeight: 600, fontSize: 14,
                    boxShadow: '0 10px 30px rgba(0,0,0,0.5)', backdropFilter: 'blur(10px)'
                }}>
                    {toastMessage}
                </div>
            )}

            <div className="page-header">
                <h1>👨‍🏫 Faculty Portal - Appointed Lead Faculty Mentor Workspace</h1>
                <p>Faculty mentors appointed by HEI for Government-assigned challenges. Add student team members and manage milestone task execution.</p>
            </div>

            {/* ── 1. Appointed Lead Faculty Cards ONLY ── */}
            <div style={{ marginBottom: 36 }}>
                <div style={{ fontSize: 12, color: '#a78bfa', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 16 }}>
                    ⭐ Faculty Mentors Appointed by HEI for Government Challenges ({faculty.length})
                </div>

                {faculty.length === 0 ? (
                    <div className="empty-state" style={{ background: 'var(--bg-card)', borderRadius: 16, padding: '40px 20px', textAlign: 'center' }}>
                        <div className="empty-icon" style={{ fontSize: 48, marginBottom: 12 }}>👨‍🏫</div>
                        <h3 style={{ fontSize: 18, color: 'var(--text-primary)', marginBottom: 8 }}>No Lead Faculty Appointed Yet</h3>
                        <p style={{ color: 'var(--text-muted)', fontSize: 14, maxWidth: 500, margin: '0 auto 20px auto' }}>
                            Go to the <strong>HEI Portal</strong>, select an assigned challenge, and click <strong>'⭐ Select as Lead Faculty Mentor'</strong> on a faculty member to appoint them here.
                        </p>
                        <button
                            className="btn btn-primary"
                            onClick={() => navigate('/heis')}
                            style={{ padding: '10px 20px', fontSize: 13.5 }}
                        >
                            🏛️ Go to HEI Portal to Appoint Faculty →
                        </button>
                    </div>
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20 }}>
                        {faculty.map(fac => (
                            <div
                                key={fac.faculty_id + fac.assigned_challenge_id}
                                onClick={() => navigate(`/faculty/${fac.faculty_id}`)}
                                style={{
                                    background: 'var(--bg-card)',
                                    border: '1.5px solid rgba(167,139,250,0.4)',
                                    borderRadius: 18,
                                    padding: '24px 26px',
                                    cursor: 'pointer',
                                    transition: 'all 0.25s ease',
                                    boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between',
                                    gap: 16
                                }}
                            >
                                <div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                                        <span className="badge badge-status" style={{ background: '#a78bfa22', color: '#a78bfa', fontSize: 11 }}>
                                            {fac.faculty_id}
                                        </span>
                                        <span style={{ fontSize: 11, color: '#10b981', fontWeight: 700, background: '#10b98122', padding: '4px 12px', borderRadius: 12, border: '1px solid #10b98144' }}>
                                            ⭐ HEI Appointed Lead Faculty
                                        </span>
                                    </div>

                                    <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 4px 0' }}>
                                        👨‍🏫 {fac.name}
                                    </h2>

                                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 14 }}>
                                        {fac.department} · <strong>{fac.hei_name}</strong>
                                    </div>

                                    <div style={{ background: 'var(--bg-glass)', padding: '14px 16px', borderRadius: 12, border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                                        <div style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 700 }}>
                                            🎯 Appointed Government Challenge:
                                        </div>
                                        <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.4 }}>
                                            {fac.assigned_challenge_id} - {fac.assigned_challenge_title}
                                        </div>
                                    </div>
                                </div>

                                <button
                                    className="btn btn-primary"
                                    onClick={(e) => { e.stopPropagation(); navigate(`/faculty/${fac.faculty_id}`); }}
                                    style={{
                                        width: '100%',
                                        fontSize: 13.5,
                                        padding: '12px 18px',
                                        background: 'linear-gradient(135deg, #a78bfa 0%, #3b82f6 100%)',
                                        borderColor: '#a78bfa',
                                        fontWeight: 700
                                    }}
                                >
                                    👨‍🎓 Add Students to Team & Assign Tasks →
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* ── 2. Assigned Student Tasks & Progress Completion Hub ── */}
            <div style={{
                background: 'linear-gradient(135deg, rgba(16,185,129,0.12) 0%, rgba(56,189,248,0.12) 100%)',
                border: '1.5px solid rgba(16,185,129,0.4)',
                borderRadius: 18,
                padding: '28px 32px',
                boxShadow: '0 12px 35px rgba(0,0,0,0.25)'
            }}>
                <div style={{ marginBottom: 20 }}>
                    <span className="badge badge-status" style={{ background: '#10b98122', color: '#10b981', border: '1px solid #10b98144', fontSize: 12, padding: '4px 12px' }}>
                        🎓 Assigned Student Tasks & Progress Completion
                    </span>
                    <h2 style={{ fontSize: 20, color: 'var(--text-primary)', marginTop: 8, marginBottom: 0, fontWeight: 700 }}>
                        Student Task Roster: Complete Milestones Assigned by Faculty Mentors
                    </h2>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 18 }}>
                    {studentTasks.map(t => (
                        <div
                            key={t.id}
                            style={{
                                background: 'var(--bg-card)',
                                border: '1px solid var(--border)',
                                borderRadius: 16,
                                padding: '22px 24px',
                                boxShadow: '0 4px 15px rgba(0,0,0,0.14)',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                gap: 14
                            }}
                        >
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                                    <span className="badge badge-status" style={{ fontSize: 11 }}>{t.id}</span>
                                    <span style={{
                                        fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 12,
                                        background: t.completed ? '#10b98122' : '#f59e0b22',
                                        color: t.completed ? '#10b981' : '#f59e0b',
                                        border: `1px solid ${t.completed ? '#10b98144' : '#f59e0b44'}`
                                    }}>
                                        {t.completed ? '✅ Milestone Completed' : '⏳ In Progress'}
                                    </span>
                                </div>

                                <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
                                    📋 {t.title}
                                </h3>

                                <div style={{ fontSize: 13, color: '#38bdf8', fontWeight: 600, marginBottom: 4 }}>
                                    🎓 Student Assignee: <strong>{t.assigned_to}</strong>
                                </div>

                                <div style={{ fontSize: 12.5, color: '#a78bfa', marginBottom: 8 }}>
                                    👨‍🏫 Mentor: {faculty[0]?.name || t.assigned_by}
                                </div>

                                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10 }}>
                                    🎯 Challenge: <strong>{t.challenge_id}</strong> - {t.challenge_title}
                                </div>

                                {t.completed ? (
                                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', background: 'var(--bg-glass)', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)', lineHeight: 1.4 }}>
                                        <strong>Student Completion Note:</strong> "{t.note}"
                                    </div>
                                ) : (
                                    <div style={{ marginTop: 8 }}>
                                        <label style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                                            Write Progress & Completion Deliverable Notes:
                                        </label>
                                        <textarea
                                            className="form-input"
                                            placeholder="Detail hardware/software completed and field test results..."
                                            value={activeNoteInput[t.id] || ''}
                                            onChange={e => setActiveNoteInput(prev => ({ ...prev, [t.id]: e.target.value }))}
                                            rows={2}
                                            style={{ width: '100%', padding: '8px 10px', fontSize: 12.5, resize: 'none' }}
                                        />
                                    </div>
                                )}
                            </div>

                            {!t.completed && (
                                <button
                                    className="btn btn-primary"
                                    onClick={() => handleCompleteTask(t.id)}
                                    style={{
                                        width: '100%',
                                        fontSize: 13,
                                        padding: '10px 16px',
                                        background: 'linear-gradient(135deg, #10b981 0%, #0ea5e9 100%)',
                                        borderColor: '#10b981',
                                        fontWeight: 700
                                    }}
                                >
                                    ✅ Submit Task Completion to Faculty
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default Faculty;
