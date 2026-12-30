# Use an official Python runtime as a parent image
FROM python:3.13-slim

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

# Set work directory
WORKDIR /app

# Install Python dependencies
COPY requirements.txt /app/
RUN pip install --upgrade pip \
    && pip install --require-hashes -r requirements.txt

# Copy project
COPY . /app/

# Run without root rights; collectstatic writes into /app
RUN useradd --system app && chown -R app /app
USER app

# Requests may be up to 10485760 bytes, which is 10 MiB
CMD ["waitress-serve", "--listen=0.0.0.0:8000", "--threads=8", "--max-request-body-size=10485760", "--no-clear-untrusted-proxy-headers", "myproject.wsgi:application"]
