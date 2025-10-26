import { configureStore } from "@reduxjs/toolkit";
import loopReducer from "./slices/loopSlice";
import engineReducer from "./slices/engineSlice";
import instrumentsReducer from "./slices/instrumentsSlice";
import userReducer from "./slices/userSlice";
import discussionReducer from "./slices/discussionSlice";

export const store = configureStore({
  reducer: {
    loop: loopReducer,
    engine: engineReducer,
    instruments: instrumentsReducer,
    user: userReducer,
    discussion: discussionReducer,
  },
});
