import type { FieldType } from "@/db/schema";

export const FIELD_TYPES: [FieldType, string][] = [
  ["text", "Short text"], ["textarea", "Long text"], ["email", "Email"], ["phone", "Phone"], ["number", "Number"],
  ["date", "Date"], ["url", "Website link"], ["select", "Choice list"], ["checkbox", "Tick box"],
];
