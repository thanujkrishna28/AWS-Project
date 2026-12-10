# GatherGO Enterprise - AWS Deployment Guide
### Complete Reference for EC2, EBS, S3, EFS, RDS & VPC

---

## Architecture Overview

```
                      Internet
                         │
                         ▼ (HTTPS / HTTP)
┌─────────────────────────────────────────────────────────────────┐
│ AWS VPC (10.0.0.0/16)                                           │
│                                                                 │
│   Public Subnet:                                                │
│   ├── Application Load Balancer (ALB) or Nginx on EC2           │
│   └── Internet Gateway (IGW)                                    │
│                                                                 │
│   Private App Subnet:                                           │
│   ├── EC2 Instance (Ubuntu 24.04, t3.small / t4g.small)         │
│   ├── EBS Root Volume (gp3, 30 GB - OS & Dependencies)          │
│   └── Node.js Backend API (PM2 Cluster on Port 3000)            │
│                                                                 │
│   Private Data Subnet:                                          │
│   ├── Amazon RDS (PostgreSQL 16 Multi-AZ, db.t4g.micro)         │
│   └── Amazon EFS (Mounted at /mnt/gathergo-efs for PDF invoices)│
│                                                                 │
│   Global Object Storage:                                        │
│   └── Amazon S3 (gathergo-assets-* for images & event briefs)   │
└─────────────────────────────────────────────────────────────────┘
```

---

## Deployment Option A: Automated via AWS CLI (10 Minutes)

If you have the **AWS CLI** installed and configured (`aws configure`):

1. Open PowerShell / Terminal in your project directory:
   ```bash
   cd c:\Users\Hanuman\Desktop\aws\deploy
   bash provision-aws.sh
   ```
2. The script will automatically:
   * Create the **VPC**, **Subnets**, and **Internet Gateway**.
   * Configure **Security Groups** (restricting RDS and EFS access strictly to EC2).
   * Provision the **S3 Bucket** with AES-256 server-side encryption.
   * Create the **EFS File System** and Mount Target.
   * Launch the **RDS PostgreSQL** database.
   * Generate your production `.env` file.

---

## Deployment Option B: Manual AWS Console Walkthrough

### Step 1: Create the VPC & Subnets
1. Navigate to **VPC** -> **Create VPC**.
2. Select **VPC and more**:
   * Name: `gathergo-vpc`
   * IPv4 CIDR: `10.0.0.0/16`
   * Number of AZs: `2`
   * Public Subnets: `2` (e.g. `10.0.1.0/24`, `10.0.2.0/24`)
   * Private Subnets: `2` (e.g. `10.0.10.0/24`, `10.0.20.0/24`)
   * NAT Gateways: `1 per AZ` or `None` (if EC2 is in public subnet).

---

### Step 2: Create Security Groups
Create 3 Security Groups inside `gathergo-vpc`:
1. `gathergo-ec2-sg`:
   * **Inbound**: HTTP (80) from `0.0.0.0/0`, SSH (22) from `My IP`.
2. `gathergo-rds-sg`:
   * **Inbound**: PostgreSQL (5432) -> Source: `gathergo-ec2-sg`.
3. `gathergo-efs-sg`:
   * **Inbound**: NFS (2049) -> Source: `gathergo-ec2-sg`.

---

### Step 3: Create Amazon S3 Bucket
1. Navigate to **Amazon S3** -> **Create Bucket**.
2. Name: `gathergo-assets-<your-account-id>`
3. Region: Same as your VPC (e.g., `us-east-1`).
4. Enable **Bucket Versioning** and **Default Encryption (SSE-S3)**.

---

### Step 4: Create Amazon EFS (Elastic File System)
1. Navigate to **EFS** -> **Create File System**.
2. Name: `gathergo-efs`
3. Select your VPC: `gathergo-vpc`.
4. In Network configuration, assign the security group `gathergo-efs-sg`.
5. Copy the **File System ID** (e.g. `fs-0123456789abcdef0`).

---

### Step 5: Create Amazon RDS (PostgreSQL)
1. Navigate to **RDS** -> **Create Database**.
2. Engine: **PostgreSQL** (version 16 or newer).
3. Template: **Free tier** (Instance: `db.t4g.micro` or `db.t3.micro`).
4. Settings:
   * DB identifier: `gathergo-rds`
   * Master username: `postgres`
   * Master password: `YourSecurePassword123!`
5. Connectivity:
   * VPC: `gathergo-vpc`
   * Subnet group: Private subnets
   * Public access: **No**
   * Security group: `gathergo-rds-sg`
6. Initial Database Name: `gathergo`.

---

### Step 6: Create IAM Role for EC2
1. Go to **IAM** -> **Roles** -> **Create Role**.
2. Select **AWS Service** -> **EC2**.
3. Attach policies:
   * `AmazonS3FullAccess` (or paste `deploy/iam-policy.json`)
   * `AmazonElasticFileSystemClientReadWriteAccess`
4. Name: `gathergo-ec2-role`.

---

### Step 7: Launch EC2 Instance (with EBS & User Data)
1. Go to **EC2** -> **Launch Instances**.
2. Name: `gathergo-web-server`.
3. AMI: **Ubuntu Server 24.04 LTS** (or Amazon Linux 2023).
4. Instance Type: `t3.small` or `t4g.small`.
5. Key Pair: Select or create your `.pem` key.
6. Network Settings:
   * VPC: `gathergo-vpc`
   * Subnet: Public subnet (with auto-assign Public IP enabled)
   * Security Group: `gathergo-ec2-sg`
7. Storage (EBS):
   * `30 GiB` gp3 SSD (Root Volume).
8. Advanced Details:
   * **IAM instance profile**: `gathergo-ec2-role`
   * **User Data**: Paste the contents of [`deploy/user-data.sh`](user-data.sh) (make sure to replace `EFS_FS_ID` with your EFS ID).
9. Click **Launch Instance**.

---

### Step 8: Deploy Code & Initialize Database
Once the EC2 instance is running:

1. **SSH into the instance**:
   ```bash
   ssh -i your-key.pem ubuntu@<EC2_PUBLIC_IP>
   ```

2. **Verify EFS is mounted**:
   ```bash
   df -h /mnt/gathergo-efs
   ```

3. **Upload or Git Clone your project to `/var/www/gathergo`**:
   ```bash
   cd /var/www/gathergo
   git clone <your-repo-url> .
   # Or copy files via SCP
   ```

4. **Install dependencies and run migrations**:
   ```bash
   npm install
   cp .env.example .env
   # Edit .env with your RDS endpoint and S3 bucket
   nano .env
   npm run db:init
   ```

5. **Start application with PM2**:
   ```bash
   pm2 start src/server.js --name "gathergo"
   pm2 save
   pm2 startup
   ```

6. Open `http://<EC2_PUBLIC_IP>` in your browser!
7. Click the **"AWS Status"** button in the top navigation bar to verify all green checks on EC2, EBS, RDS, S3, and EFS!

