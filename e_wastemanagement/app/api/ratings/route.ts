import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/db';
import EWasteItem from '@/models/EWasteItem';

// Define type for the rating request
interface RatingRequest {
  itemId: string;
  userId: string;
  rating: number;
  comment?: string;
}

// Define interface for a rating document
interface Rating {
  userId: string;
  rating: number;
  comment?: string;
  createdAt: Date;
}

export async function POST(req: NextRequest) {
  try {
    // Connect to database
    await connectDB();
    
    // Parse the request body
    const { itemId, userId, rating, comment }: RatingRequest = await req.json();
    
    // Validate required fields
    if (!itemId || !userId || rating === undefined) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }
    
    // Validate rating value
    if (rating < 1 || rating > 5) {
      return Response.json({ error: 'Rating must be between 1 and 5' }, { status: 400 });
    }
    
    // Find the item
    const item = await EWasteItem.findById(itemId);
    if (!item) {
      return Response.json({ error: 'Item not found' }, { status: 404 });
    }
    
    // Initialize ratings array if it doesn't exist
    if (!item.ratings) {
      item.ratings = [];
    }
    
    // Check if user already rated this item
    const existingRatingIndex = item.ratings.findIndex((r: Rating) => 
      r.userId.toString() === userId.toString()
    );
    
    const newRatingEntry: Rating = {
      userId,
      rating,
      comment,
      createdAt: new Date()
    };
    
    if (existingRatingIndex >= 0) {
      // Update existing rating
      item.ratings[existingRatingIndex] = newRatingEntry;
    } else {
      // Add new rating
      item.ratings.push(newRatingEntry);
    }
    
    // Calculate new average rating
    const totalRating = item.ratings.reduce((sum: number, r: Rating) => sum + r.rating, 0);
    item.averageRating = totalRating / item.ratings.length;
    item.totalRatings = item.ratings.length;
    
    await item.save();
    
    return Response.json({ 
      success: true, 
      averageRating: item.averageRating, 
      totalRatings: item.totalRatings 
    });
  } catch (error) {
    console.error('Rating error:', error);
    return Response.json({ 
      error: error instanceof Error ? error.message : 'An unknown error occurred' 
    }, { 
      status: 500 
    });
  }
}

// GET method to retrieve ratings for an item
export async function GET(req: NextRequest) {
  try {
    // Connect to database
    await connectDB();
    
    // Get itemId from URL parameters
    const { searchParams } = new URL(req.url);
    const itemId = searchParams.get('itemId');
    
    if (!itemId) {
      return Response.json({ error: 'Item ID is required' }, { status: 400 });
    }
    
    // Find the item
    const item = await EWasteItem.findById(itemId);
    if (!item) {
      return Response.json({ error: 'Item not found' }, { status: 404 });
    }
    
    return Response.json({
      averageRating: item.averageRating || 0,
      totalRatings: item.totalRatings || 0,
      ratings: item.ratings || []
    });
  } catch (error) {
    console.error('Get ratings error:', error);
    return Response.json({ 
      error: error instanceof Error ? error.message : 'An unknown error occurred' 
    }, { 
      status: 500 
    });
  }
}