const { BaseScraper } = require("xyz-scraper/modules");

class Scraper extends BaseScraper {
    async LoginPage(page, config) {
        // implement login logic here
    }

    async getStatement(page, config) {
        // implement statement scraper here
    }
}

module.exports = Scraper;
