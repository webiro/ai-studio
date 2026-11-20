FROM python:3.11-slim
WORKDIR /srv/app
COPY processing/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY processing/app ./app
ENV PYTHONUNBUFFERED=1
EXPOSE 8100
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8100", "--workers", "1"]
