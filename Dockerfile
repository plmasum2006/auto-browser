FROM ghcr.io/puppeteer/puppeteer:22.0.0
USER root
WORKDIR /app
COPY package.json .
RUN npm install
COPY app.js .
EXPOSE 10000
CMD ["node", "app.js"]
