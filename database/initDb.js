const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function initDb() {
  if (!process.env.DB_HOST || !process.env.DB_USER) {
    console.error('❌ Please configure DB_HOST, DB_USER, and DB_PASSWORD in your .env file first.');
    process.exit(1);
  }

  console.log(`Connecting to AWS RDS at ${process.env.DB_HOST}:${process.env.DB_PORT || 5432}...`);
  const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'gathergo',
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
  });

  try {
    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
    console.log('⏳ Running schema creation...');
    await pool.query(schemaSql);
    console.log('✅ Schema tables created successfully in AWS RDS.');

    const seedSql = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf-8');
    console.log('⏳ Seeding initial venues and users...');
    await pool.query(seedSql);
    console.log('✅ Initial database seed completed successfully!');

    // Ensure Admin and Demo user passwords always match bcrypt hashes
    const adminHash = await bcrypt.hash('Admin@123', 10);
    const userHash = await bcrypt.hash('User@123', 10);
    await pool.query("UPDATE users SET password_hash = $1 WHERE email = 'admin@gathergo.com'", [adminHash]);
    await pool.query("UPDATE users SET password_hash = $1 WHERE email = 'demo@gathergo.com'", [userHash]);
    console.log('✅ Guaranteed Admin & User credentials synchronized in RDS.');

    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('❌ Database initialization failed:', err.message);
    await pool.end();
    process.exit(1);
  }
}

initDb();

