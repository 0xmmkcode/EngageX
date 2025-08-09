FROM node:20-alpine

WORKDIR /app

# Copy package files first for better caching
COPY package*.json ./

# Install dependencies with specific flags to avoid hanging
RUN npm install --no-audit --no-fund --prefer-offline

# Install nodemon globally
RUN npm install -g nodemon

# Copy source code
COPY . .

# Expose port
EXPOSE 3001

# Use nodemon for development
CMD ["npm", "run", "dev"]
