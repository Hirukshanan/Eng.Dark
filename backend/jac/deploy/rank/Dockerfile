FROM python:3.14.10-slim-bookworm@sha256:e60ad028afdcdd14772a3d46decf0eaf616720f9102aeb4397a2045ff6718c3d
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
RUN mkdir -p /var/lib/darkx && chown 10001:10001 /var/lib/darkx
WORKDIR /app
COPY ranker.py mock_provider.py ./
USER 10001:10001
CMD ["python", "-I", "ranker.py"]
