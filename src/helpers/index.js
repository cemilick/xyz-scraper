const { default: ax } = require("axios");
const axios = require("../config/axios");
const colors = require("colors");
const moment = require("moment");
const {
  BANK_SCRAPER_API,
  BANK_SCRAPER_API_CONFIG,
  ACCOUNT_NUMBER,
} = require("../config");
const MainConfig = require("../config/main");
const BankAccount = require("../db/BankAccount");

let count_bank_transactions = 0;

function validation(data = []) {
  return data
    .map((field) => {
      if (!field.is_balance_out) {
        if (
          parseFloat(
            parseFloat(field.opening_balance) + parseFloat(field.amount)
          ).toFixed(2) != parseFloat(field.balance).toFixed(2)
        ) {
          return null;
        }
      } else {
        if (
          parseFloat(
            parseFloat(field.opening_balance) - parseFloat(field.amount)
          ).toFixed(2) != parseFloat(field.balance).toFixed(2)
        ) {
          return null;
        }
      }
      return field;
    })
    .filter((items) => items);
}

function checkTrxBy(transactions, columns, transaction) {
  let check = transactions.find((el) => {
    let match = false;
    columns.forEach((col) => {
      if (el[col] == transaction[col]) {
        match = true;
      }
    });
    return match;
  });
  
  return check;
}

function formatRupiah(angka, prefix) {
  let number_string = String(angka).toString()
  number_string = number_string.split(".")
  let sisa = number_string[0].length % 3
  let rupiah = number_string[0].substr(0, sisa)
  
  let ribuan = number_string[0].match(/\d{3}/gi)
  // tambahkan titik jika yang di input sudah menjadi angka ribuan
  if (ribuan) {
    separator = sisa ? "." : "";
    rupiah += separator + ribuan.join(",");
  }
  rupiah = number_string[1] != undefined ? rupiah + "." + number_string[1] : rupiah;
  
  return prefix == undefined
  ? rupiah
  : rupiah
  ? "Rp. " + rupiah
  : "";
}


async function checkLimitTransactions(){
  try {
    let config = await getConfig();
    
    let { data: checkLimit } = await axios.get("/bank-account/daily-limit", {
        params: {
            account_number: ACCOUNT_NUMBER,
        }
    });

    const { total_trx, daily_limit, is_reached } = checkLimit.data;
    if(daily_limit > 0){
      console.log("total reached", total_trx)

      if(is_reached){
          console.log("send notif")
          await sendTelegram(
              `Bot already reach daily max transactions
              [newline]
              -Bank : ${config?.bank_name} - ${config?.account?.account_holder_name}
              [newline]
              -Account Number : ${config?.account?.account_number}
              [newline]
              -Daily max transactions : ${daily_limit}
              [newline]
              -Mutation total transactions : ${total_trx}
              [newline][newline]
              Bank will be auto unavailable, please refrain from available the bank when this limit is reached. 
              Please take note that bank will still be running to get statements, 
              please manually stop the bank after done getting statements.`
          );

          await new BankAccount().update({
              is_available: 0,
              is_available_b2b: 0,
          });
      }
    }

    let { data: checkAmount } = await axios.get("/bank-account/daily-limit", {
        params: {
            account_number: ACCOUNT_NUMBER,
        }
    });

    const { total_amount, daily_limit_amount, is_reached:reached } = checkAmount.data;

    if (daily_limit_amount > 0){
        console.log("sum reached ", total_amount)
        if(reached){
            await sendTelegram(
              `Bot already reach daily max amount
              [newline]
              -Bank : ${config?.bank_name} - ${config?.account?.account_holder_name}
              [newline]
              -Account Number : ${config?.account?.account_number}
              [newline]
              -Daily max amount : ${formatRupiah(parseFloat(data.daily_max_amount))}
              [newline]
              -Mutation total amount : ${formatRupiah(parseFloat(sum_bt))}
              [newline][newline]
              Bank will be auto unavailable, please refrain from available the bank when this limit is reached. 
              Please take note that bank will still be running to get statements, 
              please manually stop the bank after done getting statements.`
          );

          await new BankAccount().update({
              is_available: 0,
              is_available_b2b: 0,
          });
        }
    }
  } catch (e) {
    console.log("Error when check limit transactions.");
    console.log(e);
  }
}

