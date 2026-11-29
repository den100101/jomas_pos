"""
One-time update of the existing database for the cancel-order feature.
Adds the new columns if they are missing; safe to run more than once.

Run this BEFORE pushing the new code:   python migrate.py
(It uses the same DB settings as the app, so point your .env at the live database.)
"""
from sqlalchemy import inspect, text

from app import app
from models import db

NEW_COLUMNS = {
    "order_items": [
        ("product_id", "INT NULL"),  # which menu item was sold (needed to restore stock)
    ],
    "orders": [
        ("cancelled_at", "DATETIME NULL"),
        ("cancelled_by", "VARCHAR(120) NULL"),
        ("cancel_reason", "VARCHAR(255) NULL"),
    ],
}

with app.app_context():
    db.create_all()
    inspector = inspect(db.engine)
    product_columns = {col["name"] for col in inspector.get_columns("products")}
    if "is_active" not in product_columns:
        db.session.execute(text("ALTER TABLE products ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT TRUE"))
        print("Added products.is_active")
    else:
        print("products.is_active already exists - skipped")

    inspector = inspect(db.engine)
    for table, columns in NEW_COLUMNS.items():
        existing = {col["name"] for col in inspector.get_columns(table)}
        for name, definition in columns:
            if name in existing:
                print(f"{table}.{name} already exists - skipped")
            else:
                db.session.execute(text(f"ALTER TABLE {table} ADD COLUMN {name} {definition}"))
                print(f"Added {table}.{name}")
    db.session.commit()
    print("Done.")