const { restartInstance, sendTelegram, printMsg, fetchCode, screenshot } = require(".");

class Regenerator {
  /**
   * 
   * @param {import("playwright").Page} page  
   * @param {import("../types/t_regenerator").RegeneratorOptions} options 
   */
  constructor (page, options = {}) {
    this.page = page;
    this.countRecaptcha = options?.captcha?.count ?? 0;
    this.countOtp = options?.otp?.count ?? 0;

    // change it with selector for each element
    this.recaptchaBtn = options?.captcha?.resendButton ?? 'i[onclick="getCaptcha()"]';
    this.captchaField = options?.captcha?.field ?? "#loginsubmit_captchaid";
    this.submitCaptchaBtn = options?.captcha?.submitButton ?? "#btnSubmit";
    this.waitForCaptcha = options?.captcha?.waitFor ?? 3000;
    this.maxCountRecaptcha = options?.captcha?.maxCount ?? 2;

    this.resendOtpBtn = options?.otp?.resendButton ?? 'a[onclick="resendOTP()"]';
    this.otpField = options?.otp?.field ?? "#loginsubmit_otp";
    this.submitOtpBtn = options?.otp?.submitButton ?? "#btnSubmit";
    this.waitForOTP = options?.otp?.waitFor ?? 6000;
    this.maxCountOTP = options?.otp?.maxCount ?? 1;

    // change it to be true if need to filled by custom action
    this.customActionFillCaptcha = options?.captcha?.customAction; // related to customActionCaptcha method
    this.customActionFillOtp = options?.otp?.customAction; // related to customActionOTP method
  }

  async customActionOTP (otp) {
    // fill this method if you want to custom action for input OTP
  }


  async customActionCaptcha (code) {
    // fill this method if you want to custom action for input Captcha
    await this.page.locator(this.captchaField).type(code, {
        delay: 100,
      });

    let alertMessage = null;
    printMsg("check alert captcha");
    await this.page.on("dialog", async (alert) => {
        alertMessage = alert.message();
        console.log(alertMessage);
        await alert.accept();
    });

    printMsg("btn submit");
    await this.page.locator(this.submitCaptchaBtn).click({
        timeout: 240 * 1000,
    });

    await sendTelegram(
        "Process click button login and waiting for response login"
    );

    if (alertMessage !== null) {
        await screenshot(this.page, this.config.base_data_dir + "/photo.png");
        await sendTelegram("Captcha entered is less than on bank side!");

        return await checkFailedLogin(true);
    } else {
        printMsg("bypass alert captcha");
    }
  }

  async onWrongCaptcha () {

  }

  async onWrongOtp () {
    // fill this method when need to re type username password if OTP wrong
  }

  async Captcha(){
    let code = null;
    let wrong = 0;
    let maxWrong = 1;

    do {
      printMsg("Request Captcha");
      await this.page.waitForSelector(this.captchaField, {
        timeout: 20 * 1000,
      });
      await this.page.locator(this.captchaField).scrollIntoViewIfNeeded();
      await screenshot(this.page, this.config.base_data_dir + "/photo.png");

      code = await fetchCode("captcha");
      console.log(code);
      
      if (code == 'recaptcha') {
        await this.recaptcha(await this.page.locator(this.recaptchaBtn), this.waitForCaptcha);
      } else {      
        await sendTelegram("Submitted Captcha, " + code);

        printMsg("fill captcha");
        if (this.customActionFillCaptcha) {
          await this.customActionCaptcha(code);
        } else {
          await this.page.locator(this.captchaField).type(code, {
            delay: 100,
          });
          await new Promise((r) => setTimeout(r, 1000));
          await this.page.locator(this.submitCaptchaBtn).click();
        }
        await new Promise((r) => setTimeout(r, 5000));

        try {
          await this.page.waitForSelector(this.captchaField, {
            timeout: 5000,
          });

          if (wrong < maxWrong) {
            await sendTelegram("Error Submitting Captcha, " + code + "\nPlease try again");
            code = 'recaptcha';
            wrong++;

            new Promise((r) => setTimeout(r, 2000));
            await this.onWrongCaptcha();
          } else {
            await sendTelegram("Error Submitting Captcha, " + code + "\nRestarting ...");
            await restartInstance();
            return;
          }
        } catch (error) {
          await sendTelegram("✅✅ Correct Captcha");
        }
      }
    } while (code == 'recaptcha');
  }

  async recaptcha (elemen, wait = 3000) {
    if (this.countRecaptcha >= (this.maxCountRecaptcha + 1)) {
      printMsg("recaptcha limit 2 (restart)");
      await sendTelegram("❌❌Recaptcha retry limit reached, restarting ...");
      await restartInstance();
      return;
    } else if (this.countRecaptcha >= this.maxCountRecaptcha) {
      printMsg("recaptcha limit 1");
      await sendTelegram("🚫🚫Recaptcha retry limit reached!!\nBot will restart if recaptcha still detected ...");
      this.countRecaptcha++;
    } else {
      printMsg("Recaptcha Detected ...");
      await sendTelegram("Regenerate Captcha, please wait ...\nRecaptcha retry left: " + (this.maxCountRecaptcha - ++this.countRecaptcha));
      await elemen.click();
    }

    await new Promise((r) => setTimeout(r, wait));
  }

  async OTP() {
    let otp = null;
    do {
      printMsg("OTP");
      await this.page.waitForSelector(this.otpField, {
        timeout: 20 * 1000,
      });
      await this.page.locator(this.otpField).scrollIntoViewIfNeeded();
      await screenshot(this.page, this.config.base_data_dir + "/photo.png");

      otp = await fetchCode("otp");
      console.log(otp);

      if (otp == 'resend otp') {
        await this.resendOTP(await this.page.locator(this.resendOtpBtn), this.waitForOTP);
      } else {
        await sendTelegram("Submitted OTP, " + otp);
        
        if (this.customActionFillOtp) {
          await this.customActionOTP(otp);
        } else {
          await this.page.locator(this.otpField).type(otp, {
            delay: 100,
          });
          printMsg("submit otp:" + otp);
          await this.page.locator(this.submitOtpBtn).click();
          printMsg("otp submitted");
        }

      }
    } while (otp == 'resend otp');
  }

  async resendOTP (elemen, wait = 6000) {
    if (this.countOtp >= (this.maxCountOTP + 1)) {
      printMsg("resend otp limit 2 (restart)");
      await sendTelegram("❌❌Resend OTP retry limit reached, restarting ...");
      await restartInstance();
      return;
    } else if (this.countOtp >= this.maxCountOTP) {
      printMsg("resend otp limit 1");
      await sendTelegram("🚫🚫Resend OTP retry limit reached!!\nBot will restarting if resend otp still detected ...");
      this.countOtp++;
    } else {
      printMsg("Resend OTP Detected ...");
      await sendTelegram("Resend OTP, please wait ...\nResend OTP retry left: " + (this.maxCountOTP - ++this.countOtp));
      await elemen.click();
    }
    
    await new Promise((r) => setTimeout(r, wait));
  }

}

module.exports = Regenerator;