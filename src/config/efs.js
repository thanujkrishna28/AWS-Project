const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Default to configured EFS mount point, or fallback to local storage folder
const configuredMount = process.env.EFS_MOUNT_PATH;
let efsBasePath = path.join(__dirname, '../../storage/efs');
let isRealEfsMounted = false;

if (configuredMount && fs.existsSync(configuredMount)) {
  efsBasePath = configuredMount;
  isRealEfsMounted = true;
  console.log(`✅ AWS EFS Mount detected at: ${efsBasePath}`);
} else {
  // Ensure local shared directory exists
  if (!fs.existsSync(efsBasePath)) {
    fs.mkdirSync(efsBasePath, { recursive: true });
  }
}

// Ensure sub-directories exist for invoices, reports, and backups
const invoicesDir = path.join(efsBasePath, 'invoices');
const reportsDir = path.join(efsBasePath, 'reports');
const backupsDir = path.join(efsBasePath, 'backups');

if (!fs.existsSync(invoicesDir)) fs.mkdirSync(invoicesDir, { recursive: true });
if (!fs.existsSync(reportsDir)) fs.mkdirSync(reportsDir, { recursive: true });
if (!fs.existsSync(backupsDir)) fs.mkdirSync(backupsDir, { recursive: true });

module.exports = {
  efsBasePath,
  invoicesDir,
  reportsDir,
  backupsDir,
  isRealEfsMounted: () => isRealEfsMounted
};

