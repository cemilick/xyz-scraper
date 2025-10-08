# XYZ Base Scraper

A modular and efficient web scraping package for extracting data from websites with ease.

## Features

- Simple API for scraping web pages
- Supports custom extraction logic
- Handles HTTP requests and responses
- Easily extensible for new scraping targets
- Ready to use Regenerator Captcha and OTP

## Installation

Install dependencies
```bash
npm i xyz-scraper
npm i dotenv
```

Initialize scraper structure folder
```bash
npx xyz-scraper init
```

## Usage

#### 1. Easily change selector only on Scraper initialization
```js
const scraper = new Scraper({
    ...,
    selector: {
         username: "",
         password: "",
         loginButton: "",
         captcha: {
            field: "",
            submitButton: ""
         },
         otp: false,
         menuStatement: "",
         accountNumber: "",
         startDate: "",
         endDate: "",
         submitDate: "", 
         downloadButton: "",
       }
    });
```
### 2. Customize Flow Scraping
You can go to file `src/controller.js` and modify `loginStep` or `getStatementStep` attribute on there.

#### 3. Customize Login or Get Statement Action
You can go to file `src/controller.js` and then modify the `LoginPage` and `getStatement` methods there.

## Contributing

Contributions are welcome! Please open issues or submit pull requests.

## License

&copy; 2025 cemilick