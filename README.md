# GatherGO Enterprise — Event & Venue Management Platform on AWS

A full-stack, cloud-native **Event & Venue Management Platform** built with **Node.js**, **Express**, and **PostgreSQL**, architected for **AWS** using **EC2, EBS, VPC, RDS, S3, EFS, IAM, Nginx, and CloudFormation**.

> **Zero-config local fallback:** When AWS RDS, S3, or EFS are not configured, the server automatically falls back to in-memory data and local `storage/` directories so you can run and test the entire app locally in seconds.

---

## Architecture

```text
                          Internet
                             │
                             ▼ (HTTP :80)
┌────────────────────────────────────────────────────────────────────┐
│ AWS VPC (10.0.0.0/16)                                              │
│                                                                    │
│  Public Subnet (10.0.1.0/24)                                       │
│  ├── Internet Gateway (IGW)                                        │
│  └── EC2 Instance (Ubuntu 24.04 LTS, 30 GB gp3 EBS)                │
│      ├── Nginx Reverse Proxy (:80 ──▶ :3000)                       │
│      ├── Node.js 22 + Express API (PM2)                            │
│      └── IAM Instance Profile (S3 + EFS Access, no static keys)    │
│                                                                    │
│  Private Subnets (10.0.10.0/24 & 10.0.20.0/24)                     │
│  ├── Amazon RDS PostgreSQL 16.3 (db.t4g.micro, 20 GB gp3)          │
│  └── Amazon EFS (NFSv4 mounted at /mnt/gathergo-efs)               │
│                                                                    │
│  Global Object Storage                                             │
│  └── Amazon S3 (AES-256 encrypted bucket for media & documents)    │
└────────────────────────────────────────────────────────────────────┘
```

---

## Features

- **Authentication & RBAC:** JWT-based registration, login, Google OAuth endpoint, and admin role protection (`bcryptjs` + `jsonwebtoken`).
- **Venue Management:** Browse, filter, create, update, and delete venues with S3-backed image uploads.
- **Bookings & PDF Invoices:** Book venues and automatically generate downloadable PDF invoices via `pdfkit`, persisted to **Amazon EFS**.
- **RFPs, Reviews & Vendors:** Submit event briefs (document upload to S3), post venue reviews with event photos, and manage vendor portfolios.
- **Floorplans & Budget Export:** Save event floorplans and export budget reports.
- **Admin & Cloud Monitoring:** Live `/api/health` and `/api/admin/cloud-metrics` endpoints reporting real-time status for EC2, EBS, RDS, S3, and EFS, plus on-demand database backups to EFS.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Runtime & Backend** | Node.js 22 LTS, Express 4 |
| **Database** | Amazon RDS (PostgreSQL 16.3) via `pg` |
| **Object Storage** | Amazon S3 (`@aws-sdk/client-s3`) |
| **Shared File System** | Amazon EFS (NFSv4) for PDFs, reports & backups |
| **Reverse Proxy & Process** | Nginx, PM2 |
| **Infrastructure as Code** | AWS CloudFormation (`deploy/cloudformation.yml`), AWS CLI (`deploy/provision-aws.sh`) |
| **Containerization** | Docker (`Dockerfile` on `node:22-alpine`) |

---

## Project Structure

```text
.
├── database/
│   ├── initDb.js             # Database schema & seed runner
│   ├── schema.sql            # PostgreSQL table definitions
│   └── seed.sql              # Initial sample data
├── deploy/
│   ├── cloudformation.yml    # 1-Click AWS VPC, EC2, RDS, S3, EFS & IAM stack
│   ├── provision-aws.sh      # Automated AWS CLI provisioning script
│   ├── user-data.sh          # EC2 Ubuntu bootstrap (Node 22, PM2, Nginx, EFS)
│   ├── iam-policy.json       # Least-privilege IAM policy for S3 & EFS
│   └── DEPLOYMENT_GUIDE.md   # Detailed AWS deployment walkthrough
├── nginx/
│   └── gathergo.conf         # Nginx reverse proxy configuration
├── src/
│   ├── config/
│   │   ├── db.js             # RDS PostgreSQL pool + memory fallback
│   │   ├── efs.js            # EFS mount detection + local storage fallback
│   │   └── s3.js             # S3 upload helper + local fallback
│   ├── utils/
│   │   └── pdfGenerator.js   # PDF invoice & report generator (pdfkit)
│   └── server.js             # Express API & static frontend server
├── Dockerfile                # Production multi-stage container build
├── .env.example              # Environment variable template
├── package.json
├── index.html
├── script.js
└── style.css
```

