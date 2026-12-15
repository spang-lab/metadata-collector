import { getConfig } from '../util/index.js';

const route = async (ctx) => {
    const { oidc } = getConfig();
    if (!oidc.enabled) {
        const { sub } = ctx.session;
        ctx.body = {
            data: { sub, isAdmin: false },
        };
        return;
    }

    const { user } = ctx.session;
    ctx.body = {
        data: user,
    };
};

export default route;
