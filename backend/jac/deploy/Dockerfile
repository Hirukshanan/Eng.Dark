FROM python:3.14.10-slim-bookworm@sha256:e60ad028afdcdd14772a3d46decf0eaf616720f9102aeb4397a2045ff6718c3d

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_DISABLE_PIP_VERSION_CHECK=1

COPY backend/jac/requirements.txt /tmp/requirements.txt
RUN python -m pip install --no-cache-dir --only-binary=:all: -r /tmp/requirements.txt \
    && python -m pip check \
    && mkdir -p /app/backend/jac/.jac \
    && chown 10001:10001 /app/backend/jac/.jac

COPY public/skill-network.json /app/public/skill-network.json
WORKDIR /app/backend/jac
COPY backend/jac/main.jac backend/jac/darkx_support.py backend/jac/darkx_conversation.json backend/jac/darkx_intents.json backend/jac/darkx_query.py backend/jac/darkx_agent.py backend/jac/darkx_routing.json backend/jac/contact_delivery.py ./
COPY backend/jac/deploy/healthcheck.py ./

USER 10001:10001
EXPOSE 4242
STOPSIGNAL SIGINT
CMD ["jac", "start", "main.jac", "--no_client", "--port", "4242"]
