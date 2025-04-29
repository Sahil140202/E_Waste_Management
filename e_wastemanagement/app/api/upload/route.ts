// app/api/upload/route.ts
import { NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';

// Configure Cloudinary here
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

interface UploadResponse {
  imageUrls: string[];
}

interface ErrorResponse {
  error: string;
}

// Helper function to upload a file to Cloudinary
async function uploadToCloudinary(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  
  return new Promise((resolve, reject) => {
    // Create a temporary writable stream to pipe the buffer
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'e-waste-app', // Organize files in a folder
        resource_type: 'auto', // Auto-detect resource type
      },
      (error, result) => {
        if (error) {
          console.error('Cloudinary upload error:', error);
          reject(error);
        } else {
          resolve(result?.secure_url || '');
        }
      }
    );
    
    // Convert buffer to stream and pipe to Cloudinary
    const Readable = require('stream').Readable;
    const readableStream = new Readable();
    readableStream.push(buffer);
    readableStream.push(null);
    readableStream.pipe(uploadStream);
  });
}

export async function POST(request: Request): Promise<Response> {
  try {
    const formData: FormData = await request.formData();
    console.log('FormData received');
    
    const files = formData.getAll('images') as File[];
    console.log(`Files found: ${files.length}`);
    
    if (!files || files.length === 0) {
      return NextResponse.json<ErrorResponse>(
        { error: 'No files received' },
        { status: 400 }
      );
    }

    const imageUrls: string[] = [];

    // Process each file
    const uploadPromises = files.map(file => uploadToCloudinary(file));
    const uploadedUrls = await Promise.all(uploadPromises);
    
    // Add all successful uploads to our results
    imageUrls.push(...uploadedUrls.filter(url => url));

    return NextResponse.json<UploadResponse>({ imageUrls });
  } catch (error) {
    // Log the full error for debugging
    console.error('Upload error:', error);
    return NextResponse.json<ErrorResponse>(
      { error: `Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}` },
      { status: 500 }
    );
  }
}