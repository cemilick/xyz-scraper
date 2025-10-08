const { BaseController } = require("xyz-scraper/modules");

class ScraperController extends BaseController {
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
    
    async LoginPage(regenerator) {
        return await parent.LoginPage(regenerator);
    }

    async getStatement(model) {
        return await parent.getStatement(model);
    }
}

module.exports = ScraperController;
