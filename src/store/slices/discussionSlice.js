import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  discussions: [],
};

export const discussionSlice = createSlice({
  name: "discussion",
  initialState,
  reducers: {
    setDiscussions: (state, action) => {
      state.discussions = action.payload;
    },
  },
});

export const { setDiscussions } = discussionSlice.actions;
export default discussionSlice.reducer;
