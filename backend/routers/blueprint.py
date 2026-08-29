"""
Module 12 — AI Solution Blueprint
Generates a structured solution blueprint for a validated challenge using
its AI analysis + matching results. Rule-based — no external API needed.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models.models import Challenge, HEIProfile, FacultyExpertise, IndustryProfile
import re

router = APIRouter(prefix="/api/blueprint", tags=["Blueprint"])


# ── Domain-specific solution templates ──────────────────────────────────────

DOMAIN_SOLUTIONS = {
    "Agriculture": {
        "possible_causes": [
            "Lack of modern farming techniques and awareness",
            "Inadequate access to quality seeds, fertilizers, and equipment",
            "Dependence on monsoon rainfall with no irrigation infrastructure",
            "Poor market linkages leading to low income for farmers",
            "Soil degradation due to over-farming or chemical overuse",
        ],
        "proposed_solution": "Implement a precision agriculture system combining IoT soil sensors, weather data analytics, and a mobile advisory platform to provide real-time guidance to farmers.",
        "technologies": ["IoT sensors", "Mobile app (Android)", "Machine Learning", "GPS mapping", "Cloud data platform", "Remote sensing"],
        "implementation_steps": [
            "Conduct baseline survey of affected farming communities",
            "Deploy IoT soil/weather sensors across pilot villages",
            "Develop mobile advisory app with local language support",
            "Train farmers on tech usage via community workshops",
            "Integrate with government schemes (PM-KISAN, e-NAM)",
            "Pilot in 3 districts, collect impact data for 2 crop seasons",
            "Scale to full Jharkhand rollout with state government partnership",
        ],
        "pilot_plan": "3-month pilot across 5 villages in 2 districts, targeting 500 farmers. Measure yield improvements, income increase, and tech adoption rates.",
        "success_metrics": ["20% yield increase in pilot area", "500+ farmers onboarded on mobile app", "30% reduction in water usage", "15% income increase for participants"],
    },
    "Healthcare": {
        "possible_causes": [
            "Shortage of qualified healthcare professionals in rural areas",
            "Inadequate primary health infrastructure and equipment",
            "Low health literacy and awareness among communities",
            "Difficulty in reaching healthcare facilities due to poor connectivity",
            "Lack of data-driven disease surveillance systems",
        ],
        "proposed_solution": "Deploy a telemedicine and community health worker (CHW) digital platform enabling remote consultations, real-time patient tracking, and AI-assisted diagnosis for rural Jharkhand.",
        "technologies": ["Telemedicine app", "Electronic Health Records (EHR)", "AI diagnosis support", "SMS/IVR system", "Wearable health devices", "GIS mapping"],
        "implementation_steps": [
            "Map healthcare access gaps across target districts using GIS",
            "Train and deploy Community Health Workers with mobile devices",
            "Set up telemedicine centers at block-level PHCs",
            "Develop EHR system with Aadhaar-linked patient profiles",
            "Integrate AI symptom checker for triage support",
            "Run health camps for awareness and early registration",
            "Connect platform with state health mission (NHM Jharkhand)",
        ],
        "pilot_plan": "6-month pilot in 2 blocks of Ranchi and Khunti district covering 10,000 beneficiaries. Track consultation rates, disease detection, and referral success.",
        "success_metrics": ["1000+ teleconsultations per month", "40% reduction in travel for basic consultations", "90% patient satisfaction rate", "Health data coverage for 10,000+ citizens"],
    },
    "Education": {
        "possible_causes": [
            "High dropout rates due to economic pressures",
            "Lack of qualified teachers especially in STEM subjects",
            "Poor digital infrastructure in rural schools",
            "Language barriers and non-localized curriculum",
            "Insufficient support for first-generation learners",
        ],
        "proposed_solution": "Create a hybrid digital learning ecosystem combining offline-capable tablets with teacher training programs, vernacular content, and community learning centers.",
        "technologies": ["EdTech platform", "Offline-capable tablet app", "LMS (Moodle/custom)", "AI personalized learning", "Video content (vernacular)", "SMS attendance tracking"],
        "implementation_steps": [
            "Audit digital infrastructure in target schools",
            "Develop/curate vernacular educational content (Hindi, Santali, Ho)",
            "Set up community learning centers with solar-powered devices",
            "Train teachers in blended learning methodologies",
            "Deploy attendance and progress tracking system",
            "Engage parents via monthly community meetings",
            "Monitor learning outcomes with pre/post assessments",
        ],
        "pilot_plan": "4-month pilot across 20 government schools in 3 districts. Target 2000 students in grades 6-10. Assess attendance, learning outcomes, and dropout rates.",
        "success_metrics": ["15% reduction in dropout rate", "25% improvement in learning outcomes", "500 teachers trained", "2000 students with digital literacy skills"],
    },
    "Water Quality": {
        "possible_causes": [
            "Contamination from industrial effluents and mining runoff",
            "Lack of proper water treatment infrastructure",
            "Old and deteriorating pipeline networks",
            "High fluoride/arsenic levels in groundwater",
            "Open defecation near water sources",
        ],
        "proposed_solution": "Implement a real-time water quality monitoring network with IoT sensors, community-operated treatment plants, and a public dashboard for transparency.",
        "technologies": ["IoT water quality sensors", "Water treatment technology", "Mobile monitoring app", "Public dashboard", "GIS water mapping", "Laboratory testing kits"],
        "implementation_steps": [
            "Survey water sources and test contamination levels across district",
            "Deploy IoT sensors at key water points (borewells, rivers, tanks)",
            "Install community-managed water purification units",
            "Train local operators for maintenance",
            "Launch public water quality dashboard",
            "Integrate with Jal Jeevan Mission infrastructure",
            "Conduct quarterly water audits and report to district administration",
        ],
        "pilot_plan": "3-month pilot covering 20 villages with a target of providing clean water to 5000 households. Monitor contamination levels monthly.",
        "success_metrics": ["100% habitations with safe drinking water in pilot area", "50% reduction in waterborne diseases", "Real-time monitoring of 100 water points", "Community satisfaction > 85%"],
    },
    "Environment": {
        "possible_causes": [
            "Illegal mining and encroachment on forest land",
            "Inadequate waste management systems",
            "Industrial pollution from steel and coal sectors",
            "Deforestation and loss of biodiversity",
            "Lack of environmental monitoring and enforcement",
        ],
        "proposed_solution": "Establish a real-time environmental monitoring system using satellite imagery, ground sensors, and a citizen reporting platform for forest protection and pollution control.",
        "technologies": ["Satellite imagery (Sentinel-2)", "IoT pollution sensors", "Citizen reporting app", "GIS forest monitoring", "Drone surveillance", "AI change detection"],
        "implementation_steps": [
            "Map forest cover and pollution hotspots using satellite data",
            "Deploy ground-level air and water quality sensors",
            "Develop citizen reporting app for illegal activities",
            "Train forest department personnel in tech tools",
            "Establish rapid response protocol for violations",
            "Launch awareness campaign on environmental rights",
            "Submit monthly compliance reports to state PCB",
        ],
        "pilot_plan": "6-month pilot covering 500 sq km of forest area in Saranda. Measure deforestation rate, illegal incident reduction, and citizen engagement.",
        "success_metrics": ["30% reduction in illegal deforestation incidents", "Real-time monitoring of 200 sq km", "500+ citizen reporters registered", "Air quality index improvement in industrial zones"],
    },
    "Digital Infrastructure": {
        "possible_causes": [
            "Last-mile connectivity gaps in tribal and rural areas",
            "High cost of internet access for low-income communities",
            "Inadequate digital literacy among citizens",
            "Power supply issues affecting device usage",
            "Lack of local language digital content",
        ],
        "proposed_solution": "Deploy community Wi-Fi hotspots powered by solar energy with a digital literacy training program, creating connected village clusters across unserved blocks.",
        "technologies": ["Solar-powered Wi-Fi hotspots", "Mesh networking", "Digital literacy curriculum", "Community service kiosks", "Low-bandwidth optimized apps"],
        "implementation_steps": [
            "Survey connectivity gaps using telecom data and community surveys",
            "Identify suitable locations for solar-powered hotspots",
            "Install mesh network infrastructure across village clusters",
            "Establish digital mitras (volunteers) for community training",
            "Develop localized content for government services access",
            "Monitor bandwidth usage and adjust capacity",
            "Integrate with PMGDISHA and BharatNet",
        ],
        "pilot_plan": "3-month pilot connecting 10 villages in 2 blocks. Target 1000 households with internet access and 500 trained in digital literacy.",
        "success_metrics": ["1000 households with internet access", "80% digital literacy among pilot participants", "Government service adoption rate > 60%", "Uptime > 95%"],
    },
    "Employment": {
        "possible_causes": [
            "Skills mismatch between education and industry needs",
            "Lack of formal skill development infrastructure",
            "Low awareness of employment schemes and opportunities",
            "Limited local industry presence requiring migration",
            "Absence of entrepreneurship support ecosystems",
        ],
        "proposed_solution": "Create a skills-to-job matching platform linking trained youth with local industries and government schemes, supported by a network of skill development centers.",
        "technologies": ["Job matching platform", "Skills assessment app", "Employer portal", "Digital certificates (blockchain)", "Mentorship app", "Analytics dashboard"],
        "implementation_steps": [
            "Map skill gaps through employer surveys and youth assessments",
            "Establish or upgrade skill development centers in each block",
            "Develop platform connecting candidates with local employers",
            "Integrate with Jharkhand Skill Development Mission",
            "Launch entrepreneurship support track with MSME mentors",
            "Track placement outcomes for impact measurement",
            "Expand based on success data",
        ],
        "pilot_plan": "6-month pilot in Ranchi and East Singhbhum. Train 500 youth, place 300+ in jobs or self-employment.",
        "success_metrics": ["500 youth trained in high-demand skills", "300+ job placements", "50 micro-enterprises supported", "30% wage improvement for beneficiaries"],
    },
}

# Generic fallback template
GENERIC_SOLUTION = {
    "possible_causes": [
        "Institutional gaps and lack of coordinated response",
        "Inadequate data and evidence base for decision-making",
        "Resource and capacity constraints at local level",
        "Limited community awareness and participation",
        "Weak monitoring and accountability mechanisms",
    ],
    "proposed_solution": "Implement a data-driven, community-centric solution combining technology platforms, capacity building, and multi-stakeholder coordination to address the identified challenge.",
    "technologies": ["Digital platform", "Data analytics dashboard", "Mobile application", "Capacity building toolkit", "Monitoring system"],
    "implementation_steps": [
        "Conduct detailed needs assessment and stakeholder mapping",
        "Design technology solution based on community feedback",
        "Develop MVP and test with target beneficiaries",
        "Train local stakeholders for adoption",
        "Deploy at block level with government partnership",
        "Monitor outcomes and iterate based on data",
        "Scale to district/state level",
    ],
    "pilot_plan": "3-month pilot in 1-2 blocks with 500-1000 beneficiaries. Measure adoption, satisfaction, and outcome indicators.",
    "success_metrics": ["50% adoption among target population", "Measurable improvement in key indicators", "Positive stakeholder feedback", "System uptime > 95%"],
}


def _get_domain_template(domain: str) -> dict:
    for key in DOMAIN_SOLUTIONS:
        if key.lower() in domain.lower() or domain.lower() in key.lower():
            return DOMAIN_SOLUTIONS[key]
    return GENERIC_SOLUTION


def _format_team_requirements(challenge: Challenge, faculty_list: list, student_list: list) -> dict:
    return {
        "faculty_mentors": [
            {"name": f.name, "expertise": f.expertise.split(";")[0].strip() if f.expertise else "Domain Expert", "hei_id": f.hei_id}
            for f in faculty_list[:3]
        ],
        "student_team_size": "4-8 students",
        "suggested_roles": [
            "Team Lead / Project Manager",
            "Backend Developer",
            "Mobile/Frontend Developer",
            "Data Analyst",
            "Domain Specialist",
            "Community Liaison Officer",
        ],
        "skills_required": list(set(
            [s.strip() for f in faculty_list[:3] for s in (f.technologies or "").split(";") if s.strip()][:6]
        )) or ["Python", "Web Development", "Data Analysis", "Community Engagement"],
    }


@router.get("/{challenge_id}")
def get_blueprint(challenge_id: str, db: Session = Depends(get_db)):
    """Generate a comprehensive solution blueprint for an approved challenge."""
    challenge = db.query(Challenge).filter(Challenge.challenge_id == challenge_id).first()
    if not challenge:
        raise HTTPException(status_code=404, detail="Challenge not found")

    template = _get_domain_template(challenge.domain)

    # Pull matched resources for context
    from routers.matching import build_challenge_keywords, score_text, split_semicolon
    keywords = build_challenge_keywords(challenge)

    heis = db.query(HEIProfile).all()
    hei_scores = []
    for hei in heis:
        s, _ = score_text(f"{hei.research_domains} {hei.technologies}", keywords)
        if s > 0:
            hei_scores.append((s, hei))
    top_heis = [h for _, h in sorted(hei_scores, key=lambda x: x[0], reverse=True)[:3]]

    faculty_all = db.query(FacultyExpertise).all()
    fac_scores = []
    for fac in faculty_all:
        s, _ = score_text(f"{fac.expertise} {fac.technologies}", keywords)
        if s > 0:
            fac_scores.append((s, fac))
    top_faculty = [f for _, f in sorted(fac_scores, key=lambda x: x[0], reverse=True)[:5]]

    industry_all = db.query(IndustryProfile).all()
    ind_scores = []
    for ind in industry_all:
        s, _ = score_text(f"{ind.domain} {ind.technologies}", keywords)
        if s > 0:
            ind_scores.append((s, ind))
    top_industry = [i for _, i in sorted(ind_scores, key=lambda x: x[0], reverse=True)[:3]]

    team_req = _format_team_requirements(challenge, top_faculty, [])

    return {
        "challenge": {
            "challenge_id": challenge.challenge_id,
            "title": challenge.title,
            "domain": challenge.domain,
            "district": challenge.district,
            "severity": challenge.severity,
            "urgency": challenge.urgency,
            "affected_population": challenge.affected_population,
            "status": challenge.status,
        },
        "blueprint": {
            "problem_definition": f"The challenge '{challenge.title}' in {challenge.district} district represents a {challenge.severity.lower()}-severity {challenge.domain.lower()} problem affecting approximately {challenge.affected_population:,} people. Immediate {challenge.urgency.lower()}-urgency response is required.",
            "possible_causes": template["possible_causes"],
            "proposed_solution": template["proposed_solution"],
            "technologies_required": template["technologies"],
            "team_requirements": team_req,
            "implementation_steps": template["implementation_steps"],
            "pilot_plan": template["pilot_plan"],
            "success_metrics": template["success_metrics"],
            "estimated_timeline": "12-18 months (3-month pilot + 6-month scale + 3-month evaluation)",
            "estimated_budget_range": "₹25 Lakhs – ₹1.5 Crore (depending on scale)",
        },
        "recommended_resources": {
            "heis": [
                {
                    "hei_id": h.hei_id,
                    "name": h.name,
                    "district": h.district,
                    "key_domains": split_semicolon(h.research_domains)[:3],
                }
                for h in top_heis
            ],
            "faculty": [
                {
                    "faculty_id": f.faculty_id,
                    "name": f.name,
                    "expertise": f.expertise.split(";")[0].strip() if f.expertise else "Domain Expert",
                    "hei_id": f.hei_id,
                    "technologies": split_semicolon(f.technologies)[:3],
                }
                for f in top_faculty[:4]
            ],
            "industry_partners": [
                {
                    "industry_id": i.industry_id,
                    "name": i.name,
                    "domain": i.domain,
                    "collaboration_types": split_semicolon(i.collaboration_types)[:2],
                }
                for i in top_industry
            ],
        },
    }
