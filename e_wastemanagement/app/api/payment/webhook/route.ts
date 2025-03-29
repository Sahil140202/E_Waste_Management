import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { connectDB } from '@/lib/db';
import Purchase from './../../../../models/Purchase';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-02-24.acacia'
});

// This is your Stripe CLI webhook secret for testing your endpoint locally
const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

export async function POST(request: NextRequest) {
  const payload = await request.text();
  const sig = request.headers.get('stripe-signature') as string;
  
  let event;

  try {
    // Verify webhook signature
    event = stripe.webhooks.constructEvent(payload, sig, endpointSecret!);
  } catch (err) {
    console.error(`Webhook signature verification failed:`, err);
    return NextResponse.json({ success: false }, { status: 400 });
  }

  // Handle specific event types
  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    
    try {
      await connectDB();
      
      // Check if this payment has already been processed
      const existingPurchase = await Purchase.findOne({
        'paymentInfo.paymentId': paymentIntent.id
      });
      
      if (!existingPurchase) {
        console.log('Payment received but no purchase record found. This is likely handled by the client-side completion.');
      }
    } catch (error) {
      console.error('Error handling webhook event:', error);
    }
  } else if (event.type === 'payment_intent.payment_failed') {
    console.log('Payment failed');
  }

  return NextResponse.json({ received: true }, { status: 200 });
}