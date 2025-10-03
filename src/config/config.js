require("dotenv").config({ path: `.env` });

const DATABASE_URL = process.env.DATABASE_URL;
const APPLICATION_NAME = process.env.APPLICATION_NAME;
const HEADLESS_MODE = process.env.HEADLESS_MODE === "true" ? true : false;
const SERVER_PORT = process.env.SERVER_PORT;
const AUTH_TOKEN = process.env.AUTH_TOKEN;
const BANK_SCRAPER_API = process.env.BANK_SCRAPER_API;
const PROXY = process.env.PROXY;
const ACCOUNT_NUMBER = process.argv[2];
const PREFIX_CONTENT = process.env.PREFIX_CONTENT;
// const DATABASE_URL = process.env.DATABASE_URL;
const PROXY_USERNAME = process.env.PROXY_USERNAME;
const PROXY_PASSWORD = process.env.PROXY_PASSWORD;
const MERCHANT_ID = process.env.MERCHANT_ID;
const PATH_URL = process.env.PATH_URL;
const ACCOUNT_DATA = process.env.ACCOUNT_DATA;

const CORE_XYZ_API = process.env.CORE_XYZ_API;
const API_KEY = process.env.API_KEY;
const SECRET_KEY = process.env.SECRET_KEY;

const BANK_SCRAPER_API_CONFIG = {
  headers: {
    Authorization: `Bearer ${AUTH_TOKEN}`,
  },
};

module.exports = {
  APPLICATION_NAME,
  SERVER_PORT,
  BANK_SCRAPER_API,
  HEADLESS_MODE,
  BANK_SCRAPER_API_CONFIG,
  ACCOUNT_NUMBER,
  PROXY,
  PREFIX_CONTENT,
  DATABASE_URL,
  PROXY_USERNAME,
  PROXY_PASSWORD,
  MERCHANT_ID,
  PATH_URL,
  ACCOUNT_DATA,
  CORE_XYZ_API,
  AUTH_TOKEN,
  API_KEY,
  SECRET_KEY
};
