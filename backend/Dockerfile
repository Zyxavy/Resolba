FROM python:3.12-slim AS base
COPY --from=ghcr.io/astral-sh/uv:0.13.6 /uv /usr/local/bin/uv
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-cache --no-dev
ENV PATH="/app/.venv/bin:$PATH" PYTHONDONTWRITEBYTECODE=1
COPY resolba resolba

FROM base AS hosted
ENV RESOLBA_MODE=hosted
USER nobody
CMD ["sh", "-ec", "exec uvicorn resolba.main:app --host 0.0.0.0 --port \"${PORT:-8080}\" --no-access-log --no-proxy-headers"]

FROM base AS migrate
ENV RESOLBA_MODE=hosted
COPY alembic.ini ./
COPY migrations migrations
USER nobody
CMD ["alembic", "upgrade", "head"]

FROM base AS local
RUN uv sync --locked --no-cache
COPY alembic.ini ./
COPY migrations migrations
COPY tests tests
RUN install -d -m 700 -o nobody /app/local-keys
USER nobody
CMD ["sh", "-ec", "alembic upgrade head && python -m resolba.local_keys && exec uvicorn resolba.main:app --host 127.0.0.1 --no-access-log"]
