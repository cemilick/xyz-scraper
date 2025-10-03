const { getStore } = require("../redux/store");


function getEnv(key) {
  const state = getStore().getState();
  return state.env[key];
}

const Config = {
  API_KEY: () => getEnv("API_KEY"),
  SECRET_KEY: () => getEnv("SECRET_KEY"),
  HEADLESS_MODE: () => getEnv("HEADLESS_MODE") === "true",
  AUTH_TOKEN: () => getEnv("AUTH_TOKEN"),
  BANK_SCRAPER_API: () => getEnv("BANK_SCRAPER_API"),
  DATABASE_URL: () => getEnv("DATABASE_URL"),
  APPLICATION_NAME: () => getEnv("APPLICATION_NAME"),
  SERVER_PORT: () => getEnv("SERVER_PORT"),
  CORE_XYZ_API: () => getEnv("CORE_XYZ_API"),
  MERCHANT_ID: () => getEnv("MERCHANT_ID"),
  PROXY: () => getEnv("PROXY"),
  PROXY_USERNAME: () => getEnv("PROXY_USERNAME"),
  PROXY_PASSWORD: () => getEnv("PROXY_PASSWORD"),
  ACCOUNT_NUMBER: () => getEnv("ACCOUNT_NUMBER"),
  BANK_SCRAPER_API_CONFIG: () => ({
    headers: {
      Authorization: `Bearer ${getEnv("AUTH_TOKEN")}`,
    },
  }),
};

module.exports = Config;