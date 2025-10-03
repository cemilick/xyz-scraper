
const { devices } = require("@playwright/test");
const playwright = require("playwright");
const MainConfig = require("./src/config/main");
const { printMsg, sendTelegram, restartInstance, screenshot, stopInstance } = require("./src/helpers");
const { initStore } = require("./src/redux/store");
const path = require("path");
const BankAccount = require("./src/db/BankAccount")
const ScraperController = require("./src/controllers");
const Regenerator = require("./src/helpers/regenerator");
const start = require("./api/server");
const { BaseModel } = require("./modules");

/**
 * Class representing the main scraper process.
 * Handles browser initialization, context setup (including proxy and geolocation),
 * navigation to the login page, and execution of scraping routines.
 *
 * @class BaseScraper
 * @typedef {Object} BaseScraper
 * @property {import('playwright').Page|null} page - The Playwright page instance used for scraping.
 * @property {Object|null} config - The configuration object loaded from MainConfig.
 * @property {'Desktop Firefox'|'Desktop Chrome'} browser - The Playwright browser instance.
 * @property {Object} config_env - The imported env config.
 * @property {'India'|'Vietnam'|'Thailand'|'Myanmar'} geolocation - The default geolocation for browser.
 * @property {Boolean} launchPersistContext - Configuration for turn on launch persist context when start browser.
 * @property {Object} customContext - The additional custom context for browser.
 *
 * @method start
 * Initializes the browser and context, applies proxy and geolocation settings,
 * checks proxy functionality, and starts the scraping process.
 *
 * @method gotoPage
 * Navigates to the login page, performs login, retrieves statements,
 * updates database status, sends notifications, and schedules further scraping.
 *
 * @throws Will restart the instance if any error occurs during scraping.
 */
class BaseScraper {
  /**
   * Creates an instance of BaseScraper.
   * @param {import("./src/types/t_scraper").ScraperOptions} options - The scraper options.
   */
  constructor({ browser, config_env, geolocation, launchPersistContext = false, customContext = {}, selector = {}, regenerator, model }) {
    printMsg("Initializing scraper...");
    this.page = null;
    this.config = null;
    this.browser = browser ?? 'Desktop Firefox';
    this.config_env = config_env ?? {};
    this.geolocation = geolocation ?? 'India';
    this.launchPersistContext = launchPersistContext;
    this.customContext = customContext;
    this.selector = selector;
    this.regenerator = regenerator;
    this.model = model;
    printMsg("Package initialized...");
  }

