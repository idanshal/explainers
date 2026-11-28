import path from 'node:path';

export function articleRoute(contentPath) {
	return contentPath.endsWith('/index.md')
		? `/${path.posix.dirname(contentPath)}/`
		: `/${contentPath.slice(0, -3)}/`;
}