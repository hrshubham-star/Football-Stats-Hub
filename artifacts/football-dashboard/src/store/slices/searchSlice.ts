import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface SearchState {
  query: string;
  selectedLeague: number | null;
  selectedTeam: number | null;
  sortBy: "goals" | "assists";
  currentPage: number;
}

const initialState: SearchState = {
  query: "",
  selectedLeague: null,
  selectedTeam: null,
  sortBy: "goals",
  currentPage: 1,
};

const searchSlice = createSlice({
  name: "search",
  initialState,
  reducers: {
    setQuery(state, action: PayloadAction<string>) {
      state.query = action.payload;
      state.currentPage = 1;
    },
    setSelectedLeague(state, action: PayloadAction<number | null>) {
      state.selectedLeague = action.payload;
      state.selectedTeam = null;
      state.currentPage = 1;
    },
    setSelectedTeam(state, action: PayloadAction<number | null>) {
      state.selectedTeam = action.payload;
      state.currentPage = 1;
    },
    setSortBy(state, action: PayloadAction<"goals" | "assists">) {
      state.sortBy = action.payload;
    },
    setCurrentPage(state, action: PayloadAction<number>) {
      state.currentPage = action.payload;
    },
    resetSearch(state) {
      state.query = "";
      state.selectedLeague = null;
      state.selectedTeam = null;
      state.sortBy = "goals";
      state.currentPage = 1;
    },
  },
});

export const { setQuery, setSelectedLeague, setSelectedTeam, setSortBy, setCurrentPage, resetSearch } =
  searchSlice.actions;

export default searchSlice.reducer;
