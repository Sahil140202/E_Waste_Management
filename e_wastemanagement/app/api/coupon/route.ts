import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Coupon } from '@/models/Coupon';

interface CouponData {
  code: string;
  discountType: string;
  discountValue: number;
  expiryDate: Date;
  maxUsageLimit: number;
  isActive: boolean;
  createdBy: string; // Assuming you have the createdBy ID from the request or context
}

// Create a new coupon
export async function POST(request: Request) {
  try {
    await connectDB();

    const body = await request.json();
    const couponData: CouponData = {
      ...body,
      expiryDate: new Date(body.expiryDate), // Convert string to Date object
      createdBy: body.createdBy, // Make sure this is a valid ObjectId
    };
    console.log('Received Data:', couponData);

    // Validate input
    if (!couponData.code || !couponData.discountType || !couponData.discountValue || !couponData.expiryDate) {
      return NextResponse.json(
        { success: false, message: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Check if coupon code already exists
    const existingCoupon = await Coupon.findOne({ code: couponData.code });
    if (existingCoupon) {
      return NextResponse.json(
        { success: false, message: 'Coupon code already exists' },
        { status: 409 }
      );
    }

    // Create new coupon
    const newCoupon = new Coupon({
      code: couponData.code,
      discountType: couponData.discountType,
      discountValue: couponData.discountValue,
      startDate: new Date(),
      expirationDate: couponData.expiryDate,
      usageLimit: couponData.maxUsageLimit,
      currentUsageCount: 0,
      status: couponData.isActive ? 'active' : 'disabled',
      createdBy: couponData.createdBy,
    });

    // Save coupon
    await newCoupon.save();

    return NextResponse.json(
      { success: true, coupon: newCoupon },
      { status: 201 }
    );
  } catch (error) {
    console.error('Coupon creation error:', error);
    return NextResponse.json(
      { success: false, message: 'Internal Server Error' },
      { status: 500 }
    );
  }
}

// Fetch all coupons
export async function GET(request: Request) {
  try {
    await connectDB();

    // Fetch all coupons
    const coupons = await Coupon.find({});

    return NextResponse.json(
      { success: true, coupons },
      { status: 200 }
    );
  } catch (error) {
    console.error('Fetch coupons error:', error);
    return NextResponse.json(
      { success: false, message: 'Internal Server Error' },
      { status: 500 }
    );
  }
}

// Update a coupon
export async function PUT(request: Request) {
  try {
    await connectDB();

    const body = await request.json();
    const { id, ...updateData } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, message: 'Coupon ID is required' },
        { status: 400 }
      );
    }

    // Find and update coupon
    const updatedCoupon = await Coupon.findByIdAndUpdate(id, updateData, { new: true, runValidators: true });

    if (!updatedCoupon) {
      return NextResponse.json(
        { success: false, message: 'Coupon not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, coupon: updatedCoupon },
      { status: 200 }
    );
  } catch (error) {
    console.error('Coupon update error:', error);
    return NextResponse.json(
      { success: false, message: 'Internal Server Error' },
      { status: 500 }
    );
  }
}

// Delete a coupon
export async function DELETE(request: Request) {
  try {
    await connectDB();

    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, message: 'Coupon ID is required' },
        { status: 400 }
      );
    }

    // Delete coupon
    const deletedCoupon = await Coupon.findByIdAndDelete(id);

    if (!deletedCoupon) {
      return NextResponse.json(
        { success: false, message: 'Coupon not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, message: 'Coupon deleted successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Coupon deletion error:', error);
    return NextResponse.json(
      { success: false, message: 'Internal Server Error' },
      { status: 500 }
    );
  }
}