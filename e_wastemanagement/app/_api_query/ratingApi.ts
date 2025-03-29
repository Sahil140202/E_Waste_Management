/**
 * Rating API client for frontend integration
 * Handles all interactions with the ratings API endpoints
 */

// Types for rating data
export interface RatingInput {
    rating: number;
    comment?: string;
  }
  
  export interface RatingData {
    itemId: string;
    userId: string;
    rating: number;
    comment?: string;
  }
  
  export interface RatingResponse {
    success?: boolean;
    averageRating: number;
    totalRatings: number;
    error?: string;
  }
  
  export interface RatingDetails {
    userId: string;
    rating: number;
    comment?: string;
    createdAt: string;
  }
  
  export interface RatingListResponse {
    averageRating: number;
    totalRatings: number;
    ratings: RatingDetails[];
  }
  
  /**
   * RatingApi class for handling rating-related API calls
   */
  class RatingApi {
    private baseUrl: string;
    private userId: string | null = null;
  
    /**
     * Creates a new RatingApi instance
     * @param baseUrl Base URL for API calls (defaults to relative path)
     */
    constructor(baseUrl = '/api') {
      this.baseUrl = baseUrl;
    }
  
    /**
     * Set the current user ID for rating operations
     * @param userId User ID to use for subsequent operations
     */
    setUserId(userId: string): void {
      this.userId = userId;
    }
  
    /**
     * Get the current user ID
     * @returns The current user ID or null if not set
     */
    getUserId(): string | null {
      return this.userId;
    }
  
    /**
     * Submit a rating for an item
     * @param itemId ID of the item being rated
     * @param ratingInput Rating data (score and optional comment)
     * @returns Promise with rating response
     */
    async submitRating(itemId: string, ratingInput: RatingInput): Promise<RatingResponse> {
      if (!this.userId) {
        return Promise.reject(new Error('User ID not set. Call setUserId() first.'));
      }
  
      try {
        const response = await fetch(`${this.baseUrl}/ratings`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            itemId,
            userId: this.userId,
            rating: ratingInput.rating,
            comment: ratingInput.comment
          }),
        });
  
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || `Error: ${response.status}`);
        }
  
        return await response.json();
      } catch (error) {
        console.error('Failed to submit rating:', error);
        throw error;
      }
    }
  
    /**
     * Get all ratings for an item
     * @param itemId ID of the item
     * @returns Promise with ratings list response
     */
    async getItemRatings(itemId: string): Promise<RatingListResponse> {
      try {
        const response = await fetch(`${this.baseUrl}/ratings?itemId=${encodeURIComponent(itemId)}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });
  
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || `Error: ${response.status}`);
        }
  
        return await response.json();
      } catch (error) {
        console.error('Failed to fetch ratings:', error);
        throw error;
      }
    }
  
    /**
     * Check if the current user has already rated an item
     * @param itemId ID of the item
     * @returns Promise with user's previous rating, if any
     */
    async getUserRating(itemId: string): Promise<RatingDetails | null> {
      if (!this.userId) {
        return Promise.reject(new Error('User ID not set. Call setUserId() first.'));
      }
  
      try {
        const ratings = await this.getItemRatings(itemId);
        const userRating = ratings.ratings.find(r => r.userId === this.userId);
        return userRating || null;
      } catch (error) {
        console.error('Failed to get user rating:', error);
        throw error;
      }
    }
  }
  
  // Create and export a singleton instance
  const ratingApi = new RatingApi();
  export default ratingApi;
  
  // Export helper functions for rendering ratings
  
  /**
   * Format a rating as stars (e.g., "★★★★☆" for 4/5)
   * @param rating Numeric rating (0-5)
   * @returns String representation with stars
   */
  export function formatRatingAsStars(rating: number): string {
    const fullStars = Math.floor(rating);
    const halfStar = rating % 1 >= 0.5 ? 1 : 0;
    const emptyStars = 5 - fullStars - halfStar;
    return '★'.repeat(fullStars) + (halfStar ? '½' : '') + '☆'.repeat(emptyStars);
  }
  
  /**
   * Get user-friendly text representation of a rating
   * @param rating Numeric rating
   * @param totalRatings Total number of ratings
   * @returns Formatted text (e.g., "4.5/5 (42 reviews)")
   */
  export function formatRatingText(rating: number, totalRatings: number): string {
    return `${rating.toFixed(1)}/5 (${totalRatings} ${totalRatings === 1 ? 'review' : 'reviews'})`;
  }