import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { logoutUser } from "../auth/authSlice.js";
import { apiFetch } from "../../utils/api.js";

const API_BASE = "/api/collections";

export const fetchCollections = createAsyncThunk(
  "collections/fetchCollections",
  async (_, { rejectWithValue }) => {
    try {
      const { response, data } = await apiFetch(API_BASE);
      if (!response.ok || !data?.success) {
        return rejectWithValue(data?.message || "Failed to fetch bio pages.");
      }
      return data.data;
    } catch (error) {
      return rejectWithValue(error.message || "Server connection error.");
    }
  }
);

export const createCollection = createAsyncThunk(
  "collections/createCollection",
  async (payload, { rejectWithValue }) => {
    try {
      const { response, data } = await apiFetch(API_BASE, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (!response.ok || !data?.success) {
        return rejectWithValue(data?.message || "Failed to create bio page.");
      }
      return data.data;
    } catch (error) {
      return rejectWithValue(error.message || "Server connection error.");
    }
  }
);

export const updateCollection = createAsyncThunk(
  "collections/updateCollection",
  async ({ id, ...payload }, { rejectWithValue }) => {
    try {
      const { response, data } = await apiFetch(`${API_BASE}/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      if (!response.ok || !data?.success) {
        return rejectWithValue(data?.message || "Failed to update bio page.");
      }
      return data.data;
    } catch (error) {
      return rejectWithValue(error.message || "Server connection error.");
    }
  }
);

export const deleteCollection = createAsyncThunk(
  "collections/deleteCollection",
  async (id, { rejectWithValue }) => {
    try {
      const { response, data } = await apiFetch(`${API_BASE}/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!response.ok || !data?.success) {
        return rejectWithValue(data?.message || "Failed to delete bio page.");
      }
      return id;
    } catch (error) {
      return rejectWithValue(error.message || "Server connection error.");
    }
  }
);

const collectionsSlice = createSlice({
  name: "collections",
  initialState: {
    items: [],
    loading: false,
    error: null,
  },
  reducers: {
    clearCollectionsError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCollections.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCollections.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchCollections.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createCollection.fulfilled, (state, action) => {
        state.items = [action.payload, ...state.items];
      })
      .addCase(updateCollection.fulfilled, (state, action) => {
        state.items = state.items.map((c) => (c.id === action.payload.id ? action.payload : c));
      })
      .addCase(deleteCollection.fulfilled, (state, action) => {
        state.items = state.items.filter((c) => c.id !== action.payload);
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.items = [];
        state.error = null;
      });
  },
});

export const { clearCollectionsError } = collectionsSlice.actions;
export default collectionsSlice.reducer;
