export type RequestKind = "account" | "brochure" | "updates";
export type RequestField = "institution" | "category" | "website" | "name" | "email";
export function fieldsFor(type:RequestKind):RequestField[];
export function fieldError(field:RequestField, input:string):string;
