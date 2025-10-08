
import { Page } from "playwright";
import BaseController from "../controllers";
import BaseModel from "../db/model";
import Regenerator from "../helpers/regenerator";
import { RegeneratorOptions } from "./t_regenerator";
import { SelectorOptions } from "./t_selector";
import { ProxyOptions } from "./t_proxy";

export interface ScraperOptions {
    browser?: "Desktop Chrome" | "Desktop Firefox";
    geolocation?: "India" | "Vietnam" | "Thailand" | "Myanmar";
    config_env?: Record<string, any>;
    launchPersistContext?: boolean;
    customContext?: Record<string, any>;
    controller: new (page: Page, config: Object, selector: SelectorOptions) => BaseController;
    selector: SelectorOptions;
    regenerator: new (page: Page, options: RegeneratorOptions) => Regenerator;
    model: new () => BaseModel;
    proxyOptions: ProxyOptions;
}