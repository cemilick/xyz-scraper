const sharp = require("sharp");
const path = require("path");
const Tesseract = require("tesseract.js");
const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");
const MainConfig = require("../config/main");

class ReognitionCaptcha {
  #sharp;

  constructor() {
    this.#sharp = sharp;
    this.config = null;
  }

  async setConfig() {
    this.config = await MainConfig();
  }

  async getCaptchaReognition() {
    let captcha_ = await this.#cropImage();
    // console.log(captcha_);
    // captcha_ = captcha_?.data?.text;
    // if (!captcha_) {
    //   console.log("captcha fail");
    //   return {
    //     status: false,
    //     code: null,
    //     msg: "captcha failed data not found",
    //   };
    // }

    let split_captcha = captcha_.split("").filter((e) => /^[A-Z0-9]*$/.test(e));
    if (split_captcha.length !== 6) {
      console.log("captcha fail length not 6");
      return {
        status: false,
        code: null,
        msg: "captcha failed data length not 6",
      };
    }

    captcha_ = split_captcha.join("");
    return {
      status: true,
      code: captcha_,
      msg: "captcha success",
    };
  }

  async #cropImage() {
    return new Promise(async (resolve, reject) => {
      await this.setConfig();

      this.#sharp(path.join(this.config.api_data_dir, "./photo.png"))
        .extract({
          left: 105,
          top: 310,
          width: 125,
          height: 35,
        })
        .toFile(
          path.join(this.config.api_data_dir, "./captcha.photo.png"),
          (err) => {
            if (err) return reject(err);
          }
        );

      await new Promise((r) => setTimeout(r, 5000));

      return resolve(await this.#reognitionGoogleLens());
    });
  }

  async #reognition() {
    let data = await Tesseract.recognize(
      path.join(this.config.api_data_dir, "./captcha.photo.png"),
      "eng",
      {
        logger: (m) =>
          console.log("⚡️ Processing TESSERACT ::: ", JSON.stringify(m)),
      }
    );
    return data;
  }
  async #reognitionGoogleLens() {
    let captchacode = "";

    let data = new FormData();
    // data.append('encoded_image', fs.createReadStream(this.config.api_data_dir + "/captcha.png"));
    data.append(
      "encoded_image",
      fs.createReadStream(
        path.join(this.config.api_data_dir, "./captcha.photo.png")
      )
    );

    let config = {
      method: "post",
      maxBodyLength: Infinity,
      url:
        "https://lens.google.com/v3/upload?hl=en-SG&re=df&stcs=" +
        Date.now() +
        "&vpw=1368&vph=688&ep=subb",
      headers: {
        "Accept-Encoding": "*",
        ...data.getHeaders(),
      },
      data: data,
    };
    await axios
      .request(config)
      .then((response) => {
        // console.log(JSON.stringify(response.data));
        let res = response.data;
        let string1 = res.split('[[[[[[["');
        let string2 = string1[1].split('",[');
        captchacode = string2[0];
        console.log("captchacode: " + captchacode);
      })
      .catch((error) => {
        console.log(error);
        return "";
      });
    return captchacode;
  }
}

module.exports = {
  ReognitionCaptcha: () => new ReognitionCaptcha(),
};
