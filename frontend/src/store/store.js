import { configureStore } from "@reduxjs/toolkit";
import urlReducer from "../features/urls/urlSlice.js";
import analyticsReducer from "../features/analytics/analyticsSlice.js";

export const store = configureStore({
  reducer: {
    urls: urlReducer,
    analytics: analyticsReducer,
  },
});
