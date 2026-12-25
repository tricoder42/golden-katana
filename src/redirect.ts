// Runs on Cloudflare, not in the game: sends visitors of the old address to the new one.
const OLD = 'golden-katana.kraswerk.cz';
const NEW = 'golden-katana.tricoder.cz';

interface Env {
  /** the built game in dist/ */
  ASSETS: { fetch(request: Request): Promise<Response> };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.hostname !== OLD) return env.ASSETS.fetch(request);
    return Response.redirect(`https://${NEW}${url.pathname}${url.search}`, 301);
  },
};
