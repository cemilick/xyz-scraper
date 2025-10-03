
import BaseModel from "../db/model";
import Regenerator from "../helpers/regenerator";
import { SelectorOptions } from "./t_selector";

export interface ScraperOptions {
    browser?: "Desktop Chrome" | "Desktop Firefox";
    geolocation?: "India" | "Vietnam" | "Thailand" | "Myanmar";
    config_env?: Record<string, any>;
    launchPersistContext?: boolean;
    customContext?: Record<string, any>;
    selector?: SelectorOptions;
    regenerator?: Regenerator;
    model?: BaseModel;
}