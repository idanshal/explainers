import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { articleRoute } from './routes.mjs';

const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const contentDir = path.resolve(siteDir, '../content');

export default function rewriteContent({ base = '/' } = {}) {
	return (tree, file) => {
		const sourcePath = path.relative(contentDir, file.path).split(path.sep).join('/');
		const currentDirectory = path.posix.dirname(sourcePath);
		let removedTitle = false;

		function visit(node) {
			if (!node || typeof node !== 'object') return;
			if (!removedTitle && node.type === 'heading' && node.depth === 1) {
				removedTitle = true;
				return false;
			}

			const match = (node.type === 'link' || node.type === 'definition') && node.url.match(/^([^?#]+\.md)(\?[^#]*)?(#.*)?$/i);
			if (match && !/^(?:[a-z][a-z\d+.-]*:|\/)/i.test(match[1])) {
				const [, targetPath, query = '', fragment = ''] = match;
				const target = path.posix.normalize(path.posix.join(currentDirectory, targetPath));
				node.url = `${base.replace(/\/$/, '')}${articleRoute(target)}${query}${fragment}`;
			}

			if (Array.isArray(node.children)) {
				node.children = node.children.filter((child) => visit(child) !== false);
			}
		};

		visit(tree);
	};
}