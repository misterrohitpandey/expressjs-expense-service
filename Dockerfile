# Use a lightweight Node.js 22 image.
FROM node:22-alpine

# Set the working directory inside the container.
WORKDIR /app

# Copy dependency manifests first to reuse the install layer when app code changes.
COPY package.json package-lock.json ./

# Install only production dependencies.
RUN npm ci --omit=dev

# Copy the application files into the image. The .dockerignore file excludes
# local dependencies, Git metadata, and environment files.
COPY . .

# Document the port used by the HTTP server.
EXPOSE 3000

# Start the application using the package's start script.
CMD ["npm", "start"]