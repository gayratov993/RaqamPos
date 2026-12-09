import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { StaffUserPublic, UserRole } from '../../shared/posLogic';
import { createInitialSeedSnapshot } from '../../shared/seedData';
import { apiRequest } from '../api';

export interface AuthState {
  token: string | null;
  user: StaffUserPublic | null;
  isDemoMode: boolean;
  needsBootstrap: boolean;
  envPasscodeConfigured: boolean;
  businessName: string;
  statusChecked: boolean;
  loading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  token: null,
  user: null,
  isDemoMode: false,
  needsBootstrap: false,
  envPasscodeConfigured: false,
  businessName: 'RaqamPOS',
  statusChecked: false,
  loading: false,
  error: null,
};

export const checkAuthStatus = createAsyncThunk('auth/checkStatus', async () => {
  return apiRequest<{
    needsBootstrap: boolean;
    businessName: string;
    envPasscodeConfigured: boolean;
  }>('/api/auth/status');
});

export const bootstrapOwner = createAsyncThunk(
  'auth/bootstrapOwner',
  async (payload: {
    fullName: string;
    username: string;
    password: string;
    businessName: string;
    createRoleAccounts?: boolean;
  }) => {
    return apiRequest<{ token: string; user: StaffUserPublic }>('/api/auth/bootstrap', {
      method: 'POST',
      body: payload,
    });
  }
);

export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async (payload: { username: string; password: string }) => {
    return apiRequest<{ token: string; user: StaffUserPublic }>('/api/auth/login', {
      method: 'POST',
      body: payload,
    });
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    enterDemoRole(state, action: PayloadAction<UserRole>) {
      const seed = createInitialSeedSnapshot();
      const matched = seed.staff.find((s) => s.role === action.payload) ?? seed.staff[0];
      state.token = null;
      state.isDemoMode = true;
      state.user = matched;
      state.error = null;
    },
    logout(state) {
      state.token = null;
      state.user = null;
      state.isDemoMode = false;
      state.error = null;
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(checkAuthStatus.fulfilled, (state, action) => {
        state.needsBootstrap = action.payload.needsBootstrap;
        state.businessName = action.payload.businessName;
        state.envPasscodeConfigured = action.payload.envPasscodeConfigured;
        state.statusChecked = true;
      })
      .addCase(checkAuthStatus.rejected, (state) => {
        state.statusChecked = true;
      })
      .addCase(bootstrapOwner.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(bootstrapOwner.fulfilled, (state, action) => {
        state.loading = false;
        state.isDemoMode = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
        state.needsBootstrap = false;
      })
      .addCase(bootstrapOwner.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Faollashtirishda xatolik yuz berdi.';
      })
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.isDemoMode = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Kirishda xatolik yuz berdi.';
      });
  },
});

export const { enterDemoRole, logout, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
