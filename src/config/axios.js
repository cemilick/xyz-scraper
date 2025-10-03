const ax = require('axios');
const crypto = require("crypto");
const { CORE_XYZ_API, API_KEY, SECRET_KEY } = require('.');

const axios = ax.create({
    baseURL: CORE_XYZ_API,
});

// Interceptor untuk nambahin header setiap request
axios.interceptors.request.use(config => {
    const timestamp = Date.now().toString();
    const dataToSign = `${API_KEY}:${timestamp}`;
    const signature = crypto
        .createHmac('sha256', SECRET_KEY)
        .update(dataToSign)
        .digest('hex');

    config.headers['x-api-key'] = API_KEY;
    config.headers['x-timestamp'] = timestamp;
    config.headers['x-signature'] = signature;

    return config;
});

module.exports = axios;