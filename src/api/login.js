import { login, getClient } from '../openid.js';
import { getConfig } from '../util/index.js';

const route = async (ctx) => {
    const { oidc } = getConfig();
    if (!oidc.enabled) {
        ctx.redirect('/');
        return;
    }
    const client = getClient();
    const { url, session } = await login(client);
    ctx.session = session;
    ctx.redirect(url);
};

export default route;
