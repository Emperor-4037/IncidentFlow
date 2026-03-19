"""
Seed script to create a default admin user for initial setup.
Run: python seed.py
"""
import asyncio
from core.database import AsyncSessionLocal
from core.security import get_password_hash
from models.user import User, UserRole
from sqlalchemy import select


async def seed():
    async with AsyncSessionLocal() as db:
        # Check if admin already exists
        result = await db.execute(select(User).where(User.email == "admin@incidentflow.io"))
        existing = result.scalar_one_or_none()
        if existing:
            print("Admin user already exists. Skipping seed.")
            return

        admin = User(
            email="admin@incidentflow.io",
            full_name="Admin User",
            hashed_password=get_password_hash("Admin1234!"),
            role=UserRole.ADMIN,
        )
        db.add(admin)

        responder = User(
            email="responder@incidentflow.io",
            full_name="On-Call Responder",
            hashed_password=get_password_hash("Responder1234!"),
            role=UserRole.RESPONDER,
        )
        db.add(responder)

        await db.commit()
        print("Seeded admin@incidentflow.io / Admin1234!")
        print("Seeded responder@incidentflow.io / Responder1234!")


if __name__ == "__main__":
    asyncio.run(seed())
