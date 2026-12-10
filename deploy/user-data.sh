#!/bin/bash
# =========================================================================
# GatherGO Enterprise - AWS EC2 Automated User Data Bootstrap
# Target OS: Ubuntu 24.04 LTS or 22.04 LTS
# =========================================================================

set -e

# Configuration (Replace with your actual EFS File System ID)
EFS_FS_ID="fs-0123456789abcdef0"
AWS_REGION="us-east-1"
APP_DIR="/var/www/gathergo"
EFS_MOUNT="/mnt/gathergo-efs"

echo "=========================================="
echo "🚀 1. Updating System & Installing Tools"
echo "=========================================="
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y curl git nginx nfs-common build-essential

# Install Node.js 22 LTS
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs
npm install -g pm2

echo "=========================================="
echo "📂 2. Mounting Amazon EFS Shared Storage"
echo "=========================================="
mkdir -p "$EFS_MOUNT"

# Attempt mount via standard NFSv4 (works out-of-the-box across all AWS regions)
echo "${EFS_FS_ID}.efs.${AWS_REGION}.amazonaws.com:/ ${EFS_MOUNT} nfs4 nfsvers=4.1,rsize=1048576,wsize=1048576,hard,timeo=600,retrans=2,_netdev 0 0" >> /etc/fstab
mount -a || true

# Ensure sub-directories exist for invoices and reports
mkdir -p "${EFS_MOUNT}/invoices"
mkdir -p "${EFS_MOUNT}/reports"
chmod -R 777 "$EFS_MOUNT"

echo "=========================================="
echo "🌐 3. Setting Up Nginx Reverse Proxy"
echo "=========================================="
cat << 'EOF' > /etc/nginx/sites-available/gathergo
upstream node_backend {
    server 127.0.0.1:3000;
    keepalive 64;
}

server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name _;

    client_max_body_size 25M;
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml text/javascript;

    root /var/www/gathergo;
    index index.html;

    location /api/ {
        proxy_pass http://node_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 60s;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
EOF

rm -f /etc/nginx/sites-enabled/default
ln -sf /etc/nginx/sites-available/gathergo /etc/nginx/sites-enabled/default
systemctl restart nginx

echo "=========================================="
echo "📦 4. Application Setup"
echo "=========================================="
mkdir -p "$APP_DIR"
chown -R ubuntu:ubuntu "$APP_DIR"

echo "=========================================="
echo "✅ EC2 Instance Bootstrap Completed!"
echo "Next: Upload your code to /var/www/gathergo and run: pm2 start src/server.js"
echo "=========================================="

