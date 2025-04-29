import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./features/auth/authSlice";
import { authApi } from "./app/_api_query/authApi";
import { sellApi } from "./app/_api_query/sellApi";
import { couponApi } from './app/_api_query/couponApi';
import { userApi } from './app/_api_query/userApi';
import { ratingApi } from './app/_api_query/ratingApi';
import { buyApi } from './app/_api_query/buyApi';
import { purchaseApi } from './app/_api_query/purchaseApi';
import { uploadApi } from './app/_api_query/uploadApi';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    [authApi.reducerPath]: authApi.reducer,
    [sellApi.reducerPath]: sellApi.reducer,
    [couponApi.reducerPath]: couponApi.reducer,
    [userApi.reducerPath]: userApi.reducer,
    [ratingApi.reducerPath]: ratingApi.reducer,
    [buyApi.reducerPath]: buyApi.reducer,
    [purchaseApi.reducerPath]: purchaseApi.reducer,
    [uploadApi.reducerPath]: uploadApi.reducer
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(
      authApi.middleware,
      sellApi.middleware,
      couponApi.middleware,
      userApi.middleware,
      ratingApi.middleware,
      buyApi.middleware,
      purchaseApi.middleware,
      uploadApi.middleware
    ),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;