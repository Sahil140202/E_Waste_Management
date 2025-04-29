// app/api/upload/route.ts
import { NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

// Set storage directory - typically would use a cloud service in production
const UPLOAD_DIR = path.join(process.cwd(), 'public/uploads');

interface UploadedFile {
    name: string;
    arrayBuffer: () => Promise<ArrayBuffer>;
}

interface UploadResponse {
    imageUrls: string[];
}

interface ErrorResponse {
    error: string;
}

export async function POST(request: Request): Promise<Response> {
    try {
        // Ensure the upload directory exists
        if (!existsSync(UPLOAD_DIR)) {
            console.log(`Creating upload directory: ${UPLOAD_DIR}`);
            await mkdir(UPLOAD_DIR, { recursive: true });
        }

        const formData: FormData = await request.formData();
        console.log('FormData received');
        
        const files: UploadedFile[] = formData.getAll('images') as UploadedFile[];
        console.log(`Files found: ${files.length}`);
        
        if (!files || files.length === 0) {
            return NextResponse.json<ErrorResponse>(
                { error: 'No files received' },
                { status: 400 }
            );
        }

        const imageUrls: string[] = [];

        // Process each file
        for (const file of files) {
            try {
                // Generate unique filename
                const uniqueId: string = uuidv4();
                const buffer: Buffer = Buffer.from(await file.arrayBuffer());
                const filename: string = `${uniqueId}-${file.name.replace(/\s/g, '_')}`;
                const filePath: string = path.join(UPLOAD_DIR, filename);
                
                console.log(`Writing file: ${filename}`);
                
                // Save file to disk
                await writeFile(filePath, buffer);
                console.log(`File saved: ${filePath}`);
                
                // Generate a URL that can be used to access the file
                const imageUrl: string = `/uploads/${filename}`;
                imageUrls.push(imageUrl);
            } catch (fileError) {
                console.error(`Error processing file ${file.name}:`, fileError);
                // Continue with other files
            }
        }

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