import { useState, useEffect } from 'react';
import { getStudents } from '../services/api';
import axios from 'axios';

const API = 'http://localhost:8000';

function Students() {
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [projects, setProjects] = useState([]);
    const [assignedTasks, setAssignedTasks] = useState([
        {
            id: 101,
            project_id: 'PRJ-17926',
            project_title: 'Water shortage and quality degradation in rural village',
            task_title: 'Develop IoT Water Quality Sensor Firmware Prototype',
            assigned_by: 'Dr. Rajesh Kumar (BIT Mesra)',
            due_date: '2026-09-15',
            status: 'In Progress',
            progress_note: 'Calibrated sensors; firmware code 80% complete.',
            hei_status: 'Pending Faculty Review',
            gov_status: 'Pending HEI Escalation'
        },
        {
            id: 102,
            project_id: 'PRJ-40281',
            project_title: 'Soil Erosion Control & Bio-Engineering in Mining Zones',
            task_title: 'Field Soil Sampling & Moisture Data Analysis',
            assigned_by: 'Dr. Ananya Roy (IIT ISM Dhanbad)',
            due_date: '2026-09-20',
            status: 'Completed',
            progress_note: 'Soil samples collected across 12 mining sites. Report compiled.',
            hei_status: '✓ Forwarded to HEI Dean',
            gov_status: '🏛️ Escalated to Gov Authority'
        }
    ]);

    const [selectedTaskId, setSelectedTaskId] = useState(null);
    const [progressInput, setProgressInput] = useState('');
    const [statusInput, setStatusInput] = useState('Completed');
    const [toastMessage, setToastMessage] = useState('');

    useEffect(() => {
        getStudents()
            .then(r => setStudents(r.data))
            .catch(console.error)
            .finally(() => setLoading(false));

        axios.get(`${API}/api/projects/`)
            .then(r => setProjects(r.data.projects || r.data || []))
            .catch(() => {});
    }, []);

    const handleUpdateStudentProgress = (e, taskId) => {
        e.preventDefault();
        setAssignedTasks(prev => prev.map(t => {
            if (t.id === taskId) {
                return {
                    ...t,
                    status: statusInput,
                    progress_note: progressInput || t.progress_note,
                    hei_status: '✓ Reported to Lead Faculty',
                    gov_status: 'Pending HEI Escalation'
                };
            }
            return t;
        }));

        setToastMessage(`✅ Task progress reported to Lead Faculty! HEI progress pipeline updated.`);
        setTimeout(() => setToastMessage(''), 5000);
        setSelectedTaskId(null);
        setProgressInput('');
    };

    if (loading) return <div className="loading"><div className="spinner" /> Loading student portal...</div>;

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
                <h1>🎓 Student Portal & Multi-Tiered Progress Reporting</h1>
                <p>Complete tasks assigned by Lead Faculty, submit progress reports to your HEI mentor, and track government milestone escalation.</p>
            </div>

            {/* ── Student Assigned Tasks & Progress Escalation Workspace ── */}
            <div style={{
                background: 'linear-gradient(135deg, rgba(14,165,233,0.14) 0%, rgba(167,139,250,0.14) 100%)',
                border: '1.5px solid rgba(14,165,233,0.4)',
                borderRadius: 18,
                padding: '26px 30px',
                marginBottom: 32,
                boxShadow: '0 12px 35px rgba(0,0,0,0.25)'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
                    <div>
                        <span className="badge badge-status" style={{ background: '#38bdf822', color: '#38bdf8', border: '1px solid #38bdf844', fontSize: 12, padding: '4px 12px' }}>
                            📌 Assigned Tasks & Progress Pipeline ({assignedTasks.length})
                        </span>
                        <h2 style={{ fontSize: 20, color: 'var(--text-primary)', marginTop: 8, marginBottom: 0, fontWeight: 700 }}>
                            Complete Assigned Tasks & Escalate Progress to Faculty → HEI → Government
                        </h2>
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 18 }}>
                    {assignedTasks.map(t => (
                        <div key={t.id} style={{
                            background: 'var(--bg-card)',
                            border: '1px solid var(--border)',
                            borderRadius: 16,
                            padding: '20px 22px',
                            boxShadow: '0 4px 15px rgba(0,0,0,0.15)',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: 14
                        }}>
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                    <span className="badge badge-status" style={{ fontSize: 11 }}>{t.project_id}</span>
                                    <span style={{
                                        padding: '3px 10px', borderRadius: 12, fontSize: 11, fontWeight: 700,
                                        background: t.status === 'Completed' ? '#10b98122' : '#f59e0b22',
                                        color: t.status === 'Completed' ? '#10b981' : '#f59e0b',
                                        border: `1px solid ${t.status === 'Completed' ? '#10b98144' : '#f59e0b44'}`
                                    }}>
                                        {t.status === 'Completed' ? '✓ Completed' : '⏳ In Progress'}
                                    </span>
                                </div>

                                <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
                                    📌 {t.task_title}
                                </h3>

                                <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 8 }}>
                                    🎯 Project: <strong>{t.project_title}</strong>
                                </div>

                                <div style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 600, marginBottom: 12 }}>
                                    👨‍🏫 Assigned By: {t.assigned_by} · Due: {t.due_date}
                                </div>

                                {/* Progress Escalation Flow Tracker */}
                                <div style={{ background: 'var(--bg-glass)', padding: '12px 14px', borderRadius: 10, border: '1px solid var(--border)', fontSize: 12, marginBottom: 12 }}>
                                    <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8, fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                        ⛓️ Progress Escalation Chain:
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', color: t.status === 'Completed' ? '#10b981' : '#38bdf8' }}>
                                            <span>👨‍🎓 1. Student Status:</span>
                                            <strong>{t.status}</strong>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#a78bfa' }}>
                                            <span>👨‍🏫 2. Faculty Escalation:</span>
                                            <strong>{t.hei_status}</strong>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#f59e0b' }}>
                                            <span>🏛️ 3. Gov Authority Status:</span>
                                            <strong>{t.gov_status}</strong>
                                        </div>
                                    </div>
                                </div>

                                {t.progress_note && (
                                    <div style={{ fontSize: 12, background: 'rgba(56,189,248,0.1)', padding: '8px 12px', borderRadius: 8, color: '#38bdf8', border: '1px solid rgba(56,189,248,0.2)' }}>
                                        📝 Progress Note: "{t.progress_note}"
                                    </div>
                                )}
                            </div>

                            {/* Action to Submit Progress */}
                            {selectedTaskId === t.id ? (
                                <form onSubmit={(e) => handleUpdateStudentProgress(e, t.id)} style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
                                    <select
                                        className="form-select"
                                        value={statusInput}
                                        onChange={e => setStatusInput(e.target.value)}
                                        style={{ fontSize: 12, padding: '7px 10px' }}
                                    >
                                        <option value="In Progress">⏳ In Progress</option>
                                        <option value="Completed">✅ Completed & Ready for Faculty Review</option>
                                    </select>
                                    <textarea
                                        className="form-input"
                                        placeholder="Describe progress update for Faculty & HEI..."
                                        value={progressInput}
                                        onChange={e => setProgressInput(e.target.value)}
                                        rows={2}
                                        style={{ fontSize: 12, padding: '8px 10px', width: '100%', resize: 'none' }}
                                        required
                                    />
                                    <div style={{ display: 'flex', gap: 8 }}>
                                        <button type="submit" className="btn btn-primary" style={{ flex: 1, fontSize: 12, padding: '7px 12px', background: '#10b981', borderColor: '#10b981' }}>
                                            📤 Submit Progress to Faculty
                                        </button>
                                        <button type="button" className="btn btn-ghost" onClick={() => setSelectedTaskId(null)} style={{ fontSize: 12, padding: '7px 12px' }}>
                                            Cancel
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <button
                                    className="btn btn-primary"
                                    onClick={() => { setSelectedTaskId(t.id); setProgressInput(t.progress_note || ''); }}
                                    style={{ width: '100%', fontSize: 12.5, padding: '9px 14px', background: 'linear-gradient(135deg, #0ea5e9 0%, #3b82f6 100%)' }}
                                >
                                    ✍️ Update Task Progress & Report to Faculty →
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* ── Student Researchers Directory ── */}
            <div>
                <div style={{ fontSize: 12, color: '#38bdf8', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 14 }}>
                    🎓 Student Researchers Directory ({students.length})
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
                    {students.map(s => (
                        <div key={s.student_id} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 14, padding: '18px 20px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                                <span className="badge badge-status" style={{ fontSize: 11 }}>{s.student_id}</span>
                                <span style={{ fontSize: 11, color: '#38bdf8', fontWeight: 600 }}>{s.department}</span>
                            </div>
                            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 4px 0' }}>
                                👨‍🎓 {s.name}
                            </h3>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>
                                {s.hei_id}
                            </div>
                            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                                <strong>Skills:</strong> {s.skills}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default Students;
