import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export interface Coupon {
  _id?: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minPurchaseAmount: number;
  maxDiscountAmount?: number;
  startDate: Date;
  expirationDate: Date;
  usageLimit: number;
  currentUsageCount: number;
  status: 'active' | 'expired' | 'disabled';
  createdBy?: {
    _id: string;
    name: string;
    email: string;
  };
}

interface CouponsResponse {
  success: boolean;
  coupons: Coupon[];
}

interface CouponValidationResponse {
  discountValue: number | undefined;
  valid: boolean;
  discount?: number;
  discountType?: 'percentage' | 'fixed';
  message?: string;
}

export const couponApi = createApi({
  reducerPath: 'couponApi',
  baseQuery: fetchBaseQuery({
    baseUrl: '/api',
    prepareHeaders: (headers) => {
      return headers;
    },
    credentials: 'include'
  }),
  tagTypes: ['Coupons'],
  endpoints: (builder) => ({
    getCoupons: builder.query<Coupon[], void>({
      query: () => '/coupon',
      transformResponse: (response: CouponsResponse) => {
        return response.success ? response.coupons : [];
      },
      providesTags: ['Coupons']
    }),
    createCoupon: builder.mutation<Coupon, Partial<Coupon>>({
      query: (newCoupon) => ({
        url: '/coupon',
        method: 'POST',
        body: newCoupon
      }),
      invalidatesTags: ['Coupons']
    }),
    updateCoupon: builder.mutation<Coupon, { id: string, updatedCoupon: Partial<Coupon> }>({
      query: ({ id, updatedCoupon }) => ({
        url: '/coupon',
        method: 'PUT',
        body: { id, ...updatedCoupon }
      }),
      invalidatesTags: ['Coupons']
    }),
    deleteCoupon: builder.mutation<void, string>({
      query: (id) => ({
        url: '/coupon',
        method: 'DELETE',
        body: { id }
      }),
      invalidatesTags: ['Coupons']
    }),
    validateCoupon: builder.mutation<CouponValidationResponse, { code: string; amount: number }>({
      query: ({ code, amount }) => ({
        url: '/coupon/validate', 
        method: 'POST',
        body: { code, amount }
      })
    })
  })
});

export const {
  useGetCouponsQuery,
  useCreateCouponMutation,
  useUpdateCouponMutation,
  useDeleteCouponMutation,
  useValidateCouponMutation
} = couponApi;