FROM debian:stable-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
        binutils \
        file \
        strace \
        ltrace \
        gdb \
        less \
        vim-tiny \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /lab
CMD ["/bin/bash"]

# Build:  docker build -t aegis-lab .
# Run:    docker run --rm -it -v "$PWD":/lab aegis-lab
