import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface CompareState {
  player1Id: number | null;
  player2Id: number | null;
  season: number;
}

const initialState: CompareState = {
  player1Id: null,
  player2Id: null,
  season: 2023,
};

const compareSlice = createSlice({
  name: "compare",
  initialState,
  reducers: {
    setPlayer1Id(state, action: PayloadAction<number | null>) {
      state.player1Id = action.payload;
    },
    setPlayer2Id(state, action: PayloadAction<number | null>) {
      state.player2Id = action.payload;
    },
    setSeason(state, action: PayloadAction<number>) {
      state.season = action.payload;
    },
    resetCompare(state) {
      state.player1Id = null;
      state.player2Id = null;
    },
  },
});

export const { setPlayer1Id, setPlayer2Id, setSeason, resetCompare } = compareSlice.actions;
export default compareSlice.reducer;