async function sendMessage(transaction) {
  try {
    let config = await getConfig();
    if (transaction.length > 0) {
      transaction = parseFloat(transaction[0].balance);
      if (parseFloat(transaction) >= parseFloat(config.account.balance_limit)) {
        console.log(true);
        await sendTelegram(
          `Balance has reached the limit
          [newline]
          -Bank : ${config?.bank_name} - ${config?.account?.account_holder_name}
          [newline]
          -Account Number : ${config?.account?.account_number}
          [newline]
          -Balance Limit : ${formatRupiah(parseFloat(config.account.balance_limit))}
          [newline]
          -Current Balance : ${formatRupiah(transaction)}
          [newline][newline]
          Bank will be auto unavailable, please refrain from available the bank when this limit is reached. 
          Please take note that bank will still be running to get statements, 
          please manually stop the bank after done getting statements.`
        );
        await new BankAccount().update({
          is_available: 0,
          is_available_b2b: 0,
        });

        // running = false;
      } else {
        running = true;
        console.log(false);
      }
    }
  } catch (error) {
    console.error(error);
  }
}

async function getCountBT() {
  return count_bank_transactions;
}

async function setCountBT() {
  count_bank_transactions = count_bank_transactions + 1;
}

const printMsg = (msg) => {
  console.log(
    colors.yellow(moment().format("YYYY-MM-DD hh:mm:ss")),
    colors.green(msg)
  );
};

async function checkFailedLogin(init = false) {
  let config = await MainConfig();
  try {
    await new BankAccount().update(config.account.id, {
      is_failed_auto: 1,
    });
  } catch (error) {
    console.error(error);
  }
  if (config?.account?.failed_login_count < 1) {
    await new BankAccount().update(config.account.id, {
      failed_login_count: config.account.failed_login_count + 1,
    });

    if (init) {
      await sendTelegram(
        `Failed Login count ${config.account.failed_login_count + 1}`,
        true
      );
    } else {
      await sendTelegram(
        `Failed Login count ${config.account.failed_login_count + 1}`
      );
    }

    await restartInstance();
  } else {
    if (init) {
      await sendTelegram(
        "Login Failed for 2x, Instance Stopped, Please try to restart instance in a few minutes",
        true
      );
    } else {
      await sendTelegram(
        "Login Failed for 2x, Instance Stopped, Please try to restart instance in a few minutes"
      );
    }
    await stopInstance();
  }
}

const getConfig = async () => {
  let config = await MainConfig();
  return config;
};

const requestOtp = async () => {
  const config = await getConfig();
  let txt = `[ ${moment().format(
    "YYYY-MM-DD HH-mm-ss"
  )} ][newline] REQUEST OTP [newline]${config.bank_name} - ${
    config.account.account_numbers
  } - ${config.account.account_holder_name}`;

  let response = await sendTelegram(txt, true);
  return response;
};
const requestCaptcha = async () => {
  const config = await getConfig();
  let txt = `[ ${moment().format(
    "YYYY-MM-DD HH-mm-ss"
  )} ][newline] REQUEST CAPTCHA [newline]${config.bank_name} - ${
    config.account.account_numbers
  } - ${config.account.account_holder_name}`;

  let response = await sendTelegram(txt, true);
  return response;
};

const sessionOtp = async () => {
  const config = await getConfig();
  let txt = `[ ${moment().format(
    "YYYY-MM-DD HH-mm-ss"
  )} ][newline] Session Expired - Restarting Bot [newline]${
    config.bank_name
  } - ${config.account.account_numbers} - ${
    config.account.account_holder_name
  }`;

  let response = await sendTelegram(txt, true);
  return response;
};

