-- =======================================================
-- GatherGO Enterprise RDS Schema (PostgreSQL)
-- Optimized for AWS RDS Multi-AZ Deployment
-- =======================================================

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    role VARCHAR(20) DEFAULT 'user', -- 'user' or 'admin'
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Venues Table
CREATE TABLE IF NOT EXISTS venues (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    location VARCHAR(100) NOT NULL,
    type VARCHAR(50) NOT NULL,
    price NUMERIC(10, 2) NOT NULL,
    rating NUMERIC(3, 2) DEFAULT 5.0,
    image TEXT NOT NULL,
    amenities TEXT[] DEFAULT '{}',
    description TEXT,
    capacity INT DEFAULT 500,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Bookings Table
CREATE TABLE IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    venue_id INT REFERENCES venues(id) ON DELETE CASCADE,
    venue_name VARCHAR(255) NOT NULL,
    checkin_date DATE NOT NULL,
    addons JSONB DEFAULT '{}',
    total_price NUMERIC(10, 2) NOT NULL,
    status VARCHAR(50) DEFAULT 'Confirmed', -- 'Pending', 'Confirmed', 'Completed', 'Cancelled'
    payment_method VARCHAR(50) DEFAULT 'Card',
    payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Invoices Table (Tracked in RDS, generated file saved in EFS/S3)
CREATE TABLE IF NOT EXISTS invoices (
    id SERIAL PRIMARY KEY,
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    booking_id INT REFERENCES bookings(id) ON DELETE CASCADE,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    base_price NUMERIC(10, 2) NOT NULL,
    platform_fee NUMERIC(10, 2) NOT NULL,
    tax_amount NUMERIC(10, 2) NOT NULL,
    total_amount NUMERIC(10, 2) NOT NULL,
    pdf_path TEXT, -- EFS mount path or S3 URL
    status VARCHAR(50) DEFAULT 'Paid',
    generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. RFP Inquiries (Request for Proposal / Custom Event Quotations)
CREATE TABLE IF NOT EXISTS rfp_inquiries (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    venue_id INT REFERENCES venues(id) ON DELETE SET NULL,
    client_name VARCHAR(150) NOT NULL,
    client_email VARCHAR(255) NOT NULL,
    client_phone VARCHAR(50),
    event_type VARCHAR(100) NOT NULL, -- 'Corporate Summit', 'Luxury Wedding', 'Gala Dinner', 'Product Launch'
    attendees INT NOT NULL,
    event_date DATE NOT NULL,
    floorplan_layout VARCHAR(50) DEFAULT 'Banquet', -- 'Banquet', 'Theater', 'U-Shape', 'Classroom'
    estimated_budget NUMERIC(12, 2),
    special_requirements TEXT,
    brief_attachment_url TEXT, -- Uploaded to AWS S3
    status VARCHAR(50) DEFAULT 'Submitted', -- 'Submitted', 'Quoting', 'Approved', 'Declined'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Verified Reviews & Event Showcase Table
CREATE TABLE IF NOT EXISTS reviews (
    id SERIAL PRIMARY KEY,
    venue_id INT REFERENCES venues(id) ON DELETE CASCADE,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    user_name VARCHAR(150) NOT NULL,
    rating INT CHECK (rating >= 1 AND rating <= 5),
    review_title VARCHAR(200),
    review_text TEXT NOT NULL,
    event_photo_url TEXT, -- Real event photo stored in AWS S3
    event_type VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_venues_location ON venues(location);
CREATE INDEX IF NOT EXISTS idx_venues_price ON venues(price);
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_invoices_booking ON invoices(booking_id);
CREATE INDEX IF NOT EXISTS idx_reviews_venue ON reviews(venue_id);



-- 7. Vendors Marketplace Table
CREATE TABLE IF NOT EXISTS vendors (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL, -- 'Mixology', 'Media & Drone', 'Staging & AV', 'Decor', 'Security'
    base_price NUMERIC(10, 2) NOT NULL,
    rating NUMERIC(3, 2) DEFAULT 5.0,
    portfolio_image TEXT NOT NULL,
    description TEXT,
    verified BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 8. Floorplan & Seating Designs Table
CREATE TABLE IF NOT EXISTS floorplans (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    venue_id INT REFERENCES venues(id) ON DELETE SET NULL,
    layout_name VARCHAR(150) NOT NULL,
    total_capacity INT NOT NULL,
    design_data JSONB NOT NULL, -- Coordinates of tables, stage, bar, etc.
    blueprint_s3_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
