import app from "./.open-next/worker.js";

export default {
  fetch(request, env, ctx) {
    return app.fetch(request, env, ctx);
  },
  scheduled(_controller, env, ctx) {
    if (!env.CRON_SECRET) {
      console.error("Set the CRON_SECRET Worker secret to enable notification delivery.");
      return;
    }
    ctx.waitUntil(
      app
        .fetch(
          new Request("https://mahidental-care.internal/api/clinic/notifications", {
            method: "POST",
            headers: { Authorization: "Bearer " + env.CRON_SECRET },
          }),
          env,
          ctx,
        )
        .then(async (response) => {
          if (!response.ok)
            console.error(
              "Appointment notification worker failed:",
              response.status,
              await response.text(),
            );
        }),
    );
  },
};
