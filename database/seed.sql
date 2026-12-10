-- =======================================================
-- GatherGO Enterprise Initial Seed Data
-- =======================================================

-- 1. Seed Users (passwords hashed with bcrypt; plaintext is 'Admin@123' and 'User@123')
INSERT INTO users (name, email, password_hash, phone, role)
VALUES 
('Enterprise Admin', 'admin@gathergo.com', '$2a$10$vI8aWBnW3fID.ZQ4/zo1G.qHj9uLkJ5m5JekdZqN8Yv3kX1E1rFj6', '+91 98765 43210', 'admin'),
('Rohit Sharma', 'demo@gathergo.com', '$2a$10$vI8aWBnW3fID.ZQ4/zo1G.qHj9uLkJ5m5JekdZqN8Yv3kX1E1rFj6', '+91 91234 56789', 'user')
ON CONFLICT (email) DO NOTHING;

-- 2. Seed Venues (All 16 premier properties)
INSERT INTO venues (name, location, type, price, rating, image, amenities, description, capacity)
VALUES
('The Grand Taj Palace', 'Mumbai', 'Hotel', 15000, 4.9, 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800', ARRAY['Pool', 'Wifi', 'Catering', 'AC', 'Parking'], 'Majestic waterfront luxury offering world-class dining, ballrooms, and oceanfront suites.', 1200),
('Sunset Beach Resort & Spa', 'Goa', 'Resort', 12000, 4.7, 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=800', ARRAY['Pool', 'Bar', 'DJ', 'Wifi'], 'Tropical beachside retreat ideal for destination weddings, cocktail evenings, and gala celebrations.', 800),
('Royal Heritage Retreat', 'Udaipur', 'Palace', 25000, 5.0, 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800', ARRAY['Wifi', 'Catering', 'Decor', 'Parking'], 'Historic royal architecture overlooking serene lakes, with grand courtyards and heirloom chandeliers.', 1500),
('Connaught Corporate Loft', 'Delhi', 'Hall', 8000, 4.5, 'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=800', ARRAY['Wifi', 'AC', 'Parking'], 'Sleek, minimalist business amphitheater equipped with 4K projection and breakout lounges.', 400),
('Sahyadri Golf Estate', 'Pune', 'Resort', 18000, 4.8, 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800', ARRAY['Pool', 'Catering', 'Parking', 'Wifi'], 'Lush hillside estate with private 18-hole golf greens, manicured lawns, and executive banquet facilities.', 1000),
('UB City Banquet', 'Bangalore', 'Hall', 9500, 4.6, 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=800', ARRAY['Wifi', 'AC', 'Decor', 'Catering'], 'Centrally located luxury glass banquet with skyline views, automated mood lighting, and bespoke catering.', 600),
('Kerala Backwaters Resort', 'Alleppey', 'Resort', 14000, 4.9, 'https://images.unsplash.com/photo-1602002418082-a4443e081dd1?w=800', ARRAY['Pool', 'Catering', 'AC', 'Wifi'], 'Tranquil emerald waters and coconut groves featuring floating pavilion dining and Ayurvedic wellness.', 500),
('Jaipur Royal Pavilion', 'Jaipur', 'Palace', 22000, 4.8, 'https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?w=800', ARRAY['Catering', 'Decor', 'Parking', 'Wifi'], 'Pink City grandeur featuring sandstone arches, frescoed ballrooms, and royal Rajasthani hospitality.', 1400),
('Hitech City Convention Center', 'Hyderabad', 'Hall', 11000, 4.7, 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800', ARRAY['Wifi', 'AC', 'Parking', 'Catering'], 'State-of-the-art mega conference hall featuring simultaneous translation booths and acoustic isolation.', 2500),
('ITC Grand Chola', 'Chennai', 'Palace', 20000, 4.9, 'https://upload.wikimedia.org/wikipedia/commons/6/68/ITC-Grand-Chola-Chennai-2.JPG', ARRAY['Wifi', 'Catering', 'Pool', 'Parking'], 'Monument to the golden age of Chola architecture with hand-carved pillars and majestic ballrooms.', 1800),
('The Leela Palace', 'Bangalore', 'Palace', 24000, 5.0, 'https://upload.wikimedia.org/wikipedia/commons/0/05/Leela_Palace_view.JPG', ARRAY['Wifi', 'AC', 'Decor', 'Pool'], 'Opulent Vijayanagara-inspired palace nestled in landscaped gardens with royal culinary experiences.', 1200),
('The Oberoi Amarvilas', 'Agra', 'Hotel', 30000, 5.0, 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800', ARRAY['Wifi', 'Catering', 'Pool', 'Decor'], 'Unrivaled views of the Taj Mahal with terraced lawns, reflective pools, and Mogul architecture.', 700),
('Taj Falaknuma Palace', 'Hyderabad', 'Palace', 28000, 4.9, 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800', ARRAY['Wifi', 'Catering', 'Parking', 'Decor'], 'The famed Mirror of the Sky palace of the Nizam, perched 2,000 feet above the historic city.', 900),
('JW Marriott', 'Pune', 'Hotel', 13000, 4.7, 'https://upload.wikimedia.org/wikipedia/commons/5/5e/Front_view_of_JW_Marriot%2C_Pune.jpg', ARRAY['Wifi', 'AC', 'Parking', 'Pool'], 'Contemporary sophistication in the heart of Pune with grand ballroom and rooftop skybar.', 1000),
('Rambagh Palace', 'Jaipur', 'Palace', 35000, 5.0, 'https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?w=800', ARRAY['Wifi', 'Catering', 'Decor', 'Parking'], 'Former residence of the Maharaja of Jaipur, offering marble halls and royal peacock gardens.', 1600),
('Taj Mahal Palace', 'Mumbai', 'Hotel', 32000, 5.0, 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=800', ARRAY['Wifi', 'Pool', 'Decor', 'Parking'], 'Legendary landmark hotel overlooking the Gateway of India with world-famous heritage wings.', 1500)
ON CONFLICT DO NOTHING;

-- 3. Seed Sample Reviews
INSERT INTO reviews (venue_id, user_id, user_name, rating, review_title, review_text, event_photo_url, event_type)
VALUES
(1, 2, 'Rohit Sharma', 5, 'Unmatched Elegance for our Annual Tech Summit', 'The Grand Taj Palace delivered perfection. From high-speed AV connectivity to the gourmet banquet, our 600 attendees were astounded.', 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=800', 'Corporate Summit'),
(3, 2, 'Ananya Birla', 5, 'Fairy-tale Royal Wedding Experience', 'Royal Heritage Retreat in Udaipur exceeded every expectation. The courtyard lighting and lake views created magic our guests will never forget.', 'https://images.unsplash.com/photo-1519741497674-611481863552?w=800', 'Luxury Wedding');

