import { UserRecord } from '../lib/auth';

export interface Profile {
	id: string;
	email: string;
	name: string | null;
	avatarUrl: string | null;
	timezone: string;
	sendHour: number;
}

export function getProfile(user: UserRecord): Profile {
	return {
		id: user.id,
		email: user.email,
		name: user.name,
		avatarUrl: user.avatar_url,
		timezone: user.timezone,
		sendHour: user.send_hour,
	};
}
