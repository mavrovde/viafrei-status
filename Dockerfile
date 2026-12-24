# The page of status.viafrei.de and a web server for its three files.
# Runs as uid 101 with a read-only root file system; it needs a tmpfs at /tmp.
FROM nginx:1.31-alpine@sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8
RUN apk upgrade --no-cache && rm -rf /usr/share/nginx/html /etc/nginx/conf.d /docker-entrypoint.d /docker-entrypoint.sh
COPY nginx.conf /etc/nginx/nginx.conf
COPY site /srv/site
ARG VERSION=dev
ARG GIT_SHA=unknown
LABEL org.opencontainers.image.title="viafrei-status" \
      org.opencontainers.image.description="The page of status.viafrei.de" \
      org.opencontainers.image.source="https://github.com/mavrovde/viafrei-status" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.revision="${GIT_SHA}"
USER 101:101
EXPOSE 8080
STOPSIGNAL SIGQUIT
ENTRYPOINT ["nginx", "-g", "daemon off;"]
CMD []
