const { Pool } = require('pg');

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

// Vimeo service functions (copied from server/services/vimeo-service.ts)
function extractVimeoId(url) {
  if (!url) return null;
  
  const regex = /(?:vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/(?:[^\/]*)\/videos\/|album\/(?:\d+)\/video\/|video\/|)(\d+)(?:$|\/|\?))|(?:player\.vimeo\.com\/video\/(\d+)(?:$|\/))/;
  const match = url.match(regex);
  
  if (match) {
    return match[1] || match[2];
  }
  
  return null;
}

async function getVimeoVideoInfo(url) {
  const vimeoId = extractVimeoId(url);
  if (!vimeoId) {
    console.error('Failed to extract Vimeo ID from URL:', url);
    return null;
  }
  
  try {
    const oembedUrl = `https://vimeo.com/api/oembed.json?url=https://vimeo.com/${vimeoId}&maxwidth=1280&maxheight=720`;
    console.log('Requesting Vimeo oEmbed data from:', oembedUrl);
    
    const fetch = (await import('node-fetch')).default;
    const response = await fetch(oembedUrl);
    
    if (response.ok) {
      const data = await response.json();
      console.log('Successfully received Vimeo data for video ID:', vimeoId);
      return data;
    }
    
    console.log(`oEmbed endpoint failed: ${response.statusText}`);
    return null;
  } catch (error) {
    console.error('Error fetching Vimeo data:', error);
    return null;
  }
}

async function updateVimeoThumbnails() {
  try {
    // Get all portfolio items with Vimeo videos but no thumbnails
    const result = await pool.query(`
      SELECT id, title, video_url, thumbnail_url
      FROM portfolio_items 
      WHERE video_url LIKE '%vimeo.com%' 
      AND (thumbnail_url IS NULL OR thumbnail_url = '')
    `);
    
    console.log(`Found ${result.rows.length} portfolio items with Vimeo videos missing thumbnails`);
    
    for (const item of result.rows) {
      console.log(`\nProcessing item ${item.id}: "${item.title}"`);
      console.log(`Video URL: ${item.video_url}`);
      
      const vimeoData = await getVimeoVideoInfo(item.video_url);
      
      if (vimeoData && vimeoData.thumbnail_url) {
        console.log(`Found thumbnail: ${vimeoData.thumbnail_url}`);
        
        // Update the database with the thumbnail
        await pool.query(
          'UPDATE portfolio_items SET thumbnail_url = $1 WHERE id = $2',
          [vimeoData.thumbnail_url, item.id]
        );
        
        console.log(`✅ Updated thumbnail for item ${item.id}`);
      } else {
        console.log(`❌ Could not fetch thumbnail for item ${item.id}`);
      }
      
      // Add a small delay to be respectful to Vimeo's API
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    console.log('\n🎯 Thumbnail update process completed!');
    
    // Show final results
    const finalResult = await pool.query(`
      SELECT id, title, video_url, thumbnail_url
      FROM portfolio_items 
      WHERE video_url LIKE '%vimeo.com%'
    `);
    
    console.log('\n📊 Final status of Vimeo portfolio items:');
    for (const item of finalResult.rows) {
      const hasThumbnail = item.thumbnail_url && item.thumbnail_url.length > 0;
      console.log(`${hasThumbnail ? '✅' : '❌'} Item ${item.id}: "${item.title}" - ${hasThumbnail ? 'Has thumbnail' : 'No thumbnail'}`);
    }
    
  } catch (error) {
    console.error('Error updating thumbnails:', error);
  } finally {
    await pool.end();
  }
}

updateVimeoThumbnails();
