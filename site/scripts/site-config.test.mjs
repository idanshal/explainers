import assert from 'node:assert/strict';
import test from 'node:test';
import { siteBase } from './site-config.mjs';

test('normalizes and validates a deployment base path', () => {
	assert.equal(siteBase(), '/');
	assert.equal(siteBase('/explainers/'), '/explainers');
	assert.equal(siteBase('/team/docs'), '/team/docs');
	for (const value of ['relative', '//other', '/a/../b', '/a?query', '/a#fragment']) assert.throws(() => siteBase(value), /SITE_BASE_PATH/);
});