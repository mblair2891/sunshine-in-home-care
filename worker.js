// The Worker's entry point: the OpenNext app, plus a schedule that resends forms the care
// software hasn't received. The schedule does nothing until CARE_SOFTWARE_KEY is set.
import app from "./.open-next/worker.js";

export default {
  fetch: app.fetch,
  async scheduled(_event, env, ctx) {
    if (!env.CARE_SOFTWARE_KEY) return;
    const request = new Request("https://site.internal/api/cron/deliver", {
      method: "POST",
      headers: { "x-care-key": env.CARE_SOFTWARE_KEY },
    });
    const response = await app.fetch(request, env, ctx);
    if (!response.ok) console.error(`The resend schedule answered ${response.status}`);
  },
};
