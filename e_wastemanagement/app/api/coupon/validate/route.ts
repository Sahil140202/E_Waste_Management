// app/api/coupon/validate/route.ts
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { Coupon } from '@/models/Coupon';
import mongoose from 'mongoose';

interface CouponValidationRequest {
  code: string;
  amount: number;
}

export async function POST(request: Request) {
  try {
    await connectDB();
    const body: CouponValidationRequest = await request.json();
    const { code, amount } = body;

    // Find the coupon by code
    const coupon = await Coupon.findOne({ code });

    if (!coupon) {
      return NextResponse.json(
        { valid: false, message: 'Invalid coupon code' },
        { status: 400 }
      );
    }

    // Check if the coupon is active
    if (coupon.status !== 'active') {
      return NextResponse.json(
        { valid: false, message: 'Coupon is not active' },
        { status: 400 }
      );
    }

    // Check if the coupon has expired
    if (new Date() > coupon.expirationDate) {
      return NextResponse.json(
        { valid: false, message: 'Coupon has expired' },
        { status: 400 }
      );
    }

    // Check if the coupon has reached its usage limit
    if (coupon.currentUsageCount >= coupon.usageLimit) {
      return NextResponse.json(
        { valid: false, message: 'Coupon usage limit reached' },
        { status: 400 }
      );
    }

    // Check if the purchase amount meets the minimum requirement
    if (amount < coupon.minPurchaseAmount) {
      return NextResponse.json(
        { valid: false, message: 'Minimum purchase amount not met' },
        { status: 400 }
      );
    }

    // Calculate the discount
    let discount = 0;
    if (coupon.discountType === 'percentage') {
        discount = (amount * coupon.discountValue) / 100;
        console.log(`Percentage discount calculation: ${amount} * ${coupon.discountValue}% = ${discount}`);
        if (coupon.maxDiscountAmount && discount > coupon.maxDiscountAmount) {
          discount = coupon.maxDiscountAmount;
          console.log(`Applied max discount: ${discount}`);
        }
      } else if (coupon.discountType === 'fixed') {
        discount = coupon.discountValue;
        console.log(`Fixed discount: ${discount}`);
      }

    // Increment the coupon usage count
    await Coupon.findByIdAndUpdate(coupon._id, {
      $inc: { currentUsageCount: 1 },
      updatedAt: new Date()
    });

    return NextResponse.json(
      {
        valid: true,
        discount: discount,
        discountValue: coupon.discountValue,
        discountType: coupon.discountType,
        message: 'Coupon applied successfully!'
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Coupon validation error:', error);
    return NextResponse.json(
      { valid: false, message: 'Internal Server Error' },
      { status: 500 }
    );
  }
}