FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:0.13.6 /uv /usr/local/bin/uv
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-cache
ENV PATH="/app/.venv/bin:$PATH" PYTHONDONTWRITEBYTECODE=1
COPY alembic.ini ./
COPY migrations migrations
COPY resolba resolba
COPY tests tests
RUN install -d -m 700 -o nobody /app/local-keys
USER nobody
CMD ["sh", "-ec", "alembic upgrade head && python -m resolba.local_keys && exec uvicorn resolba.main:app --host 127.0.0.1 --no-access-log"]
