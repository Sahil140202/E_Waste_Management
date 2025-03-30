// _api_query/sellApi.ts
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import Cookies from 'js-cookie';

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
  purchaseDetails?: {
    deliveryAddress: string;
    googleMapsLink: string;
  };
}

export const sellApi = createApi({
  reducerPath: 'sellApi',
  baseQuery: fetchBaseQuery({
    baseUrl: '/api/sell',
    prepareHeaders: (headers) => {
      return headers;
    },
    credentials: 'include'
  }),
  tagTypes: ['SellItems'],
  endpoints: (builder) => ({
    getUserSellItems: builder.query<EWasteItem[], void>({
      query: () => '/',
      transformResponse: (response: any) => {
        // Populate purchase details for each item
        return Promise.all(response.map(async (item: any) => {
          if (item.purchaseId) {
            // Fetch purchase details from the backend using the dynamic route
            const purchaseResponse = await fetch(`/api/purchase/${item.purchaseId}`);
            const purchaseDetails = await purchaseResponse.json();
            return {
              ...item,
              purchaseDetails: {
                deliveryAddress: purchaseDetails.deliveryAddress,
                googleMapsLink: purchaseDetails.googleMapsLink
              }
            };
          }
          return item;
        }));
      },
      providesTags: ['SellItems']
    }),
    createSellItem: builder.mutation<EWasteItem, Partial<EWasteItem>>({
      query: (newItem) => ({
        url: '/',
        method: 'POST',
        body: newItem
      }),
      invalidatesTags: ['SellItems']
    }),
    updateSellItem: builder.mutation<EWasteItem, { id: string, updatedItem: Partial<EWasteItem> }>({
      query: ({ id, updatedItem }) => ({
        url: `/${id}`,
        method: 'PUT',
        body: updatedItem
      }),
      invalidatesTags: ['SellItems']
    }),
    deleteSellItem: builder.mutation<void, string>({
      query: (id) => ({
        url: `/${id}`,
        method: 'DELETE'
      }),
      invalidatesTags: ['SellItems']
    })
  })
});

export const {
  useGetUserSellItemsQuery,
  useCreateSellItemMutation,
  useUpdateSellItemMutation,
  useDeleteSellItemMutation
} = sellApi;