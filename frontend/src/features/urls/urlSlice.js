import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

const API_BASE = "/api/url";

const loadSavedLinks = () => {
  try {
    const saved = localStorage.getItem("shortened_links");
    return saved ? JSON.parse(saved) : [];
  } catch (e) {
    return [];
  }
};

const saveLinks = (links) => {
  try {
    localStorage.setItem("shortened_links", JSON.stringify(links));
  } catch (e) {}
};

export const shortenUrl = createAsyncThunk(
  "urls/shortenUrl",
  async ({ originalUrl, customAlias, expirationDate, title, password }, { rejectWithValue }) => {
    try {
      const response = await fetch(`${API_BASE}/shorten`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          originalUrl,
          customAlias: customAlias || undefined,
          expirationDate: expirationDate || undefined,
          title: title || undefined,
          password: password || undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        return rejectWithValue(data.message || "Failed to shorten URL.");
      }
      return data.data;
    } catch (error) {
      return rejectWithValue(error.message || "Server connection error.");
    }
  }
);

export const updateUrl = createAsyncThunk(
  "urls/updateUrl",
  async ({ shortCode, originalUrl, expirationDate, isActive, title, password }, { rejectWithValue }) => {
    try {
      const response = await fetch(`${API_BASE}/${shortCode}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ originalUrl, expirationDate, isActive, title, password }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        return rejectWithValue(data.message || "Failed to update URL.");
      }
      return data.data;
    } catch (error) {
      return rejectWithValue(error.message || "Server connection error.");
    }
  }
);

export const deleteUrl = createAsyncThunk(
  "urls/deleteUrl",
  async (shortCode, { rejectWithValue }) => {
    try {
      const response = await fetch(`${API_BASE}/${shortCode}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        return rejectWithValue(data.message || "Failed to delete URL.");
      }
      return shortCode;
    } catch (error) {
      return rejectWithValue(error.message || "Server connection error.");
    }
  }
);

export const fetchBatchUrls = createAsyncThunk(
  "urls/fetchBatchUrls",
  async (shortCodes, { rejectWithValue }) => {
    try {
      const response = await fetch(`${API_BASE}/batch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shortCodes }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        return rejectWithValue(data.message || "Failed to sync links.");
      }
      return data.data;
    } catch (error) {
      return rejectWithValue(error.message || "Server connection error.");
    }
  }
);

const urlSlice = createSlice({
  name: "urls",
  initialState: {
    items: loadSavedLinks(),
    loading: false,
    error: null,
    lastCreated: null,
  },
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearLastCreated: (state) => {
      state.lastCreated = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Shorten URL
      .addCase(shortenUrl.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(shortenUrl.fulfilled, (state, action) => {
        state.loading = false;
        state.lastCreated = action.payload;
        state.items = [action.payload, ...state.items.filter((i) => i.shortCode !== action.payload.shortCode)];
        saveLinks(state.items);
      })
      .addCase(shortenUrl.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Update URL
      .addCase(updateUrl.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateUrl.fulfilled, (state, action) => {
        state.loading = false;
        state.items = state.items.map((item) =>
          item.shortCode === action.payload.shortCode ? { ...item, ...action.payload } : item
        );
        saveLinks(state.items);
      })
      .addCase(updateUrl.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Delete URL
      .addCase(deleteUrl.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteUrl.fulfilled, (state, action) => {
        state.loading = false;
        state.items = state.items.filter((item) => item.shortCode !== action.payload);
        saveLinks(state.items);
      })
      .addCase(deleteUrl.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch Batch URLs
      .addCase(fetchBatchUrls.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBatchUrls.fulfilled, (state, action) => {
        state.loading = false;
        const fetchedMap = new Map(action.payload.map((item) => [item.shortCode, item]));
        state.items = state.items
          .filter((localItem) => fetchedMap.has(localItem.shortCode))
          .map((localItem) => {
            return { ...localItem, ...fetchedMap.get(localItem.shortCode) };
          });
        saveLinks(state.items);
      })
      .addCase(fetchBatchUrls.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearError, clearLastCreated } = urlSlice.actions;
export default urlSlice.reducer;
