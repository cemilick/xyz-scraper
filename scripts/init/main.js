const ScraperController = require("./src/controller");
const { BaseScraper: Scraper } = require("xyz-scraper/modules");
const Model = require("./src/model");
const Regenerator = require("./src/regenerator");
const Config = require("./src/config/config");

(async () => {
    const scraper = new Scraper({
        browser: "Desktop Firefox",
        config_env: Config, 
        geolocation: "India",
        launchPersistContext: false,
        customContext: {},
        model: Model,
        regenerator: Regenerator,
        controller: ScraperController,
        selector: {
            username: "",
            password: "",
            loginButton: "",
            captcha: {
                field: "",
                submitButton: ""
            },
            otp: false,
            menuStatement: "",
            accountNumber: "",
            startDate: "",
            endDate: "",
            submitDate: "", 
            downloadButton: ""
        }
    });

    await scraper.start();
})()
