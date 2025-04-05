import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import EWasteItem from '@/models/EWasteItem';
import PurchaseModel from '@/models/Purchase';

export interface CustomerInfo {
  name: string;
  email: string;
  phone: string;
  address: string;
}

export interface PaymentInfo {
  paymentId: string;
  orderId: string;
  method: string;
}

export interface Purchase {
  _id: string;
  itemId: string | typeof EWasteItem;
  quantity: number;
  totalPrice: number;
  customerInfo: CustomerInfo;
  paymentInfo: PaymentInfo;
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
  deliveryAddress: string;
  googleMapsLink: string;
  createdAt: string;
}

export interface PurchasesResponse {
  items: Purchase[];
  currentPage: number;
  totalPages: number;
  totalCount: number;
}

export interface PurchaseDetailsResponse {
  deliveryAddress: string;
  googleMapsLink: string;
}

export const purchaseApi = createApi({
  reducerPath: 'purchaseApi',
  baseQuery: fetchBaseQuery({ 
    baseUrl: '/api',
    // Add credentials to include cookies in requests
    credentials: 'include',
    // Optional: Add auth headers if you need them in addition to cookies
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('accessToken');
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ['Purchase'],
  endpoints: (builder) => ({
    getUserPurchases: builder.query<PurchasesResponse, any>({
      query: (params) => {
        const queryParams = new URLSearchParams();
        if (params.search) queryParams.append('search', params.search);
        if (params.page) queryParams.append('page', params.page.toString());
        if (params.limit) queryParams.append('limit', params.limit.toString());
        if (params.status) queryParams.append('status', params.status);
        
        return {
          url: `/purchase?${queryParams.toString()}`,
          method: 'GET',
        };
      },
      providesTags: (result) =>
        result
          ? [
              ...result.items.map(({ _id }) => ({ type: 'Purchase' as const, id: _id })),
              { type: 'Purchase' as const, id: 'LIST' },
            ]
          : [{ type: 'Purchase' as const, id: 'LIST' }],
      transformResponse: (response: any): PurchasesResponse => {
        return {
          ...response,
          items: response.items.map((purchase: any) => {
            if (purchase.itemId && typeof purchase.itemId === 'object') {
              return {
                ...purchase,
                deviceType: purchase.itemId.deviceType,
                brand: purchase.itemId.brand,
                model: purchase.itemId.model,
                condition: purchase.itemId.condition,
                estimatedPrice: purchase.totalPrice / purchase.quantity,
                weight: purchase.itemId.weight,
                images: purchase.itemId.images || [],
              };
            }
            return purchase;
          }),
        };
      },
    }),
    
    getPurchaseDetails: builder.query<PurchaseDetailsResponse, string>({
      query: (id) => `/purchase/${id}`,
      providesTags: (result, error, id) => [{ type: 'Purchase', id }],
    }),
    
    downloadInvoice: builder.query<Blob, string>({
      query: (id) => ({
        url: `/purchase/${id}/invoice`,
        method: 'GET',
        responseHandler: (response) => response.blob(),
      }),
    }),
  }),
});

export const {
  useGetUserPurchasesQuery,
  useGetPurchaseDetailsQuery,
  useDownloadInvoiceQuery,
} = purchaseApi;