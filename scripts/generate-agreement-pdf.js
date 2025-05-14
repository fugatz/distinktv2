import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get current file directory with ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * This script converts the HTML agreement files to PDFs for use with Dropbox Sign
 */
async function generatePDFs() {
  console.log('Starting PDF generation process...');
  
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
    executablePath: '/nix/store/nkl2ldzpybgikk6w8l8yf7ng3xf77xjr-chromium-120.0.6099.216/bin/chromium',
    ignoreDefaultArgs: ['--disable-extensions']
  });
  
  try {
    const page = await browser.newPage();

    // File pairs to convert (HTML source -> PDF destination)
    const filePairs = [
      { 
        source: path.join(__dirname, '../public/agreement-v1.1.html'),
        destination: path.join(__dirname, '../public/agreement-v1.1.pdf')
      },
      { 
        source: path.join(__dirname, '../public/agreement.html'),
        destination: path.join(__dirname, '../public/agreement.pdf')
      }
    ];
    
    for (const { source, destination } of filePairs) {
      if (!fs.existsSync(source)) {
        console.log(`Source file doesn't exist: ${source}, skipping...`);
        continue;
      }
      
      console.log(`Converting ${source} to PDF...`);
      
      // Read the HTML file
      const htmlContent = fs.readFileSync(source, 'utf8');
      
      // Set the content and wait until the page is fully rendered
      await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
      
      // Generate PDF
      const pdf = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: {
          top: '20px',
          right: '20px',
          bottom: '20px',
          left: '20px'
        }
      });
      
      // Save the PDF
      fs.writeFileSync(destination, pdf);
      
      console.log(`PDF saved to ${destination}`);
    }
  } catch (error) {
    console.error('Error generating PDFs:', error);
  } finally {
    await browser.close();
    console.log('PDF generation process completed');
  }
}

// Run the function
generatePDFs().catch(console.error);