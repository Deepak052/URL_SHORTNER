import { configureStore } from "@reduxjs/toolkit";
import urlReducer from "../features/urls/urlSlice.js";
import analyticsReducer from "../features/analytics/analyticsSlice.js";
import authReducer from "../features/auth/authSlice.js";
import collectionsReducer from "../features/collections/collectionsSlice.js";

export const store = configureStore({
  reducer: {
    urls: urlReducer,
    analytics: analyticsReducer,
    auth: authReducer,
    collections: collectionsReducer,
  },
});
