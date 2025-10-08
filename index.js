
const { devices } = require("@playwright/test");
const playwright = require("playwright");
const MainConfig = require("./src/config/main");
const { printMsg, sendTelegram, restartInstance, screenshot, stopInstance } = require("./src/helpers");
const { initStore } = require("./src/redux/store");
const path = require("path");
const BankAccount = require("./src/db/BankAccount")
const start = require("./api/server");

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
  constructor({ browser, config_env, geolocation, launchPersistContext = false, customContext = {}, selector, controller, regenerator, model, proxyOptions }) {
    printMsg("Initializing scraper...");
    this.page = null;
    this.config = null;
    this.browser = browser ?? 'Desktop Firefox';
    this.config_env = config_env ?? {};
    this.geolocation = geolocation ?? 'India';
    this.launchPersistContext = launchPersistContext;
    this.customContext = customContext;
    this.controller = controller;
    this.selector = selector;
    this.regenerator = regenerator;
    this.model = new model();
    this.proxyOptions = proxyOptions;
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
      START_PROXY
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

      if (this.proxyOptions?.show) {
        if (!START_PROXY) {
          if (this.proxyOptions?.withStartDate) {
            await sendTelegram(`BOT cannot run without start proxy configuration. Please tell dev team to setting up this configuration`);
            await stopInstance();
            await new Promise((r) => setTimeout(r, 10000));
          } else {
            await sendTelegram(`BOT Currently using Proxy ${PROXY} and already used for ${diffHours} days.`);
          }
        } else {
          let startDay = moment().startOf("day");
          let diffHours = startDay.diff(moment(START_PROXY), "days");
          
          if (diffHours > 30) {
            await sendTelegram(`BOT Currently using Proxy ${PROXY} and already used for ${diffHours} days. BOT cannot running with same proxy more than 30 days. BOT will stopped and please tell dev team to change the proxy.`);
            
            await stopInstance();
            await new Promise((r) => setTimeout(r, 10 * 1000));
          } else {
            await sendTelegram(`BOT Currently using Proxy ${PROXY} and already used for ${diffHours} days.`);
          }
        }
      }
    } else {
      if (this.proxyOptions?.required) {
        await sendTelegram("No proxy found, please setting up it first because bot cannot run without proxy.");
        await stopInstance();
        return;
      }
    }

    if (HEADLESS_MODE) {
      configScraper.headless = true;
    }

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

  /**
   * 
   * @param {import("playwright").BrowserContext} context 
   */
  async gotoPage(context) {
    try {
      this.config = await MainConfig();
      const controller = new this.controller(this.page, this.config, this.selector);
      const regenerator = new this.regenerator(this.page, { captcha: this.selector.captcha, otp: this.selector.otp });
      const model = new this.model();
      
      printMsg("Go to Login Page");
      printMsg("Login Page url = " + this.config?.account.url);
      this.page = await context.newPage();
      
      await this.page.goto(this.config?.account.url, {
        timeout: 120 * 1000,
      });
      await controller.LoginPage(regenerator);
      await new Promise(r => setTimeout(r, 5000));

      await controller.getStatement(model);
      
      await new BankAccount().update({
        status: "running",
        failed_login_count: 0
      });

      await sendTelegram("Success - Bot Running");

      await controller.getStatementSchedule();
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
}

module.exports = BaseScraper;