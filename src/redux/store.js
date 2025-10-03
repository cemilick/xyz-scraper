const { configureStore } = require("@reduxjs/toolkit");
const { reducer } = require("./reducer");

let store;

function initStore(initValue = {}) {
  store = configureStore({
    reducer: {
      env: reducer
    },
    preloadedState: {
      env: initValue
    }
  });
  return store;
}

function getStore() {
    console.log("Getting store...", store);
  if (!store) throw new Error("Store belum diinisialisasi!");
  return store;
}

module.exports = { initStore, getStore };
