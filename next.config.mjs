/** @type {import('next').NextConfig} */
export default {
  // Keep visited/prefetched tabs in the phone's memory so switching is instant.
  // Saving clears this cache, and Nav refreshes when the app is reopened.
  experimental: { staleTimes: { dynamic: 30, static: 180 } },
};
