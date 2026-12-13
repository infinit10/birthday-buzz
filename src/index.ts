import Env from './interfaces/env.interface';
import { sendNotification } from './handler';

import views from './views/index';

export default {
	async fetch(request: Request, env: Env, ctx: ExecutionContext) {
		const url: URL = new URL(request.url);
		if (url.pathname === '/') {
			return new Response(views.home, {
				headers: {
					'content-type': 'text/html;charset=UTF-8',
				},
			});
		} else if (url.pathname === '/privacy-policy') {
			return new Response(views.privacyPolicy, {
				headers: {
					'content-type': 'text/html;charset=UTF-8',
				},
			});
		} else if (url.pathname === '/login-success') {
			return new Response(views.loginSuccess, {
				headers: {
					'content-type': 'text/html;charset=UTF-8',
				},
			});
		} else if (url.pathname === '/health') {
			return Response.json({ ok: true });
		}

		return new Response('Not found', { status: 404 });
	},

	async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext) {
		ctx.waitUntil(sendNotification(env));
	},
} satisfies ExportedHandler<Env>;
