import Env from './interfaces/env.interface';
import { errorJson } from './lib/http';
import { sendScheduledReminders } from './lib/scheduler';
import { handleRequest } from './routes/index';

export default {
	async fetch(request: Request, env: Env, ctx: ExecutionContext) {
		try {
			return await handleRequest(request, env);
		} catch (error) {
			console.error('Worker fetch error:', error instanceof Error ? error.message : error);
			return errorJson('Something went wrong', 500);
		}
	},

	async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext) {
		ctx.waitUntil(sendScheduledReminders(env));
	},
} satisfies ExportedHandler<Env>;
