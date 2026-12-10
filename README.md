<div align="center">

# 🏛️ GatherGO Enterprise — Event & Venue Management Platform on AWS

[![Live Demo](https://img.shields.io/badge/🌐_Live_Deployment-100.55.33.179-10B981?style=for-the-badge)](http://100.55.33.179/)
[![AWS Cloud](https://img.shields.io/badge/AWS-EC2%20|%20RDS%20|%20S3%20|%20EFS%20|%20VPC-FF9900?style=for-the-badge&logo=amazonaws&logoColor=white)](http://100.55.33.179/api/health)
[![Node.js](https://img.shields.io/badge/Node.js-22_LTS-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16.3-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white)](./Dockerfile)

**An enterprise-grade, cloud-native Event & Venue Management Platform engineered on AWS.**  
Featuring 16 luxury venues, instant bookings with automated PDF invoicing, RFP brief workflows, vendor marketplace, interactive floorplan saving, and live AWS infrastructure telemetry.

🔗 **Live Application:** [http://100.55.33.179/](http://100.55.33.179/) &nbsp;|&nbsp; 🩺 **Live Health Endpoint:** [http://100.55.33.179/api/health](http://100.55.33.179/api/health)

</div>

---

## 📋 Table of Contents
- [🎯 Project Overview & Requirements](#-project-overview--requirements)
- [🗺️ Development & Deployment Phases](#️-development--deployment-phases)
- [🏗️ AWS Cloud Architecture](#️-aws-cloud-architecture)
- [🔄 End-to-End Application Flows](#-end-to-end-application-flows)
- [👥 Users, Roles & Permissions (RBAC)](#-users-roles--permissions-rbac)
- [✨ Core Features](#-core-features)
- [🗄️ Database Schema](#️-database-schema)
- [🚀 Quick Start & AWS Deployment](#-quick-start--aws-deployment)
- [🔌 API Reference](#-api-reference)

---

## 🎯 Project Overview & Requirements

**GatherGO Enterprise** solves end-to-end corporate summit, luxury wedding, and gala event planning—connecting event organizers with premier venues and verified vendors while persisting critical assets across AWS managed services.

### Functional & Non-Functional Requirements
| Category | Requirement | Implementation |
| :--- | :--- | :--- |
| **Compute & Proxy** | High-availability web & API hosting | Ubuntu 24.04 EC2 (`gp3` EBS) + Nginx `:80` → Node.js `:3000` managed by PM2 |
| **Relational Data** | ACID-compliant storage for users, venues, bookings & invoices | Amazon RDS (PostgreSQL 16.3) in private subnets with SSL |
| **Object Storage** | Durable media storage for venue images, RFP briefs & review photos | Amazon S3 with AES-256 server-side encryption |
| **Shared Filesystem** | Persistent file storage for generated PDFs & DB backups | Amazon EFS (NFSv4) mounted at `/mnt/gathergo-efs` |
| **Security & Access** | Zero hardcoded AWS credentials + role-based API protection | IAM Instance Profile (`EC2InstanceRole`), `bcryptjs` hashing, JWT RBAC |
| **Resilience** | Local development & zero-downtime fallback | Automatic in-memory & local `storage/` fallback if AWS services are offline |

---

## 🗺️ Development & Deployment Phases

### 🧱 Phase 1 — Core Platform & Frontend Experience
- Built responsive UI (`index.html`, `style.css`, `script.js`) for browsing **16 curated luxury venues** across Mumbai, Goa, Udaipur, Delhi, Pune, Bangalore, Alleppey, Jaipur, Hyderabad, Chennai, and Agra.
- Implemented Express REST API (`src/server.js`) with **JWT authentication** (`POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/google`) and `bcryptjs` password hashing.
- Added instant booking calculations (base price, platform fee, taxes, and add-ons).

### 🗄️ Phase 2 — PostgreSQL Persistence & Relational Schema
- Designed normalized **8-table PostgreSQL schema** (`database/schema.sql`) covering `users`, `venues`, `bookings`, `invoices`, `rfp_inquiries`, `reviews`, `vendors`, and `floorplans` with performance indexes.
- Built automated schema & seed runner (`database/initDb.js`, `database/seed.sql`) and graceful in-memory fallback (`src/config/db.js`).

### 📦 Phase 3 — AWS Storage Integrations & PDF Engine
- Integrated **Amazon S3** (`@aws-sdk/client-s3` in `src/config/s3.js`) with `multer` memory uploads (15 MB limit) for venue photos, RFP briefs, vendor portfolios, and event review photos.
- Integrated **Amazon EFS** (`src/config/efs.js`) for shared `invoices/`, `reports/`, and `backups/` directories.
- Built automated **PDF Invoice & Budget Report Generator** (`src/utils/pdfGenerator.js` using `pdfkit`).

### ☁️ Phase 4 — Infrastructure as Code (IaC) & Containerization
- Authored 1-click **AWS CloudFormation** template (`deploy/cloudformation.yml`) provisioning VPC, public/private multi-AZ subnets, IGW, Security Groups, RDS PostgreSQL, S3, EFS, IAM Role, and EC2 bootstrap.
- Added **AWS CLI automation** (`deploy/provision-aws.sh`), EC2 `user-data.sh`, Nginx reverse proxy config (`nginx/gathergo.conf`), and multi-stage **Docker** support (`Dockerfile`).

### 🚀 Phase 5 — Production AWS Deployment (Live)
- Provisioned full stack in **`us-east-1`** via CloudFormation (`GatherGO-Enterprise`).
- Cloned repository to EC2 (`/var/www/gathergo`), configured production `.env` pointing to RDS, S3, and `/mnt/gathergo-efs`, initialized RDS tables (`npm run db:init`), and launched via **PM2** behind **Nginx**.
- Verified live production deployment at **[http://100.55.33.179/](http://100.55.33.179/)**.

---

## 🏗️ AWS Cloud Architecture

```mermaid
flowchart TB
    User(["👤 Event Organizer / Admin<br/>Browser / API Client"])
    
    subgraph AWS["☁️ AWS Cloud (us-east-1)"]
        subgraph VPC["🌐 VPC (10.0.0.0/16)"]
            IGW["🚪 Internet Gateway"]
            
            subgraph PubSub["🟢 Public Subnet (10.0.1.0/24)"]
                subgraph EC2["🖥️ EC2 Instance (Ubuntu 24.04 + 30GB gp3 EBS)"]
                    Nginx["🔀 Nginx Reverse Proxy (:80)"]
                    Node["⚙️ Node.js 22 + Express (:3000, PM2)"]
                    IAM["🔑 IAM Instance Profile<br/>(S3 + EFS Permissions)"]
                end
            end
            
            subgraph PrivSub["🔒 Private Subnets (10.0.10.0/24 & 10.0.20.0/24)"]
                RDS[("🐘 Amazon RDS<br/>PostgreSQL 16.3<br/>db.t4g.micro")]
                EFS[("📂 Amazon EFS<br/>NFSv4 /mnt/gathergo-efs<br/>Invoices, Reports, Backups")]
            end
        end
        
        S3[("🪣 Amazon S3<br/>AES-256 Encrypted<br/>Venue Images, RFPs, Photos")]
    end

    User -->|HTTP :80| IGW
    IGW --> Nginx
    Nginx -->|Proxy /api/*| Node
    Node -->|Port 5432 SSL| RDS
    Node -->|NFS Port 2049| EFS
    Node -->|HTTPS AWS SDK v3| S3
    IAM -.->|Assumes Role| Node
```

---

## 🔄 End-to-End Application Flows

### 1. Booking & Automated PDF Invoice Flow
```mermaid
sequenceDiagram
    actor User as 👤 Organizer
    participant Nginx as 🔀 Nginx (:80)
    participant API as ⚙️ Express API
    participant RDS as 🐘 Amazon RDS
    participant PDF as 📄 PDFKit Engine
    participant EFS as 📂 Amazon EFS

    User->>Nginx: POST /api/bookings (JWT + Venue + Date + Add-ons)
    Nginx->>API: Forward request to :3000
    API->>API: Verify JWT & calculate total + fees + tax
    API->>RDS: INSERT INTO bookings & invoices
    API->>PDF: generateInvoicePdf(invoiceData)
    PDF->>EFS: Write PDF to /mnt/gathergo-efs/invoices/
    API-->>User: 201 Created (Booking + Invoice # + Download URL)
```

### 2. RFP & Media Upload Flow (S3)
```mermaid
sequenceDiagram
    actor User as 👤 Organizer / Admin
    participant API as ⚙️ Express + Multer
    participant S3 as 🪣 Amazon S3
    participant RDS as 🐘 Amazon RDS

    User->>API: POST /api/rfp (Form + Brief PDF/DOCX <= 15MB)
    API->>S3: PutObjectCommand (AES-256 Encrypted)
    S3-->>API: Return S3 Object URL
    API->>RDS: INSERT INTO rfp_inquiries (brief_attachment_url)
    API-->>User: 201 Created (RFP Submitted)
```

---

## 👥 Users, Roles & Permissions (RBAC)

Access control is enforced via JWT middleware (`authenticateToken` & `requireAdmin`) in `src/server.js`:

| Role | Who They Are | Permissions & Capabilities |
| :--- | :--- | :--- |
| **🌐 Guest (`Public`)** | Unauthenticated visitors | • Browse all 16 venues & filter by city/type/price<br>• View venue reviews & vendor marketplace<br>• Check `/api/health` status<br>• Register or Sign In |
| **👤 Organizer (`user`)** | Authenticated event planners & clients | • All Guest permissions<br>• Book venues & download PDF invoices<br>• Submit custom **RFPs** with S3 brief attachments<br>• Post verified venue reviews with event photos<br>• Save & load event **Floorplans** and export **Budget Reports** |
| **🛡️ Enterprise Admin (`admin`)** | Platform & cloud administrators | • All Organizer permissions<br>• Create, update & delete **Venues** and **Vendors** (with S3 uploads)<br>• Manage & approve/decline all **Bookings** and **RFPs**<br>• View live **AWS Cloud Metrics** (`/api/admin/cloud-metrics`)<br>• Trigger & download **RDS Database Backups** to EFS |

### 🧪 Seeded Demo Accounts (`database/seed.sql`)
| Role | Email | Password |
| :--- | :--- | :--- |
| **🛡️ Admin** | `admin@gathergo.com` | `Admin@123` |
| **👤 Organizer** | `demo@gathergo.com` | `User@123` |

---

## ✨ Core Features

- 🏰 **16 Curated Premier Venues:** Luxury hotels, heritage palaces, beach resorts, and corporate convention halls across India.
- 💳 **Smart Booking & PDF Invoicing:** Instant booking confirmation with itemized platform fees, taxes, and downloadable `pdfkit` invoices stored on **EFS**.
- 📝 **Enterprise RFP Workflow:** Submit custom event proposals (Corporate Summit, Luxury Wedding, Gala Dinner, Product Launch) with floorplan layout preferences and **S3-hosted brief documents**.
- ⭐ **Verified Reviews & Event Showcase:** Star ratings and real event photo uploads stored in **S3**.
- 🤝 **Vendor Marketplace:** Verified partners across Mixology, Media & Drone, Staging & AV, Decor, and Security.
- 📐 **Floorplan & Budget Tools:** Save custom seating layouts and export budget summaries.
- 📊 **AWS Cloud Ops Dashboard (`/admin`):** Real-time health & telemetry for EC2, EBS, RDS, S3, and EFS, plus 1-click database backups.

---

## 🗄️ Database Schema

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : places
    USERS ||--o{ INVOICES : receives
    USERS ||--o{ RFP_INQUIRIES : submits
    USERS ||--o{ REVIEWS : writes
    USERS ||--o{ FLOORPLANS : designs
    VENUES ||--o{ BOOKINGS : hosts
    VENUES ||--o{ RFP_INQUIRIES : targeted_by
    VENUES ||--o{ REVIEWS : rated_in
    BOOKINGS ||--|| INVOICES : generates
```

| Table | Purpose | Storage Backing |
| :--- | :--- | :--- |
| `users` | Accounts, bcrypt password hashes & RBAC roles | Amazon RDS |
| `venues` | 16 properties, pricing, capacity, amenities & S3 images | RDS + S3 |
| `bookings` | Reservations, check-in dates, add-ons & status | Amazon RDS |
| `invoices` | Tax breakdown & invoice numbers linked to PDFs | RDS + EFS |
| `rfp_inquiries` | Custom event quotes & S3-hosted brief files | RDS + S3 |
| `reviews` | Ratings & event photos | RDS + S3 |
| `vendors` | Event service partners & portfolio media | RDS + S3 |
| `floorplans` | Saved seating & event layouts | Amazon RDS |

---

## 🚀 Quick Start & AWS Deployment

### 💻 Run Locally (Zero AWS Setup Needed)
```bash
git clone https://github.com/thanujkrishna28/AWS-Project.git
cd AWS-Project
npm install
npm run dev
```
Open `http://localhost:3000` — the app automatically uses local memory & `storage/` fallbacks.

### ☁️ Deploy on AWS via CloudFormation (1-Click Infra)
1. Open **AWS Console → CloudFormation** (`us-east-1`).
2. Upload [`deploy/cloudformation.yml`](./deploy/cloudformation.yml), set `DbPassword`, and acknowledge IAM resource creation.
3. Connect to the provisioned EC2 instance via **EC2 Instance Connect** and run:
   ```bash
   cd /var/www/gathergo
   git clone https://github.com/thanujkrishna28/AWS-Project.git .
   npm install --omit=dev
   cp .env.example .env   # Fill in RDSEndpoint & S3Bucket from CloudFormation Outputs
   npm run db:init
   pm2 start src/server.js --name gathergo
   pm2 save
   ```
4. Access your live site at `http://<EC2-Public-IP>/` (Current live instance: **[http://100.55.33.179/](http://100.55.33.179/)**).

### 🐳 Run with Docker
```bash
docker build -t gathergo-enterprise .
docker run -d -p 3000:3000 --env-file .env --name gathergo gathergo-enterprise
```

---

## 🔌 API Reference

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | 🌐 Public | Live EC2, EBS, RDS, S3 & EFS status |
| `POST` | `/api/auth/register` | 🌐 Public | Register a new organizer account |
| `POST` | `/api/auth/login` | 🌐 Public | Authenticate & receive JWT |
| `GET` | `/api/venues` | 🌐 Public | Fetch all venues |
| `POST` / `PUT` / `DELETE` | `/api/venues` | 🛡️ Admin | Manage venues & S3 images |
| `GET` / `POST` | `/api/bookings` | 👤 User | View or create venue bookings |
| `GET` | `/api/invoices` | 👤 User | List invoices & download EFS PDFs |
| `GET` / `POST` | `/api/rfp` | 👤 User | Submit & track custom event RFPs |
| `GET` / `POST` | `/api/reviews` | 🌐 / 👤 | Read or submit reviews with S3 photos |
| `GET` / `POST` | `/api/vendors` | 🌐 / 🛡️ | Browse or add verified vendors |
| `GET` / `POST` | `/api/floorplans` | 👤 User | Save & load seating floorplans |
| `POST` | `/api/budget/export` | 👤 User | Export event budget report |
| `GET` | `/api/admin/cloud-metrics` | 🛡️ Admin | Live AWS infrastructure telemetry |
| `POST` | `/api/admin/backup-db` | 🛡️ Admin | Create RDS backup on Amazon EFS |

---

<div align="center">

Built with ☁️ on **Amazon Web Services** · Live at **[http://100.55.33.179/](http://100.55.33.179/)**

</div>
