import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const API = 'http://localhost:8000';

function HEIs() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [toastMessage, setToastMessage] = useState('');

    const defaultGovSelectedHEIs = [
        {
            hei_id: 'HEI-001',
            name: 'Birla Institute of Technology (BIT) Mesra',
            district: 'Ranchi',
            type: 'State Selected Premier HEI',
            government_assigned_challenges: [
                {
                    id: 'PRJ-17926',
                    title: 'Water shortage and quality degradation in rural village',
                    domain: 'Water Resources & IoT Filtration',
                    status: 'Government Selected & Active',
                    matched_industries: [
                        {
                            id: 'IND-901',
                            name: 'Tata Steel R&D Division',
                            domain: 'Water Treatment & Smart Sensors',
                            district: 'Jamshedpur',
                            match_score: '96% AI Match',
                            expertise: 'IoT Water Sensors, Filtration Tech & Heavy Metal Extraction',
                            ai_rationale: '96% semantic alignment for IoT filtration micro-units and field sampling protocols.'
                        },
                        {
                            id: 'IND-902',
                            name: 'Jindal Energy & Power Tech',
                            domain: 'Renewable Power & Field Microgrids',
                            district: 'Ranchi',
                            match_score: '92% AI Match',
                            expertise: 'Solar Pump Microgrids & Battery Backup Storage',
                            ai_rationale: '92% technical match for powering off-grid rural water pumping infrastructure.'
                        }
                    ],
                    suitable_faculty: [
                        { faculty_id: 'F001', name: 'Dr. Rajesh Kumar', department: 'Civil & Environmental Eng', hei_name: 'BIT Mesra', role: 'Lead Researcher - Water Sensors', expertise: 'Water Quality Sensors & Desalination' },
                        { faculty_id: 'F002', name: 'Dr. S. K. Gupta', department: 'Electrical & IoT Systems', hei_name: 'BIT Mesra', role: 'Co-Investigator - Embedded Firmware', expertise: 'Microcontroller IoT Telemetry' },
                        { faculty_id: 'F004', name: 'Prof. Priya Sharma', department: 'Chemical Engineering', hei_name: 'BIT Mesra', role: 'Research Specialist - Membrane Filters', expertise: 'Polymer Membranes & Nanofiltration' }
                    ]
                },
                {
                    id: 'PRJ-88910',
                    title: 'IoT Micro-Telemetry for Tribal Agriculture & Weather Alerts',
                    domain: 'Agri-Tech & Weather Sensors',
                    status: 'Government Selected',
                    matched_industries: [
                        {
                            id: 'IND-905',
                            name: 'Adani Agri Logistics Division',
                            domain: 'Agri Storage & Sensor Networks',
                            district: 'Ranchi',
                            match_score: '94% AI Match',
                            expertise: 'Smart Grain Silos & Micro Weather Telemetry',
                            ai_rationale: '94% match for weather sensor deployments.'
                        }
                    ],
                    suitable_faculty: [
                        { faculty_id: 'F002', name: 'Dr. S. K. Gupta', department: 'Electrical & IoT Systems', hei_name: 'BIT Mesra', role: 'Lead Researcher', expertise: 'Microcontroller IoT Telemetry' }
                    ]
                }
            ]
        },
        {
            hei_id: 'HEI-002',
            name: 'IIT (ISM) Dhanbad',
            district: 'Dhanbad',
            type: 'State Selected Mining & Geo-Tech HEI',
            government_assigned_challenges: [
                {
                    id: 'PRJ-40281',
                    title: 'Soil Erosion Control & Bio-Engineering in Mining Zones',
                    domain: 'Bio-Engineering & Mining Rehabilitation',
                    status: 'Government Selected & Deployed',
                    matched_industries: [
                        {
                            id: 'IND-903',
                            name: 'Coal India Environmental Labs',
                            domain: 'Soil Erosion Control & Bio-Shielding',
                            district: 'Dhanbad',
                            match_score: '95% AI Match',
                            expertise: 'Bio-Engineering Shields & Phytoremediation Tech',
                            ai_rationale: '95% alignment for mine slope stabilization and vegetative bio-shielding.'
                        }
                    ],
                    suitable_faculty: [
                        { faculty_id: 'F003', name: 'Dr. Ananya Roy', department: 'Mining & Environmental Eng', hei_name: 'IIT ISM Dhanbad', role: 'Lead Researcher - Geotextiles', expertise: 'Bio-Engineering Slope Stabilization' },
                        { faculty_id: 'F005', name: 'Dr. Bikash Verma', department: 'Applied Geophysics', hei_name: 'IIT ISM Dhanbad', role: 'Research Scientist - Soil Mechanics', expertise: 'Mine Pit Stability Analysis' }
                    ]
                }
            ]
        },
        {
            hei_id: 'HEI-003',
            name: 'NIT Jamshedpur',
            district: 'East Singhbhum',
            type: 'State Selected Renewable Energy HEI',
            government_assigned_challenges: [
                {
                    id: 'PRJ-59201',
                    title: 'Smart Agricultural Micro-Grid & Cold Storage',
                    domain: 'Renewable Microgrids & Cold Chain',
                    status: 'Government Selected & Active',
                    matched_industries: [
                        {
                            id: 'IND-904',
                            name: 'Adani Agri Logistics Division',
                            domain: 'Solar Cold Chain & Micro Storage',
                            district: 'Ranchi',
                            match_score: '94% AI Match',
                            expertise: 'Thermal Storage Batteries & Rural Supply Chain Micro-Units',
                            ai_rationale: '94% match for decentralizing solar-assisted cold rooms in tribal farming belts.'
                        }
                    ],
                    suitable_faculty: [
                        { faculty_id: 'F006', name: 'Prof. S. K. Gupta', department: 'Electrical Engineering', hei_name: 'NIT Jamshedpur', role: 'Lead Researcher - Microgrids', expertise: 'Solar Microgrids & Power Electronics' },
                        { faculty_id: 'F007', name: 'Dr. Neha Singh', department: 'Mechanical & Thermal Systems', hei_name: 'NIT Jamshedpur', role: 'Co-Investigator - Cold Rooms', expertise: 'Phase Change Material Cooling' }
                    ]
                }
            ]
        },
        {
            hei_id: 'HEI-004',
            name: 'Dumka Engineering College',
            district: 'Dumka',
            type: 'State Selected Rural Development HEI',
            government_assigned_challenges: [
                {
                    id: 'PRJ-77102',
                    title: 'Solar Water Pumping & Decentralized Purification Units',
                    domain: 'Clean Water & Solar Pumps',
                    status: 'Government Selected',
                    matched_industries: [
                        {
                            id: 'IND-902',
                            name: 'Jindal Energy & Power Tech',
                            domain: 'Renewable Power & Field Microgrids',
                            district: 'Ranchi',
                            match_score: '91% AI Match',
                            expertise: 'Solar Pump Microgrids',
                            ai_rationale: '91% match for solar water pumping in Santhal Pargana tribal villages.'
                        }
                    ],
                    suitable_faculty: [
                        { faculty_id: 'F008', name: 'Dr. Amit Hembrom', department: 'Rural Technology', hei_name: 'Dumka Eng College', role: 'Lead Researcher', expertise: 'Solar Micro-Pumps' }
                    ]
                }
            ]
        }
    ];

    const [heisList, setHeisList] = useState(defaultGovSelectedHEIs);
    const [selectedHEI, setSelectedHEI] = useState(defaultGovSelectedHEIs[0]);
    const [selectedChallenge, setSelectedChallenge] = useState(defaultGovSelectedHEIs[0].government_assigned_challenges[0]);

    // Load persisted selected leads
    const [selectedLeads, setSelectedLeads] = useState(() => {
        const saved = localStorage.getItem('sih_hei_selected_leads');
        if (saved) {
            try { return JSON.parse(saved); } catch (e) { }
        }
        return {
            'PRJ-17926': 'F001',
            'PRJ-40281': 'F003',
            'PRJ-59201': 'F006'
        };
    });

    // Load persisted collaboration requests
    const [requestedIndustries, setRequestedIndustries] = useState(() => {
        const saved = localStorage.getItem('sih_hei_requested_industries');
        if (saved) {
            try { return JSON.parse(saved); } catch (e) { }
        }
        return {};
    });

    useEffect(() => {
        loadAssignedHEIsAndChallenges();
    }, []);

    const loadAssignedHEIsAndChallenges = async () => {
        try {
            // Read live Government assignments from localStorage
            const govAssignmentsGlobal = JSON.parse(localStorage.getItem('sih_gov_assignments_global') || '[]');

            if (govAssignmentsGlobal.length > 0) {
                const heiMap = new Map();

                // 1. Add default HEIs
                defaultGovSelectedHEIs.forEach(h => heiMap.set(h.name.toLowerCase(), { ...h }));

                // 2. Process all Government assigned challenges dynamically
                govAssignmentsGlobal.forEach(item => {
                    const heiName = item.hei_name || 'Government Selected Institution';
                    const heiKey = heiName.toLowerCase();
                    const challengeObj = {
                        id: item.challenge_id || item.id || 'PRJ-GOV-' + Math.floor(100 + Math.random() * 900),
                        title: item.title || 'Government Assigned Challenge',
                        domain: item.domain || 'State Priority Challenge',
                        status: 'Government Selected & Active',
                        matched_industries: item.matched_industries || [
                            {
                                id: 'IND-901',
                                name: 'Tata Steel R&D Division',
                                domain: 'Water Treatment & Smart Sensors',
                                district: 'Jamshedpur',
                                match_score: '96% AI Match',
                                expertise: 'IoT Water Sensors & Purification Tech',
                                ai_rationale: '96% semantic alignment for technological deployment.'
                            },
                            {
                                id: 'IND-902',
                                name: 'Jindal Energy & Power Tech',
                                domain: 'Renewable Power & Field Microgrids',
                                district: 'Ranchi',
                                match_score: '92% AI Match',
                                expertise: 'Solar Pump Microgrids',
                                ai_rationale: '92% technical match for off-grid infrastructure.'
                            }
                        ],
                        suitable_faculty: item.suitable_faculty || [
                            { faculty_id: 'F001', name: 'Dr. Rajesh Kumar', department: 'Civil & Environmental Eng', hei_name: heiName, role: 'Lead Researcher', expertise: 'Environmental Sensors' },
                            { faculty_id: 'F003', name: 'Dr. Ananya Roy', department: 'Mining & Environmental Eng', hei_name: heiName, role: 'Co-Investigator', expertise: 'Geotechnical Systems' }
                        ]
                    };

                    if (heiMap.has(heiKey)) {
                        const existingHei = heiMap.get(heiKey);
                        const existsChal = existingHei.government_assigned_challenges.some(c => c.id === challengeObj.id);
                        if (!existsChal) {
                            existingHei.government_assigned_challenges = [challengeObj, ...existingHei.government_assigned_challenges];
                        }
                    } else {
                        // Create brand new Institution card dynamically
                        heiMap.set(heiKey, {
                            hei_id: item.hei_id || 'HEI-' + Math.floor(100 + Math.random() * 900),
                            name: heiName,
                            district: item.district || 'Jharkhand',
                            type: 'State Selected Premier HEI',
                            government_assigned_challenges: [challengeObj]
                        });
                    }
                });

                const dynamicHEIsList = Array.from(heiMap.values());
                setHeisList(dynamicHEIsList);
                setSelectedHEI(dynamicHEIsList[0]);
                if (dynamicHEIsList[0].government_assigned_challenges.length > 0) {
                    setSelectedChallenge(dynamicHEIsList[0].government_assigned_challenges[0]);
                }
            }
        } catch (err) {
            console.error('Error loading HEI assignments:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleSelectHEI = (hei) => {
        setSelectedHEI(hei);
        if (hei.government_assigned_challenges && hei.government_assigned_challenges.length > 0) {
            setSelectedChallenge(hei.government_assigned_challenges[0]);
        }
    };

    const handleSelectChallenge = (chal) => {
        setSelectedChallenge(chal);
    };

    const handleSelectLeadFaculty = async (facId, facName, problemId) => {
        const updatedLeads = { ...selectedLeads, [problemId]: facId };
        setSelectedLeads(updatedLeads);
        localStorage.setItem('sih_hei_selected_leads', JSON.stringify(updatedLeads));

        // Save full faculty appointment object for Faculty Portal across logins!
        const activeFacObj = currentFaculty.find(f => f.faculty_id === facId);
        const chalTitle = selectedChallenge?.title || selectedHEI?.government_assigned_challenges?.find(p => p.id === problemId)?.title || 'State Priority Challenge';
        const existingAppointed = JSON.parse(localStorage.getItem('sih_appointed_faculty_global') || '[]');
        const newAppointment = {
            faculty_id: facId,
            name: facName,
            department: activeFacObj?.department || 'Engineering & Research',
            hei_name: selectedHEI?.name || 'BIT Mesra',
            assigned_challenge_id: problemId,
            assigned_challenge_title: chalTitle,
            role: 'HEI Appointed Lead Faculty Mentor',
            appointed_at: new Date().toISOString()
        };
        const filteredAppointed = existingAppointed.filter(item => item.assigned_challenge_id !== problemId);
        const updatedList = [newAppointment, ...filteredAppointed];
        localStorage.setItem('sih_appointed_faculty_global', JSON.stringify(updatedList));
        localStorage.setItem('sih_latest_lead_faculty', JSON.stringify(newAppointment));

        try {
            await axios.patch(`${API}/api/projects/${problemId}/resources`, {
                lead_faculty_id: facId
            }).catch(() => { });
        } catch (e) { }

        setToastMessage(`⭐ ${facName} appointed as Lead Faculty Mentor for ${problemId}! Saved across logins.`);
        setTimeout(() => setToastMessage(''), 5000);
    };

    const handleSendIndustryRequest = async (indId, indName, problemTitle) => {
        const updated = { ...requestedIndustries, [indId]: true };
        setRequestedIndustries(updated);
        localStorage.setItem('sih_hei_requested_industries', JSON.stringify(updated));

        // Save to shared global localStorage for Industry Portal across logins!
        const globalReqs = JSON.parse(localStorage.getItem('sih_collaboration_requests_global') || '[]');
        const leadFacId = selectedLeads[selectedChallenge?.id];
        const activeLeadObj = currentFaculty.find(f => f.faculty_id === leadFacId) || currentFaculty[0];

        const newReqItem = {
            id: 'REQ-LIVE-' + Date.now(),
            project_id: selectedChallenge?.id || 'PRJ-17926',
            project_title: problemTitle || selectedChallenge?.title || 'State Challenge',
            hei_name: selectedHEI?.name || 'BIT Mesra',
            faculty_lead: activeLeadObj?.name || 'Dr. Rajesh Kumar',
            industry_name: indName,
            message: `Government Selected HEI (${selectedHEI?.name || 'BIT Mesra'}) requests Industry R&D Partnership on ${problemTitle}.`,
            status: 'Pending',
            created_at: new Date().toISOString().split('T')[0]
        };
        const filteredReqs = globalReqs.filter(r => !(r.industry_name === indName && r.project_id === newReqItem.project_id));
        const updatedReqsList = [newReqItem, ...filteredReqs];
        localStorage.setItem('sih_collaboration_requests_global', JSON.stringify(updatedReqsList));

        try {
            await axios.post(`${API}/api/collaboration-requests/`, newReqItem).catch(() => { });
        } catch (e) {
            console.error(e);
        }

        setToastMessage(`📩 New collaboration request sent to ${indName}! Transmitted live to Industry Portal.`);
        setTimeout(() => setToastMessage(''), 5000);
    };

    if (loading) return <div className="loading"><div className="spinner" /> Loading Government Selected Institutions...</div>;

    const currentHEI = selectedHEI || heisList[0];
    const currentChallenge = selectedChallenge || currentHEI.government_assigned_challenges[0];
    const currentFaculty = currentChallenge.suitable_faculty || currentHEI.government_assigned_challenges[0].suitable_faculty || [];
    const currentIndustries = currentChallenge.matched_industries || currentHEI.government_assigned_challenges[0].matched_industries || [];
    const activeLeadId = selectedLeads[currentChallenge.id];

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
                <h1>🏛️ Higher Education Institutions (HEIs) Portal</h1>
                <p>Government-selected Higher Education Institutions assigned to solve state priority challenges. Select an institution to appoint lead faculty mentors and request industry R&D collaborations.</p>
            </div>

            {/* ── 1. Government Selected Institutions Grid ONLY ── */}
            <div style={{ marginBottom: 36 }}>
                <div style={{ fontSize: 12, color: '#a78bfa', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 16 }}>
                    🏛️ Institutions Selected by Government to Solve State Challenges ({heisList.length})
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 18 }}>
                    {heisList.map(hei => {
                        const isSelected = currentHEI.hei_id === hei.hei_id;
                        return (
                            <div
                                key={hei.hei_id}
                                onClick={() => handleSelectHEI(hei)}
                                style={{
                                    background: isSelected
                                        ? 'linear-gradient(135deg, rgba(167,139,250,0.2) 0%, rgba(56,189,248,0.2) 100%)'
                                        : 'var(--bg-card)',
                                    border: isSelected ? '2px solid #a78bfa' : '1px solid var(--border)',
                                    borderRadius: 18,
                                    padding: '22px 24px',
                                    cursor: 'pointer',
                                    transition: 'all 0.25s ease',
                                    boxShadow: isSelected ? '0 8px 25px rgba(167,139,250,0.25)' : '0 4px 15px rgba(0,0,0,0.12)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between',
                                    gap: 16
                                }}
                            >
                                <div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                                        <span className="badge badge-status" style={{ background: '#a78bfa22', color: '#a78bfa', fontSize: 11 }}>
                                            {hei.hei_id}
                                        </span>
                                        <span style={{ fontSize: 11, color: '#10b981', fontWeight: 700, background: '#10b98122', padding: '4px 12px', borderRadius: 12, border: '1px solid #10b98144' }}>
                                            ✓ Government Selected HEI
                                        </span>
                                    </div>

                                    <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
                                        🏛️ {hei.name}
                                    </h3>

                                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>
                                        District: <strong>{hei.district}</strong> · {hei.type}
                                    </div>

                                    <div style={{ background: 'var(--bg-glass)', padding: '12px 14px', borderRadius: 10, border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                                        <div style={{ fontSize: 11.5, color: 'var(--accent)', fontWeight: 700 }}>
                                            🎯 Government Assigned Problem:
                                        </div>
                                        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35 }}>
                                            {hei.government_assigned_challenges[0]?.title}
                                        </div>
                                    </div>
                                </div>

                                <button
                                    className="btn btn-primary"
                                    onClick={(e) => { e.stopPropagation(); handleSelectHEI(hei); }}
                                    style={{
                                        width: '100%',
                                        fontSize: 13,
                                        padding: '10px 16px',
                                        background: isSelected ? 'var(--accent)' : 'linear-gradient(135deg, #a78bfa 0%, #3b82f6 100%)',
                                        borderColor: isSelected ? 'var(--accent)' : '#a78bfa',
                                        fontWeight: 700
                                    }}
                                >
                                    {isSelected ? '✓ Selected to Solve Challenge' : '🔍 Select Institution to Solve Challenge →'}
                                </button>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* ── 2. Assigned Problems for Selected Institution ── */}
            <div style={{
                background: 'linear-gradient(135deg, rgba(167,139,250,0.15) 0%, rgba(56,189,248,0.15) 100%)',
                border: '1.5px solid rgba(167,139,250,0.4)',
                borderRadius: 18,
                padding: '24px 28px',
                marginBottom: 32,
                boxShadow: '0 8px 25px rgba(0,0,0,0.18)'
            }}>
                <span className="badge badge-status" style={{ background: '#a78bfa22', color: '#a78bfa', fontSize: 12, padding: '4px 12px' }}>
                    🏛️ Selected Institution: {currentHEI.name} ({currentHEI.district})
                </span>

                <h2 style={{ fontSize: 19, color: 'var(--text-primary)', marginTop: 10, marginBottom: 12, fontWeight: 700 }}>
                    Government Assigned Problem Statement:
                </h2>

                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                    {currentHEI.government_assigned_challenges.map(chal => {
                        const isChalActive = currentChallenge.id === chal.id;
                        return (
                            <div
                                key={chal.id}
                                onClick={() => handleSelectChallenge(chal)}
                                style={{
                                    background: isChalActive ? 'var(--accent)' : 'var(--bg-card)',
                                    color: isChalActive ? '#fff' : 'var(--text-primary)',
                                    border: isChalActive ? '1px solid var(--accent)' : '1px solid var(--border)',
                                    borderRadius: 12,
                                    padding: '12px 18px',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s ease',
                                    fontWeight: 600,
                                    fontSize: 13,
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 10
                                }}
                            >
                                <span>🎯</span>
                                <div>
                                    <div style={{ fontSize: 11, opacity: 0.85 }}>{chal.id}</div>
                                    <div style={{ fontSize: 13, fontWeight: 700 }}>{chal.title}</div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* ── 3. Suitable Faculty Members in Selected Institution ── */}
            <div style={{ marginBottom: 40 }}>
                <div style={{ fontSize: 12, color: '#a78bfa', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 14 }}>
                    👨‍🏫 Suitable Faculty Members in {currentHEI.name} ({currentFaculty.length})
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 18 }}>
                    {currentFaculty.map(fac => {
                        const isLead = activeLeadId === fac.faculty_id;
                        return (
                            <div
                                key={fac.faculty_id}
                                style={{
                                    background: isLead
                                        ? 'linear-gradient(135deg, rgba(16,185,129,0.14) 0%, rgba(56,189,248,0.14) 100%)'
                                        : 'var(--bg-card)',
                                    border: isLead ? '2px solid #10b981' : '1px solid var(--border)',
                                    borderRadius: 16,
                                    padding: '22px 24px',
                                    boxShadow: isLead ? '0 8px 25px rgba(16,185,129,0.2)' : '0 4px 15px rgba(0,0,0,0.12)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between',
                                    gap: 14
                                }}
                            >
                                <div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                                        <span className="badge badge-status" style={{ background: '#a78bfa22', color: '#a78bfa', fontSize: 11 }}>
                                            {fac.faculty_id}
                                        </span>
                                        <span style={{
                                            fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 12,
                                            background: isLead ? '#10b98122' : '#f59e0b22',
                                            color: isLead ? '#10b981' : '#f59e0b',
                                            border: `1px solid ${isLead ? '#10b98144' : '#f59e0b44'}`
                                        }}>
                                            {isLead ? '⭐ Appointed Lead Faculty' : '👨‍🏫 Suitable Researcher'}
                                        </span>
                                    </div>

                                    <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 4px 0' }}>
                                        👨‍🏫 {fac.name}
                                    </h3>

                                    <div style={{ fontSize: 13, color: '#38bdf8', fontWeight: 600, marginBottom: 8 }}>
                                        {fac.department}
                                    </div>

                                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', background: 'var(--bg-glass)', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)', lineHeight: 1.4, marginBottom: 8 }}>
                                        Specialization: <em>{fac.expertise}</em>
                                    </div>
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                    <button
                                        className="btn btn-primary"
                                        onClick={() => handleSelectLeadFaculty(fac.faculty_id, fac.name, currentChallenge.id)}
                                        disabled={isLead}
                                        style={{
                                            width: '100%',
                                            fontSize: 13,
                                            padding: '10px 16px',
                                            background: isLead ? '#10b981' : 'linear-gradient(135deg, #f59e0b 0%, #10b981 100%)',
                                            borderColor: isLead ? '#10b981' : '#f59e0b',
                                            fontWeight: 700
                                        }}
                                    >
                                        {isLead ? '✓ Appointed Official Lead Faculty' : '⭐ Select as Lead Faculty Mentor'}
                                    </button>

                                    {isLead && (
                                        <button
                                            className="btn btn-secondary"
                                            onClick={() => navigate(`/faculty/${fac.faculty_id}`)}
                                            style={{ width: '100%', fontSize: 12.5, padding: '8px 14px' }}
                                        >
                                            👨‍🎓 Open Lead Faculty Workspace →
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* ── 4. AI Matched Suitable Industries for Selected Challenge ── */}
            <div style={{
                background: 'linear-gradient(135deg, rgba(16,185,129,0.12) 0%, rgba(56,189,248,0.12) 100%)',
                border: '1.5px solid rgba(16,185,129,0.4)',
                borderRadius: 18,
                padding: '28px 32px',
                boxShadow: '0 12px 35px rgba(0,0,0,0.25)'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
                    <div>
                        <span className="badge badge-status" style={{ background: '#10b98122', color: '#10b981', border: '1px solid #10b98144', fontSize: 12, padding: '4px 12px' }}>
                            🤖 AI Industry Collaboration Engine
                        </span>
                        <h2 style={{ fontSize: 20, color: 'var(--text-primary)', marginTop: 8, marginBottom: 4, fontWeight: 700 }}>
                            AI Recommended Industry Partners for {currentChallenge.id}
                        </h2>
                        <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                            Selected Problem: <strong>{currentChallenge.title}</strong>
                        </div>
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 18 }}>
                    {currentIndustries.map(ind => {
                        const isRequested = requestedIndustries[ind.id];
                        return (
                            <div
                                key={ind.id}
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
                                        <span className="badge badge-status" style={{ fontSize: 11 }}>{ind.id}</span>
                                        <span style={{ fontSize: 11, fontWeight: 700, background: '#10b98122', color: '#10b981', padding: '3px 10px', borderRadius: 12, border: '1px solid #10b98144' }}>
                                            {ind.match_score}
                                        </span>
                                    </div>

                                    <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 4px 0' }}>
                                        🏭 {ind.name}
                                    </h3>

                                    <div style={{ fontSize: 13, color: 'var(--accent)', fontWeight: 600, marginBottom: 6 }}>
                                        {ind.domain} · {ind.district}
                                    </div>

                                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', background: 'var(--bg-glass)', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)', lineHeight: 1.4, marginBottom: 8 }}>
                                        <strong>R&D Rationale:</strong> {ind.ai_rationale}
                                    </div>
                                </div>

                                <button
                                    className="btn btn-primary"
                                    disabled={isRequested}
                                    onClick={() => handleSendIndustryRequest(ind.id, ind.name, currentChallenge.title)}
                                    style={{
                                        width: '100%',
                                        fontSize: 13,
                                        padding: '10px 16px',
                                        background: isRequested ? '#10b981' : 'linear-gradient(135deg, #10b981 0%, #3b82f6 100%)',
                                        borderColor: isRequested ? '#10b981' : '#10b981',
                                        fontWeight: 700
                                    }}
                                >
                                    {isRequested ? '✓ Collaboration Request Sent' : '📩 Send Collaboration Request to Industry'}
                                </button>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

export default HEIs;
