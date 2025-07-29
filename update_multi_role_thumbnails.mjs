#!/usr/bin/env node

import { config } from 'dotenv';
import { Client } from 'pg';

// Load environment variables
config();

const client = new Client({
  connectionString: process.env.DATABASE_URL,
});

// Vimeo oEmbed endpoint
const VIMEO_OEMBED_API = 'https://vimeo.com/api/oembed.json';

// Function to extract Vimeo ID from URL
function extractVimeoId(url) {
  if (!url) return null;
  const match = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return match ? match[1] : null;
}

// Function to fetch Vimeo thumbnail
async function fetchVimeoThumbnail(videoUrl) {
  try {
    const vimeoId = extractVimeoId(videoUrl);
    if (!vimeoId) return null;

    const response = await fetch(`${VIMEO_OEMBED_API}?url=https://vimeo.com/${vimeoId}&width=1280`);
    
    if (!response.ok) {
      console.warn(`⚠️  Failed to fetch oEmbed for Vimeo ID ${vimeoId}: ${response.status}`);
      return null;
    }

    const data = await response.json();
    return data.thumbnail_url || null;
  } catch (error) {
    console.error(`❌ Error fetching Vimeo thumbnail for ${videoUrl}:`, error.message);
    return null;
  }
}

// Function to update director portfolio thumbnails (existing)
async function updateDirectorThumbnails() {
  console.log('\n🎬 Updating Director Portfolio Thumbnails...');
  
  try {
    const result = await client.query(`
      SELECT id, title, video_url, thumbnail_url 
      FROM portfolio_items 
      WHERE video_url IS NOT NULL 
      AND video_url != ''
      AND video_url LIKE '%vimeo.com%'
      ORDER BY id
    `);

    console.log(`📊 Found ${result.rows.length} director videos to process`);

    let updateCount = 0;
    for (const item of result.rows) {
      const thumbnail = await fetchVimeoThumbnail(item.video_url);
      
      if (thumbnail) {
        await client.query(
          'UPDATE portfolio_items SET thumbnail_url = $1 WHERE id = $2',
          [thumbnail, item.id]
        );
        console.log(`✅ Updated director portfolio ${item.id}: "${item.title}"`);
        updateCount++;
      } else {
        console.log(`⚠️  Skipped director portfolio ${item.id}: "${item.title}" (no thumbnail)`);
      }
      
      // Rate limiting - wait 100ms between requests
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    console.log(`🎯 Directors: Updated ${updateCount}/${result.rows.length} thumbnails`);
  } catch (error) {
    console.error('❌ Error updating director thumbnails:', error);
  }
}

// Function to update editor portfolio thumbnails
async function updateEditorThumbnails() {
  console.log('\n✂️  Updating Editor Portfolio Thumbnails...');
  
  try {
    const result = await client.query(`
      SELECT id, title, video_url, thumbnail_url 
      FROM editor_portfolio_items 
      WHERE video_url IS NOT NULL 
      AND video_url != ''
      AND video_url LIKE '%vimeo.com%'
      ORDER BY id
    `);

    console.log(`📊 Found ${result.rows.length} editor videos to process`);

    let updateCount = 0;
    for (const item of result.rows) {
      const thumbnail = await fetchVimeoThumbnail(item.video_url);
      
      if (thumbnail) {
        await client.query(
          'UPDATE editor_portfolio_items SET thumbnail_url = $1 WHERE id = $2',
          [thumbnail, item.id]
        );
        console.log(`✅ Updated editor portfolio ${item.id}: "${item.title}"`);
        updateCount++;
      } else {
        console.log(`⚠️  Skipped editor portfolio ${item.id}: "${item.title}" (no thumbnail)`);
      }
      
      // Rate limiting - wait 100ms between requests
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    console.log(`🎯 Editors: Updated ${updateCount}/${result.rows.length} thumbnails`);
  } catch (error) {
    console.error('❌ Error updating editor thumbnails:', error);
  }
}

// Function to update creator portfolio thumbnails
async function updateCreatorThumbnails() {
  console.log('\n🎨 Updating Creator Portfolio Thumbnails...');
  
  try {
    const result = await client.query(`
      SELECT id, title, content_url, thumbnail_url 
      FROM creator_portfolio_items 
      WHERE content_url IS NOT NULL 
      AND content_url != ''
      AND content_url LIKE '%vimeo.com%'
      ORDER BY id
    `);

    console.log(`📊 Found ${result.rows.length} creator videos to process`);

    let updateCount = 0;
    for (const item of result.rows) {
      const thumbnail = await fetchVimeoThumbnail(item.content_url);
      
      if (thumbnail) {
        await client.query(
          'UPDATE creator_portfolio_items SET thumbnail_url = $1 WHERE id = $2',
          [thumbnail, item.id]
        );
        console.log(`✅ Updated creator portfolio ${item.id}: "${item.title}"`);
        updateCount++;
      } else {
        console.log(`⚠️  Skipped creator portfolio ${item.id}: "${item.title}" (no thumbnail)`);
      }
      
      // Rate limiting - wait 100ms between requests
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    console.log(`🎯 Creators: Updated ${updateCount}/${result.rows.length} thumbnails`);
  } catch (error) {
    console.error('❌ Error updating creator thumbnails:', error);
  }
}

// Function to update photographer portfolio thumbnails (they use media_urls JSONB)
async function updatePhotographerThumbnails() {
  console.log('\n📸 Updating Photographer Portfolio Thumbnails...');
  
  try {
    const result = await client.query(`
      SELECT id, title, media_urls 
      FROM photographer_portfolio_items 
      WHERE media_urls IS NOT NULL 
      AND media_urls != '{}'::jsonb
      ORDER BY id
    `);

    console.log(`📊 Found ${result.rows.length} photographer items to process`);

    let updateCount = 0;
    for (const item of result.rows) {
      const mediaUrls = item.media_urls;
      let videoUrl = null;
      
      // Check for video URL in various media_urls fields
      if (mediaUrls.primary && mediaUrls.primary.includes('vimeo.com')) {
        videoUrl = mediaUrls.primary;
      } else if (mediaUrls.video && mediaUrls.video.includes('vimeo.com')) {
        videoUrl = mediaUrls.video;
      }
      
      if (videoUrl) {
        const thumbnail = await fetchVimeoThumbnail(videoUrl);
        
        if (thumbnail) {
          // Update the media_urls JSONB with thumbnail
          const updatedMediaUrls = {
            ...mediaUrls,
            thumbnail: thumbnail
          };
          
          await client.query(
            'UPDATE photographer_portfolio_items SET media_urls = $1 WHERE id = $2',
            [JSON.stringify(updatedMediaUrls), item.id]
          );
          console.log(`✅ Updated photographer portfolio ${item.id}: "${item.title}"`);
          updateCount++;
        } else {
          console.log(`⚠️  Skipped photographer portfolio ${item.id}: "${item.title}" (no thumbnail)`);
        }
      }
      
      // Rate limiting - wait 100ms between requests
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    console.log(`🎯 Photographers: Updated ${updateCount}/${result.rows.length} thumbnails`);
  } catch (error) {
    console.error('❌ Error updating photographer thumbnails:', error);
  }
}

// Main execution function
async function main() {
  console.log('🚀 Starting Multi-Role Thumbnail Update Process...');
  console.log('='.repeat(60));
  
  try {
    await client.connect();
    console.log('✅ Connected to database');
    
    // Update thumbnails for all roles
    await updateDirectorThumbnails();
    await updateEditorThumbnails();
    await updateCreatorThumbnails();
    await updatePhotographerThumbnails();
    
    console.log('\n' + '='.repeat(60));
    console.log('🎉 Multi-role thumbnail update completed successfully!');
    
  } catch (error) {
    console.error('❌ Script execution failed:', error);
    process.exit(1);
  } finally {
    await client.end();
    console.log('🔌 Database connection closed');
  }
}

// Run the script
main();