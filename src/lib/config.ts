/** The app is served from this path of the site. next.config.ts, public/sw.js and public/_headers use it too. */
export const BASE = "/news";
export const SITE_URL = "https://www.yashdingar.in";

/** When the daily brief is created. */
export const TIME_ZONE = "Asia/Kolkata";
export const DIGEST_HOUR = 8;

/** Public half of the web push key pair. The private half is the VAPID_PRIVATE_KEY secret. */
export const VAPID_PUBLIC_KEY = "BIIfKF-bOwdv9yaQW1jhcg5Ml9HeF31E0S6CFEd1zNHyn4ZYT88DjV8W5qmABENrTQhOB3zpdNbPj64-UFvLDVk";
export const VAPID_SUBJECT = "https://www.yashdingar.in/news";
