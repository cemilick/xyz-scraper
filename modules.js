module.exports = {
    Helpers: require("./src/helpers"),
    BankAccount: require("./src/db/BankAccount"),
    BaseModel: require("./src/db/model"),
    MainConfig: require("./src/config/main"),
    BaseScraper: require("./index"),
    BaseRegenerator: require("./src/helpers/regenerator"),
    BaseController: require("./src/controllers/index")
}