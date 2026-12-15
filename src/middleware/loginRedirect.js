import { getConfig } from "../util/index.js";
import { login, getClient } from "../openid.js";

export default async (ctx, next) => {
  const { oidc } = getConfig();
  if (!oidc.enabled) {
    await next();
    return;
  }

  const { sub } = ctx.session;
  if (!sub) {
    const client = getClient();
    const { url, session } = await login(client);
    session.targetUrl = ctx.request.url;
    ctx.session = session;
    ctx.redirect(url);
    return;
  }
  await next();
};
