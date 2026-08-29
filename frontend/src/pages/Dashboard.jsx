import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getStats, getChallenges } from '../services/api';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const API = 'http://localhost:8000';

function PriorityBadge({ score, tier }) {
    const colors = { Critical: '#ef4444', High: '#f97316', Medium: '#eab308', Low: '#22c55e' };
    const color = colors[tier] || '#6b7280';
    return (
        <span style={{
            background: color + '22', color, border: `1px solid ${color}44`,
            borderRadius: '6px', padding: '2px 8px', fontSize: '11px', fontWeight: 700
        }}>
            {tier} {score}
        </span>
    );
}

// ─── Citizen Dashboard ───────────────────────────────────────────────────────
function CitizenDashboard() {
    return (
        <div style={{ textAlign: 'center', padding: '48px 20px' }}>
            <div style={{ fontSize: '64px', marginBottom: '16px' }}>🏠</div>
            <h2 style={{ color: 'var(--text-primary)', marginBottom: '8px' }}>Welcome, Citizen!</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
                Your voice matters. Report local challenges and track their progress.
            </p>
            <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <Link to="/submit" className="btn btn-primary">➕ Submit a Challenge</Link>
                <Link to="/challenges" className="btn btn-secondary">🎯 Browse Challenges</Link>
                <Link to="/projects" className="btn btn-secondary">🚀 View Projects</Link>
            </div>
        </div>
    );
}

