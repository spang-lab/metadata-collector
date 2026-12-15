import { getConfig } from '../util/index.js';
import { logout, getClient } from '../openid.js';

const route = async (ctx) => {
    const { oidc } = getConfig();
    ctx.session = null;
    if (!oidc.enabled) {
        ctx.redirect('/');
        return;
    }

    const client = getClient();
    const idToken = ctx.session.id_token;
    if (!idToken) {
        throw new Error('already logged out');
    }
    const url = await logout(client, idToken);
    ctx.redirect(url);
};

export default route;
