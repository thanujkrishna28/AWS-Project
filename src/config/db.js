const { Pool } = require('pg');
require('dotenv').config();

let pool = null;
let isRdsConnected = false;

// In-Memory mock store fallback (ensures the app runs locally even before RDS is provisioned)
const memoryStore = {
  users: [
    {
      id: 1,
      name: 'Enterprise Admin',
      email: 'admin@gathergo.com',
      password_hash: '$2a$10$vI8aWBnW3fID.ZQ4/zo1G.qHj9uLkJ5m5JekdZqN8Yv3kX1E1rFj6', // Admin@123
      phone: '+91 98765 43210',
      role: 'admin',
      created_at: new Date()
    },
    {
      id: 2,
      name: 'Rohit Sharma',
      email: 'demo@gathergo.com',
      password_hash: '$2a$10$vI8aWBnW3fID.ZQ4/zo1G.qHj9uLkJ5m5JekdZqN8Yv3kX1E1rFj6', // User@123
      phone: '+91 91234 56789',
      role: 'user',
      created_at: new Date()
    }
  ],
  venues: [
    { id: 1, name: "The Grand Taj Palace", location: "Mumbai", type: "Hotel", price: 15000, rating: 4.9, image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800", amenities: ["Pool", "Wifi", "Catering", "AC", "Parking"], description: "Majestic waterfront luxury offering world-class dining, ballrooms, and oceanfront suites.", capacity: 1200 },
    { id: 2, name: "Sunset Beach Resort & Spa", location: "Goa", type: "Resort", price: 12000, rating: 4.7, image: "https://images.unsplash.com/photo-1582719508461-905c673771fd?w=800", amenities: ["Pool", "Bar", "DJ", "Wifi"], description: "Tropical beachside retreat ideal for destination weddings, cocktail evenings, and gala celebrations.", capacity: 800 },
    { id: 3, name: "Royal Heritage Retreat", location: "Udaipur", type: "Palace", price: 25000, rating: 5.0, image: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800", amenities: ["Wifi", "Catering", "Decor", "Parking"], description: "Historic royal architecture overlooking serene lakes, with grand courtyards and heirloom chandeliers.", capacity: 1500 },
    { id: 4, name: "Connaught Corporate Loft", location: "Delhi", type: "Hall", price: 8000, rating: 4.5, image: "https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=800", amenities: ["Wifi", "AC", "Parking"], description: "Sleek, minimalist business amphitheater equipped with 4K projection and breakout lounges.", capacity: 400 },
    { id: 5, name: "Sahyadri Golf Estate", location: "Pune", type: "Resort", price: 18000, rating: 4.8, image: "https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800", amenities: ["Pool", "Catering", "Parking", "Wifi"], description: "Lush hillside estate with private 18-hole golf greens, manicured lawns, and executive banquet facilities.", capacity: 1000 },
    { id: 6, name: "UB City Banquet", location: "Bangalore", type: "Hall", price: 9500, rating: 4.6, image: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=800", amenities: ["Wifi", "AC", "Decor", "Catering"], description: "Centrally located luxury glass banquet with skyline views, automated mood lighting, and bespoke catering.", capacity: 600 },
    { id: 7, name: "Kerala Backwaters Resort", location: "Alleppey", type: "Resort", price: 14000, rating: 4.9, image: "https://images.unsplash.com/photo-1602002418082-a4443e081dd1?w=800", amenities: ["Pool", "Catering", "AC", "Wifi"], description: "Tranquil emerald waters and coconut groves featuring floating pavilion dining and Ayurvedic wellness.", capacity: 500 },
    { id: 8, name: "Jaipur Royal Pavilion", location: "Jaipur", type: "Palace", price: 22000, rating: 4.8, image: "https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?w=800", amenities: ["Catering", "Decor", "Parking", "Wifi"], description: "Pink City grandeur featuring sandstone arches, frescoed ballrooms, and royal Rajasthani hospitality.", capacity: 1400 },
    { id: 9, name: "Hitech City Convention Center", location: "Hyderabad", type: "Hall", price: 11000, rating: 4.7, image: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800", amenities: ["Wifi", "AC", "Parking", "Catering"], description: "State-of-the-art mega conference hall featuring simultaneous translation booths and acoustic isolation.", capacity: 2500 },
    { id: 10, name: "ITC Grand Chola", location: "Chennai", type: "Palace", price: 20000, rating: 4.9, image: "https://upload.wikimedia.org/wikipedia/commons/6/68/ITC-Grand-Chola-Chennai-2.JPG", amenities: ["Wifi", "Catering", "Pool", "Parking"], description: "Monument to the golden age of Chola architecture with hand-carved pillars and majestic ballrooms.", capacity: 1800 },
    { id: 11, name: "The Leela Palace", location: "Bangalore", type: "Palace", price: 24000, rating: 5.0, image: "https://upload.wikimedia.org/wikipedia/commons/0/05/Leela_Palace_view.JPG", amenities: ["Wifi", "AC", "Decor", "Pool"], description: "Opulent Vijayanagara-inspired palace nestled in landscaped gardens with royal culinary experiences.", capacity: 1200 },
    { id: 12, name: "The Oberoi Amarvilas", location: "Agra", type: "Hotel", price: 30000, rating: 5.0, image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800", amenities: ["Wifi", "Catering", "Pool", "Decor"], description: "Unrivaled views of the Taj Mahal with terraced lawns, reflective pools, and Mogul architecture.", capacity: 700 },
    { id: 13, name: "Taj Falaknuma Palace", location: "Hyderabad", type: "Palace", price: 28000, rating: 4.9, image: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800", amenities: ["Wifi", "Catering", "Parking", "Decor"], description: "The famed Mirror of the Sky palace of the Nizam, perched 2,000 feet above the historic city.", capacity: 900 },
    { id: 14, name: "JW Marriott", location: "Pune", type: "Hotel", price: 13000, rating: 4.7, image: "https://upload.wikimedia.org/wikipedia/commons/5/5e/Front_view_of_JW_Marriot%2C_Pune.jpg", amenities: ["Wifi", "AC", "Parking", "Pool"], description: "Contemporary sophistication in the heart of Pune with grand ballroom and rooftop skybar.", capacity: 1000 },
    { id: 15, name: "Rambagh Palace", location: "Jaipur", type: "Palace", price: 35000, rating: 5.0, image: "https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?w=800", amenities: ["Wifi", "Catering", "Decor", "Parking"], description: "Former residence of the Maharaja of Jaipur, offering marble halls and royal peacock gardens.", capacity: 1600 },
    { id: 16, name: "Taj Mahal Palace", location: "Mumbai", type: "Hotel", price: 32000, rating: 5.0, image: "https://images.unsplash.com/photo-1582719508461-905c673771fd?w=800", amenities: ["Wifi", "Pool", "Decor", "Parking"], description: "Legendary landmark hotel overlooking the Gateway of India with world-famous heritage wings.", capacity: 1500 }
  ],
  bookings: [
    {
      id: 1,
      user_id: 2,
      customer_name: "Aarav Singhania (Cognizant)",
      customer_email: "aarav.singhania@cognizant.com",
      venue_id: 1,
      venue_name: "The Grand Taj Palace",
      checkin_date: "2026-11-20",
      addons: { catering: true, decor: false },
      total_price: 35400,
      status: "Confirmed",
      payment_method: "Corporate Card",
      payment_date: new Date().toISOString()
    },
    {
      id: 2,
      user_id: 2,
      customer_name: "Pooja Malhotra (Deloitte Digital)",
      customer_email: "pooja.malhotra@deloitte.com",
      venue_id: 3,
      venue_name: "Royal Heritage Retreat",
      checkin_date: "2026-12-05",
      addons: { catering: true, decor: true },
      total_price: 59000,
      status: "Confirmed",
      payment_method: "Corporate NetBanking",
      payment_date: new Date().toISOString()
    },
    {
      id: 3,
      user_id: 2,
      customer_name: "Vikram Mehta (McKinsey & Co.)",
      customer_email: "vikram.mehta@mckinsey.com",
      venue_id: 2,
      venue_name: "Sunset Beach Resort & Spa",
      checkin_date: "2026-12-18",
      addons: { catering: true, decor: false },
      total_price: 28320,
      status: "Pending Review",
      payment_method: "PO Invoice",
      payment_date: new Date().toISOString()
    },
    {
      id: 4,
      user_id: 2,
      customer_name: "Ananya Roy (Google India)",
      customer_email: "ananya.roy@google.com",
      venue_id: 4,
      venue_name: "Connaught Corporate Loft",
      checkin_date: "2026-11-28",
      addons: { catering: false, decor: false },
      total_price: 18880,
      status: "Confirmed",
      payment_method: "Corporate Card",
      payment_date: new Date().toISOString()
    },
    {
      id: 5,
      user_id: 2,
      customer_name: "Rohan Kulkarni (Tata Motors)",
      customer_email: "rohan.kulkarni@tatamotors.com",
      venue_id: 5,
      venue_name: "Sahyadri Golf Estate",
      checkin_date: "2026-12-22",
      addons: { catering: true, decor: true },
      total_price: 42480,
      status: "Pending Review",
      payment_method: "UPI Enterprise",
      payment_date: new Date().toISOString()
    },
    {
      id: 6,
      user_id: 2,
      customer_name: "Sanjana Iyer (Amazon AWS)",
      customer_email: "sanjana.iyer@amazon.com",
      venue_id: 11,
      venue_name: "The Leela Palace",
      checkin_date: "2027-01-10",
      addons: { catering: true, decor: true },
      total_price: 56640,
      status: "In Progress",
      payment_method: "Corporate PO",
      payment_date: new Date().toISOString()
    }
  ],
  invoices: [
    {
      id: 1,
      invoice_number: "INV-2026-0001",
      booking_id: 1,
      user_id: 2,
      venue_name: "The Grand Taj Palace",
      base_price: 15000,
      platform_fee: 300,
      tax_amount: 2754,
      total_amount: 35400,
      pdf_path: "/invoices/INV-2026-0001.pdf",
      status: "Paid",
      generated_at: new Date().toISOString()
    }
  ],
  rfp_inquiries: [
    {
      id: 1,
      user_id: 2,
      venue_id: 3,
      venue_name: "Royal Heritage Retreat (Udaipur)",
      client_name: "Rohit Sharma (Cognizant India)",
      client_email: "demo@gathergo.com",
      client_phone: "+91 91234 56789",
      event_type: "Corporate Summit",
      attendees: 350,
      event_date: "2026-12-10",
      floorplan_layout: "Theater Setup",
      estimated_budget: 1500000,
      special_requirements: "High-speed optical fiber AV connectivity, stage LED backdrop, and Michelin dinner banquet.",
      status: "Under Review",
      created_at: new Date().toISOString()
    },
    {
      id: 2,
      user_id: 2,
      venue_id: 1,
      venue_name: "The Grand Taj Palace (Mumbai)",
      client_name: "Devika Sen (Tata Motors Leadership)",
      client_email: "devika.sen@tatamotors.com",
      client_phone: "+91 98221 44332",
      event_type: "Annual Leadership Conclave",
      attendees: 500,
      event_date: "2026-11-25",
      floorplan_layout: "Banquet Rounds",
      estimated_budget: 2400000,
      special_requirements: "360-degree cylindrical stage, dual 4K LED concert walls, presidential dinner banquet.",
      status: "Quotation Sent",
      created_at: new Date().toISOString()
    },
    {
      id: 3,
      user_id: 2,
      venue_id: 6,
      venue_name: "UB City Banquet (Bangalore)",
      client_name: "Rajesh Rao (Infosys Finacle)",
      client_email: "rajesh.rao@infosys.com",
      client_phone: "+91 99001 88776",
      event_type: "Global Partner Forum",
      attendees: 250,
      event_date: "2026-12-14",
      floorplan_layout: "Classroom Tiered",
      estimated_budget: 1150000,
      special_requirements: "Keynote presentation auditorium, 5 breakout rooms, evening cocktail networking.",
      status: "Contract Signed",
      created_at: new Date().toISOString()
    },
    {
      id: 4,
      user_id: 2,
      venue_id: 15,
      venue_name: "Rambagh Palace (Jaipur)",
      client_name: "Meera Kapoor (Deloitte India)",
      client_email: "meera.kapoor@deloitte.com",
      client_phone: "+91 98112 33445",
      event_type: "Executive Board Retreat",
      attendees: 180,
      event_date: "2027-01-18",
      floorplan_layout: "U-Shape Board",
      estimated_budget: 3200000,
      special_requirements: "Heritage palace courtyard welcome, royal gala dinner with Rajasthani folk artists and fireworks.",
      status: "Under Review",
      created_at: new Date().toISOString()
    }
  ],
  reviews: [
    {
      id: 1,
      venue_id: 1,
      user_id: 2,
      user_name: "Rohit Sharma",
      rating: 5,
      review_title: "Unmatched Elegance for our Annual Tech Summit",
      review_text: "The Grand Taj Palace delivered perfection. From high-speed AV connectivity to the gourmet banquet, our 600 attendees were astounded.",
      event_photo_url: "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=800",
      event_type: "Corporate Summit",
      created_at: new Date().toISOString()
    }
  ],
  vendors: [
    {
      id: 1,
      name: "The Liquid Alchemists",
      category: "Mixology & Bar",
      base_price: 45000,
      rating: 4.9,
      portfolio_image: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=800",
      description: "Artisanal cocktail curation, smoked infusion bars, and flair bartenders for luxury banquets.",
      verified: true
    },
    {
      id: 2,
      name: "Skyline Aerial & 4K Cinema",
      category: "Drone & Production",
      base_price: 75000,
      rating: 5.0,
      portfolio_image: "https://images.unsplash.com/photo-1533105079780-92b9be482077?w=800",
      description: "FAA-certified drone pilots, cinema-grade RED & Sony FX9 multi-camera global live broadcasting.",
      verified: true
    },
    {
      id: 3,
      name: "Acoustic Dynamics Pro",
      category: "Staging & AV",
      base_price: 60000,
      rating: 4.8,
      portfolio_image: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800",
      description: "Curved 4K LED concert walls, line-array concert audio systems, and DMX laser choreography.",
      verified: true
    },
    {
      id: 4,
      name: "Royal Petals Couture",
      category: "Floral & Decor",
      base_price: 80000,
      rating: 4.9,
      portfolio_image: "https://images.unsplash.com/photo-1519741497674-611481863552?w=800",
      description: "Imported Dutch orchids, floating chandelier florals, and bespoke mandap/stage architecture.",
      verified: true
    },
    {
      id: 5,
      name: "Black Shield Concierge",
      category: "Security & Valet",
      base_price: 35000,
      rating: 4.9,
      portfolio_image: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800",
      description: "Discreet executive VIP bodyguard escorts, crowd control logistics, and white-glove valet fleet.",
      verified: true
    },
    {
      id: 6,
      name: "Gourmet Symphony Sweets",
      category: "Artisanal Culinary",
      base_price: 50000,
      rating: 4.8,
      portfolio_image: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800",
      description: "French patisserie dessert bars, liquid nitrogen gelato stations, and gourmet midnight buffets.",
      verified: true
    }
  ],
  floorplans: [
    {
      id: 1,
      user_id: 2,
      layout_name: "Grand Gala Banquet Layout",
      total_capacity: 180,
      design_data: {
        stage: { x: 50, y: 10 },
        tables: 18,
        bar: true,
        djBooth: true
      },
      created_at: new Date().toISOString()
    }
  ]
};

// Check if AWS RDS credentials are provided
if (process.env.DB_HOST && process.env.DB_USER && process.env.DB_PASSWORD) {
  try {
    pool = new Pool({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT || 5432,
      database: process.env.DB_NAME || 'gathergo',
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 3000,
    });

    pool.query('SELECT NOW()', (err) => {
      if (err) {
        console.warn('⚠️ AWS RDS connection failed. Falling back to local in-memory store:', err.message);
        isRdsConnected = false;
      } else {
        console.log('✅ Connected to AWS RDS PostgreSQL database successfully.');
        isRdsConnected = true;
      }
    });
  } catch (e) {
    console.warn('⚠️ Could not initialize RDS Pool:', e.message);
  }
} else {
  console.log('ℹ️ No AWS RDS credentials in .env. Running in local test store mode.');
}

module.exports = {
  pool,
  isRdsConnected: () => isRdsConnected,
  memoryStore,
  query: async (text, params) => {
    if (pool && isRdsConnected) {
      return pool.query(text, params);
    }
    return null; // Signals controller to use memoryStore
  }
};

