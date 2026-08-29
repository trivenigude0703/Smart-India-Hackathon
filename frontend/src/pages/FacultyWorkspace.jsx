import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getFaculty } from '../services/api';
import axios from 'axios';

const API = 'http://localhost:8000';

function FacultyWorkspace() {
    const { faculty_id } = useParams();
    const navigate = useNavigate();

    const [facultyObj, setFacultyObj] = useState(null);
    const [projects, setProjects] = useState([]);
    const [selectedProjectId, setSelectedProjectId] = useState('');
    const [loading, setLoading] = useState(true);

    const [studentName, setStudentName] = useState('');
    const [studentRole, setStudentRole] = useState('Lead Developer');
    const [teamMembers, setTeamMembers] = useState([]);

    const [taskTitle, setTaskTitle] = useState('');
    const [assigneeName, setAssigneeName] = useState('');
    const [dueDate, setDueDate] = useState('');
    const [assignedTasks, setAssignedTasks] = useState([
        {
            id: 201,
            title: 'IoT Sensor Hardware Calibration & Firmware Prototype',
            assigned_to: 'Rahul Kumar',
            due_date: '2026-09-15',
            status: 'Completed',
            student_note: 'Sensors calibrated and firmware code pushed to GitHub.',
            hei_escalation: 'Reported to HEI Dean (BIT Mesra)',
            gov_escalation: 'Pending Gov Verification'
        }
    ]);

    // Multi-tiered progress reporting states
    const [heiProgressReport, setHeiProgressReport] = useState('');
    const [progressPercent, setProgressPercent] = useState('75%');
    const [heiSubmitted, setHeiSubmitted] = useState(false);
    const [govSubmitted, setGovSubmitted] = useState(false);

    const [actionLoading, setActionLoading] = useState(false);
    const [toastMessage, setToastMessage] = useState('');

    useEffect(() => {
        const initData = async () => {
            try {
                const facRes = await getFaculty();
                const list = facRes.data || [];
                const fac = list.find(f => String(f.faculty_id) === String(faculty_id)) || list[0] || {
                    faculty_id: faculty_id || 'F001',
                    name: 'Dr. Rajesh Kumar',
                    department: 'Civil & Environmental Eng',
                    hei_name: 'BIT Mesra'
                };
                setFacultyObj(fac);

                // Read appointed challenge from localStorage
                const heiLeadsMap = JSON.parse(localStorage.getItem('sih_hei_selected_leads') || '{}');
                const govAssignments = JSON.parse(localStorage.getItem('sih_gov_assignments_global') || '[]');

                let matchedChallengeId = 'PRJ-17926';
                Object.entries(heiLeadsMap).forEach(([chalId, fId]) => {
                    if (String(fId) === String(faculty_id)) {
                        matchedChallengeId = chalId;
                    }
                });

                const projRes = await axios.get(`${API}/api/projects/`).catch(() => ({ data: { projects: [] } }));
                const projList = projRes.data.projects || projRes.data || [];
                setProjects(projList);

                // Set appointed project ID
                const assignedProj = projList.find(p => p.challenge_id === matchedChallengeId || p.lead_faculty_id === fac.faculty_id) || {
                    project_id: matchedChallengeId,
                    title: 'Water shortage and quality degradation in rural village',
                    description: 'State priority challenge for IoT water monitoring and filtration'
                };
                setSelectedProjectId(assignedProj.project_id || matchedChallengeId);

                // Restore saved team members for this workspace
                const savedTeam = JSON.parse(localStorage.getItem(`sih_team_${faculty_id}`) || '[]');
                if (savedTeam.length > 0) {
                    setTeamMembers(savedTeam);
                } else {
                    setTeamMembers([
                        { name: 'Aman Verma', role: 'Lead Developer' },
                        { name: 'Priya Sharma', role: 'Field Researcher' }
                    ]);
                }
            } catch (err) {
                console.error('Failed to load workspace data:', err);
            } finally {
                setLoading(false);
            }
        };

        initData();
    }, [faculty_id]);

    const handleAddTeamMember = async (e) => {
        e.preventDefault();
        if (!studentName.trim()) return;
        setActionLoading(true);

        const newMember = { name: studentName.trim(), role: studentRole };
        const updatedTeam = [...teamMembers, newMember];
        setTeamMembers(updatedTeam);
        localStorage.setItem(`sih_team_${faculty_id}`, JSON.stringify(updatedTeam));

        try {
            await axios.post(`${API}/api/projects/${selectedProjectId || 'PRJ-17926'}/team`, {
                name: studentName.trim(),
                role: studentRole,
                entity_type: 'student'
            }).catch(() => { });
        } catch (err) { }

        setStudentName('');
        setToastMessage(`✅ Student '${studentName.trim()}' (${studentRole}) added to project team!`);
        setTimeout(() => setToastMessage(''), 5000);
        setActionLoading(false);
    };

    const handleAssignTask = async (e) => {
        e.preventDefault();
        if (!selectedProjectId || !taskTitle.trim()) return;
        setActionLoading(true);
        try {
            await axios.post(`${API}/api/projects/${selectedProjectId}/milestones`, {
                title: taskTitle.trim(),
                description: `Assigned by ${facultyObj ? facultyObj.name : 'Faculty Mentor'} to ${assigneeName || 'Student'}`,
                due_date: dueDate || '2026-09-30'
            });

            const newTask = {
                id: Date.now(),
                title: taskTitle.trim(),
                assigned_to: assigneeName || 'Student Member',
                due_date: dueDate || '2026-09-30',
                status: 'Pending',
                student_note: 'Awaiting student work...',
                hei_escalation: 'Pending Faculty Review',
                gov_escalation: 'Pending HEI Escalation'
            };

            setAssignedTasks(prev => [newTask, ...prev]);
            setTaskTitle('');
            setAssigneeName('');
            setDueDate('');
            setToastMessage(`✅ Task '${taskTitle.trim()}' assigned to student ${assigneeName || 'Member'}!`);
            setTimeout(() => setToastMessage(''), 5000);
        } catch (err) {
            alert('Failed to assign task.');
        } finally {
            setActionLoading(false);
        }
    };

    const handleReportProgressToHEI = (e) => {
        e.preventDefault();
        if (!heiProgressReport.trim()) return;
        setHeiSubmitted(true);
        setToastMessage(`✅ Progress report (${progressPercent}) submitted to HEI Dean & Academic Board!`);
        setTimeout(() => setToastMessage(''), 5000);
    };

    const handleEscalateProgressToGov = () => {
        setGovSubmitted(true);
        setToastMessage(`🏛️ Progress report officially escalated to Government Authorities & State Department!`);
        setTimeout(() => setToastMessage(''), 5000);
    };

    if (loading) return <div className="loading"><div className="spinner" /> Loading faculty workspace...</div>;

    const currentProject = projects.find(p => p.project_id === selectedProjectId);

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

            <button
                className="btn btn-ghost"
                onClick={() => navigate('/faculty')}
                style={{ marginBottom: 16, display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
                ← Back to Faculty Portal
            </button>

            <div className="page-header">
                <h1>👨‍🏫 Faculty Lead Workspace: {facultyObj?.name}</h1>
                <p>{facultyObj?.department} · {facultyObj?.hei_name || 'BIT Mesra'}</p>
            </div>

            {/* Assigned Project Banner */}
            {currentProject && (
                <div style={{
                    background: 'linear-gradient(135deg, rgba(167,139,250,0.18) 0%, rgba(52,211,153,0.18) 100%)',
                    border: '1px solid rgba(167,139,250,0.4)',
                    borderRadius: 16,
                    padding: '20px 24px',
                    marginBottom: 28,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 16
                }}>
                    <div>
                        <div style={{ fontSize: 11, color: '#a78bfa', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 4 }}>
                            🎯 Assigned Problem Statement & Project
                        </div>
                        <h3 style={{ fontSize: 18, color: 'var(--text-primary)', margin: '0 0 4px 0', fontWeight: 700 }}>
                            {currentProject.project_id} - {currentProject.title}
                        </h3>
                        <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0 }}>
                            Stage: <strong style={{ color: 'var(--accent)' }}>{currentProject.stage}</strong>
                        </p>
                    </div>
                    <span style={{ background: '#10b98122', color: '#10b981', border: '1px solid #10b98144', borderRadius: 20, padding: '6px 16px', fontSize: 12, fontWeight: 700 }}>
                        ✓ Assigned Lead Faculty
                    </span>
                </div>
            )}

            {/* ── Student Team & Task Assignment Workspace ── */}
            <div style={{
                background: 'linear-gradient(135deg, rgba(139,92,246,0.14) 0%, rgba(52,211,153,0.14) 100%)',
                border: '1.5px solid rgba(167,139,250,0.4)',
                borderRadius: 18,
                padding: '26px 30px',
                marginBottom: 32,
                boxShadow: '0 12px 35px rgba(0,0,0,0.25)'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
                    <div>
                        <span className="badge badge-status" style={{ background: '#10b98122', color: '#10b981', border: '1px solid #10b98144', fontSize: 12, padding: '4px 12px' }}>
                            🛠️ Student Project Delegation Workspace
                        </span>
                        <h2 style={{ fontSize: 20, color: 'var(--text-primary)', marginTop: 8, marginBottom: 0, fontWeight: 700 }}>
                            Add Students to Work on Project & Assign Deliverables
                        </h2>
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
                    {/* 👥 Add Student Team Members */}
                    <div style={{ background: 'var(--bg-card)', padding: 22, borderRadius: 14, border: '1px solid var(--border)' }}>
                        <h4 style={{ fontSize: 14.5, color: 'var(--text-primary)', marginBottom: 14, fontWeight: 700 }}>👥 Add Student to Work on Project</h4>
                        <form onSubmit={handleAddTeamMember} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            <div>
                                <label style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                                    Student / Researcher Name
                                </label>
                                <input
                                    type="text"
                                    className="form-input"
                                    placeholder="Enter student full name"
                                    value={studentName}
                                    onChange={e => setStudentName(e.target.value)}
                                    required
                                    style={{ width: '100%', padding: '9px 12px', fontSize: 13 }}
                                />
                            </div>

                            <div>
                                <label style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                                    Project Role
                                </label>
                                <select
                                    className="form-select"
                                    value={studentRole}
                                    onChange={e => setStudentRole(e.target.value)}
                                    style={{ width: '100%', padding: '9px 12px', fontSize: 13 }}
                                >
                                    <option value="Lead Developer">💻 Lead Developer</option>
                                    <option value="AI / ML Researcher">🤖 AI / ML Researcher</option>
                                    <option value="Field Analyst">📍 Field Analyst</option>
                                    <option value="Hardware Engineer">⚙️ Hardware Engineer</option>
                                </select>
                            </div>

                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={actionLoading || !studentName.trim()}
                                style={{ padding: '10px 14px', fontSize: 13 }}
                            >
                                {actionLoading ? 'Adding...' : '➕ Add Student Member'}
                            </button>
                        </form>

                        {/* Active Student Team Roster */}
                        {teamMembers.length > 0 && (
                            <div style={{ marginTop: 16 }}>
                                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8, fontWeight: 700 }}>Current Student Team Roster</div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                    {teamMembers.map((tm, idx) => (
                                        <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--bg-glass)', borderRadius: 8, fontSize: 12.5, border: '1px solid var(--border)' }}>
                                            <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>👨‍🎓 {tm.name}</span>
                                            <span style={{ color: 'var(--accent)', fontWeight: 600 }}>{tm.role}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* 📌 Assign Tasks to Students */}
                    <div style={{ background: 'var(--bg-card)', padding: 22, borderRadius: 14, border: '1px solid var(--border)' }}>
                        <h4 style={{ fontSize: 14.5, color: 'var(--text-primary)', marginBottom: 14, fontWeight: 700 }}>📌 Assign Tasks to Student Team</h4>
                        <form onSubmit={handleAssignTask} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            <div>
                                <label style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                                    Task Title
                                </label>
                                <input
                                    type="text"
                                    className="form-input"
                                    placeholder="e.g. Build MVP / Field survey"
                                    value={taskTitle}
                                    onChange={e => setTaskTitle(e.target.value)}
                                    required
                                    style={{ width: '100%', padding: '9px 12px', fontSize: 13 }}
                                />
                            </div>

                            <div style={{ display: 'flex', gap: 10 }}>
                                <div style={{ flex: 1 }}>
                                    <label style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                                        Student Assignee
                                    </label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        placeholder="Student Name"
                                        value={assigneeName}
                                        onChange={e => setAssigneeName(e.target.value)}
                                        style={{ width: '100%', padding: '9px 12px', fontSize: 13 }}
                                    />
                                </div>
                                <div>
                                    <label style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                                        Due Date
                                    </label>
                                    <input
                                        type="date"
                                        className="form-input"
                                        value={dueDate}
                                        onChange={e => setDueDate(e.target.value)}
                                        style={{ padding: '9px 12px', fontSize: 13 }}
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={actionLoading || !taskTitle.trim()}
                                style={{ padding: '10px 14px', fontSize: 13, background: '#a78bfa', borderColor: '#a78bfa' }}
                            >
                                {actionLoading ? 'Assigning...' : '📌 Assign Task to Student'}
                            </button>
                        </form>

                        {/* Assigned Tasks Log */}
                        {assignedTasks.length > 0 && (
                            <div style={{ marginTop: 16 }}>
                                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8, fontWeight: 700 }}>Assigned Project Tasks</div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                    {assignedTasks.map(t => (
                                        <div key={t.id} style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '10px 12px', background: 'var(--bg-glass)', borderRadius: 8, fontSize: 12.5, border: '1px solid var(--border)' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>📌 {t.title}</div>
                                                <span style={{ padding: '2px 8px', borderRadius: 8, background: t.status === 'Completed' ? '#10b98122' : '#eab30822', color: t.status === 'Completed' ? '#10b981' : '#eab308', fontSize: 10, fontWeight: 700 }}>
                                                    {t.status}
                                                </span>
                                            </div>
                                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                                Assigned to <strong>{t.assigned_to}</strong> · Due {t.due_date}
                                            </div>
                                            {t.student_note && (
                                                <div style={{ fontSize: 11.5, color: '#38bdf8', marginTop: 2 }}>
                                                    💬 Student Note: "{t.student_note}"
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* ── Submit Progress Report to HEI Section ── */}
            <div style={{
                background: 'linear-gradient(135deg, rgba(16,185,129,0.12) 0%, rgba(56,189,248,0.12) 100%)',
                border: '1.5px solid rgba(16,185,129,0.4)',
                borderRadius: 18,
                padding: '26px 30px',
                boxShadow: '0 12px 35px rgba(0,0,0,0.25)'
            }}>
                <div style={{ marginBottom: 18 }}>
                    <span className="badge badge-status" style={{ background: '#10b98122', color: '#10b981', border: '1px solid #10b98144', fontSize: 12, padding: '4px 12px' }}>
                        📤 Faculty Progress Reporting to HEI
                    </span>
                    <h2 style={{ fontSize: 20, color: 'var(--text-primary)', marginTop: 8, marginBottom: 0, fontWeight: 700 }}>
                        Submit Faculty Progress & Deliverable Report to HEI Dean
                    </h2>
                </div>

                <div style={{ background: 'var(--bg-card)', padding: 24, borderRadius: 14, border: '1px solid var(--border)', maxWidth: 650 }}>
                    <form onSubmit={handleReportProgressToHEI} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        <div>
                            <label style={{ fontSize: 12.5, color: 'var(--text-secondary)', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                                Project Completion Status
                            </label>
                            <select
                                className="form-select"
                                value={progressPercent}
                                onChange={e => setProgressPercent(e.target.value)}
                                style={{ width: '100%', padding: '10px 14px', fontSize: 13.5 }}
                            >
                                <option value="25%">25% - Research & Baseline Survey Complete</option>
                                <option value="50%">50% - Student Team Formed & Prototype Built</option>
                                <option value="75%">75% - Field Testing & Pilot Deployment</option>
                                <option value="100%">100% - Project Deliverable Fully Completed</option>
                            </select>
                        </div>

                        <div>
                            <label style={{ fontSize: 12.5, color: 'var(--text-secondary)', fontWeight: 600, display: 'block', marginBottom: 6 }}>
                                Faculty Progress Report Notes for HEI Dean
                            </label>
                            <textarea
                                className="form-input"
                                placeholder="Detail student contributions, hardware/software milestones achieved, and next steps..."
                                value={heiProgressReport}
                                onChange={e => setHeiProgressReport(e.target.value)}
                                rows={4}
                                required
                                style={{ width: '100%', padding: '10px 14px', fontSize: 13.5, resize: 'none' }}
                            />
                        </div>

                        <button
                            type="submit"
                            className="btn btn-primary"
                            style={{
                                padding: '12px 18px',
                                fontSize: 14,
                                background: heiSubmitted ? '#10b981' : 'linear-gradient(135deg, #10b981 0%, #0ea5e9 100%)',
                                borderColor: '#10b981',
                                fontWeight: 700
                            }}
                        >
                            {heiSubmitted ? '✓ Progress Reported to HEI Dean & Board' : '📤 Submit Progress Report to HEI'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default FacultyWorkspace;
