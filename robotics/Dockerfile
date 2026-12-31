# Reproducible evaluation environment. NOT built in the authoring sandbox (no Docker there):
# treat as untested until `docker build` has been run once.
FROM python:3.13-slim
RUN apt-get update && apt-get install -y --no-install-recommends git make && rm -rf /var/lib/apt/lists/*
WORKDIR /work/robotics
COPY requirements.lock .
RUN pip install --no-cache-dir -r requirements.lock
COPY . .
CMD ["make", "all"]
