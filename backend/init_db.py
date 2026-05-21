#!/usr/bin/env python3
"""
Database initialization script
Creates tables and default admin user
"""

from app.core.database import engine, SessionLocal, Base
from app.models.models import User, UserRole
from app.core.security import get_password_hash

def init_database():
    """Initialize database with tables and default admin user"""
    
    # Create all tables
    Base.metadata.create_all(bind=engine)
    print("✅ Database tables created")
    
    # Create default admin user
    db = SessionLocal()
    try:
        # Check if admin user already exists
        admin_user = db.query(User).filter(User.email == "admin@example.com").first()
        
        if not admin_user:
            admin_user = User(
                email="admin@example.com",
                hashed_password=get_password_hash("admin123"),
                full_name="System Administrator",
                role=UserRole.ADMIN,
                is_active=True
            )
            db.add(admin_user)
            db.commit()
            print("✅ Default admin user created")
            print("   Email: admin@example.com")
            print("   Password: admin123")
        else:
            print("ℹ️  Admin user already exists")
            
    except Exception as e:
        print(f"❌ Error creating admin user: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    init_database()