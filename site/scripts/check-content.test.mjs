import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { analyzeMarkdown, checkContent } from './check-content.mjs';

test('parses links, references, fenced code, and duplicate heading anchors', async () => {
	const result = await analyzeMarkdown('# Title\n## Hello World\n## Hello World\n<a id="legacy"></a>\n\n[link][ref]\n\n[ref]: other.md#hello-world\n\n```md\n[ignored](missing.md)\n```');
	assert.deepEqual(new Set(result.anchors), new Set(['_top', 'title', 'hello-world', 'hello-world-1', 'legacy']));
	assert.deepEqual(result.links.map((link) => link.url), ['other.md#hello-world']);
	assert.equal((await analyzeMarkdown('# Title\n## Section', { siteArticle: true })).anchors.has('title'), false);
});

test('uses Astro heading IDs for inline HTML and smart punctuation', async () => {
	const result = await analyzeMarkdown('# Title\n\n## Hello <span>world</span>\n\n## It\'s "ready"\n\n## Hello <span>world</span>', { siteArticle: true });
	assert.ok(result.anchors.has('hello-world'));
	assert.ok(result.anchors.has('hello-world-1'));
	assert.ok(result.anchors.has('its-ready'));
	assert.equal(result.anchors.has('hello-spanworldspan'), false);
});

test('reports broken HTML, root-relative, and non-catalog article links', async (context) => {
	const root = await mkdtemp(path.join(os.tmpdir(), 'explainer-check-'));
	context.after(() => rm(root, { recursive: true, force: true }));
	await mkdir(path.join(root, 'content', 'ai'), { recursive: true });
	await mkdir(path.join(root, 'site'), { recursive: true });
	await writeFile(path.join(root, 'catalog.json'), JSON.stringify({ version: 2, topics: [{ name: 'AI', id: 'ai', description: 'AI.', items: ['ai/example.md'] }] }));
	await writeFile(path.join(root, 'content', 'ai', 'example.md'), '---\nlevel: foundations\n---\n# Example\n\n[bad](/missing/)\n\n<a href="missing.html">broken</a>\n\n[readme](../../README.md)\n');
	await Promise.all(['README.md', 'WEBSITE.md', 'AGENTS.md', 'site/README.md'].map((file) => writeFile(path.join(root, file), '# Guide\n')));
	const { errors } = await checkContent({ root });
	assert.equal(errors.length, 3);
	assert.match(errors.join('\n'), /example\.md:6 -> \/missing\/.*portable/);
	assert.match(errors.join('\n'), /missing\.html.*missing target/);
	assert.match(errors.join('\n'), /README\.md.*not target a cataloged article/);
});