# Build context is the repo root: the backend also needs seed/seed.json and rules_report.json.
FROM python:3.15-slim

COPY --from=ghcr.io/astral-sh/uv:0.13.7 /uv /uvx /bin/

ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PYTHON_DOWNLOADS=never \
    UV_FROZEN=1 \
    PYTHONUNBUFFERED=1 \
    PATH="/app/backend/.venv/bin:$PATH"

WORKDIR /app/backend

# Dependencies first, so source edits don't reinstall them. Dev deps stay in: tests run here too.
COPY backend/pyproject.toml backend/uv.lock backend/.python-version ./
RUN uv sync --no-install-project

COPY backend/ ./
COPY seed/ /app/seed/
COPY rules_report.json /app/rules_report.json

ENV HOST=0.0.0.0 PORT=8000
EXPOSE 8000

HEALTHCHECK --interval=5s --timeout=3s --start-period=20s --retries=10 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health')"

CMD ["./start.sh"]
