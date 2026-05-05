import { configureStore } from "@reduxjs/toolkit";
import searchReducer from "./slices/searchSlice";
import compareReducer from "./slices/compareSlice";
import dashboardReducer from "./slices/dashboardSlice";

export const store = configureStore({
  reducer: {
    search: searchReducer,
    compare: compareReducer,
    dashboard: dashboardReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
