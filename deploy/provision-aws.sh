#!/bin/bash
# =========================================================================
# GatherGO Enterprise - Automated AWS Infrastructure Provisioner
# Requires: AWS CLI v2 configured with 'aws configure'
# =========================================================================

set -e

# Configuration Variables
AWS_REGION="us-east-1"
VPC_CIDR="10.0.0.0/16"
PUBLIC_SUBNET_CIDR="10.0.1.0/24"
PRIVATE_SUBNET_1_CIDR="10.0.10.0/24"
PRIVATE_SUBNET_2_CIDR="10.0.20.0/24"
PROJECT_TAG="GatherGO-Enterprise"
DB_PASS="GatherGoSecure2026!"
RAND_ID=$RANDOM
S3_BUCKET_NAME="gathergo-assets-${RAND_ID}"

echo "=========================================================="
echo "🚀 Starting Automated AWS Cloud Provisioning (${AWS_REGION})"
echo "=========================================================="

# 1. Create VPC
echo "1. Creating Virtual Private Cloud (VPC)..."
VPC_ID=$(aws ec2 create-vpc --cidr-block $VPC_CIDR --region $AWS_REGION --query 'Vpc.VpcId' --output text)
aws ec2 create-tags --resources $VPC_ID --tags Key=Name,Value="${PROJECT_TAG}-VPC" --region $AWS_REGION
aws ec2 modify-vpc-attribute --vpc-id $VPC_ID --enable-dns-hostnames "{\"Value\":true}" --region $AWS_REGION
aws ec2 modify-vpc-attribute --vpc-id $VPC_ID --enable-dns-support "{\"Value\":true}" --region $AWS_REGION
echo "   ✅ VPC Created: $VPC_ID"

# 2. Create Internet Gateway & Attach to VPC
echo "2. Creating Internet Gateway (IGW)..."
IGW_ID=$(aws ec2 create-internet-gateway --region $AWS_REGION --query 'InternetGateway.InternetGatewayId' --output text)
aws ec2 attach-internet-gateway --vpc-id $VPC_ID --internet-gateway-id $IGW_ID --region $AWS_REGION
aws ec2 create-tags --resources $IGW_ID --tags Key=Name,Value="${PROJECT_TAG}-IGW" --region $AWS_REGION
echo "   ✅ IGW Attached: $IGW_ID"

# 3. Create Subnets
echo "3. Creating Multi-AZ Subnets..."
PUB_SUBNET=$(aws ec2 create-subnet --vpc-id $VPC_ID --cidr-block $PUBLIC_SUBNET_CIDR --availability-zone "${AWS_REGION}a" --region $AWS_REGION --query 'Subnet.SubnetId' --output text)
PRIV_SUBNET_1=$(aws ec2 create-subnet --vpc-id $VPC_ID --cidr-block $PRIVATE_SUBNET_1_CIDR --availability-zone "${AWS_REGION}a" --region $AWS_REGION --query 'Subnet.SubnetId' --output text)
PRIV_SUBNET_2=$(aws ec2 create-subnet --vpc-id $VPC_ID --cidr-block $PRIVATE_SUBNET_2_CIDR --availability-zone "${AWS_REGION}b" --region $AWS_REGION --query 'Subnet.SubnetId' --output text)

aws ec2 modify-subnet-attribute --subnet-id $PUB_SUBNET --map-public-ip-on-launch --region $AWS_REGION
echo "   ✅ Public Subnet: $PUB_SUBNET"
echo "   ✅ Private Subnet 1: $PRIV_SUBNET_1"
echo "   ✅ Private Subnet 2: $PRIV_SUBNET_2"

# 4. Route Table for Public Subnet
echo "4. Setting up Routing Tables..."
PUB_RT=$(aws ec2 create-route-table --vpc-id $VPC_ID --region $AWS_REGION --query 'RouteTable.RouteTableId' --output text)
aws ec2 create-route --route-table-id $PUB_RT --destination-cidr-block 0.0.0.0/0 --gateway-id $IGW_ID --region $AWS_REGION > /dev/null
aws ec2 associate-route-table --subnet-id $PUB_SUBNET --route-table-id $PUB_RT --region $AWS_REGION > /dev/null
echo "   ✅ Public Route Table Active: $PUB_RT"

