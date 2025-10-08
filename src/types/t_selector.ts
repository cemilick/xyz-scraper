interface SecurityOptions {
    field?: string;
    submitButton?: string;
    waitFor?: number;
    maxCount?: number;
    count?: number;
    customAction?: boolean;
}

export interface SelectorOptions {
    corporateId?: string;
    username?: string;
    password?: string;
    loginButton?: string;
    captcha?: boolean | SecurityOptions;
    otp?: boolean | SecurityOptions;
    menuStatement?: string;
    accountNumber?: string;
    startDate?: string;
    endDate?: string;
    submitDate?: string; 
    downloadButton?: string;
}