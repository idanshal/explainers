import { expect, test } from '@playwright/test';

test('article links and heading fragments work', async ({ page }) => {
	await page.goto('ai/foundations/concepts/?source=test#memory-retrieval-and-connections');
	await expect(page.locator('#memory-retrieval-and-connections')).toBeVisible();
	await expect(page.getByRole('heading', { name: 'AI Concepts', exact: true })).toBeVisible();
	const skillLink = page.getByRole('link', { name: 'Agent Skills', exact: true }).last();
	await expect(skillLink).toHaveAttribute('href', /\/ai\/agent-customization\/skills\/$/);
	await skillLink.click();
	await expect(page.getByRole('heading', { name: 'Agent Skills', exact: true })).toBeVisible();
});

test('slashless article URLs still resolve cross-group links', async ({ page }) => {
	await page.goto('ai/foundations/concepts');
	const skillLink = page.getByRole('link', { name: 'Agent Skills', exact: true }).last();
	await skillLink.click();
	await expect(page.getByRole('heading', { name: 'Agent Skills', exact: true })).toBeVisible();
});

test('selecting a long sidebar item does not move the following group', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('databases/neo4j/');
	await page.evaluate(() => document.fonts.ready);
	const sidebar = page.locator('#starlight__sidebar');
	const link = sidebar.getByRole('link', { name: 'Neo4j with Java and Spring Boot', exact: true });
	const nextGroup = sidebar.getByText('Migrations', { exact: true });
	const beforeLink = await link.boundingBox();
	const beforeGroup = await nextGroup.boundingBox();
	await link.click();
	await page.evaluate(() => document.fonts.ready);
	const afterLink = await sidebar.getByRole('link', { name: 'Neo4j with Java and Spring Boot', exact: true }).boundingBox();
	const afterGroup = await sidebar.getByText('Migrations', { exact: true }).boundingBox();
	expect(afterLink.height).toBeCloseTo(beforeLink.height, 1);
	expect(afterGroup.y).toBeCloseTo(beforeGroup.y, 1);
});

test('the homepage exposes the curated topic and article navigation', async ({ page }) => {
	await page.goto('./');
	await page.getByRole('link', { name: /AI Models, coding agents/ }).click();
	await expect(page.getByRole('heading', { name: 'Context and Token Usage', exact: true })).toBeVisible();
	await page.getByRole('link', { name: /^RTK Filter command output/ }).click();
	await expect(page.getByRole('heading', { name: 'RTK', exact: true })).toBeVisible();
});

test('Spring Boot appears under Java and uses matching article URLs', async ({ page }) => {
	await page.goto('./');
	const sidebar = page.getByRole('navigation', { name: 'Main' });
	await sidebar.getByText('Java', { exact: true }).click();
	await expect(sidebar.getByText('Spring Boot', { exact: true })).toBeVisible();
	await page.locator('.subject-grid').getByRole('link', { name: /^Java / }).click();
	await expect(page.getByRole('heading', { name: 'Spring Boot', exact: true })).toBeVisible();
	const article = page.getByRole('link', { name: /^AOP and Spring AOP Cross-cutting/ });
	await expect(article).toHaveAttribute('href', /\/java\/spring-boot\/core\/aop\/$/);
	await article.click();
	await expect(page.getByRole('heading', { name: 'AOP and Spring AOP: Timing and Retry Annotations', exact: true })).toBeVisible();
	await page.locator('.sl-markdown-content').getByRole('link', { name: 'Java Annotations' }).click();
	await expect(page).toHaveURL(/\/java\/language\/annotations\/$/);
});

test('PostgreSQL links to Spring Boot guides in the Java directory', async ({ page }) => {
	await page.goto('databases/postgresql/');
	const link = page.locator('.sl-markdown-content').getByRole('link', { name: 'Database Connection Exhaustion in Tests' });
	await expect(link).toHaveAttribute('href', /\/java\/spring-boot\/testing\/database-connection-exhaustion\/$/);
	await link.click();
	await expect(page.getByRole('heading', { name: 'Why Spring Boot Tests Run Out of Database Connections', exact: true })).toBeVisible();
});
