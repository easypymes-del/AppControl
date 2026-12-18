from alembic import context

from app.database import Base
from app import models  # noqa: F401 - register the models

config = context.config
target_metadata = Base.metadata


def run_migrations_online():
    connection = config.attributes.get("connection")
    if connection is None:
        raise RuntimeError("Ejecutá las migraciones mediante el arranque de AppControl")
    context.configure(connection=connection, target_metadata=target_metadata, compare_type=True)
    with context.begin_transaction():
        context.run_migrations()


run_migrations_online()
