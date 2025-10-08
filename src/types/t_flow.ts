import Regenerator from "../helpers/regenerator";

export interface FilterOptions {
    differentStartEnd?: boolean;
    startSelector: string;
    endSelector: string;
    dateSelector: string;
    interval?: number;
    dateType: "dialog"|"type";
    submitSelector?: string;
}

export interface FlowOptions {
    selector?: string;
    action: 
        "click" |
        "type" |
        "select" |
        "wait" |
        "screenshot" |
        "scroll" |
        "hover" |
        "getText" |
        "getValue" |
        "download" |
        "custom" |
        "telegram" |
        "telegram:image" |
        "telegram:file" |
        "delay" |
        "filter";
    value?: string | number | ((item: any) => string | number) | null;
    time?: number;
    customAction?: (page: any, value?: any, regenerator?: Regenerator) => Promise<void>;
    filterOptions?: FilterOptions;
}