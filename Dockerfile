FROM node:24-alpine
WORKDIR /app
COPY server.js prompts.js ./
COPY public ./public
RUN mkdir /data && chown node:node /data
USER node
ENV NODE_ENV=production PORT=8092 DATA_DIR=/data
VOLUME /data
EXPOSE 8092
HEALTHCHECK --interval=60s --timeout=10s --start-period=10s --start-interval=3s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:8092/healthz').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "server.js"]
