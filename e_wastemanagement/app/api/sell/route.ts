// app/api/sell/route.ts
import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import EWasteItem from '@/models/EWasteItem';
import { estimateEWastePrice } from '@/lib/utils/price-estimator';
import { connectDB } from '@/lib/db';

export async function POST(request: NextRequest) {
  await connectDB();

  try {
    // Parse the incoming JSON data
    const data = await request.json();

    // Estimate price using the new estimation function
    const estimatedPrice = estimateEWastePrice(data.deviceType, data.condition);

    // Create new e-waste item
    const newItem = new EWasteItem({
      ...data,
      userId: request.cookies.get('userId')?.value, // Assuming authentication
      estimatedPrice,
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date()
    });

    // Save the item
    const savedItem = await newItem.save();

    return NextResponse.json({
      item: savedItem,
      estimatedPrice: `$${estimatedPrice}`
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating e-waste item:', error);
    return NextResponse.json({ 
      error: 'Failed to create e-waste item',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 400 });
  }
}