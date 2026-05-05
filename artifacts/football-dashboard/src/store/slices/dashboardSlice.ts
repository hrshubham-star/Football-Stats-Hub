import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface DashboardState {
  selectedLeague: number;
  season: number;
}

const initialState: DashboardState = {
  selectedLeague: 39,
  season: 2023,
};

const dashboardSlice = createSlice({
  name: "dashboard",
  initialState,
  reducers: {
    setSelectedLeague(state, action: PayloadAction<number>) {
      state.selectedLeague = action.payload;
    },
    setSeason(state, action: PayloadAction<number>) {
      state.season = action.payload;
    },
  },
});

export const { setSelectedLeague, setSeason } = dashboardSlice.actions;
export default dashboardSlice.reducer;
