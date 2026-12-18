import asyncio
import os

import pytest
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

from app.migrations import upgrade_database
from migrations.baseline_models import Base as BaselineBase


@pytest.mark.skipif(not os.environ.get("MIGRATION_FRESH_DATABASE_URL"), reason="PostgreSQL nuevo no configurado")
def test_postgres_fresh_database_is_created():
    async def scenario():
        engine = create_async_engine(os.environ["MIGRATION_FRESH_DATABASE_URL"])
        async with engine.begin() as conn:
            await conn.run_sync(upgrade_database)
            assert (await conn.execute(text("SELECT version_num FROM alembic_version"))).scalar_one() == "0001"
            assert (await conn.execute(text("SELECT count(*) FROM hosts"))).scalar_one() == 0
        await engine.dispose()

    asyncio.run(scenario())


@pytest.mark.skipif(not os.environ.get("MIGRATION_TEST_DATABASE_URL"), reason="PostgreSQL de prueba no configurado")
def test_postgres_existing_schema_is_adopted_without_data_loss():
    async def scenario():
        engine = create_async_engine(os.environ["MIGRATION_TEST_DATABASE_URL"])
        async with engine.begin() as conn:
            await conn.run_sync(BaselineBase.metadata.create_all)
            await conn.execute(text("INSERT INTO hosts (id, name, host_type, address, auth_type, winrm_use_ssl, winrm_transport, verify_ssl, status, created_at) VALUES (1, 'preservado', 'linux', '10.0.0.1', 'none', false, 'ntlm', false, 'up', now())"))
            await conn.run_sync(upgrade_database)
            assert (await conn.execute(text("SELECT name FROM hosts WHERE id=1"))).scalar_one() == "preservado"
            assert (await conn.execute(text("SELECT version_num FROM alembic_version"))).scalar_one() == "0001"
        await engine.dispose()

    asyncio.run(scenario())
