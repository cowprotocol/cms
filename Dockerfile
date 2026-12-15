# Creating multi-stage build for production
FROM node:20.19-alpine3.21 as build
RUN apk update && apk add --no-cache build-base gcc autoconf automake zlib-dev libpng-dev vips-dev > /dev/null 2>&1
ARG NODE_ENV=production
ENV NODE_ENV=${NODE_ENV}

RUN corepack enable
WORKDIR /opt/
COPY package.json pnpm-lock.yaml .npmrc ./
COPY patches /opt/patches
RUN pnpm install --prod --frozen-lockfile
ENV PATH /opt/node_modules/.bin:$PATH
WORKDIR /opt/app
COPY . .
RUN pnpm build

# Creating final production image
FROM node:20.19-alpine3.21
RUN apk add --no-cache vips-dev
ARG NODE_ENV=production
ENV NODE_ENV=${NODE_ENV}
WORKDIR /opt/
COPY --from=build /opt/node_modules ./node_modules
WORKDIR /opt/app
COPY --from=build /opt/app ./
ENV PATH /opt/node_modules/.bin:$PATH

RUN chown -R node:node /opt/app
USER node
EXPOSE 1337
# Run the strapi binary directly (it's on PATH via node_modules/.bin). The
# runtime image doesn't ship a package manager — pnpm is only needed for
# install/build in the first stage.
CMD ["strapi", "start"]
