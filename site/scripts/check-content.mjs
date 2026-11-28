import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import matter from 'gray-matter';
import { fromHtml } from 'hast-util-from-html';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import { validateCatalog } from './catalog-schema.mjs';
import { articleRoute } from './routes.mjs';

const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repoDir = path.resolve(siteDir, '..');
const processor = unified().use(remarkParse);
function removeArticleTitle() {
	return (tree) => {
		const index = tree.children.findIndex((node) => node.type === 'heading' && node.depth === 1);
		if (index !== -1) tree.children.splice(index, 1);
	};
}
const headingProcessors = {
	article: createMarkdownProcessor({ syntaxHighlight: false, remarkPlugins: [removeArticleTitle] }),
	document: createMarkdownProcessor({ syntaxHighlight: false }),
};

export async function analyzeMarkdown(markdown, { siteArticle = false } = {}) {
	const content = matter(markdown).content;
	const lineOffset = markdown.slice(0, markdown.length - content.length).split('\n').length - 1;
	const tree = processor.parse(content);
	const anchors = new Set(['_top']);
	const links = [];
	const definitions = new Map();
	function collect(node) {
		if (node.type === 'html') {
			function collectHtml(element) {
				if (typeof element.properties?.id === 'string') anchors.add(element.properties.id);
				for (const attribute of ['href', 'src']) {
					if (typeof element.properties?.[attribute] === 'string') links.push({ url: element.properties[attribute], line: node.position?.start.line + lineOffset, html: true });
				}
				if (element.children) element.children.forEach(collectHtml);
			}
			collectHtml(fromHtml(node.value, { fragment: true }));
		}
		if (node.type === 'definition') definitions.set(node.identifier, node.url);
		if (node.children) node.children.forEach(collect);
	}
	function collectLinks(node) {
		if (node.type === 'link' || node.type === 'image') links.push({ url: node.url, line: node.position?.start.line + lineOffset });
		if (node.type === 'linkReference' || node.type === 'imageReference') {
			const url = definitions.get(node.identifier);
			if (url) links.push({ url, line: node.position?.start.line + lineOffset });
		}
		if (node.children) node.children.forEach(collectLinks);
	}
	collect(tree);
	collectLinks(tree);
	const renderer = await (siteArticle ? headingProcessors.article : headingProcessors.document);
	const rendered = await renderer.render(content);
	for (const heading of rendered.metadata.headings) anchors.add(heading.slug);
	return { anchors, links };
}

async function markdownFiles(directory, relativeDirectory = '') {
	const results = [];
	for (const entry of await readdir(directory, { withFileTypes: true })) {
		const relative = path.posix.join(relativeDirectory, entry.name);
		if (entry.isDirectory()) results.push(...await markdownFiles(path.join(directory, entry.name), relative));
		else if (entry.isFile() && entry.name.endsWith('.md')) results.push(relative);
	}
	return results;
}

export async function checkContent({ root = repoDir } = {}) {
	const contentDir = path.join(root, 'content');
	const siteDir = path.join(root, 'site');
	const catalog = JSON.parse(await readFile(path.join(root, 'catalog.json'), 'utf8'));
	const catalogPaths = validateCatalog(catalog);
	const files = await markdownFiles(contentDir);
	const errors = [];
	for (const filename of files) {
		if (filename !== '404.md' && !catalogPaths.has(filename)) errors.push(`Uncataloged article: ${filename}`);
	}
	for (const filename of catalogPaths) {
		if (!files.includes(filename)) errors.push(`Missing catalog article: ${filename}`);
	}
	const routes = new Set();
	const routeFiles = new Map();
	for (const filename of catalogPaths) {
		const route = articleRoute(filename);
		if (routes.has(route)) errors.push(`Duplicate article route: ${route}`);
		routes.add(route);
		routeFiles.set(route.replace(/\/$/, ''), path.join(contentDir, filename));
	}
	const documents = new Map();
	async function document(filename) {
		if (!documents.has(filename)) documents.set(filename, analyzeMarkdown(await readFile(filename, 'utf8'), { siteArticle: filename.startsWith(`${contentDir}${path.sep}`) }));
		return documents.get(filename);
	}
	const sources = [...files.map((filename) => path.join(contentDir, filename)), ...['README.md', 'WEBSITE.md', 'AGENTS.md', 'site/README.md'].map((filename) => path.join(root, filename))];
	for (const filename of sources) {
		const source = await document(filename);
		for (const link of source.links) {
			if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(link.url)) continue;
			try {
				const [linkPath, fragment] = link.url.split('#', 2);
				const target = linkPath.split('?', 1)[0];
				const inContent = filename.startsWith(`${contentDir}${path.sep}`);
				if (inContent && target.startsWith('/')) throw new Error('use relative Markdown links for portable site navigation');
				if (inContent && link.html && target.endsWith('.md')) throw new Error('use Markdown syntax for article links');
				let absolute;
				if (target.startsWith('/')) {
					const route = decodeURIComponent(target).replace(/\/$/, '') || '/';
					if (route === '/') continue;
					absolute = routeFiles.get(route) ?? path.join(siteDir, 'public', route);
				} else {
					absolute = target ? path.resolve(path.dirname(filename), decodeURIComponent(target)) : filename;
				}
				if (inContent && absolute.endsWith('.md') && !catalogPaths.has(path.relative(contentDir, absolute).split(path.sep).join('/')) && absolute !== filename) {
					throw new Error('article link does not target a cataloged article');
				}
				const info = await stat(absolute);
				if (fragment && info.isFile() && absolute.endsWith('.md')) {
					const targetDocument = await document(absolute);
					if (!targetDocument.anchors.has(decodeURIComponent(fragment))) throw new Error('missing heading');
				}
			} catch (error) {
				errors.push(`${path.relative(root, filename)}:${link.line} -> ${link.url} (${error.code === 'ENOENT' ? 'missing target' : error.message})`);
			}
		}
	}
	return { errors, count: files.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	const { errors, count } = await checkContent();
	if (errors.length) {
		console.error(`Found ${errors.length} content errors:\n${errors.join('\n')}`);
		process.exitCode = 1;
	} else {
		console.log(`Checked ${count} content files, catalog coverage, and local Markdown links and anchors.`);
	}
}