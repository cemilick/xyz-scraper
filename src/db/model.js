const MainConfig = require("../config/main");
const fs = require("fs").promises;
const moment = require("moment");
const XLSX = require("xlsx");
const { BankAccount } = require("../../modules");
const { sendMessage, checkLimitTransactions, checkTrxBy, validation } = require("../helpers");
const axios = require("../config/axios");

class BaseModel {    
    /**
     * 
     * @param {import("../types/t_model").ModelOptions} params 
     */
    constructor({ type = "xlsx", columns = [], range = 2, getRemarks = null, getUtr = null } = {}) {
        this.type = type;
        this.columns = columns;
        this.range = range;
        this.getRemarks = getRemarks;
        this.getUtr = getUtr;
    }

    
    async insertBotBalance(balance) {

    }

    async getTransactionsBalance(balance) {

    }

    async getTransactions() {
        switch (this.type) {
            case "xlsx":
                return await this.getTransactionsXlsx();
            case "json":
                return await this.getTransactionsJson();
            case "csv":
                return await this.getTransactionsCsv();
            case "pdf":
                return await this.getTransactionsPdf();
            default:
                throw new Error("Invalid type");
        }
    }
    
    
    async  setBalance() {
        let transaction = (await this.getTransactions()) || [];
        if (transaction.length > 0) {
            transaction = transaction[0].balance;
            console.log(transaction);
            await new BankAccount().update({
               balance: transaction,
            });
        }
    }

    async filterExistingTransaction(transactions, transaction) {
        if (transactions && transactions.length > 0) {
            let exist = checkTrxBy(transactions, ['utr', 'description'], transaction);
            return exist;
        } 

        return null;
    }

    async insertBot() {
        try {
            await setBalance();

            let arr = (await this.getTransactions()) || [];

            const { account } = await MainConfig();
            if (account) {
            const transactions = await axios.get("/bank-transactions", {
                params: {
                    bank_account_id: account.id,
                }
            }).then(response => {
                return response.data.data?.length > 0 ? response.data.data[0] : null;
            });

            let datas = await Promise.all(
                arr.map(async (data) => {
                    let transaction = await this.filterExistingTransaction(transactions, data);
                    
                    if (!transaction) {
                        var microtime_code = microtime.now();
                        let field = {
                            bank_id: account.bank_id || null,
                            bank_account_id: account.id || null,
                            transaction_date:
                                data.transaction_date || null,
                            value_date: data.value_date || null,
                            reference_number:
                                data.reference_number || null,
                            description:
                                data.description || null,
                            utr: data.utr || null,
                            transaction_code:
                                data.transaction_code || null,
                            remark:
                                data.remark || null,
                            method_type:
                                data.method_type || null,
                            amount: data.amount || 0,
                            opening_balance:
                                data.begin_balance || 0,
                            balance: data.balance || 0,
                            from: data.from || null,
                            to: data.to || null,
                            is_balance_out:
                                data.is_balance_out || false,
                            created_at: moment()
                                .utc()
                                .format("YYYY-MM-DD HH:mm:ss"),
                            timestamp_code: microtime_code,
                        };
                        if (data.source) {
                            field.source = data.source;
                        }
                        return field;
                    }
                    return null;
                })
            );

            datas = datas.filter((e) => e !== null);

            datas.reverse();

            try {
                datas = validation(datas);
                await axios.post("/bank-transactions/bulk", datas);
                console.log(datas);
            } catch (error) {
                console.error(error);
            }

            await sendMessage();
            await checkLimitTransactions();

            return {
                status: true,
                data: datas,
            };
            }
        } catch (error) {
            console.error(error);
        }
    }

    async customFilterXlsx(data) {
        return data;
    }

    async getRemarkData(item) {
        if (this.getRemarks && typeof this.getRemarks === "function") {
            return this.getRemarks(item);
        } else {
            let restrictedTrxCode = ["payme"];
            if (item.description.includes("UPI")) {
                item.source = "UPI";
                item.utr = item.description.includes("/")
                    ? item.description
                        .split("/")
                        .find((e) => e.length === 12 && Number.isInteger(parseInt(e))) ||
                    null
                    : null;
                item.transaction_code = item.description.includes("/")
                    ? item.description.split("/")[item.description.split("/").length - 1]
                    : null;
                if (item.transaction_code) {
                    if (
                    item.transaction_code.length === 5 &&
                    !restrictedTrxCode.includes(item.transaction_code.toLowerCase()) &&
                    /\s/.test(item.transaction_code) == false
                    ) {
                    item.transaction_code = item.transaction_code;
                    } else {
                    item.transaction_code = null;
                    }
                } else {
                    item.transaction_code = null;
                }
                item.method_type = "UPI";
                } else {
                if (item.description.includes("IMPS")) {
                    if (!item.is_balance_out) {
                    item.source = "B2B";
                    item.method_type = "IMPS";
                    item.utr = item.description.includes("/")
                        ? item.description
                            .split("/")
                            .find(
                            (e) => e.length === 12 && Number.isInteger(parseInt(e))
                            ) || null
                        : null;
                    } else {
                    item.source = "Other";
                    item.method_type = "IMPS";
                    item.utr = null;
                    }
                } else {
                    if (item.description.includes("TRTR")) {
                    if (!item.is_balance_out) {
                        item.source = "B2B";
                        item.method_type = "IMPS";
                        item.utr = item.description.includes("/")
                        ? item.description
                            .split("/")
                            .find(
                                (e) => e.length === 12 && Number.isInteger(parseInt(e))
                            ) || null
                        : null;
                    } else {
                        item.source = "Other";
                        item.method_type = "IMPS";
                        item.utr = null;
                    }
                    }
                }
            }
            return item;
        }
    }

    async getTransactionsXlsx() {
        let config = await MainConfig();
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
            header: this.columns,
        });

        data = data.filter((el) => el.transaction_date !== "Date");

        data = data.filter((el) => {
            return moment(el?.transaction_date, "DD-MMM-YYYY").isValid();
        });

        data = await this.customFilterXlsx(data);

        data = data.filter(
            (el) => moment().diff(moment(el.value_date, "DD-MMM-YYYY"), "days") <= this.range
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
            
            obj = this.getRemarkData(obj);

            return obj;
        });
    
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

    async getTransactionsJson() {
        
    }

    async getTransactionsCsv() {
    
    }

    async getTransactionsPdf() {
        
    }
}

module.exports = BaseModel;