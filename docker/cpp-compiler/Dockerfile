FROM debian:bookworm-slim

# Installing the c++ compiler
RUN apt-get update \
    && apt-get install -y --no-install-recommends g++ \
    && rm -rf /var/lib/apt/lists/*

# To run as non-root user
USER 65534:65534