async function screenshot(page, path) {
  try {
    const FormData = require('form-data');
    const sharp = require('sharp');
    const fs = require('fs');
    const pathModule = require('path');

    await page.waitForTimeout(1000); // Wait for any final rendering
    await page.screenshot({
      path,
      type: 'png',
      captureBeyondViewport: true
    });

    // Load original buffer once
    let inputBuffer = await fs.promises.readFile(path);
    let quality = 80;
    let buffer = await sharp(inputBuffer).png({ quality, compressionLevel: 9 }).toBuffer();

    while (buffer.length > 100 * 1024 && quality > 10) {
      quality -= 10;
      buffer = await sharp(inputBuffer).png({ quality, compressionLevel: 9 }).toBuffer();
    }

    // Overwrite with compressed image
    await sharp(buffer).toFile(path);

    const formData = new FormData();
    const fileStream = fs.createReadStream(path);
    formData.append('file', fileStream, {
      filename: pathModule.basename(path),
      contentType: 'image/png'
    });
    formData.append('account_number', ACCOUNT_NUMBER);

    await axios.post("/telegram/save-image", formData, {
      headers: formData.getHeaders()
    });
  } catch (error) {
    console.error("Error taking screenshot:", error);
  }
}

async function sendTelegram(msg, is_photo = "false", is_file = "false") {
  try {
    await axios.post("/telegram/send", {
      account_number: ACCOUNT_NUMBER,
      text: msg,
      is_photo: is_photo,
      is_file: is_file,
    });
    await new Promise((r) => setTimeout(r, 1000));
  } catch (e) {
    console.error(e);
  }
}

async function getCode() {
  const { data: response } = await axios.get("/telegram", {
    params: {
      account_number: ACCOUNT_NUMBER,
    }
  });

  return response.data?.code ?? null;
}

const fetchCode = async (type = "otp") => {
  try {
    if (type === "otp") {
      await requestOtp();
    }
    if (type === "captcha") {
      await requestCaptcha();
    }
    let captchaCode = await getCode();
    let start = Date.now();
    while (!captchaCode) {
      printMsg("waiting for code....");
      await new Promise((r) => setTimeout(r, 2000));
      captchaCode = await getCode();

      if (Date.now() - start > 5 * 60 * 1000) {
        captchaCode = "expired";
        await sendTelegram(`Timeout for ${type} after 5 minutes, bot will stopped`);
        await stopInstance();
      }
    }
    return captchaCode;
  } catch (error) {
    throw error;
  }
};

const restartInstance = async () => {
  printMsg("Restarting...");
  
  let response = await ax({
    baseURL: BANK_SCRAPER_API,
    url: "api/restart",
    ...BANK_SCRAPER_API_CONFIG,
    params: {
      name: ACCOUNT_NUMBER,
    },
  })
    .then(async (res) => {
      await new BankAccount().update(ACCOUNT_NUMBER, {
        status: "restarting",
      });

      return {
        status: true,
        data: res.data.data,
      };
    })
    .catch((err) => {
      return {
        status: false,
        data: err.response.data,
      };
    });
  console.log(response);

  await new Promise((r) => setTimeout(r, 10000));

  return response;
};

async function stopInstance() {
  try {
    await fetch(`${BANK_SCRAPER_API}/stop?name=${ACCOUNT_NUMBER}`, BANK_SCRAPER_API_CONFIG);

    await new Promise((r) => setTimeout(r, 10000));
  } catch (error) {
    console.error(error);
  }
}

module.exports = {
  printMsg,
  sendTelegram,
  getCode,
  fetchCode,
  restartInstance,
  requestOtp,
  sessionOtp,
  requestCaptcha,
  checkFailedLogin,
  getCountBT,
  setCountBT,
  stopInstance,
  screenshot,
  checkLimitTransactions,
  sendMessage,
  formatRupiah,
  checkTrxBy,
  validation
};
