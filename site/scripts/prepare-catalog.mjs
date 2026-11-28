import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import matter from 'gray-matter';
import { toMarkdown } from 'mdast-util-to-markdown';
import { articleMetadata, articleTitle } from './article-metadata.mjs';
import { validateCatalog } from './catalog-schema.mjs';
import { articleRoute } from './routes.mjs';

const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoDir = path.resolve(siteDir, '..');
const startMarker = '<!-- catalog:start -->';
const endMarker = '<!-- catalog:end -->';

export async function buildCatalog(source, readContent) {
	validateCatalog(source);
	async function buildGroup(group) {
		const items = await Promise.all(group.items.map(async (item) => {
			if (typeof item !== 'string') return buildGroup(item);
			let markdown;
			try {
				markdown = await readContent(item);
			} catch (error) {
				throw new Error(`Cannot read catalog article ${item}: ${error.message}`, { cause: error });
			}
			try {
				const { data } = matter(markdown);
				if ((data.catalogTitle !== undefined && (typeof data.catalogTitle !== 'string' || !data.catalogTitle.trim()))
					|| typeof data.description !== 'string' || !data.description.trim()) {
					throw new Error('Article requires a description and an optional nonempty catalogTitle');
				}
				const title = articleTitle(markdown);
				const sidebar = data.sidebar;
				if (sidebar !== undefined && (!sidebar || typeof sidebar !== 'object' || Array.isArray(sidebar)
					|| Object.keys(sidebar).some((key) => key !== 'label')
					|| (sidebar.label !== undefined && (typeof sidebar.label !== 'string' || !sidebar.label.trim())))) {
					throw new Error('Invalid sidebar metadata');
				}
				return {
					type: 'article', title: data.catalogTitle ?? title, description: data.description,
					contentPath: item, route: articleRoute(item), ...(sidebar ? { sidebar } : {}),
					...articleMetadata(markdown, { overview: item.endsWith('/index.md') }),
				};
			} catch (error) {
				throw new Error(`${item}: ${error.message}`, { cause: error });
			}
		}));
		return { type: 'group', name: group.name, ...(group.id ? { id: group.id } : {}), ...(group.description ? { description: group.description } : {}), items };
	}
	return Promise.all(source.topics.map(buildGroup));
}

export function createSidebar(catalog) {
	function groupItems(group) {
		return group.items.map((item) => item.type === 'article'
			? { label: item.sidebar?.label ?? item.title, link: item.route }
			: { label: item.name, collapsed: true, items: groupItems(item) });
	}
	return [{ label: 'Library', link: '/' }, ...catalog.map((group) => ({ label: group.name, collapsed: true, items: groupItems(group) }))];
}

export function renderReadmeCatalog(catalog) {
	const text = (value) => ({ type: 'text', value });
	const article = (item) => ({
		type: 'listItem',
		children: [{ type: 'paragraph', children: [
			{ type: 'link', url: `content/${item.contentPath}`, children: [text(item.title)] },
			text(`: ${item.description}`),
		] }],
	});
	const list = (items) => ({ type: 'list', ordered: false, spread: false, children: items });
	function nestedGroup(group) {
		return { type: 'listItem', children: [
			{ type: 'paragraph', children: [{ type: 'strong', children: [text(group.name)] }, ...(group.description ? [text(`: ${group.description}`)] : [])] },
			list(group.items.map((item) => item.type === 'article' ? article(item) : nestedGroup(item))),
		] };
	}
	function renderGroup(group) {
		return [
			{ type: 'heading', depth: 3, children: [text(group.name)] },
			list(group.items.map((item) => item.type === 'article' ? article(item) : nestedGroup(item))),
		];
	}
	const content = toMarkdown({ type: 'root', children: catalog.flatMap(renderGroup) }, { bullet: '-' }).trimEnd();
	return `${startMarker}\n\n${content}\n\n${endMarker}`;
}

export function updateReadme(readme, catalog) {
	const generated = renderReadmeCatalog(catalog).replace(/\n/g, readme.includes('\r\n') ? '\r\n' : '\n');
	if (readme.includes(startMarker) || readme.includes(endMarker)) {
		const start = readme.indexOf(startMarker);
		const end = readme.indexOf(endMarker);
		if (start < 0 || end < start || readme.indexOf(startMarker, start + 1) !== -1 || readme.indexOf(endMarker, end + 1) !== -1) {
			throw new Error('README catalog markers are missing, duplicated, or out of order');
		}
		return `${readme.slice(0, start)}${generated}${readme.slice(end + endMarker.length)}`;
	}
	throw new Error('README catalog markers are missing');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	const source = JSON.parse(await readFile(path.join(repoDir, 'catalog.json'), 'utf8'));
	const catalog = await buildCatalog(source, (contentPath) => readFile(path.join(repoDir, 'content', contentPath), 'utf8'));
	const readmePath = path.join(repoDir, 'README.md');
	const readme = await readFile(readmePath, 'utf8');
	const updatedReadme = updateReadme(readme, catalog);
	if (process.argv.includes('--write-readme')) await writeFile(readmePath, updatedReadme);
	else if (readme !== updatedReadme) throw new Error('README catalog is out of date; run npm --prefix site run sync:catalog');
	await mkdir(path.join(siteDir, 'src/data'), { recursive: true });
	await writeFile(path.join(siteDir, 'src/data/catalog.json'), `${JSON.stringify(catalog, null, 2)}\n`);
	console.log(`Prepared catalog for ${catalog.length} topics.`);
}