  async start() {
    printMsg("starting scraper...");

    initStore(this.config_env);
    const {
      HEADLESS_MODE,
      PROXY,
      PROXY_USERNAME,
      PROXY_PASSWORD,
      ACCOUNT_NUMBER,
    } = this.config_env;

    const device = devices[this.browser];

    let configScraper = {
      headless: false,
    };
    if (PROXY) {
      configScraper.proxy = {
        server: PROXY,
      };

      if (PROXY_USERNAME) {
        configScraper.proxy = {
          ...configScraper.proxy,
          username: PROXY_USERNAME
        }
      }

      if (PROXY_PASSWORD) {
        configScraper.proxy = {
          ...configScraper.proxy,
          password: PROXY_PASSWORD
        }
      }
    }

    if (HEADLESS_MODE) {
      configScraper.headless = true;
    }

    if (!this.model) this.model = new BaseModel();
    start(this.model);
    
    const geolocation = {
      India: { geolocation: { latitude: 28.592257, longitude: 77.228124, }, timezoneId: "Asia/Kolkata", },
      Vietnam: { geolocation: { latitude: 14.0583, longitude: 108.2772, }, timezoneId: "Asia/Ho_Chi_Minh", },
      Myanmar: { geolocation: { latitude: 16.871311, longitude: 96.199379, }, timezoneId: "Asia/Rangoon", },
      Thailand: { geolocation: { latitude: 15.870032, longitude: 100.992541, }, timezoneId: "Asia/Bangkok", },
    };
    
    let context = null;
    const browser_type = this.browser == 'Desktop Chrome' ? 'chromium' : 'firefox';
    const context_args = { ...device, permissions: ["geolocation"], ...geolocation[this.geolocation], ...this.customContext };
    if (this.launchPersistContext) {
      context = await playwright[browser_type].launchPersistentContext(
        path.join(__dirname, ACCOUNT_NUMBER, "browser"),
        { ...context_args, ...configScraper }
      );
    } else {
      const browser = await playwright[browser_type].launch(configScraper);
      context = await browser.newContext(context_args);
    }

    try {
      const checkIP = await context.request.get("https://ipinfo.io/json");
      const foundIP = await checkIP.json();

      console.log(foundIP);
      printMsg("Proxy Working");
    } catch (error) {
      console.log("failed proxy, skipping..");
    }

    context.setDefaultTimeout(120 * 1000);
    context.setDefaultNavigationTimeout(120 * 1000);

    printMsg("Launching scraper....");
    await this.gotoPage(context);
  }
  async gotoPage(context) {
    try {
      this.config = await MainConfig();
      printMsg("Go to Login Page");
      printMsg("Login Page url = " + this.config.account.url);
      this.page = await context.newPage();

      await this.page.goto(this.config.account.url, {
        timeout: 120 * 1000,
      });
      
      await this.login(this.page, this.config);
      await new Promise(r => setTimeout(r, 5000));
      await this.statement(this.page, this.config);
      
      await new BankAccount().update({
        status: "running",
        failed_login_count: 0
      });

      await sendTelegram("Success - Bot Running");

      await this.getStatementSchedule(this.page, this.config);
    } catch (error) {
      console.error(error);
      try {
        await screenshot(this.page, this.config.base_data_dir + "/photo.png");
        await sendTelegram("Failed to run bot, bot will restarting...", true);
      } catch (e) {
        console.log("failed screenshot");
        await sendTelegram("Failed to running the bot, please wait on restarting process...");
      }
      await restartInstance();
    }
  }

  async login(page, config) {
    try {
      if (!this.regenerator) {
        this.regenerator = new Regenerator(this.page, {
          captcha: this.selector.captcha,
          otp: this.selector.otp,
        });
      }

      await this.LoginPage(page, config, this.regenerator);      
    } catch (error) {
      await screenshot(this.page, this.config.base_data_dir + "/photo.png");
      if ((moment() - start) / 60000 >= 15) {
        await sendTelegram(
          "Failed to login within 15 minutes. Please restart the bot manually",
          true
        );
        await stopInstance();
      } else {
        await sendTelegram("Failed to login, bot will restarting...", true);
        console.error(error);
        await restartInstance();
      }
    }
  }

  async statement(page, config) {
    try {
      if (!this.model) {
        this.model = new BaseModel();
      }
      await this.getStatement(page, config, this.model);
    } catch (error) {
      await screenshot(this.page, this.config.base_data_dir + "/photo.png");
      if ((moment() - start) / 60000 >= 15) {
        await sendTelegram(
          "Failed to get account statement within 15 minutes. Please restart the bot manually",
          true
        );
        await stopInstance();
      } else {
        await sendTelegram("Failed to get account statement, bot will restarting...", true);
        console.error(error);
        await restartInstance();
      }
    }
  }

  /**
   * 
   * @param {import("playwright").Page} page 
   * @param {Object} config 
   */
  async LoginPage(page, config, regenerator) {
    printMsg("Scraper login page");
    const scraper = ScraperController(page, config, this.selector);
    await scraper.LoginPage(regenerator);
  }

  /**
   * 
   * @param {import("playwright").Page} page 
   * @param {Object} config 
   */
  async getStatement(page, config, model) {
    printMsg("Scraper get statement");
    const scraper = ScraperController(page, config, this.selector);
    await scraper.getStatement(model);
  }

  /**
   * 
   * @param {import("playwright").Page} page 
   * @param {Object} config 
   */
  async getStatementSchedule(page, config) {
    let rand = Math.floor(Math.random() * 15);
    let time = 30 + rand;

    await new Promise((r) => setTimeout(r, time * 1000));

    printMsg(`Download Account Statement for every ${time}`);
    await this.getStatement(page, config);

    return await this.getStatementSchedule(page, config);
  }
}

module.exports = BaseScraper;