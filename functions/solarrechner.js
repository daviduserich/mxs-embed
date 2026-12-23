import { onRequest as fssrOnRequest } from './fssr/[[slug]].js';

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname.toLowerCase() === 'fastsite.ch') {
    return new Response('Not Found', {
      status: 404,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store'
      }
    });
  }
  return fssrOnRequest({
    ...context,
    params: { ...(context.params || {}), slug: ['solarrechner'] }
  });
}
