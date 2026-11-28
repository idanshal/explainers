import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import { i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';
import { i18nSchema } from '@astrojs/starlight/schema';
import { readFile } from 'node:fs/promises';
import { articleTitle } from '../scripts/article-metadata.mjs';

const markdownLoader = glob({ pattern: '**/*.md', base: '../content' });

const docsLoader = {
	name: 'explainer-markdown-loader',
	load(context) {
		return markdownLoader.load({
			...context,
			parseData: async ({ id, data, filePath }) => {
				if (!filePath) throw new Error(`Missing file path for explainer ${id}`);
				const markdown = await readFile(filePath, 'utf8');
				return context.parseData({
					id,
						data: { ...data, title: articleTitle(markdown) },
					filePath,
				});
			},
		});
	},
};

export const collections = {
	docs: defineCollection({
		loader: docsLoader,
		schema: docsSchema({
			extend: z.object({
				technologies: z.array(z.string().trim().min(1)).max(4).optional(),
				catalogTitle: z.string().trim().min(1).optional(),
			}),
		}),
	}),
	i18n: defineCollection({
		loader: i18nLoader(),
		schema: i18nSchema(),
	}),
};