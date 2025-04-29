// _api_query/uploadApi.ts
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export interface UploadResponse {
  imageUrls: string[];
}

export interface UploadError {
  error: string;
}

export const uploadApi = createApi({
  reducerPath: 'uploadApi',
  baseQuery: fetchBaseQuery({ baseUrl: '/api/' }),
  tagTypes: ['Upload'],
  endpoints: (builder) => ({
    uploadImages: builder.mutation<UploadResponse, FormData>({
      query: (formData) => ({
        url: 'upload',
        method: 'POST',
        body: formData,
        // Don't set Content-Type header, it will be set automatically with boundary for FormData
      }),
      // Invalidate relevant cache tags if needed
      invalidatesTags: [{ type: 'Upload', id: 'LIST' }],
    }),
  }),
});

export const { useUploadImagesMutation } = uploadApi;