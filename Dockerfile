FROM python:3.12-slim
WORKDIR /app
RUN useradd --uid 10001 --create-home elvora
COPY requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r requirements.txt
COPY --chown=elvora:elvora . /app
RUN mkdir -p /app/data && chown elvora:elvora /app/data
USER elvora
ENV ELVORA_HOST=0.0.0.0 ELVORA_PORT=8000 PYTHONUNBUFFERED=1
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/health', timeout=3)" || exit 1
CMD ["python", "server.py"]
