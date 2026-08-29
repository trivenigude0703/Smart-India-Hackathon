"""
CSV Data Loader - Loads sample data from CSV files into the database.
Run this script once to populate the database with initial data.
"""
import os
import sys

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

import pandas as pd
from sqlalchemy.orm import Session
from database import engine, SessionLocal, init_db, Base
from models.models import Challenge, HEIProfile, FacultyExpertise, StudentSkill, IndustryProfile


DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")


def load_challenges(db: Session):
    """Load challenges from CSV."""
    filepath = os.path.join(DATA_DIR, "challenges.csv")
    if not os.path.exists(filepath):
        print(f"  ✗ File not found: {filepath}")
        return 0

    df = pd.read_csv(filepath)
    count = 0
    for _, row in df.iterrows():
        existing = db.query(Challenge).filter(Challenge.challenge_id == row["challenge_id"]).first()
        if not existing:
            challenge = Challenge(
                challenge_id=row["challenge_id"],
                title=row["title"],
                description=row["description"],
                district=row["district"],
                domain=row["domain"],
                severity=row["severity"],
                urgency=row["urgency"],
                affected_population=int(row["affected_population"]),
                status=row["status"],
            )
            db.add(challenge)
            count += 1
    db.commit()
    return count


def load_hei_profiles(db: Session):
    """Load HEI profiles from CSV."""
    filepath = os.path.join(DATA_DIR, "hei_profiles.csv")
    if not os.path.exists(filepath):
        print(f"  ✗ File not found: {filepath}")
        return 0

    df = pd.read_csv(filepath)
    count = 0
    for _, row in df.iterrows():
        existing = db.query(HEIProfile).filter(HEIProfile.hei_id == row["hei_id"]).first()
        if not existing:
            hei = HEIProfile(
                hei_id=row["hei_id"],
                name=row["name"],
                district=row["district"],
                research_domains=row["research_domains"],
                departments=row["departments"],
                technologies=row["technologies"],
            )
            db.add(hei)
            count += 1
    db.commit()
    return count


def load_faculty_expertise(db: Session):
    """Load faculty expertise from CSV."""
    filepath = os.path.join(DATA_DIR, "faculty_expertise.csv")
    if not os.path.exists(filepath):
        print(f"  ✗ File not found: {filepath}")
        return 0

    df = pd.read_csv(filepath)
    count = 0
    for _, row in df.iterrows():
        existing = db.query(FacultyExpertise).filter(FacultyExpertise.faculty_id == row["faculty_id"]).first()
        if not existing:
            faculty = FacultyExpertise(
                faculty_id=row["faculty_id"],
                hei_id=row["hei_id"],
                name=row["name"],
                department=row["department"],
                expertise=row["expertise"],
                technologies=row["technologies"],
            )
            db.add(faculty)
            count += 1
    db.commit()
    return count


def load_student_skills(db: Session):
    """Load student skills from CSV."""
    filepath = os.path.join(DATA_DIR, "student_skills.csv")
    if not os.path.exists(filepath):
        print(f"  ✗ File not found: {filepath}")
        return 0

    df = pd.read_csv(filepath)
    count = 0
    for _, row in df.iterrows():
        existing = db.query(StudentSkill).filter(StudentSkill.student_id == row["student_id"]).first()
        if not existing:
            student = StudentSkill(
                student_id=row["student_id"],
                hei_id=row["hei_id"],
                name=row["name"],
                department=row["department"],
                skills=row["skills"],
                interests=row["interests"],
            )
            db.add(student)
            count += 1
    db.commit()
    return count


def load_industry_profiles(db: Session):
    """Load industry profiles from CSV."""
    filepath = os.path.join(DATA_DIR, "industry_profiles.csv")
    if not os.path.exists(filepath):
        print(f"  ✗ File not found: {filepath}")
        return 0

    df = pd.read_csv(filepath)
    count = 0
    for _, row in df.iterrows():
        existing = db.query(IndustryProfile).filter(IndustryProfile.industry_id == row["industry_id"]).first()
        if not existing:
            industry = IndustryProfile(
                industry_id=row["industry_id"],
                name=row["name"],
                domain=row["domain"],
                technologies=row["technologies"],
                collaboration_types=row["collaboration_types"],
                location=row["location"],
            )
            db.add(industry)
            count += 1
    db.commit()
    return count


def load_all_data():
    """Load all CSV data into the database."""
    print("=" * 50)
    print("SIH Platform - Data Loader")
    print("=" * 50)

    # Initialize database tables
    print("\n→ Creating database tables...")
    init_db()
    print("  ✓ Tables created")

    # Load data
    db = SessionLocal()
    try:
        print("\n→ Loading challenges...")
        count = load_challenges(db)
        print(f"  ✓ Loaded {count} challenges")

        print("\n→ Loading HEI profiles...")
        count = load_hei_profiles(db)
        print(f"  ✓ Loaded {count} HEI profiles")

        print("\n→ Loading faculty expertise...")
        count = load_faculty_expertise(db)
        print(f"  ✓ Loaded {count} faculty records")

        print("\n→ Loading student skills...")
        count = load_student_skills(db)
        print(f"  ✓ Loaded {count} student records")

        print("\n→ Loading industry profiles...")
        count = load_industry_profiles(db)
        print(f"  ✓ Loaded {count} industry profiles")

        print("\n" + "=" * 50)
        print("✓ All data loaded successfully!")
        print("=" * 50)
    except Exception as e:
        print(f"\n✗ Error loading data: {e}")
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    load_all_data()
