FROM ghcr.io/flaresolverr/flaresolverr@sha256:c80ae007ce2ccdcd217a12426e4f039ef763ff90738c808d38810c3e59323767
USER root
RUN mkdir -p /app/receipts && chown flaresolverr:flaresolverr /app/receipts
USER flaresolverr
COPY server.py /app/provider_transport.py
ENTRYPOINT ["python3", "-u", "/app/provider_transport.py"]
