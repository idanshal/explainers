import assert from 'node:assert/strict';
import test from 'node:test';
import { validateCatalog } from './catalog-schema.mjs';

test('validates structured groups and rejects duplicate or unsafe paths', () => {
	const catalog = { version: 2, topics: [{ name: 'AI', id: 'ai', description: 'AI.', items: [
		'ai/index.md', { name: 'Foundations', items: ['ai/foundations/concepts.md'] },
	] }] };
	assert.deepEqual([...validateCatalog(catalog)], ['ai/index.md', 'ai/foundations/concepts.md']);
	const topic = (items) => ({ version: 2, topics: [{ name: 'AI', id: 'ai', description: 'AI.', items }] });
	assert.throws(() => validateCatalog(topic(['ai/a.md', 'ai/a.md'])), /Duplicate catalog article/);
	assert.throws(() => validateCatalog(topic(['../outside.md'])), /Invalid catalog article path/);
	assert.throws(() => validateCatalog(topic([{ name: 'Foundations', items: ['other/concepts.md'] }])), /must be in ai\/foundations/);
	assert.throws(() => validateCatalog(topic(['ai/a.md', { name: 'A', items: ['ai/a/index.md'] }])), /Duplicate article route/);
	assert.throws(() => validateCatalog({ version: 2, topics: [catalog.topics[0], catalog.topics[0]] }), /Duplicate topic id/);
	assert.throws(() => validateCatalog(topic([{ name: 'Tools', items: ['ai/tools/a.md'] }, { name: 'tools', items: ['ai/tools/b.md'] }])), /Duplicate group name/);
});

test('requires Spring Boot files under the matching Java hierarchy', () => {
	const topic = (article) => ({ version: 2, topics: [{ name: 'Java', id: 'java', description: 'Java.', items: [
		{ name: 'Spring Boot', items: [{ name: 'Core', items: [article] }] },
	] }] });
	assert.throws(() => validateCatalog(topic('spring-boot/core/aop.md')), /must be in java\/spring-boot\/core/);
	assert.deepEqual([...validateCatalog(topic('java/spring-boot/core/aop.md'))], ['java/spring-boot/core/aop.md']);
});

test('allows an explicit directory when a group label differs', () => {
	const group = { name: 'OAuth 2.0', directory: 'oauth2', items: ['security/oauth2/fundamentals.md'] };
	const catalog = { version: 2, topics: [{ name: 'Security', id: 'security', description: 'Security.', items: [group] }] };
	assert.deepEqual([...validateCatalog(catalog)], ['security/oauth2/fundamentals.md']);
	assert.throws(() => validateCatalog({ ...catalog, topics: [{ ...catalog.topics[0], items: [{ ...group, directory: '../oauth2' }] }] }), /Invalid directory/);
});