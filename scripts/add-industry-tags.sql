-- Add industry tags script

-- Function to insert tags only if they don't exist
CREATE OR REPLACE FUNCTION insert_tag_if_not_exists(tag_name TEXT, tag_category TEXT, tag_type TEXT) RETURNS VOID AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM tags WHERE name = tag_name) THEN
        INSERT INTO tags (name, category, type) VALUES (tag_name, tag_category, tag_type);
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Insert industry tags
SELECT insert_tag_if_not_exists('Automotive', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Pharmaceutical & Medical', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Food & Beverage', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Telecommunications', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Insurance', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Personal Care & Beauty', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Consumer Packaged Goods (CPG)', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Home Improvement & Furnishings', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('E-commerce', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Quick Service Restaurants (QSR)', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Luxury Goods', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Sports & Recreation', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Electronics', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Streaming Services', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Gaming', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Health & Wellness', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Fitness & Nutrition', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Professional Services', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Legal Services', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Real Estate & Property', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Energy & Utilities', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Agriculture & Farming', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Manufacturing', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Transportation & Logistics', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Apparel & Fashion', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Children''s Products & Services', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Pet Products & Services', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Financial Technology (FinTech)', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Dating & Relationships', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Government & Public Services', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Media & Publishing', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Sports Equipment & Apparel', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Alcoholic Beverages', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Business Services (B2B)', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Electric Vehicles (EV)', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Sustainable Products', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Plant-Based Foods', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Digital Health & Telemedicine', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Subscription Services', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Smart Home Technology', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Wearable Technology', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Cryptocurrency & Blockchain', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Mental Health Services', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Cannabis', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Virtual Reality & Augmented Reality', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Artificial Intelligence Services', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Robotics', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Direct-to-Consumer (DTC) Brands', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Renewable Energy', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Wellness Tourism', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Adventure & Outdoor Recreation', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Craft & Artisanal Products', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Ethical & Fair Trade', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Space Technology & Tourism', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('International Brands', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Ethnic Foods & Products', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Cultural Festivals & Events', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Indigenous Products & Services', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Diaspora-Targeted Services', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Local & Community Services', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Heritage & Traditional Crafts', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Regional Tourism', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Multinational Corporations', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Locally-Sourced Products', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Aviation & Airlines', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Cruise Lines', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Theme Parks & Attractions', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Sporting Events & Teams', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Award Shows & Ceremonies', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Film Studios & Production', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Television Networks', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Radio & Podcasts', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Festivals & Concerts', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Museums & Cultural Institutions', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Professional Organizations', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Conferences & Trade Shows', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Mobile Applications', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Software as a Service (SaaS)', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Cloud Computing Services', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Cybersecurity Services', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Hardware Manufacturers', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Biotechnology', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Medical Devices', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Youth & Teen Market', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Young Adult', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Family-Focused', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Senior & Retirement', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Luxury Consumers', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Budget/Value Consumers', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Professional & Business', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Health-Conscious', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Eco-Conscious', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Tech-Savvy', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('LGBTQ+ Market', 'Industry', 'Self');
SELECT insert_tag_if_not_exists('Multicultural Market', 'Industry', 'Self');

-- Drop the temporary function
DROP FUNCTION insert_tag_if_not_exists(TEXT, TEXT, TEXT);

-- Show count of industry tags after adding
SELECT COUNT(*) AS total_industry_tags FROM tags WHERE category = 'Industry' OR category = 'industry';