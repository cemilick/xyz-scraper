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
  if (!store) return null;
  return store;
}

module.exports = { initStore, getStore };
