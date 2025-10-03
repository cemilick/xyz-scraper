const { ACCOUNT_NUMBER } = require("../config");
const axios = require("../config/axios");

class BankAccount {
  async get() {
    const { data: response } = await axios.get("/bank-account", {
      params: {
        account_number: ACCOUNT_NUMBER(),
      },
    });

    return response.data;
  }

  async update(data) {
    let response = await axios.post("/bank-account/update", {
        account_number: ACCOUNT_NUMBER(),
        ...data
      })
      .then((response) => {
        return { status: true, data: response?.data };
      })
      .catch((error) => {
        return { status: false, data: error };
      });
    return response;
  }
}

module.exports = BankAccount;
