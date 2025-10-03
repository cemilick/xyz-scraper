const ax = require('axios');
const crypto = require("crypto");
const { CORE_XYZ_API, API_KEY, SECRET_KEY } = require('.');

const getConfig = () => {
    try {
        return {
            baseUrl: CORE_XYZ_API(),
            apiKey: API_KEY(),
            secretKey: SECRET_KEY()
        };
    } catch (err) {
        return {
            baseUrl: "",
            apiKey: "",
            secretKey: ""
        }
    }
}

const axios = ax.create();

// Interceptor untuk nambahin header setiap request
axios.interceptors.request.use(config => {
    const timestamp = Date.now().toString();
    const dataToSign = `${getConfig().apiKey}:${timestamp}`;
    const signature = crypto
        .createHmac('sha256', getConfig().secretKey)
        .update(dataToSign)
        .digest('hex');

    config.headers['x-api-key'] = getConfig().apiKey;
    config.headers['x-timestamp'] = timestamp;
    config.headers['x-signature'] = signature;
    config.baseURL = getConfig().baseUrl;

    return config;
});

module.exports = axios;