// ─── HEI / Faculty / Student Dashboard & Execution Workspace ───────────────
function AcademicDashboard({ role }) {
    const [projects, setProjects] = useState([]);
    const [facultyList, setFacultyList] = useState([]);
    const [studentList, setStudentList] = useState([]);
    const [industryList, setIndustryList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedProject, setSelectedProject] = useState(null);

    // Modal state for HEI execution
    const [selectedFaculty, setSelectedFaculty] = useState('');
    const [studentName, setStudentName] = useState('');
    const [studentRole, setStudentRole] = useState('Student Innovator');
    const [selectedIndustry, setSelectedIndustry] = useState('');
    const [requestMsg, setRequestMsg] = useState('');
    const [actionLoading, setActionLoading] = useState(false);
    const [toastMessage, setToastMessage] = useState('');

    const reloadData = async () => {
        try {
            const [projRes, facRes, stuRes, indRes] = await Promise.all([
                axios.get(`${API}/api/projects/`),
                axios.get(`${API}/api/faculty/`).catch(() => ({ data: [] })),
                axios.get(`${API}/api/students/`).catch(() => ({ data: [] })),
                axios.get(`${API}/api/industry/`).catch(() => ({ data: [] })),
            ]);
            setProjects(projRes.data.projects || []);
            setFacultyList(facRes.data || []);
            setStudentList(stuRes.data || []);
            setIndustryList(indRes.data || []);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { reloadData(); }, []);

    const handleAssignFaculty = async () => {
        if (!selectedProject || !selectedFaculty) return;
        setActionLoading(true);
        try {
            await axios.patch(`${API}/api/projects/${selectedProject.project_id}/resources`, {
                lead_faculty_id: selectedFaculty
            });
            setToastMessage(`✅ Lead Faculty ${selectedFaculty} successfully assigned! Project stage advanced to 'Team Formed'.`);
            setTimeout(() => setToastMessage(''), 6000);
            await reloadData();
            // Refresh selected project
            const fresh = await axios.get(`${API}/api/projects/${selectedProject.project_id}`);
            setSelectedProject(fresh.data);
        } catch (err) {
            alert('Failed to assign faculty.');
        } finally {
            setActionLoading(false);
        }
    };

    const handleAddStudent = async () => {
        if (!selectedProject || !studentName.trim()) return;
        setActionLoading(true);
        try {
            await axios.post(`${API}/api/projects/${selectedProject.project_id}/team`, {
                name: studentName.trim(),
                role: studentRole,
                entity_type: 'student'
            });
            setStudentName('');
            setToastMessage(`✅ Student '${studentName.trim()}' added to project team!`);
            setTimeout(() => setToastMessage(''), 6000);
            await reloadData();
            const fresh = await axios.get(`${API}/api/projects/${selectedProject.project_id}`);
            setSelectedProject(fresh.data);
        } catch (err) {
            alert('Failed to add student.');
        } finally {
            setActionLoading(false);
        }
    };

    const handleRequestIndustry = async () => {
        if (!selectedProject || !selectedIndustry) return;
        setActionLoading(true);
        try {
            await axios.post(`${API}/api/projects/${selectedProject.project_id}/collaboration-request`, {
                hei_id: selectedProject.assigned_hei_id || 'HEI001',
                industry_id: selectedIndustry,
                message: requestMsg || `HEI requests research & development collaboration for project ${selectedProject.project_id}.`
            });
            setToastMessage(`✅ Collaboration request sent to Industry Partner (${selectedIndustry})! Stage advanced to 'Industry Collaboration'.`);
            setTimeout(() => setToastMessage(''), 6000);
            await reloadData();
            const fresh = await axios.get(`${API}/api/projects/${selectedProject.project_id}`);
            setSelectedProject(fresh.data);
        } catch (err) {
            alert('Failed to send industry collaboration request.');
        } finally {
            setActionLoading(false);
        }
    };

    if (loading) return <div className="loading"><div className="spinner" /> Loading HEI Innovation Portal...</div>;

    const heiProjects = projects.filter(p => p.stage !== 'Challenge Submitted');

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {/* Header */}
            <div style={{
                background: 'linear-gradient(135deg, rgba(34,197,94,0.15) 0%, rgba(14,165,233,0.15) 100%)',
                border: '1px solid rgba(34,197,94,0.3)',
                borderRadius: 18,
                padding: '24px 28px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 16
            }}>
                <div>
                    <h2 style={{ fontSize: 22, color: 'var(--text-primary)', margin: 0, fontWeight: 700 }}>
                        🎓 HEI Academic Innovation Portal ({role} View)
                    </h2>
                    <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 6, marginBottom: 0 }}>
                        Receive assigned government challenges, assemble faculty mentors & student innovators, and collaborate with industry partners.
                    </p>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                    <Link to="/projects" className="btn btn-primary" style={{ fontSize: 13 }}>🚀 All Projects</Link>
                    <Link to="/challenges" className="btn btn-secondary" style={{ fontSize: 13 }}>🎯 Browse Challenges</Link>
                </div>
            </div>

            {/* Notification Toast */}
            {toastMessage && (
                <div style={{
                    padding: '14px 20px',
                    background: 'rgba(34,197,94,0.15)',
                    border: '1px solid rgba(34,197,94,0.3)',
                    borderRadius: 12,
                    color: '#4ade80',
                    fontWeight: 600,
                    fontSize: 14,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                }}>
                    <span>{toastMessage}</span>
                    <button className="btn btn-ghost" onClick={() => setToastMessage('')} style={{ color: '#4ade80', padding: '2px 8px' }}>✕</button>
                </div>
            )}

            {/* HEI Stats */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon">📥</div>
                    <div className="stat-value">{heiProjects.length}</div>
                    <div className="stat-label">Assigned Projects</div>
                </div>
                <div className="stat-card" style={{ borderLeft: '4px solid #6366f1' }}>
                    <div className="stat-icon">👨‍🏫</div>
                    <div className="stat-value">{facultyList.length || 100}</div>
                    <div className="stat-label">Faculty Mentors</div>
                </div>
                <div className="stat-card" style={{ borderLeft: '4px solid #10b981' }}>
                    <div className="stat-icon">👨‍🎓</div>
                    <div className="stat-value">{studentList.length || 105}</div>
                    <div className="stat-label">Student Innovators</div>
                </div>
                <div className="stat-card" style={{ borderLeft: '4px solid #f59e0b' }}>
                    <div className="stat-icon">🏭</div>
                    <div className="stat-value">{industryList.length || 80}</div>
                    <div className="stat-label">Industry Partners</div>
                </div>
            </div>

            {/* Assigned Projects Table & Management */}
            <div style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: 16,
                padding: '20px 24px'
            }}>
                <h3 style={{ fontSize: 17, color: 'var(--text-primary)', marginBottom: 16, fontWeight: 700 }}>
                    📥 Received Challenges & Project Execution Queue
                </h3>

                {heiProjects.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
                        <div style={{ fontSize: 40, marginBottom: 12 }}>🎓</div>
                        <p>No projects assigned yet. Government officials will assign validated challenges here.</p>
                    </div>
                ) : (
                    <div className="table-wrap">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Project ID</th>
                                    <th>Title & Challenge</th>
                                    <th>Stage</th>
                                    <th>Lead Faculty</th>
                                    <th>Student Team</th>
                                    <th>Industry Partner</th>
                                    <th style={{ textAlign: 'right' }}>HEI Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {heiProjects.map((p) => (
                                    <tr key={p.project_id}>
                                        <td><span className="badge badge-status">{p.project_id}</span></td>
                                        <td style={{ maxWidth: 260 }}>
                                            <div style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: 14 }}>{p.title}</div>
                                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Challenge: {p.challenge_id}</div>
                                        </td>
                                        <td>
                                            <span className="badge" style={{ background: 'rgba(99,102,241,0.15)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.3)' }}>
                                                {p.stage}
                                            </span>
                                        </td>
                                        <td>
                                            {p.lead_faculty_id ? (
                                                <span style={{ fontSize: 13, color: '#4ade80', fontWeight: 600 }}>
                                                    👨‍🏫 {p.lead_faculty_id}
                                                </span>
                                            ) : (
                                                <span style={{ fontSize: 12, color: '#f97316' }}>⚠️ Unassigned</span>
                                            )}
                                        </td>
                                        <td>
                                            <span className="badge badge-district">
                                                👥 {p.team_members?.length || 0} members
                                            </span>
                                        </td>
                                        <td>
                                            {p.industry_partner_id ? (
                                                <span style={{ fontSize: 12, color: '#f59e0b', fontWeight: 600 }}>
                                                    🏭 {p.industry_partner_id}
                                                </span>
                                            ) : (
                                                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>None Requested</span>
                                            )}
                                        </td>
                                        <td style={{ textAlign: 'right' }}>
                                            <button
                                                className="btn btn-primary"
                                                onClick={() => setSelectedProject(p)}
                                                style={{ fontSize: 12, padding: '6px 12px' }}
                                            >
                                                ⚡ Manage Execution
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* HEI Project Execution Modal */}
            {selectedProject && (
                <div style={{
                    position: 'fixed', inset: 0, zIndex: 3000, background: 'rgba(0,0,0,0.8)',
                    backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
                }}>
                    <div style={{
                        background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 20,
                        width: '100%', maxWidth: 760, maxHeight: '90vh', overflowY: 'auto', padding: 28,
                        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
                            <div>
                                <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
                                    <span className="badge badge-status">{selectedProject.project_id}</span>
                                    <span className="badge badge-domain">{selectedProject.stage}</span>
                                </div>
                                <h2 style={{ fontSize: 20, color: 'var(--text-primary)', margin: 0 }}>
                                    ⚡ HEI Execution Manager: {selectedProject.title}
                                </h2>
                            </div>
                            <button className="btn btn-ghost" onClick={() => setSelectedProject(null)} style={{ fontSize: 18, color: 'var(--text-muted)' }}>✕</button>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                            {/* Step 1: Assign Faculty Mentor */}
                            <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 14, padding: 18 }}>
                                <h4 style={{ fontSize: 15, color: '#6366f1', margin: '0 0 8px', display: 'flex', alignItems: 'center', gap: 6 }}>
                                    👨‍🏫 Step 1: Assign Lead Faculty Mentor
                                </h4>
                                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 12 }}>
                                    Select a faculty professor to lead and supervise this research project.
                                </p>
                                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                                    <select
                                        className="form-input"
                                        value={selectedFaculty}
                                        onChange={e => setSelectedFaculty(e.target.value)}
                                        style={{ flex: 1, minWidth: 220, fontSize: 13 }}
                                    >
                                        <option value="">-- Select Faculty Professor --</option>
                                        {facultyList.map(f => (
                                            <option key={f.faculty_id} value={f.faculty_id}>
                                                {f.name} ({f.department}) - {f.faculty_id}
                                            </option>
                                        ))}
                                    </select>
                                    <button
                                        className="btn btn-primary"
                                        disabled={actionLoading || !selectedFaculty}
                                        onClick={handleAssignFaculty}
                                        style={{ background: '#6366f1', borderColor: '#6366f1', fontSize: 13 }}
                                    >
                                        Assign Faculty Mentor
                                    </button>
                                </div>
                                {selectedProject.lead_faculty_id && (
                                    <div style={{ marginTop: 8, fontSize: 12, color: '#4ade80', fontWeight: 600 }}>
                                        ✓ Currently Assigned Lead Faculty: {selectedProject.lead_faculty_id}
                                    </div>
                                )}
                            </div>

                            {/* Step 2: Assign Student Team Members */}
                            <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 14, padding: 18 }}>
                                <h4 style={{ fontSize: 15, color: '#10b981', margin: '0 0 8px', display: 'flex', alignItems: 'center', gap: 6 }}>
                                    👨‍🎓 Step 2: Assign Student Innovators & Researchers
                                </h4>
                                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 12 }}>
                                    Add student researchers and developers to execute project deliverables.
                                </p>
                                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
                                    <input
                                        type="text"
                                        className="form-input"
                                        placeholder="Student Name or Select Student..."
                                        value={studentName}
                                        onChange={e => setStudentName(e.target.value)}
                                        style={{ flex: 1, minWidth: 200, fontSize: 13 }}
                                    />
                                    <select
                                        className="form-input"
                                        value={studentRole}
                                        onChange={e => setStudentRole(e.target.value)}
                                        style={{ width: 160, fontSize: 13 }}
                                    >
                                        <option value="Student Innovator">Student Innovator</option>
                                        <option value="Lead Developer">Lead Developer</option>
                                        <option value="Research Assistant">Research Assistant</option>
                                        <option value="Field Analyst">Field Analyst</option>
                                    </select>
                                    <button
                                        className="btn btn-primary"
                                        disabled={actionLoading || !studentName.trim()}
                                        onClick={handleAddStudent}
                                        style={{ background: '#10b981', borderColor: '#10b981', fontSize: 13 }}
                                    >
                                        + Add Student
                                    </button>
                                </div>

                                {/* Student List Options for quick pick */}
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Quick Pick Registered Students:</span>
                                    {studentList.slice(0, 5).map(s => (
                                        <button
                                            key={s.student_id}
                                            className="tag"
                                            onClick={() => setStudentName(s.name)}
                                            style={{ cursor: 'pointer', fontSize: 11 }}
                                        >
                                            + {s.name} ({s.department})
                                        </button>
                                    ))}
                                </div>

                                {selectedProject.team_members?.length > 0 && (
                                    <div style={{ marginTop: 12 }}>
                                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>Current Team ({selectedProject.team_members.length}):</div>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                            {selectedProject.team_members.map(m => (
                                                <span key={m.id} style={{ background: 'rgba(16,185,129,0.15)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 6, padding: '3px 8px', fontSize: 12 }}>
                                                    👨‍🎓 {m.name} ({m.role})
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Step 3: Select Related Industry & Send Request */}
                            <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 14, padding: 18 }}>
                                <h4 style={{ fontSize: 15, color: '#f59e0b', margin: '0 0 8px', display: 'flex', alignItems: 'center', gap: 6 }}>
                                    🏭 Step 3: Select Related Industry Partner & Send Request
                                </h4>
                                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 12 }}>
                                    Identify a relevant industry partner to request testing, lab equipment, or CSR funding.
                                </p>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                    <select
                                        className="form-input"
                                        value={selectedIndustry}
                                        onChange={e => setSelectedIndustry(e.target.value)}
                                        style={{ width: '100%', fontSize: 13 }}
                                    >
                                        <option value="">-- Select Industry Partner --</option>
                                        {industryList.map(ind => (
                                            <option key={ind.industry_id} value={ind.industry_id}>
                                                {ind.name} ({ind.domain}) - {ind.industry_id}
                                            </option>
                                        ))}
                                    </select>
                                    <textarea
                                        className="form-textarea"
                                        placeholder="Optional message / request details for industry..."
                                        value={requestMsg}
                                        onChange={e => setRequestMsg(e.target.value)}
                                        style={{ minHeight: 60, fontSize: 13 }}
                                    />
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        {selectedProject.industry_partner_id ? (
                                            <span style={{ fontSize: 12, color: '#f59e0b', fontWeight: 600 }}>
                                                ✓ Collaboration Requested with: {selectedProject.industry_partner_id}
                                            </span>
                                        ) : <span />}
                                        <button
                                            className="btn btn-primary"
                                            disabled={actionLoading || !selectedIndustry}
                                            onClick={handleRequestIndustry}
                                            style={{ background: '#f59e0b', borderColor: '#f59e0b', fontSize: 13 }}
                                        >
                                            📩 Send Industry Collaboration Request
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div style={{ marginTop: 24, textAlign: 'right' }}>
                            <button className="btn btn-secondary" onClick={() => setSelectedProject(null)}>Close</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── Industry Dashboard ───────────────────────────────────────────────────────
function IndustryDashboard() {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeFilter, setActiveFilter] = useState("All");
    const [toastMessage, setToastMessage] = useState("");
    const [actionLoadingId, setActionLoadingId] = useState(null);

    useEffect(() => {
        loadRequests();
    }, []);

    const loadRequests = async () => {
        try {
            const res = await axios.get(`${API}/api/projects/collaboration-requests`);
            setRequests(res.data.requests || []);
        } catch (err) {
            console.error("Failed to load collaboration requests:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateStatus = async (requestId, status) => {
        setActionLoadingId(requestId);
        try {
            await axios.patch(`${API}/api/projects/collaboration-requests/${requestId}/status`, { status });
            setToastMessage(`✅ Collaboration request ${status === 'Accepted' ? 'accepted' : 'declined'}! Project stage updated.`);
            setTimeout(() => setToastMessage(''), 5000);
            await loadRequests();
        } catch (err) {
            alert('Failed to update request status.');
        } finally {
            setActionLoadingId(null);
        }
    };

    const filteredRequests = activeFilter === "All"
        ? requests
        : requests.filter((r) => r.status === activeFilter);

    const pendingCount = requests.filter(r => r.status === 'Pending').length;
    const acceptedCount = requests.filter(r => r.status === 'Accepted').length;

    if (loading) return <div className="loading"><div className="spinner" /> Loading collaboration dashboard...</div>;

    return (
        <div style={{ paddingBottom: 30 }}>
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
                <h1>🏭 Industry Collaboration Portal</h1>
                <p>Review incoming academic R&D collaboration requests from HEIs and accept industry partnerships.</p>
            </div>

            {/* Stat Cards */}
            <div className="stats-grid" style={{ marginBottom: 24 }}>
                <div className="stat-card">
                    <div className="stat-icon" style={{ background: '#f59e0b22', color: '#f59e0b' }}>📩</div>
                    <div className="stat-value">{requests.length}</div>
                    <div className="stat-label">Total Collaboration Requests</div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon" style={{ background: '#38bdf822', color: '#38bdf8' }}>⏳</div>
                    <div className="stat-value">{pendingCount}</div>
                    <div className="stat-label">Pending Action</div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon" style={{ background: '#10b98122', color: '#10b981' }}>✅</div>
                    <div className="stat-value">{acceptedCount}</div>
                    <div className="stat-label">Accepted R&D Partnerships</div>
                </div>
            </div>

            {/* Collaboration Requests Inbox */}
            <div style={{
                background: 'linear-gradient(135deg, rgba(245,158,11,0.12) 0%, rgba(14,165,233,0.12) 100%)',
                border: '1px solid rgba(245,158,11,0.35)',
                borderRadius: 18,
                padding: '24px 28px',
                boxShadow: '0 12px 30px rgba(0,0,0,0.2)'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
                    <div>
                        <span className="badge badge-status" style={{ background: '#f59e0b22', color: '#f59e0b', border: '1px solid #f59e0b44', fontSize: 12, padding: '4px 12px' }}>
                            📩 HEI R&D Requests Inbox
                        </span>
                        <h2 style={{ fontSize: 20, color: 'var(--text-primary)', marginTop: 8, marginBottom: 0, fontWeight: 700 }}>
                            Incoming Collaboration Requests
                        </h2>
                    </div>

                    {/* Filter Pills */}
                    <div className="filter-pills">
                        {["All", "Pending", "Accepted", "Rejected"].map((f) => (
                            <button
                                key={f}
                                className={`filter-pill ${activeFilter === f ? "active" : ""}`}
                                onClick={() => setActiveFilter(f)}
                                style={{ fontSize: 12, padding: "5px 12px" }}
                            >
                                {f} ({f === "All" ? requests.length : requests.filter((r) => r.status === f).length})
                            </button>
                        ))}
                    </div>
                </div>

                {filteredRequests.length === 0 ? (
                    <div style={{
                        textAlign: "center",
                        padding: "36px 20px",
                        background: "var(--bg-glass)",
                        borderRadius: 12,
                        border: "1px dashed var(--border)",
                        color: "var(--text-muted)",
                        fontSize: 14,
                    }}>
                        <div style={{ fontSize: 32, marginBottom: 8 }}>📭</div>
                        No {activeFilter === "All" ? "" : activeFilter.toLowerCase()} collaboration requests.
                    </div>
                ) : (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
                        {filteredRequests.map((r) => (
                            <div key={r.id} style={{
                                background: "var(--bg-card)",
                                border: "1px solid var(--border)",
                                borderRadius: 14,
                                padding: "18px 20px",
                                display: "flex",
                                flexDirection: "column",
                                justifyContent: "space-between",
                                gap: 12,
                                boxShadow: "0 4px 15px rgba(0,0,0,0.15)"
                            }}>
                                <div>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                                        <span className="badge badge-status" style={{ fontSize: 11 }}>{r.project_id}</span>
                                        <span style={{
                                            padding: "3px 10px", borderRadius: 12, fontSize: 11, fontWeight: 700,
                                            background: r.status === "Accepted" ? "#10b98122" : r.status === "Rejected" ? "#ef444422" : "#f59e0b22",
                                            color: r.status === "Accepted" ? "#10b981" : r.status === "Rejected" ? "#ef4444" : "#f59e0b",
                                            border: `1px solid ${r.status === "Accepted" ? "#10b98144" : r.status === "Rejected" ? "#ef444444" : "#f59e0b44"}`
                                        }}>
                                            {r.status === "Accepted" ? "✓ Accepted" : r.status === "Rejected" ? "✕ Declined" : "⏳ Pending Review"}
                                        </span>
                                    </div>

                                    <h3 style={{ fontSize: 15, fontWeight: 700, color: "var(--text-primary)", margin: "0 0 6px 0" }}>
                                        {r.project_title}
                                    </h3>

                                    <div style={{ fontSize: 13, color: "var(--accent)", fontWeight: 600, marginBottom: 4 }}>
                                        🎓 Requesting HEI: {r.hei_name}
                                    </div>

                                    <div style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 8 }}>
                                        🏭 Target Industry: <strong>{r.industry_name}</strong>
                                    </div>

                                    <div style={{
                                        fontSize: 12.5, color: "var(--text-secondary)", background: "var(--bg-glass)",
                                        padding: "10px 12px", borderRadius: 8, border: "1px solid var(--border)", lineHeight: 1.5
                                    }}>
                                        "{r.message}"
                                    </div>
                                </div>

                                {r.status === "Pending" ? (
                                    <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                                        <button
                                            className="btn btn-primary"
                                            disabled={actionLoadingId === r.id}
                                            onClick={() => handleUpdateStatus(r.id, "Accepted")}
                                            style={{ flex: 1, fontSize: 12, padding: "8px 12px", background: "#10b981", borderColor: "#10b981" }}
                                        >
                                            {actionLoadingId === r.id ? "Processing..." : "✅ Accept Collaboration"}
                                        </button>
                                        <button
                                            className="btn btn-ghost"
                                            disabled={actionLoadingId === r.id}
                                            onClick={() => handleUpdateStatus(r.id, "Rejected")}
                                            style={{ fontSize: 12, padding: "8px 12px", color: "#ef4444", border: "1px solid rgba(239,68,68,0.3)" }}
                                        >
                                            ❌ Decline
                                        </button>
                                    </div>
                                ) : (
                                    <div style={{ fontSize: 12, color: "var(--text-muted)", textAlign: "right", fontStyle: "italic" }}>
                                        Request {r.status.toLowerCase()} on {r.created_at?.split(" ")[0] || "today"}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

// ─── Government Portal & HEI Allocation Workspace ─────────────────────────────
// ─── Government Portal Executive Dashboard ──────────────────────────────────
function GovDashboard({ stats, recentChallenges }) {
    const challenges = recentChallenges || [];
    const pendingAllocCount = challenges.filter(c => c.status === 'Validated').length;
    const assignedCount = challenges.filter(c => c.status && c.status.includes('Assigned')).length;

    const quickActions = [
        {
            title: '🤝 AI HEI Matching & Allocation',
            desc: 'Trigger AI recommendation engine to match challenges with suitable HEI institutions.',
            link: '/match',
            btnText: 'Run AI HEI Matching →',
            color: 'var(--accent)',
            badge: `${pendingAllocCount} Ready`
        },
        {
            title: '🎯 Citizen Challenges Directory',
            desc: 'Browse and search statewide societal challenges by district, severity, and domain.',
            link: '/challenges',
            btnText: 'View All Challenges →',
            color: '#6366f1',
            badge: `${stats?.total_challenges || challenges.length} Total`
        }
    ];

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {/* Header Banner */}
            <div style={{
                background: 'linear-gradient(135deg, rgba(139,92,246,0.15) 0%, rgba(14,165,233,0.15) 100%)',
                border: '1px solid rgba(139,92,246,0.3)',
                borderRadius: 18,
                padding: '24px 28px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 16
            }}>
                <div>
                    <h2 style={{ fontSize: 22, color: 'var(--text-primary)', margin: 0, fontWeight: 700 }}>
                        🏛️ Government Innovation Dashboard
                    </h2>
                    <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 6, marginBottom: 0 }}>
                        High-level executive overview of Jharkhand societal challenges, academic allocations, and innovation progress.
                    </p>
                </div>
            </div>

            {/* Executive Overview Stats */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon">🎯</div>
                    <div className="stat-value">{stats?.total_challenges || challenges.length}</div>
                    <div className="stat-label">Total Challenges</div>
                </div>

                <div className="stat-card" style={{ borderLeft: '4px solid var(--warning)' }}>
                    <div className="stat-icon">⏳</div>
                    <div className="stat-value">{pendingAllocCount}</div>
                    <div className="stat-label">Pending HEI Allocation</div>
                </div>
                <div className="stat-card" style={{ borderLeft: '4px solid var(--success)' }}>
                    <div className="stat-icon">🎓</div>
                    <div className="stat-value">{assignedCount}</div>
                    <div className="stat-label">Assigned to HEIs</div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon">📍</div>
                    <div className="stat-value">{stats?.districts || 24}</div>
                    <div className="stat-label">Districts Covered</div>
                </div>
            </div>

            {/* Quick Action Navigation Hub */}
            <div>
                <h3 style={{ fontSize: 17, color: 'var(--text-primary)', marginBottom: 14, fontWeight: 700 }}>
                    ⚡ Executive Navigation Hub
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
                    {quickActions.map((act, i) => (
                        <div key={i} style={{
                            background: 'var(--bg-card)',
                            border: '1px solid var(--border)',
                            borderRadius: 16,
                            padding: '20px',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            transition: 'all 0.2s ease',
                            borderTop: `4px solid ${act.color}`
                        }}>
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                    <h4 style={{ fontSize: 16, color: 'var(--text-primary)', margin: 0, fontWeight: 600 }}>
                                        {act.title}
                                    </h4>
                                    <span style={{
                                        fontSize: 11,
                                        fontWeight: 700,
                                        padding: '2px 8px',
                                        borderRadius: 12,
                                        background: act.color + '20',
                                        color: act.color,
                                        border: `1px solid ${act.color}40`
                                    }}>
                                        {act.badge}
                                    </span>
                                </div>
                                <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 16 }}>
                                    {act.desc}
                                </p>
                            </div>
                            <Link to={act.link} className="btn btn-primary" style={{
                                width: '100%',
                                textAlign: 'center',
                                textDecoration: 'none',
                                background: act.color,
                                borderColor: act.color,
                                fontSize: 13
                            }}>
                                {act.btnText}
                            </Link>
                        </div>
                    ))}
                </div>
            </div>

            {/* High-Level Overview Summary */}
            <div style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: 16,
                padding: '20px 24px'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <h3 style={{ fontSize: 16, color: 'var(--text-primary)', margin: 0, fontWeight: 700 }}>
                        📋 Recent Citizen Challenge Submissions
                    </h3>
                    <Link to="/challenges" style={{ color: 'var(--accent)', fontSize: 13, textDecoration: 'none', fontWeight: 600 }}>
                        View All Challenges →
                    </Link>
                </div>
                <div className="table-wrap">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Title</th>
                                <th>District</th>
                                <th>Domain</th>
                                <th>Severity</th>
                                <th>Status</th>
                                <th style={{ textAlign: 'right' }}>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {challenges.slice(0, 8).map((c) => (
                                <tr key={c.challenge_id}>
                                    <td><span className="badge badge-status">{c.challenge_id}</span></td>
                                    <td style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{c.title}</td>
                                    <td><span className="badge badge-district">📍 {c.district}</span></td>
                                    <td><span className="badge badge-domain">{c.domain}</span></td>
                                    <td><span className={`badge badge-severity-${c.severity?.toLowerCase()}`}>{c.severity}</span></td>
                                    <td><span className="badge badge-status">{c.status}</span></td>
                                    <td style={{ textAlign: 'right' }}>
                                        <Link to={`/challenges/${c.challenge_id}`} className="btn btn-ghost" style={{ fontSize: 11, padding: '4px 10px', textDecoration: 'none' }}>
                                            Details →
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

// ─── Admin Dashboard ──────────────────────────────────────────────────────────
function AdminDashboard({ stats, recentChallenges, priorities }) {
    const getPriorityForChallenge = (id) => priorities.find(p => p.challenge_id === id);

    const statCards = stats ? [
        { icon: '🎯', value: stats.total_challenges, label: 'Total Challenges' },
        { icon: '🚀', value: stats.total_projects || 0, label: 'Projects' },
        { icon: '🎓', value: stats.total_heis, label: 'HEIs' },
        { icon: '👨‍🏫', value: stats.total_faculty, label: 'Faculty' },
        { icon: '👨‍🎓', value: stats.total_students, label: 'Students' },
        { icon: '🏭', value: stats.total_industries, label: 'Industries' },
        { icon: '📍', value: stats.districts, label: 'Districts' },
        { icon: '🔬', value: stats.domains, label: 'Domains' },
    ] : [];

    const pending = recentChallenges.filter(c => c.status === 'Submitted');

    return (
        <>
            <div className="stats-grid">
                {statCards.map((s, i) => (
                    <div className="stat-card" key={i}>
                        <div className="stat-icon">{s.icon}</div>
                        <div className="stat-value">{s.value}</div>
                        <div className="stat-label">{s.label}</div>
                    </div>
                ))}
            </div>

            {pending.length > 0 && (
                <>
                    <div className="page-header" style={{ marginTop: '8px' }}>
                        <h1 style={{ fontSize: '20px' }}>⏳ Pending Validation ({pending.length})</h1>
                        <p>Challenges awaiting your review</p>
                    </div>
                    <div className="table-wrap">
                        <table className="table">
                            <thead>
                                <tr><th>ID</th><th>Title</th><th>District</th><th>Domain</th><th>Priority</th><th>Action</th></tr>
                            </thead>
                            <tbody>
                                {pending.map((c) => {
                                    const p = getPriorityForChallenge(c.challenge_id);
                                    return (
                                        <tr key={c.challenge_id}>
                                            <td><span className="badge badge-status">{c.challenge_id}</span></td>
                                            <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{c.title}</td>
                                            <td>{c.district}</td>
                                            <td>{c.domain}</td>
                                            <td>{p ? <PriorityBadge score={p.priority_score} tier={p.tier} /> : '—'}</td>
                                            <td>
                                                <Link to="/validation" className="btn btn-primary" style={{ padding: '4px 10px', fontSize: '12px' }}>
                                                    Review →
                                                </Link>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </>
            )}

            <div style={{ marginTop: '16px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <Link to="/validation" className="btn btn-primary">🛡️ Full Validation Queue</Link>
                <Link to="/projects" className="btn btn-secondary">🚀 Projects</Link>
                <Link to="/analytics" className="btn btn-secondary">📈 Analytics</Link>
                <Link to="/challenges" className="btn btn-secondary">All Challenges</Link>
            </div>
        </>
    );
}

// ─── Main Dashboard Component ─────────────────────────────────────────────────
function Dashboard() {
    const { user } = useAuth();
    const [stats, setStats] = useState(null);
    const [recentChallenges, setRecentChallenges] = useState([]);
    const [priorities, setPriorities] = useState([]);
    const [loading, setLoading] = useState(true);

    const role = user?.role || 'Citizen';
    const isAdminOrGov = role === 'Admin' || role === 'Government';

    useEffect(() => {
        const fetches = [getStats(), getChallenges({ limit: 20 })];
        if (isAdminOrGov) fetches.push(axios.post(`${API}/api/priority/bulk`));

        Promise.all(fetches)
            .then(([statsRes, challengesRes, priorityRes]) => {
                setStats(statsRes.data);
                setRecentChallenges(challengesRes.data.slice(0, 20));
                if (priorityRes) setPriorities(priorityRes.data.results || []);
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [isAdminOrGov]);

    if (loading) return <div className="loading"><div className="spinner"></div> Loading dashboard...</div>;

    return (
        <>
            <div className="page-header">
                <h1>Dashboard</h1>
                <p>Welcome back, <strong style={{ color: 'var(--accent)' }}>{user?.full_name}</strong> — {role} view</p>
            </div>

            {role === 'Citizen' && <CitizenDashboard />}
            {(role === 'HEI' || role === 'Faculty' || role === 'Student') && <AcademicDashboard role={role} />}
            {role === 'Industry' && <IndustryDashboard />}
            {role === 'Government' && <GovDashboard stats={stats} recentChallenges={recentChallenges} priorities={priorities} />}
            {role === 'Admin' && <AdminDashboard stats={stats} recentChallenges={recentChallenges} priorities={priorities} />}
        </>
    );
}

export default Dashboard;
