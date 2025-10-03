const Scraper = require("./src/controller");
const Model = require("./src/model");
const Regenerator = require("./src/regenerator");
const Config = require("./src/config/config");

(async () => {
    const model = new Model();
    const regenerator = new Regenerator();
    
    const scraper = new Scraper({
        browser: "Desktop Firefox",
        config_env: Config, 
        geolocation: "India",
        launchPersistContext: false,
        customContext: {},
        model: model,
        regenerator: regenerator,
        selector: {
            username: "",
            password: "",
            loginButton: "",
            captcha: {
                field: "",
                submitButton: ""
            },
            otp: false,
        }
    });

    await scraper.start();
})()
