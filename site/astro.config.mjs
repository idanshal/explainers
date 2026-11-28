import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import starlight from '@astrojs/starlight';
import mermaid from 'astro-mermaid';
import catalog from './src/data/catalog.json' with { type: 'json' };
import { createSidebar } from './scripts/prepare-catalog.mjs';
import rewriteContent from './scripts/rewrite-content.mjs';
import { siteBase } from './scripts/site-config.mjs';

const base = siteBase(process.env.SITE_BASE_PATH);
const sidebar = createSidebar(catalog);

export default defineConfig({
	site: 'https://idanshal.github.io',
	base,
	markdown: {
		processor: unified({ remarkPlugins: [[rewriteContent, { base }]] }),
	},
	integrations: [
		mermaid({ autoTheme: true }),
		starlight({
			title: 'Explainers',
			description: 'Clear mental models for software, tools, and systems.',
			expressiveCode: {
				shiki: { bundledLangs: ['ssh-config'] },
			},
			customCss: ['./src/styles/site.css'],
			components: { PageTitle: './src/components/PageTitle.astro' },
			sidebar,
			social: [
				{ icon: 'github', label: 'GitHub', href: 'https://github.com/idanshal/explainers' },
			],
		}),
	],
});