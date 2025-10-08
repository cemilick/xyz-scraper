const moment = require("moment");
const { printMsg, sendTelegram } = require("../helpers");

class Action {
    /**
     * 
     * @param {import("playwright").Page} page 
     * @param {Object} config 
     */
    constructor(page, config) {
        this.page = page;
        this.config = config;
    }

   /**
   * 
   * @param {import("../types/t_flow").FlowOptions} tag 
   * @param {Regenerator | null | undefined} [regenerator]
   */
  async do(tag, regenerator) {
    const click = async (selector, force = false) => await this.page.locator(selector).click({ force});
    const type = async (selector, text, delay = 100) => await this.page.locator(selector).type(text, { delay });
    const wait = async (selector, timeout) => await this.page.waitForSelector(selector, { timeout });
    const delay = async (ms) => await new Promise((r) => setTimeout(r, ms));

    const time = tag?.time ?? 10000;
    printMsg(`Action: ${tag.action} - ${time}`);
    
    switch (tag.action) {
        case "type":
            await wait(tag.selector, time);
            await type(tag.selector, tag.value);
            break;
        case "click":
            await wait(tag.selector, time);
            await click(tag.selector);
            break;
        case "wait":
            await wait(tag.selector, time);
            break;
        case "custom":
            await tag.customAction(this.page, tag.value, regenerator);
            break;
        case "delay":
            await delay(time);
            break;
        case "screenshot":
            await screenshot(this.page, this.config.base_data_dir + "/photo.png");
            break;
        case "scroll":
            await this.page.locator(tag.selector).scrollIntoViewIfNeeded();
            break;
        case "hover":
            await this.page.locator(tag.selector).hover();
            break;
        case "download":
            const [ download ] = await Promise.all([
            this.page.waitForEvent('download'),
            click(tag.selector, true)
            ]);
            const path = this.config.base_data_dir + "/"+ await download.suggestedFilename();
            await download.saveAs(path);
            await sendTelegram("Downloaded file: " + path, true);
            break;
        case "telegram":
            await sendTelegram(tag.value);
            break;
        case "telegram:image":
            await sendTelegram(tag.value, true);
            break;
        case "filter":
            await this.filter(tag.filterOptions);
            break;
        case "select":
            await this.page.selectOption(tag.selector, tag.value);
            break;
        default:
            break;
    }
  }

  /**
   * 
   * @param {import("../types/t_flow").FilterOptions} filterOptions 
   */
  async filter (filterOptions) {
    const startDate = moment().subtract(filterOptions?.interval ?? 1, "day").format("YYYY-MM-DD");
    const endDate = moment().format("YYYY-MM-DD");

    if (filterOptions.dateType == "type") {
        printMsg("Insert start date : " + startDate);
        await this.page.locator(filterOptions.startSelector).type(startDate, { delay: 100 });
        await new Promise((r) => setTimeout(r, 1000));

        printMsg("Insert to date : " + endDate);
        await this.page.locator(filterOptions.endSelector).type(endDate, { delay: 100 });
        await new Promise((r) => setTimeout(r, 1000));
    } else if (filterOptions.dateType == "dialog") {
        printMsg("click start date");
        await this.page.locator(filterOptions.startSelector).nth(0).click();
        await new Promise((r) => setTimeout(r, 2000));
        
        printMsg("get list of dates");
        const now = moment().format("YYYY-MM");
        const prevMonth = moment().subtract(1, "M").format("YYYY-MM");
        const nextMonth = moment().add(1, "M").format("YYYY-MM");
        
        const template = { prev: prevMonth, now, next: nextMonth };
        
        let listDate = await this.page.$$eval(
            filterOptions.dateSelector,
            (data, template) => {
                let idx = 0;
                let step = "prev";
                
                return data.map((el) => {
                    if (step === "prev" && el.innerText === "1") {
                        step = "now";
                    } else if (step === "now" && el.innerText === "1") {
                        step = "next";
                    }
                    return {
                        index: idx++,
                        value: el.innerText,
                        date: template?.[step] + "-" + el.innerText.padStart(2, "0"),
                    };
                });
            },
            template
        );
        
        listDate = listDate?.filter((el) => el.date == startDate || el.date == endDate);
        
        if (filterOptions.differentStartEnd) {
            printMsg("Choose from " + startDate);
            await this.page.locator(filterOptions.dateSelector).nth(listDate[0].index).click();
            await new Promise((r) => setTimeout(r, 1000));

            printMsg("Choose to : " + endDate);
            await this.page.locator(filterOptions.endSelector).click();
            await new Promise((r) => setTimeout(r, 1000));
            
            await this.page.locator(filterOptions.dateSelector).nth(listDate[listDate?.length - 1].index).click();
            await new Promise((r) => setTimeout(r, 1000));
        } else {
            printMsg("Choose from :" + startDate);
            await this.page.locator(filterOptions.dateSelector).nth(listDate[0].index).click();
            await new Promise((r) => setTimeout(r, 500));
            
            printMsg("Choose to : " + endDate);
            await this.page.locator(filterOptions.dateSelector).nth(listDate[listDate?.length - 1].index).click();
            await new Promise((r) => setTimeout(r, 500));
        }
    }

    if (filterOptions.submitSelector) {
        await this.page.locator(filterOptions.submitSelector).click();
        await new Promise((r) => setTimeout(r, 1000));
    }
  }
}

module.exports = Action;