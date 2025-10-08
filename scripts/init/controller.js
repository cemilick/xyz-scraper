const { BaseController } = require("xyz-scraper/modules");

class ScraperController extends BaseController {
    async LoginPage(page, config, regenerator) {
        return await parent.LoginPage(page, config, regenerator);
    }

    async getStatement(page, config, model) {
        return await parent.getStatement(page, config, model);
    }
}

module.exports = ScraperController;
