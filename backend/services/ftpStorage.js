/**
 * ============================================================================
 * DEPRECATED: FTP Storage Service
 * ============================================================================
 * 
 * ⚠️  THIS FILE IS DEPRECATED AND SCHEDULED FOR REMOVAL
 * 
 * This FTP service is NO LONGER USED for new uploads.
 * All new media uploads now use Supabase Storage (see supabaseStorage.js)
 * 
 * This file is ONLY kept temporarily for:
 * - The migration script (migrate-ftp-to-supabase.js)
 * - Legacy FTP file cleanup operations
 * 
 * REMOVAL TIMELINE:
 * - Keep until all FTP images are migrated to Supabase Storage
 * - Delete after 2-4 weeks of successful production operation
 * - See POST_MIGRATION_CLEANUP.md for removal instructions
 * 
 * DO NOT use this service for new features or uploads!
 * Use backend/services/supabaseStorage.js instead
 * 
 * ============================================================================
 */

import * as ftp from 'basic-ftp';
import { Readable } from 'stream';
import path from 'path';

const FTP_CONFIG = {
  host: process.env.FTP_HOST || '46.202.161.242',
  port: parseInt(process.env.FTP_PORT || '21'),
  user: process.env.FTP_USER || 'u901275346.kustomkoats.in',
  password: process.env.FTP_PASSWORD,
  secure: false,
};

const PUBLIC_FILE_URL = process.env.PUBLIC_FILE_URL || 'https://www.kustomkoats.in/uploads';
const FTP_UPLOAD_DIR = '/public_html/uploads';

async function getFTPClient() {
  const client = new ftp.Client();
  client.ftp.timeout = 30000; // 30 second timeout
  client.ftp.verbose = true; // Enable verbose logging for debugging
  
  try {
    await client.access(FTP_CONFIG);
    return client;
  } catch (error) {
    console.error('[FTP Connection Error]', {
      host: FTP_CONFIG.host,
      port: FTP_CONFIG.port,
      user: FTP_CONFIG.user,
      error: error.message
    });
    throw new Error(`FTP connection failed: ${error.message}`);
  }
}

/**
 * Upload a buffer to Hostinger FTP
 * @param {Buffer} buffer - File buffer
 * @param {string} folder - Subfolder (e.g. 'products', 'categories')
 * @param {string} filename - File name with extension
 * @returns {string} Public URL of the uploaded file
 */
export async function uploadToHostinger(buffer, folder, filename) {
  const client = await getFTPClient();
  try {
    const remotePath = `${FTP_UPLOAD_DIR}/${folder}`;
    
    // Ensure directory exists
    await client.ensureDir(remotePath);
    
    // Upload file from buffer
    const stream = Readable.from(buffer);
    const remoteFile = `${remotePath}/${filename}`;
    await client.uploadFrom(stream, remoteFile);
    
    const publicUrl = `${PUBLIC_FILE_URL}/${folder}/${filename}`;
    console.log(`[FTP] Uploaded: ${publicUrl}`);
    return publicUrl;
  } finally {
    client.close();
  }
}

/**
 * Delete a file from Hostinger FTP
 * @param {string} fileUrl - Public URL of the file to delete
 */
export async function deleteFromHostinger(fileUrl) {
  if (!fileUrl || !fileUrl.includes('/uploads/')) return;
  
  const client = await getFTPClient();
  try {
    // Extract path from URL: https://www.kustomkoats.in/uploads/products/abc.jpg
    const urlPath = fileUrl.replace(PUBLIC_FILE_URL, '');
    const remotePath = `${FTP_UPLOAD_DIR}${urlPath}`;
    await client.remove(remotePath);
    console.log(`[FTP] Deleted: ${remotePath}`);
  } catch (err) {
    console.warn(`[FTP] Delete failed (may not exist): ${err.message}`);
  } finally {
    client.close();
  }
}
