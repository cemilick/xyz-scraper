const { createSlice } = require("@reduxjs/toolkit");

const envSlice = createSlice({
  name: "env",
  initialState: {},
  reducers: {
    setParam: (state, action) => {
      const { key, value } = action.payload;
      state[key] = value;
    },
    setParams: (state, action) => {
      Object.assign(state, action.payload);
    },
    resetParams: () => {
      return {};
    }
  }
});

module.exports = { reducer: envSlice.reducer, actions: envSlice.actions };
