import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  isInitialised: false,
  isPlaying: false,
  instruments: [],
};

export const engineSlice = createSlice({
  name: "engine",
  initialState,
  reducers: {
    setIsInitialised: (state, action) => {
      state.isInitialised = action.payload;
    },
    setIsPlaying: (state, action) => {
      state.isPlaying = action.payload;
    },
    addInstrumentToStore: (state, action) => {
      state.instruments.push(action.payload);
    },
    removeInstrumentFromStore: (state, action) => {
      state.instruments = state.instruments.filter(
        (instrument) => instrument.id !== action.payload.id
      );
    },
  },
});

export const {
  setIsInitialised,
  setIsPlaying,
  addInstrumentToStore,
  removeInstrumentFromStore,
} = engineSlice.actions;
export default engineSlice.reducer;
