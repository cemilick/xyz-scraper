const { BaseScraper } = require("xyz-scraper/modules");

class Scraper extends BaseScraper {
    async LoginPage(page, config, regenerator) {
        return await parent.LoginPage(page, config, regenerator);
    }

    async getStatement(page, config, model) {
        return await parent.getStatement(page, config, model);
    }
}

module.exports = Scraper;
