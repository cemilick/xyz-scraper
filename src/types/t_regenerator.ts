interface SecurityOptions {
    resendButton?: String;
    field?: String;
    submitButton?: String;
    waitFor?: number;
    maxCount?: number;
    count?: number;
    customAction?: boolean;
}

export interface RegeneratorOptions {
    captcha?: Boolean | SecurityOptions;
    otp?: Boolean | SecurityOptions;
}