// Single place to rename the app or point at a different API.
export const APP_NAME = "Snag";
export const APP_TAGLINE = "Bug & Test Case Tracker";

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5180/api";
