import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export interface EWasteItem {
  _id?: string;
  userId: string;
  deviceType: 'smartphone' | 'laptop' | 'tablet' | 'desktop' | 'other';
  brand: string;
  model: string;
  condition: 'new' | 'good' | 'fair' | 'poor';
  estimatedPrice: number;
  weight: number;
  images: string[];
  status: 'pending' | 'listed' | 'sold' | 'removed';
  createdAt?: Date;
  updatedAt?: Date;
  purchaseId?: string;
}

export interface DeliveryDetails {
  deliveryAddress: string;
  googleMapsLink: string;
}

export const sellApi = createApi({
  reducerPath: 'sellApi',
  baseQuery: fetchBaseQuery({
    baseUrl: '/api',
    credentials: 'include',
    prepareHeaders: (headers) => {
      const token = localStorage.getItem('accessToken');
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      return headers;
    }
  }),
  tagTypes: ['SellItems', 'DeliveryDetails'],
  endpoints: (builder) => ({
    getUserSellItems: builder.query<EWasteItem[], void>({
      query: () => '/sell',
      providesTags: (result) => 
        result
          ? [
              ...result.map(({ _id }) => ({ type: 'SellItems' as const, id: _id })),
              { type: 'SellItems' as const, id: 'LIST' }
            ]
          : [{ type: 'SellItems' as const, id: 'LIST' }]
    }),
    
    getSoldItemDeliveryDetails: builder.query<DeliveryDetails, string>({
      query: (purchaseId) => `/purchase/${purchaseId}`,
      providesTags: (result, error, purchaseId) => [{ type: 'DeliveryDetails', id: purchaseId }]
    }),
    
    createSellItem: builder.mutation<EWasteItem, Partial<EWasteItem>>({
      query: (newItem) => ({
        url: '/sell',
        method: 'POST',
        body: newItem
      }),
      invalidatesTags: [{ type: 'SellItems', id: 'LIST' }]
    }),
    
    updateSellItem: builder.mutation<EWasteItem, { id: string, updatedItem: Partial<EWasteItem> }>({
      query: ({ id, updatedItem }) => ({
        url: `/sell/${id}`,
        method: 'PUT',
        body: updatedItem
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'SellItems', id }]
    }),
    
    deleteSellItem: builder.mutation<void, string>({
      query: (id) => ({
        url: `/sell/${id}`,
        method: 'DELETE'
      }),
      invalidatesTags: (result, error, id) => [{ type: 'SellItems', id }]
    })
  })
});

export const {
  useGetUserSellItemsQuery,
  useGetSoldItemDeliveryDetailsQuery,
  useCreateSellItemMutation,
  useUpdateSellItemMutation,
  useDeleteSellItemMutation
} = sellApi;