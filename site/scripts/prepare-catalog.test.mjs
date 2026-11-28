import assert from 'node:assert/strict';
import test from 'node:test';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import { toString } from 'mdast-util-to-string';
import { buildCatalog, createSidebar, renderReadmeCatalog, updateReadme } from './prepare-catalog.mjs';

const source = { version: 2, topics: [{ name: 'AI', id: 'ai', description: 'AI guides.', items: [
	'ai/index.md', { name: 'Agents', items: [
		'ai/agents/skills.md', { name: 'Tools', items: ['ai/agents/tools/example.md'] },
	] },
] }] };
const article = (filename) => `---\ncatalogTitle: ${filename}\ndescription: An article.\nlevel: foundations\n${filename.endsWith('index.md') ? 'sidebar: {label: Overview}\n' : ''}---\n# Heading\nText.`;

test('builds a recursive catalog and expansion-only sidebar', async () => {
	const catalog = await buildCatalog(source, async (filename) => article(filename));
	const sidebar = createSidebar(catalog);
	assert.deepEqual(sidebar[1].items[0], { label: 'Overview', link: '/ai/' });
	assert.equal(sidebar[1].items[1].items[1].items[0].link, '/ai/agents/tools/example/');
	assert.equal(sidebar[1].items[1].link, undefined);
	await assert.rejects(buildCatalog(source, async () => '# No metadata'), /requires a description/);
	const defaultTitle = await buildCatalog(source, async () => '---\ndescription: A guide.\nlevel: foundations\n---\n# Article Heading');
	assert.equal(defaultTitle[0].items[0].title, 'Article Heading');
});

test('generates the README catalog without changing surrounding text', async () => {
	const catalog = await buildCatalog(source, async (filename) => article(filename));
	const readme = 'Before\n<!-- catalog:start -->\nold\n<!-- catalog:end -->\nAfter\n';
	const updated = updateReadme(readme, catalog);
	assert.match(updated, /\[ai\/index.md\]\(content\/ai\/index.md\): An article\./);
	assert.match(updated, /\*\*Agents\*\*/);
	assert.match(updated, /\*\*Tools\*\*/);
	assert.equal(updateReadme(updated, catalog), updated);
	const windowsReadme = updated.replaceAll('\n', '\r\n');
	assert.equal(updateReadme(windowsReadme, catalog), windowsReadme);
	assert.throws(() => updateReadme('No markers', catalog), /markers are missing/);
});

test('preserves article and subgroup membership and ordering', () => {
	const makeArticle = (title) => ({ type: 'article', title, description: 'Guide.', contentPath: `ai/${title.toLowerCase()}.md` });
	const catalog = [{ type: 'group', name: 'AI', items: [
		{ type: 'group', name: 'Skills', items: [makeArticle('A')] },
		makeArticle('B'),
		{ type: 'group', name: 'Tools', items: [makeArticle('C')] },
	] }];
	const tree = unified().use(remarkParse).parse(renderReadmeCatalog(catalog));
	const topicList = tree.children.find((node) => node.type === 'list');
	assert.equal(topicList.children.length, 3);
	assert.equal(toString(topicList.children[0].children[0]), 'Skills');
	assert.equal(toString(topicList.children[0].children[1].children[0].children[0]), 'A: Guide.');
	assert.equal(toString(topicList.children[1]), 'B: Guide.');
	assert.equal(toString(topicList.children[2].children[0]), 'Tools');
});

test('escapes labels and represents deep groups without invalid headings', async () => {
	const group = { version: 2, topics: [{ name: 'Root', id: 'root', description: 'Root.', items: [
		{ name: 'One', items: [{ name: 'Two', items: [{ name: 'Three', items: [
			{ name: 'Four [nested]', description: 'Nested details.', items: ['root/one/two/three/four-nested/example.md'] },
		] }] }] },
	] }] };
	const catalog = await buildCatalog(group, async () => '---\ndescription: "A [guide]."\nlevel: foundations\n---\n# A [title]');
	const generated = updateReadme('<!-- catalog:start -->\n<!-- catalog:end -->', catalog);
	assert.doesNotMatch(generated, /^#######/m);
	const nodes = [];
	function collect(node) {
		nodes.push(node);
		node.children?.forEach(collect);
	}
	collect(unified().use(remarkParse).parse(generated));
	assert.ok(nodes.some((node) => node.type === 'strong' && toString(node) === 'Four [nested]'));
	assert.match(generated, /Nested details\./);
	assert.ok(nodes.some((node) => node.type === 'link' && toString(node) === 'A [title]' && node.url === 'content/root/one/two/three/four-nested/example.md'));
});