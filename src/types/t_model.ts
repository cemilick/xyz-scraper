export interface ModelOptions {
    type: "xlsx"|"json"|"csv"|"pdf";
    columns: string[];
    range?: number;
    getRemarks?: (item: any) => String;
    getUtr?: (item: any) => String;
}