import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';


export interface Coupon {
  _id?: string;
  code: string;
  discountType: string;
  discountValue: number;
  startDate?: Date;
  expirationDate: Date;
  usageLimit?: number;
  currentUsageCount?: number;
  status: 'active' | 'disabled';
  createdBy: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export const couponApi = createApi({
  reducerPath: 'couponApi',
  baseQuery: fetchBaseQuery({
    baseUrl: '/api/coupon',
    credentials: 'include' // Ensure credentials are included in requests
  }),
  tagTypes: ['Coupons'],
  endpoints: (builder) => ({
    // Get all coupons
    getCoupons: builder.query<Coupon[], void>({
      query: () => '/',
      providesTags: ['Coupons']
    }),

    // Create a new coupon
    createCoupon: builder.mutation<Coupon, Partial<Coupon>>({
      query: (newCoupon) => ({
        url: '/',
        method: 'POST',
        body: newCoupon
      }),
      invalidatesTags: ['Coupons']
    }),

    // Update an existing coupon
    updateCoupon: builder.mutation<Coupon, { id: string, updatedCoupon: Partial<Coupon> }>({
      query: ({ id, updatedCoupon }) => ({
        url: '/',
        method: 'PUT',
        body: { id, ...updatedCoupon }
      }),
      invalidatesTags: ['Coupons']
    }),

    // Delete a coupon
    deleteCoupon: builder.mutation<void, string>({
      query: (id) => ({
        url: '/',
        method: 'DELETE',
        body: { id }
      }),
      invalidatesTags: ['Coupons']
    })
  })
});

// Export hooks for usage in components
export const {
  useGetCouponsQuery,
  useCreateCouponMutation,
  useUpdateCouponMutation,
  useDeleteCouponMutation
} = couponApi;