const { BaseModel } = require("xyz-scraper/modules");

class Model extends BaseModel {
    async getTransactionXlsx() {
        return await parent.getTransactionXlsx();
    }

    async insertBot() {
        return await parent.insertBot();
    }
}

module.exports = Model;