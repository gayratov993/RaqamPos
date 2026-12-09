import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type AppSurface = 'landing' | 'auth' | 'workspace';
export type WorkspaceTab = 'terminal' | 'shifts' | 'inventory' | 'analytics' | 'staff' | 'tariffs';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export interface UiState {
  surface: AppSurface;
  activeTab: WorkspaceTab;
  preferredPlanOnLanding: 'start' | 'biznes' | 'korporativ' | null;
  toast: ToastMessage | null;
}

const initialState: UiState = {
  surface: 'landing',
  activeTab: 'terminal',
  preferredPlanOnLanding: null,
  toast: null,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setSurface(state, action: PayloadAction<AppSurface>) {
      state.surface = action.payload;
    },
    setActiveTab(state, action: PayloadAction<WorkspaceTab>) {
      state.activeTab = action.payload;
    },
    setPreferredPlanOnLanding(state, action: PayloadAction<'start' | 'biznes' | 'korporativ' | null>) {
      state.preferredPlanOnLanding = action.payload;
    },
    showToast(state, action: PayloadAction<{ type: ToastMessage['type']; message: string }>) {
      state.toast = {
        id: String(Date.now()),
        type: action.payload.type,
        message: action.payload.message,
      };
    },
    clearToast(state) {
      state.toast = null;
    },
  },
});

export const { setSurface, setActiveTab, setPreferredPlanOnLanding, showToast, clearToast } = uiSlice.actions;
export default uiSlice.reducer;
