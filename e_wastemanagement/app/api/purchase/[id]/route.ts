// pages/api/purchase/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Purchase from '@/models/Purchase';

export async function GET(request: NextRequest) {
  await connectDB();

  try {
    // Extract the ID from the URL path
    const pathSegments = new URL(request.url).pathname.split('/');
    const id = pathSegments[pathSegments.length - 1];

    if (!id) {
      return NextResponse.json({ error: 'Purchase ID is required' }, { status: 400 });
    }

    const purchase = await Purchase.findById(id);

    if (!purchase) {
      return NextResponse.json({ error: 'Purchase not found' }, { status: 404 });
    }

    return NextResponse.json({
      deliveryAddress: purchase.deliveryAddress,
      googleMapsLink: purchase.googleMapsLink
    }, { status: 200 });
  } catch (error) {
    console.error('Error fetching purchase details:', error);
    return NextResponse.json({ 
      error: 'Failed to fetch purchase details',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}