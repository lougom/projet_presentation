# Image du projet web : API Express + front React buildé, servis sur le même port.

# --- étape 1 : build du front
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY client/package.json client/
COPY mock-reco/package.json mock-reco/
RUN npm ci
COPY . .
RUN npm run build

# --- étape 2 : image finale, sans les dépendances de dev
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY client/package.json client/
COPY mock-reco/package.json mock-reco/
RUN npm ci --omit=dev --workspace server
COPY server/ server/
COPY --from=build /app/client/dist client/dist
EXPOSE 3000
# Au démarrage : migrations, import des CSV si la base est vide, puis le serveur
CMD ["sh", "-c", "node server/db/migrate.ts && node server/db/seed.ts && node server/src/index.ts"]
