import { nanoid } from "nanoid";
import { createSlice } from "@reduxjs/toolkit";

//this slice holds all the data for the loop currently being created

const initialState = {
  tracks: [
    {
      id: nanoid(),
      name: "Track 1",
      events: [],
      instrument: "step-sequencer",
      volume: 100,
    },
  ],
  bpm: 120,
  volume: 100,
  timeSignature: [4, 4],
  projectTitle: "New Project",
  genre: ["Pop", "Rock"],
  tags: [],
};

export const loopSlice = createSlice({
  name: "loop",
  initialState,
  reducers: {
    addTrack: (state, action) => {
      state.tracks.push(action.payload);
    },
    removeTrack: (state, action) => {
      state.tracks = state.tracks.filter(
        (track) => track.id !== action.payload
      );
    },
    changeTrackName: (state, action) => {
      const { id, name } = action.payload;
      const track = state.tracks.find((track) => track.id === id);
      if (track) {
        track.name = name;
      }
    },
    changeBpm: (state, action) => {
      state.bpm = action.payload;
    },
    changeMasterVolume: (state, action) => {
      state.volume = action.payload;
    },
    changeTrackVolume: (state, action) => {
      const { id, volume } = action.payload;
      const track = state.tracks.find((track) => track.id === id);
      if (track) {
        track.volume = volume;
      }
    },
    changeTimeSignature: (state, action) => {
      state.timeSignature = action.payload;
    },
  },
});

export const {
  addTrack,
  removeTrack,
  changeTrackName,
  changeBpm,
  changeMasterVolume,
  changeTrackVolume,
  changeTimeSignature,
} = loopSlice.actions;
export default loopSlice.reducer;

// Tofu Sichaun Hot Bean 89F
// Roast Duck with Sweet and Sour Sauce 121
// Egg Fried Rice 51
// Stir Fry Mixed Vegetables 98
// Chips
//Salt and Pepper Ribs