# 5. Create Security Groups
echo "5. Creating Tiered Security Groups..."
EC2_SG=$(aws ec2 create-security-group --group-name "${PROJECT_TAG}-EC2-SG" --description "EC2 App Server SG" --vpc-id $VPC_ID --region $AWS_REGION --query 'GroupId' --output text)
RDS_SG=$(aws ec2 create-security-group --group-name "${PROJECT_TAG}-RDS-SG" --description "RDS DB SG" --vpc-id $VPC_ID --region $AWS_REGION --query 'GroupId' --output text)
EFS_SG=$(aws ec2 create-security-group --group-name "${PROJECT_TAG}-EFS-SG" --description "EFS File System SG" --vpc-id $VPC_ID --region $AWS_REGION --query 'GroupId' --output text)

# EC2 Inbound: HTTP (80) & SSH (22)
aws ec2 authorize-security-group-ingress --group-id $EC2_SG --protocol tcp --port 80 --cidr 0.0.0.0/0 --region $AWS_REGION
aws ec2 authorize-security-group-ingress --group-id $EC2_SG --protocol tcp --port 22 --cidr 0.0.0.0/0 --region $AWS_REGION

# RDS Inbound: PostgreSQL (5432) from EC2 SG only
aws ec2 authorize-security-group-ingress --group-id $RDS_SG --protocol tcp --port 5432 --source-group $EC2_SG --region $AWS_REGION

# EFS Inbound: NFS (2049) from EC2 SG only
aws ec2 authorize-security-group-ingress --group-id $EFS_SG --protocol tcp --port 2049 --source-group $EC2_SG --region $AWS_REGION

echo "   ✅ Security Groups Created: EC2 ($EC2_SG), RDS ($RDS_SG), EFS ($EFS_SG)"

# 6. Create S3 Bucket for Media & Briefs
echo "6. Provisioning Amazon S3 Bucket..."
aws s3api create-bucket --bucket $S3_BUCKET_NAME --region $AWS_REGION
aws s3api put-bucket-encryption --bucket $S3_BUCKET_NAME --server-side-encryption-configuration '{"Rules": [{"ApplyServerSideEncryptionByDefault": {"SSEAlgorithm": "AES256"}}]}' --region $AWS_REGION
echo "   ✅ S3 Bucket Created: $S3_BUCKET_NAME"

# 7. Create EFS File System
echo "7. Provisioning Amazon EFS File System..."
EFS_ID=$(aws efs create-file-system --performance-mode generalPurpose --throughput-mode bursting --encrypted --tags Key=Name,Value="${PROJECT_TAG}-EFS" --region $AWS_REGION --query 'FileSystemId' --output text)
echo "   ⏳ Waiting for EFS initialization..."
sleep 10
aws efs create-mount-target --file-system-id $EFS_ID --subnet-id $PRIV_SUBNET_1 --security-groups $EFS_SG --region $AWS_REGION > /dev/null
echo "   ✅ EFS File System Created: $EFS_ID"

# 8. Create RDS PostgreSQL Database
echo "8. Provisioning Amazon RDS PostgreSQL..."
aws rds create-db-subnet-group --db-subnet-group-name "${PROJECT_TAG}-db-subnets" --db-subnet-group-description "RDS Subnet Group" --subnet-ids $PRIV_SUBNET_1 $PRIV_SUBNET_2 --region $AWS_REGION > /dev/null

aws rds create-db-instance \
  --db-instance-identifier "gathergo-rds-db" \
  --db-instance-class db.t4g.micro \
  --engine postgres \
  --engine-version 16.3 \
  --master-username postgres \
  --master-user-password $DB_PASS \
  --allocated-storage 20 \
  --storage-type gp3 \
  --db-name gathergo \
  --db-subnet-group-name "${PROJECT_TAG}-db-subnets" \
  --vpc-security-group-ids $RDS_SG \
  --no-publicly-accessible \
  --region $AWS_REGION > /dev/null

echo "   ✅ RDS Database provisioning initiated: gathergo-rds-db"

# 9. Summary & Generated .env
echo "=========================================================="
echo "🎉 INFRASTRUCTURE PROVISIONING COMPLETE!"
echo "=========================================================="
cat << EOF > .env
PORT=3000
NODE_ENV=production
JWT_SECRET=gathergo_enterprise_secret_$(date +%s)
DB_HOST=gathergo-rds-db.<account_id>.${AWS_REGION}.rds.amazonaws.com
DB_PORT=5432
DB_NAME=gathergo
DB_USER=postgres
DB_PASSWORD=${DB_PASS}
DB_SSL=true
AWS_REGION=${AWS_REGION}
S3_BUCKET_NAME=${S3_BUCKET_NAME}
EFS_MOUNT_PATH=/mnt/gathergo-efs
EOF

echo "Generated production .env file with your new AWS service endpoints."

