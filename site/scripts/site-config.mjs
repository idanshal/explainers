export function siteBase(value = '/') {
	if (typeof value !== 'string' || !/^\/(?:[a-zA-Z0-9._~-]+(?:\/[a-zA-Z0-9._~-]+)*\/?)?$/.test(value)
		|| value.split('/').some((part) => part === '.' || part === '..')) {
		throw new Error('SITE_BASE_PATH must be an absolute path without query, fragment, or dot segments');
	}
	return value === '/' ? '/' : value.replace(/\/$/, '');
}