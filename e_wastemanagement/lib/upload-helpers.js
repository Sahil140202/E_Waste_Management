// lib/upload-helpers.js
import fs from 'fs';
import path from 'path';

/**
 * Ensures that the upload directory exists
 * This should be called during app initialization
 */
export function ensureUploadDirectoryExists() {
  const uploadDir = path.join(process.cwd(), 'public/uploads');
  
  if (!fs.existsSync(uploadDir)) {
    console.log('Creating upload directory...');
    fs.mkdirSync(uploadDir, { recursive: true });
    console.log('Upload directory created at:', uploadDir);
  }
}

// Import this function in your app.js/index.js or similar initialization file
// and call it to ensure the directory exists when your app starts