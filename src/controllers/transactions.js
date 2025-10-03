const fs = require("fs").promises;
const XLSX = require("xlsx");
const moment = require("moment");
const { updateById } = require("../db/BankAccount");
const MainConfig = require("../config/main");

async function getConfig() {
  let config = MainConfig();
  return config;
}

async function getTransactions() {
  let restrictedTrxCode = ["payme"];
  let config = await getConfig();
  const read_base_dir = await fs.readdir(config.base_data_dir);
  const transaction_file_name = read_base_dir.find((el) =>
    el.includes("transaction_")
  );

  const workbook = XLSX.readFile(
    `${config.base_data_dir}/${transaction_file_name}`
  );
  const sheet_name_list = workbook.SheetNames;

  let data = XLSX.utils.sheet_to_json(workbook.Sheets[sheet_name_list[0]], {
    defval: null,
    header: [
      "transaction_date",
      "value_date",
      "",
      "description",
      "",
      "debit",
      "credit",
      "balance",
    ],
  });

  data = data.filter((el) => el.transaction_date !== "Date");

  data = data.filter((el) => {
    return moment(el.transaction_date, "DD-MMM-YYYY").isValid();
  });

  let startDay = moment().startOf("day");
  let diffHours = moment().diff(startDay, "hours");
  let diff = diffHours > 1 ? 1 : 2;

  data = data.filter(
    (el) => moment().diff(moment(el.value_date, "DD-MMM-YYYY"), "days") <= diff
  );

  data = data.map((el) => {
    let date = moment(el.value_date, "DD-MMM-YYYY").format("YYYY-MM-DD");
    let is_balance_out = false;
    let amount = 0;

    let balance = parseFloat(el.balance);

    let debit = el.debit ? parseFloat(el.debit) : 0;
    let credit = el.credit ? parseFloat(el.credit) : 0;

    if (debit > 0) {
      amount = debit;
      is_balance_out = true;
    }
    if (credit > 0) {
      is_balance_out = false;
      amount = credit;
    }

    let obj = {
      transaction_date: date,
      value_date: date,
      reference_number: null,
      description: el.description,
      transaction_code: null,
      utr: "",
      method_type: "Other",
      amount,
      balance,
      from: "",
      to: "",
      source: "Other",
      is_balance_out,
    };
    if (obj.description.includes("UPI")) {
      obj.source = "UPI";
      obj.utr = obj.description.includes("/")
        ? obj.description
            .split("/")
            .find((e) => e.length === 12 && Number.isInteger(parseInt(e))) ||
          null
        : null;
      obj.transaction_code = obj.description.includes("/")
        ? obj.description.split("/")[obj.description.split("/").length - 1]
        : null;
      if (obj.transaction_code) {
        if (
          obj.transaction_code.length === 5 &&
          !restrictedTrxCode.includes(obj.transaction_code.toLowerCase()) &&
          /\s/.test(obj.transaction_code) == false
        ) {
          obj.transaction_code = obj.transaction_code;
        } else {
          obj.transaction_code = null;
        }
      } else {
        obj.transaction_code = null;
      }
      obj.method_type = "UPI";
    } else {
      if (obj.description.includes("IMPS")) {
        if (!obj.is_balance_out) {
          obj.source = "B2B";
          obj.method_type = "IMPS";
          obj.utr = obj.description.includes("/")
            ? obj.description
                .split("/")
                .find(
                  (e) => e.length === 12 && Number.isInteger(parseInt(e))
                ) || null
            : null;
        } else {
          obj.source = "Other";
          obj.method_type = "IMPS";
          obj.utr = null;
        }
      } else {
        if (obj.description.includes("TRTR")) {
          if (!obj.is_balance_out) {
            obj.source = "B2B";
            obj.method_type = "IMPS";
            obj.utr = obj.description.includes("/")
              ? obj.description
                  .split("/")
                  .find(
                    (e) => e.length === 12 && Number.isInteger(parseInt(e))
                  ) || null
              : null;
          } else {
            obj.source = "Other";
            obj.method_type = "IMPS";
            obj.utr = null;
          }
        }
      }
    }
    return obj;
  });

  // return;
  // return;

  // data.reverse();

  data.map((e, index) => {
    if (index !== 0) {
      data[index] = {
        ...data[index],
        begin_balance: (data[index - 1] && data[index - 1].balance) || 0,
      };
    } else {
      data[index].begin_balance =
        parseFloat(
          parseFloat(
            [index] && data[index].is_balance_out
              ? parseFloat(data[index].balance) + parseFloat(data[index].amount)
              : parseFloat(data[index].balance) - parseFloat(data[index].amount)
          ).toFixed(2)
        ) || 0;
    }
  });

  data.reverse();

  return data;
}

async function getBalance() {
  let config = await getConfig();
  let transactions = await getTransactions();
  transactions = (transactions.length > 0 && transactions[0].balance) || 0;

  await updateById(config?.account?.id, {
    balance: transactions,
  });
  return true;
}

module.exports = {
  getTransactions,
  getBalance,
};
