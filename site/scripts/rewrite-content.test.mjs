import assert from 'node:assert/strict';
import test from 'node:test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import rewriteContent from './rewrite-content.mjs';

test('rewrites Markdown article links with fragments and query strings', () => {
	const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../content');
	const tree = { type: 'root', children: [
		{ type: 'link', url: '../other/example.md?view=full#details' },
		{ type: 'definition', url: '../other/example.md#details' },
		{ type: 'link', url: 'https://example.com/file.md#details' },
	] };
	rewriteContent({ base: '/explainers' })(tree, { path: path.join(root, 'ai/foundations/concepts.md') });
	assert.equal(tree.children[0].url, '/explainers/ai/other/example/?view=full#details');
	assert.equal(tree.children[1].url, '/explainers/ai/other/example/#details');
	assert.equal(tree.children[2].url, 'https://example.com/file.md#details');
});