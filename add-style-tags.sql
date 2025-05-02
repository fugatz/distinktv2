-- Add new style tags to database

-- First, let's create a temporary table with the new tags we want to add
CREATE TEMP TABLE new_style_tags (name TEXT, category TEXT, type TEXT);

-- Insert all the new style tags we want to add
INSERT INTO new_style_tags (name, category, type) VALUES 
('Action', 'Style', 'self'),
('Drama', 'Style', 'self'),
('Comedy', 'Style', 'self'),
('Thriller', 'Style', 'self'),
('Horror', 'Style', 'self'),
('Romance', 'Style', 'self'),
('Animation', 'Style', 'self'),
('Fantasy', 'Style', 'self'),
('Sci-Fi', 'Style', 'self'),
('Musical', 'Style', 'self'),
('Noir', 'Style', 'self'),
('Western', 'Style', 'self'),
('Satire', 'Style', 'self'),
('Biopic', 'Style', 'self'),
('Surreal', 'Style', 'self'),
('Minimalist', 'Style', 'self'),
('Naturalistic', 'Style', 'self'),
('Stylized', 'Style', 'self'),
('Kinetic', 'Style', 'self'),
('Intimate', 'Style', 'self'),
('Performance-driven', 'Style', 'self'),
('Visual', 'Style', 'self'),
('Grounded', 'Style', 'self'),
('Dreamlike', 'Style', 'self'),
('Suspenseful', 'Style', 'self'),
('Dialogue-heavy', 'Style', 'self'),
('Improvised', 'Style', 'self'),
('Period', 'Style', 'self'),
('Contemporary', 'Style', 'self'),
('Psychological', 'Style', 'self'),
('Gritty', 'Style', 'self'),
('Glossy', 'Style', 'self'),
('Epic', 'Style', 'self'),
('Indie', 'Style', 'self'),
('Arthouse', 'Style', 'self'),
('VFX', 'Style', 'self'),
('Practical', 'Style', 'self'),
('Motion-capture', 'Style', 'self'),
('Single-take', 'Style', 'self'),
('Handheld', 'Style', 'self'),
('Static', 'Style', 'self'),
('Fast-paced', 'Style', 'self'),
('Slow-burn', 'Style', 'self'),
('Character-driven', 'Style', 'self'),
('Conceptual', 'Style', 'self'),
('Genre-bending', 'Style', 'self');

-- Insert new tags that don't already exist (case-insensitive)
INSERT INTO tags (name, category, type)
SELECT nst.name, nst.category, nst.type
FROM new_style_tags nst
WHERE NOT EXISTS (
  SELECT 1 FROM tags 
  WHERE LOWER(tags.name) = LOWER(nst.name)
);

-- Show the newly added tags
SELECT * FROM tags 
WHERE name IN (SELECT name FROM new_style_tags)
ORDER BY id;