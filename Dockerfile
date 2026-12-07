FROM python:3.11-slim

WORKDIR /srv/genovate

RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    libpq-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install Python deps first for better layer caching.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the Genovate backend source (app package + migrations + alembic.ini).
COPY Backend/ /srv/genovate/

# EpistemicOS kernel. Lives in a separate repo, so the build supplies it as a
# named context: docker build --build-context epistemicos=../EpistemicOS .
# The kernel package is copied to /srv/epistemicos/kernel so that the directory
# can be placed on sys.path (see app/bootstrap.py).
COPY --from=epistemicos kernel /srv/epistemicos/kernel
ENV EPISTEMICOS_KERNEL_PATH=/srv/epistemicos \
    PYTHONPATH=/srv/genovate:/srv/epistemicos

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
