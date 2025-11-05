#!/usr/bin/env python3
"""
Database initialization script
Run this to create/reset the database locally
"""
from app.database import init_db
from app.models import User, Event, SwapRequest

if __name__ == "__main__":
    print("Initializing database...")
    init_db()
    print("Database initialized successfully!")
    print("Database file: slotswapper.db")
    print("\nYou can now start the server with:")
    print("  uvicorn app.main:app --reload")

