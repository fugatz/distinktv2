import { z } from "zod";

// More forgiving URL validation pattern
export const urlRegex = /^(https?:\/\/)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/;

// Reusable URL validation function for forms
export const validateUrl = (value: string, message = "Please enter a valid website domain") => {
  return urlRegex.test(value) || value === "";
};

// Zod custom URL validation
export const customUrlValidation = (message = "Please enter a valid website domain") => 
  z.string().regex(urlRegex, { message }).optional().or(z.literal(''));