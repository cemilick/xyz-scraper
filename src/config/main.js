const { APPLICATION_NAME, ACCOUNT_NUMBER } = require(".");
const BankAccount = require("../db/BankAccount");

async function MainConfig() {
  let data = {
    bank_name: APPLICATION_NAME(),
    api_data_dir: "../../bank-scraper-api/banks/{merchant_id}/{bank_code}/" + ACCOUNT_NUMBER(),
    base_data_dir: `../${ACCOUNT_NUMBER()}/data`,
    url: "",
    account: {},
  };

  const bank_account = await new BankAccount().get();

  if (bank_account) {
    data.url = bank_account.url;
    data.account = bank_account;
    data.api_data_dir = data?.api_data_dir?.replace("{bank_code}", bank_account.code);
    data.api_data_dir = data?.api_data_dir?.replace("{merchant_id}", bank_account.bank.merchant.psp_merchant_id);
  }
  
  return data;
}

module.exports = MainConfig;
