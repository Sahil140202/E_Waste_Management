import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { RootState } from '@/store';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  isDisabled: boolean;
  createdAt: string;
  department?: string;
  lastLogin?: string;
}

interface UserResponse {
  success: boolean;
  data: User | User[];
  message?: string;
}

interface CreateUserRequest {
  name: string;
  email: string;
  password: string;
  role?: 'user' | 'admin';
}

interface UpdateUserRequest {
  id: string;
  name?: string;
  email?: string;
  password?: string;
  role?: 'user' | 'admin';
}

interface DisableUserRequest {
  id: string;
  isDisabled: boolean;
}

export const userApi = createApi({
  reducerPath: 'userApi',
  baseQuery: fetchBaseQuery({
    baseUrl: '/api',
    prepareHeaders: (headers) => {
      return headers;
    },
    credentials: 'include'
  }),
  tagTypes: ['User', 'CurrentUser'],
  endpoints: (builder) => ({
    // Get all users (admin only)
    getUsers: builder.query<UserResponse, void>({
      query: () => ({
        url: '/users',
        method: 'GET',
      }),
      providesTags: ['User'],
    }),
    
    // Get current logged-in user
    getCurrentUser: builder.query<UserResponse, void>({
      query: () => ({
        url: '/users/me', // The API returns current user when no ID is provided
        method: 'GET',
      }),
      providesTags: ['CurrentUser'],
    }),
    
    // Get a specific user by ID
    getUserById: builder.query<UserResponse, string>({
      query: (id) => ({
        url: `/users?id=${id}`,
        method: 'GET',
      }),
      providesTags: (_result, _error, id) => [{ type: 'User', id }],
    }),
    
    // Create a new user (admin only)
    createUser: builder.mutation<UserResponse, CreateUserRequest>({
      query: (userData) => ({
        url: '/users',
        method: 'POST',
        body: userData,
      }),
      invalidatesTags: ['User'],
    }),
    
    // Update a user
    updateUser: builder.mutation<UserResponse, UpdateUserRequest>({
      query: (userData) => ({
        url: '/users',
        method: 'PUT',
        body: userData,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'User', id }, 
        'CurrentUser'
      ],
    }),
    
    // Delete a user (admin only)
    deleteUser: builder.mutation<UserResponse, string>({
      query: (id) => ({
        url: `/users?id=${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['User'],
    }),
    
    // Disable/Enable a user (admin only)
    toggleUserStatus: builder.mutation<UserResponse, DisableUserRequest>({
      query: (data) => ({
        url: '/users/disable',
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'User', id },
        'CurrentUser'
      ],
    }),
  }),
});

export const {
  useGetUsersQuery,
  useGetCurrentUserQuery,
  useGetUserByIdQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
  useToggleUserStatusMutation,
} = userApi;