FROM python:3.11-slim

WORKDIR /srv/genovate

RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    libpq-dev \
    curl \
    git \
    && rm -rf /var/lib/apt/lists/*

# Install Python deps first for better layer caching.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the Genovate backend source (app package + migrations + alembic.ini).
COPY Backend/ /srv/genovate/

# EpistemicOS kernel (private repo). Use a checkout in the build context when
# available, or clone it when EPISTEMICOS_TOKEN is provided. Otherwise the
# NanoForge endpoint remains disabled.
ARG EPISTEMICOS_REPO=OmniChainOrg/EpistemicOS
ARG EPISTEMICOS_REF=main
ARG EPISTEMICOS_TOKEN=
RUN --mount=type=bind,source=.,target=/mnt/build-context \
    mkdir -p /srv/epistemicos \
 && if [ -d /mnt/build-context/epistemicos/kernel ]; then \
      cp -r /mnt/build-context/epistemicos/kernel /srv/epistemicos/kernel; \
    elif [ -n "$EPISTEMICOS_TOKEN" ]; then \
      git clone --depth 1 --branch "$EPISTEMICOS_REF" \
        "https://x-access-token:${EPISTEMICOS_TOKEN}@github.com/${EPISTEMICOS_REPO}.git" /tmp/epistemicos \
      && cp -r /tmp/epistemicos/kernel /srv/epistemicos/kernel \
      && rm -rf /tmp/epistemicos; \
    else \
      echo "EPISTEMICOS_TOKEN not set: NanoForge kernel not bundled"; \
    fi
ENV EPISTEMICOS_KERNEL_PATH=/srv/epistemicos \
    PYTHONPATH=/srv/genovate:/srv/epistemicos

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
