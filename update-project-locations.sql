-- Update projects with sample location data
-- This script adds realistic test data for the newly added location fields

-- Update some projects with US locations
UPDATE projects 
SET 
    shoot_country = 'US',
    shoot_city = 'Los Angeles',
    shoot_lat = 34.0522,
    shoot_lng = -118.2437,
    allow_remote = false,
    local_talent_preferred = true
WHERE id IN (
    SELECT id FROM projects 
    ORDER BY id 
    LIMIT 3
);

-- Update some projects with UK locations
UPDATE projects 
SET 
    shoot_country = 'GB',
    shoot_city = 'London',
    shoot_lat = 51.5074,
    shoot_lng = -0.1278,
    allow_remote = true,
    local_talent_preferred = false
WHERE id IN (
    SELECT id FROM projects 
    ORDER BY id 
    LIMIT 3 OFFSET 3
);

-- Update some projects with Canadian locations
UPDATE projects 
SET 
    shoot_country = 'CA',
    shoot_city = 'Toronto',
    shoot_lat = 43.6532,
    shoot_lng = -79.3832,
    allow_remote = true,
    local_talent_preferred = true
WHERE id IN (
    SELECT id FROM projects 
    ORDER BY id 
    LIMIT 3 OFFSET 6
);

-- Update some projects with Australian locations
UPDATE projects 
SET 
    shoot_country = 'AU',
    shoot_city = 'Sydney',
    shoot_lat = -33.8688,
    shoot_lng = 151.2093,
    allow_remote = false,
    local_talent_preferred = false
WHERE id IN (
    SELECT id FROM projects 
    ORDER BY id 
    LIMIT 3 OFFSET 9
);

-- Update some projects with various European locations
UPDATE projects 
SET 
    shoot_country = 'FR',
    shoot_city = 'Paris',
    shoot_lat = 48.8566,
    shoot_lng = 2.3522,
    allow_remote = true,
    local_talent_preferred = true
WHERE id IN (
    SELECT id FROM projects 
    ORDER BY id 
    LIMIT 2 OFFSET 12
);

UPDATE projects 
SET 
    shoot_country = 'DE',
    shoot_city = 'Berlin',
    shoot_lat = 52.5200,
    shoot_lng = 13.4050,
    allow_remote = false,
    local_talent_preferred = true
WHERE id IN (
    SELECT id FROM projects 
    ORDER BY id 
    LIMIT 2 OFFSET 14
);

-- Update any remaining projects with New York location
UPDATE projects 
SET 
    shoot_country = 'US',
    shoot_city = 'New York',
    shoot_lat = 40.7128,
    shoot_lng = -74.0060,
    allow_remote = true,
    local_talent_preferred = false
WHERE shoot_country IS NULL;

-- Verify the updates
SELECT id, name, shoot_country, shoot_city, shoot_lat, shoot_lng, allow_remote, local_talent_preferred
FROM projects
ORDER BY id;