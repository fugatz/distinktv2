import { z } from "zod";

// More forgiving URL validation pattern that allows paths and parameters
export const urlRegex = /^(https?:\/\/)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(\/[^\s]*)?$/;

// Reusable URL validation function for forms
export const validateUrl = (value: string, message = "Please enter a valid website domain") => {
  return urlRegex.test(value) || value === "";
};

// Zod custom URL validation that allows empty strings
export const customUrlValidation = (message = "Please enter a valid website domain") => 
  z.string().optional().refine((val) => !val || val === "" || urlRegex.test(val), { message });