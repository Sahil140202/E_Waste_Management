import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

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

// Define the API using createApi
export const ratingApi = createApi({
  reducerPath: 'ratingApi',
  baseQuery: fetchBaseQuery({
    baseUrl: '/api',
    prepareHeaders: (headers) => {
      // The browser will automatically include the cookie, no need to set it here
      return headers;
    },
    credentials: 'include' // Ensure credentials are included in requests
  }),
  tagTypes: ['Ratings'],
  endpoints: (builder) => ({
    submitRating: builder.mutation<RatingResponse, RatingData>({
      query: (ratingData) => ({
        url: '/ratings',
        method: 'POST',
        body: ratingData
      }),
      invalidatesTags: ['Ratings']
    }),
    getItemRatings: builder.query<RatingListResponse, string>({
      query: (itemId) => `/ratings?itemId=${itemId}`,
      providesTags: ['Ratings']
    })
  })
});

// Export hooks for usage in functional components
export const {
  useSubmitRatingMutation,
  useGetItemRatingsQuery
} = ratingApi;