const {
  printMsg,
  sendTelegram,
  restartInstance,
  checkFailedLogin,
  screenshot,
} = require("../helpers");
const moment = require("moment");
const Regenerator = require("../helpers/regenerator");
const Action = require("./actions");
const BaseModel = require("../db/model");
const fs = require("fs").promises;

class BaseController {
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
    this.action = new Action(page, config);
  }

  /**
   * Login Step
   * @type {Array<import("../types/t_flow").FlowOptions>}
   */
  loginStep = [
    { action: "delay", time: 5000 },
    { action: "type", value: this.config.account.username, selector: this.selector.username },
    { action: "type", value: this.config.account.password, selector: this.selector.password },
    { action: "custom", customAction: (page, value, regenerator) => regenerator.Captcha() },
    { action: "click", selector: this.selector.loginButton },
    { action: "delay", time: 10000 },
    { action: "screenshot" },
    { action: "telegram:image", value: "Success Login, prepare for get statement" },
  ];

  /**
   * Get Statement Step
   * @type {Array<import("../types/t_flow").FlowOptions>}
   */
  getStatementStep = [
    { action: "delay", time: 5000 },
    { action: "click", selector: this.selector.menuStatement },
    { action: "delay", time: 5000 },
    { action: "select", selector: this.selector.accountNumber, value: this.config.account.account_number },
    { action: "filter", filterOptions: { 
        dateType: "type",
        interval: 1,
        startSelector: this.selector.startDate,
        endSelector: this.selector.endDate,
        submitSelector: this.selector.submitDate 
      } 
    },
    { action: "download", selector: this.selector.downloadButton }
  ];

  /**
   * 
   * @param {import("fs").PathLike} file 
   * @returns 
   */
  async checkFileExists(file) {
    return await fs
      .access(file, fs.constants.F_OK)
      .then(() => true)
      .catch(() => false);
  }

  /**
   * 
   * @param {Regenerator} regenerator 
   */
  async LoginPage(regenerator) {
    try {
      printMsg("Login Page");
      for (let step of this.loginStep) {
        await this.action.do(step, regenerator);
      }
    } catch (error) {
      console.error(error);
      await screenshot(this.page, this.config.base_data_dir + "/photo.png");
      await checkFailedLogin(true);
    }
  }

  /**
   * 
   * @param {BaseModel} model 
   */
  async getStatement(model) {
    let start = moment();
    try {
      printMsg("Get Statement");
      for (let step of this.getStatementStep) {
        await this.action.do(step);
      }

      try {
        await model.insertBot();
      } catch (err) {
        console.log("failed insert bot ...", err);
      }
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

module.exports = BaseController;