---

## Quick Start (Local Development)

1. **Clone the repository**
   ```bash
   git clone https://github.com/thanujkrishna28/AWS-Project.git
   cd AWS-Project
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run the server**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.
   *(No `.env` or database setup is required for local testing—the app automatically uses its built-in memory and local storage fallbacks.)*

---

## Deploy to AWS (CloudFormation — Recommended)

### 1. Provision AWS Infrastructure
1. Open **AWS Console → CloudFormation** in **`us-east-1` (N. Virginia)**.
2. Click **Create stack → With new resources (standard)** and upload `deploy/cloudformation.yml`.
3. Set `DbPassword` (min 8 characters) and `InstanceType` (`t3.small` or `t3.micro`).
4. On Step 3, check **I acknowledge that AWS CloudFormation might create IAM resources**, then click **Submit**.
5. Wait for **`CREATE_COMPLETE`**, then copy `PublicIP`, `RDSEndpoint`, and `S3Bucket` from the **Outputs** tab.

### 2. Deploy the Application on EC2
Connect to your instance using **EC2 Console → Instances → Connect → EC2 Instance Connect**, then run:

```bash
cd /var/www/gathergo
git clone https://github.com/thanujkrishna28/AWS-Project.git .
npm install --omit=dev
```

Create your production `.env` file:
```bash
cp .env.example .env
nano .env
```

Update `.env` with your CloudFormation Outputs:
```env
PORT=3000
NODE_ENV=production
JWT_SECRET=change_this_to_a_long_random_secret

DB_HOST=<RDSEndpoint>
DB_PORT=5432
DB_NAME=gathergo
DB_USER=postgres
DB_PASSWORD=<YourDbPassword>
DB_SSL=true

AWS_REGION=us-east-1
S3_BUCKET_NAME=<S3Bucket>
EFS_MOUNT_PATH=/mnt/gathergo-efs
```

Initialize RDS tables and start the server with PM2:
```bash
npm run db:init
pm2 start src/server.js --name gathergo
pm2 save
```

Visit `http://<PublicIP>` and check `http://<PublicIP>/api/health` to verify all AWS services are active.

---

## Deploy with Docker

```bash
docker build -t gathergo-enterprise .
docker run -d -p 3000:3000 --env-file .env --name gathergo gathergo-enterprise
```

---

## Key API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | ALB/service health & AWS connectivity status |
| `POST` | `/api/auth/register` | Public | Register a new user |
| `POST` | `/api/auth/login` | Public | Login & receive JWT token |
| `GET` | `/api/venues` | Public | List available venues |
| `POST` | `/api/venues` | Admin | Create venue with S3 image upload |
| `GET` | `/api/bookings` | User | Get current user's bookings |
| `POST` | `/api/bookings` | User | Create booking & generate PDF invoice |
| `GET` | `/api/invoices` | User | List generated invoices |
| `POST` | `/api/rfp` | User | Submit RFP with brief document upload |
| `GET` / `POST` | `/api/reviews` | Public / User | View or post venue reviews with photos |
| `GET` / `POST` | `/api/vendors` | Public / Admin | List or add event vendors |
| `GET` / `POST` | `/api/floorplans` | User | Load or save event floorplans |
| `GET` | `/api/admin/cloud-metrics` | Admin | Live AWS service metrics |
| `POST` | `/api/admin/backup-db` | Admin | Trigger database backup to EFS |

---

## Environment Variables

| Variable | Required | Description |
| :--- | :--- | :--- |
| `PORT` | No | Server port (default: `3000`) |
| `NODE_ENV` | No | `production` or `development` |
| `JWT_SECRET` | Yes (Prod) | Secret key for signing JWT tokens |
| `DB_HOST` | For RDS | Amazon RDS PostgreSQL endpoint |
| `DB_PORT` | For RDS | PostgreSQL port (default: `5432`) |
| `DB_NAME` | For RDS | Database name (`gathergo`) |
| `DB_USER` | For RDS | Database username (`postgres`) |
| `DB_PASSWORD` | For RDS | Database password |
| `DB_SSL` | For RDS | Enable SSL (`true` for AWS RDS) |
| `AWS_REGION` | For S3 | AWS region (e.g. `us-east-1`) |
| `S3_BUCKET_NAME` | For S3 | Target S3 bucket name |
| `EFS_MOUNT_PATH` | For EFS | Mounted EFS path (default: `/mnt/gathergo-efs`) |
