FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV TZ=Asia/Taipei
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY public ./public
COPY src ./src
USER node
EXPOSE 3000
CMD ["node", "src/app.js"]
