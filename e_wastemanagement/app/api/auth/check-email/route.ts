import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import User from '@/models/User';

export async function GET(request: Request) {
  try {
    await connectDB();
    
    const { searchParams } = new URL(request.url);
    const email = searchParams.get('email');
    
    if (!email) {
      return NextResponse.json({ success: false, message: 'Email is required' }, { status: 400 });
    }

    const userExists = await User.findOne({ email });

    return NextResponse.json({
      success: true,
      exists: !!userExists,
      message: userExists ? 'Email already exists' : 'Email is available',
    });
  } catch (error) {
    console.error('Check email error:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
