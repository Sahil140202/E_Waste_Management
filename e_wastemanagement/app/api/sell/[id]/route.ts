import { NextRequest, NextResponse } from 'next/server';
import EWasteItem from '@/models/EWasteItem';
import { connectDB } from '@/lib/db';
import { estimateEWastePrice } from '@/lib/utils/price-estimator';
import { jwtVerify } from 'jose';

// Helper function (same as before)
async function verifyToken(request: NextRequest) {
    let token: string | undefined;
  
    // First try to get token from Authorization header
    const authHeader = request.headers.get('authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } 
    // If not found, try to get from cookie
    else {
      const cookie = request.cookies.get('accessToken');
      token = cookie?.value;
    }
  
    if (!token) {
      throw new Error('Unauthorized: No token provided');
    }
  
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET not defined');
    }
  
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    return payload.id as string;
  }

// GET: Get single item
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  await connectDB();
  try {
    const userId = await verifyToken(request);
    const item = await EWasteItem.findOne({ _id: params.id, userId });
    return NextResponse.json(item, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: 'Item not found' }, { status: 404 });
  }
}

// PUT: Update item
export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  await connectDB();
  try {
    const userId = await verifyToken(request);
    const data = await request.json();
    
    const updatedItem = await EWasteItem.findOneAndUpdate(
      { _id: params.id, userId },
      {
        ...data,
        estimatedPrice: data.deviceType ? 
          estimateEWastePrice(data.deviceType, data.condition) : 
          undefined,
        updatedAt: new Date()
      },
      { new: true }
    );
    
    return NextResponse.json(updatedItem, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: 'Update failed' }, { status: 400 });
  }
}

// DELETE: Remove item
export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  await connectDB();
  try {
    const userId = await verifyToken(request);
    const deletedItem = await EWasteItem.findOneAndDelete({ 
      _id: params.id, 
      userId 
    });
    
    if (!deletedItem) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }
    
    return NextResponse.json({ message: 'Item deleted' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: 'Deletion failed' }, { status: 400 });
  }
}