from pathlib import Path
import shutil

import pytest
from sqlalchemy import create_engine, inspect, text

from app.migrations import upgrade_database
from migrations.baseline_models import Base as BaselineBase


def test_new_database_is_created_and_versioned(tmp_path):
    engine = create_engine(f"sqlite:///{tmp_path / 'new.db'}")
    with engine.begin() as conn:
        upgrade_database(conn)
        assert set(BaselineBase.metadata.tables).issubset(inspect(conn).get_table_names())
        assert conn.execute(text("SELECT version_num FROM alembic_version")).scalar_one() == "0001"
        upgrade_database(conn)


def test_existing_database_preserves_data_and_applies_future_revision(tmp_path, monkeypatch):
    import app.migrations as migrations

    backend_dir = Path(migrations.__file__).resolve().parent.parent
    shutil.copytree(backend_dir / "migrations", tmp_path / "migrations")
    shutil.copy(backend_dir / "alembic.ini", tmp_path / "alembic.ini")
    revision = tmp_path / "migrations" / "versions" / "0002_test.py"
    revision.write_text(
        'from alembic import op\nimport sqlalchemy as sa\n'
        'revision = "0002"\ndown_revision = "0001"\nbranch_labels = None\ndepends_on = None\n'
        'def upgrade():\n    op.add_column("hosts", sa.Column("location", sa.String(80)))\n'
        'def downgrade():\n    op.drop_column("hosts", "location")\n', encoding="utf-8"
    )
    monkeypatch.setattr(migrations, "_BACKEND_DIR", tmp_path)
    engine = create_engine(f"sqlite:///{tmp_path / 'existing.db'}")
    with engine.begin() as conn:
        BaselineBase.metadata.create_all(conn)
        conn.execute(text("INSERT INTO hosts (id, name, host_type, address, auth_type, winrm_use_ssl, winrm_transport, verify_ssl, status, created_at) VALUES (1, 'servidor', 'linux', '10.0.0.1', 'none', 0, 'ntlm', 0, 'up', '2026-01-01')"))
        upgrade_database(conn)
        assert conn.execute(text("SELECT name FROM hosts WHERE id=1")).scalar_one() == "servidor"
        assert "location" in {column["name"] for column in inspect(conn).get_columns("hosts")}
        assert conn.execute(text("SELECT version_num FROM alembic_version")).scalar_one() == "0002"


def test_unknown_existing_schema_is_not_adopted(tmp_path):
    engine = create_engine(f"sqlite:///{tmp_path / 'unknown.db'}")
    with engine.begin() as conn:
        conn.execute(text("CREATE TABLE hosts (id INTEGER PRIMARY KEY, name VARCHAR(120))"))
        conn.execute(text("INSERT INTO hosts (id, name) VALUES (1, 'conservar')"))
        with pytest.raises(RuntimeError, match="no coincide"):
            upgrade_database(conn)
        assert conn.execute(text("SELECT name FROM hosts")).scalar_one() == "conservar"
        assert "alembic_version" not in inspect(conn).get_table_names()
