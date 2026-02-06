FROM nginx:alpine

RUN apk add --no-cache gettext

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

COPY index.html styles.css app.js config.template.js /usr/share/nginx/html/

ENV API_BASE_URL=http://stardust.dannykansas.com:9099

ENTRYPOINT ["/entrypoint.sh"]
