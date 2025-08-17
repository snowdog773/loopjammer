import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  instruments: [],
};

export const instrumentsSlice = createSlice({
  name: "instruments",
  initialState,
  reducers: {
    addInstrumentToStore: (state, action) => {
      state.instruments.push(action.payload);
    },
    removeInstrumentFromStore: (state, action) => {
      state.instruments = state.instruments.filter(
        (instrument) => instrument.id !== action.payload.id
      );
    },
    updateInstrumentSettings: (state, action) => {
      console.log("Updating instrument settings:", action.payload);
      const { id, settings } = action.payload;
      const instrument = state.instruments.find(
        (instrument) => instrument.id === id
      );
      if (instrument) {
        Object.assign(instrument, settings);
      }
    },
  },
});

export const { addInstrumentToStore, removeInstrumentFromStore } =
  instrumentsSlice.actions;
export default instrumentsSlice.reducer;
