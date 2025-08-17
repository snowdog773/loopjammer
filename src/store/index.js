import { configureStore } from "@reduxjs/toolkit";
import loopReducer from "./slices/loopSlice";
import engineReducer from "./slices/engineSlice";
import instrumentsReducer from "./slices/instrumentsSlice";

export const store = configureStore({
  reducer: {
    loop: loopReducer,
    engine: engineReducer,
    instruments: instrumentsReducer,
  },
});
