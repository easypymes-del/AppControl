"""Upgrade the schema and safely adopt databases created before migrations existed."""
from pathlib import Path

from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.config import Config
from alembic.migration import MigrationContext
from sqlalchemy import inspect

from migrations.baseline_models import Base as BaselineBase

_BACKEND_DIR = Path(__file__).resolve().parent.parent
_BASELINE_REVISION = "0001"


def upgrade_database(connection) -> None:
    config = Config(str(_BACKEND_DIR / "alembic.ini"))
    config.attributes["connection"] = connection
    tables = set(inspect(connection).get_table_names())
    if "alembic_version" not in tables and tables:
        # Never stamp an unknown or partially created schema as if it were current.
        context = MigrationContext.configure(connection, opts={"compare_type": True})
        differences = compare_metadata(context, BaselineBase.metadata)
        if differences:
            raise RuntimeError(
                "La base existente no coincide con el esquema inicial de AppControl. "
                "No se aplicaron migraciones; revisá el esquema y creá una copia de seguridad. "
                f"Diferencias: {differences}"
            )
        command.stamp(config, _BASELINE_REVISION)
    command.upgrade(config, "head")
