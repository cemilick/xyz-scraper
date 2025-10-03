const {
  printMsg,
  requestOtp,
  fetchCode,
  requestCaptcha,
  sendTelegram,
  restartInstance,
  checkFailedLogin,
  screenshot,
} = require("../helpers");
const moment = require("moment");
const fs = require("fs").promises;
const Regenerator = require("../helpers/regenerator");

class ScraperController {
  /**
   * 
   * @param {import("playwright").Page} page 
   * @param {Object} config 
   * @param {import("../types/t_selector").SelectorOptions} selector 
   * 
   * @method LoginPage
   * @method getStatement
   * @method getStatementSchedule
   */
  constructor(page, config, selector) {
    this.page = page;
    this.config = config;
    this.selector = selector;
  }

  async checkFileExists(file) {
    return await fs
      .access(file, fs.constants.F_OK)
      .then(() => true)
      .catch(() => false);
  }

  async LoginPage(regenerator) {
    try {
      printMsg("Login Page");
      await new Promise((r) => setTimeout(r, 10 * 1000));

      if (this.selector.corporateId) {
        printMsg("login corporate id");
        await this.page.locator(this.selector.corporateId).type(this.config.account.customer_id, {
          delay: 100,
        });
      }

      printMsg("login id");
      await this.page.locator(this.selector.username).type(this.config.account.username, {
        delay: 100,
      });

      printMsg("password");
      await this.page.locator(this.selector.password).type(this.config.account.password, {
        delay: 100,
      });

      await this.page.locator(this.selector.loginButton).scrollIntoViewIfNeeded();
      
      if (this.selector.captcha) {
        await regenerator.Captcha();
      }

      try {
        printMsg("check captcha entered");
        await this.page.waitForSelector(
          `#left > div > div.container.myaccount-table > div > strong > span`,
          {
            timeout: 60,
          }
        );
        await screenshot(this.page, this.config.base_data_dir + "/photo.png");
        await sendTelegram("Captcha entered is Incorrect");
        return await checkFailedLogin(true);
      } catch (error) {
        printMsg("valid captcha");
      }

      if (this.selector.otp) {
        await regenerator.OTP();
      }

      await new Promise((r) => setTimeout(r, 10 * 1000));
      printMsg("success login");
      await screenshot(this.page, this.config.base_data_dir + "/photo.png");
      await sendTelegram("Success Login, Prepare for get statement", true);

    } catch (error) {
      console.error(error);
      await screenshot(this.page, this.config.base_data_dir + "/photo.png");
      await checkFailedLogin(true);
    }
  }

  async getStatement(model) {
    let start = moment();
    try {
      printMsg("Get Statement");
      await model.insertBot();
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
  async getStatementSchedule() {
    let rand = Math.floor(Math.random() * 15);
    let time = 30 + rand;

    await new Promise((r) => setTimeout(r, time * 1000));

    printMsg(`Download Account Statement for every ${time}`);
    await this.getStatement();

    return await this.getStatementSchedule();
  }
}

module.exports = ScraperController;
