import path from 'node:path';
import { articleRoute } from './routes.mjs';

export function validateCatalog(catalog) {
	if (!catalog || catalog.version !== 2 || !Array.isArray(catalog.topics) || !catalog.topics.length
		|| Object.keys(catalog).some((key) => !['version', 'topics'].includes(key))) {
		throw new Error('Catalog must have version 2 and a topics array');
	}
	const paths = new Set();
	const topicIds = new Set();
	const topicNames = new Set();
	const groupDirectories = new Set();
	const routes = new Set();

	function validateGroup(group, parentDirectory = '', isTopic = false) {
		if (!group || typeof group.name !== 'string' || !group.name.trim()
			|| !Array.isArray(group.items) || !group.items.length
			|| Object.keys(group).some((key) => !['name', 'id', 'directory', 'description', 'items'].includes(key))) {
			throw new Error('Catalog groups require a name and items');
		}
		if (isTopic) {
			if (typeof group.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(group.id)) throw new Error(`Invalid topic id: ${group.id}`);
			if (topicIds.has(group.id)) throw new Error(`Duplicate topic id: ${group.id}`);
			if (topicNames.has(group.name.trim().toLowerCase())) throw new Error(`Duplicate topic name: ${group.name}`);
			topicIds.add(group.id);
			topicNames.add(group.name.trim().toLowerCase());
		} else if (group.id !== undefined) {
			throw new Error(`Only topics may have an id: ${group.name}`);
		}
		if ((isTopic || group.description !== undefined) && (typeof group.description !== 'string' || !group.description.trim())) {
			throw new Error(`Invalid description for ${group.name}`);
		}
		const segment = group.directory ?? (isTopic ? group.id : group.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
		if (typeof segment !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(segment)) {
			throw new Error(`Invalid directory for ${group.name}`);
		}
		const directory = path.posix.join(parentDirectory, segment);
		if (groupDirectories.has(directory)) throw new Error(`Duplicate group directory: ${directory}`);
		groupDirectories.add(directory);

		const groupNames = new Set();
		for (const item of group.items) {
			if (typeof item === 'string') {
				if (!/^[a-z0-9]+(?:[a-z0-9/-]*[a-z0-9])?\.md$/.test(item)
					|| path.posix.normalize(item) !== item) {
					throw new Error(`Invalid catalog article path: ${item}`);
				}
				if (paths.has(item)) throw new Error(`Duplicate catalog article: ${item}`);
				if (path.posix.dirname(item) !== directory) throw new Error(`Article ${item} must be in ${directory}`);
				const route = articleRoute(item);
				if (routes.has(route)) throw new Error(`Duplicate article route: ${route}`);
				paths.add(item);
				routes.add(route);
			} else {
				if (typeof item?.name === 'string') {
					const name = item.name.trim().toLowerCase();
					if (groupNames.has(name)) throw new Error(`Duplicate group name in ${group.name}: ${item.name}`);
					groupNames.add(name);
				}
				validateGroup(item, directory);
			}
		}
	}

	for (const topic of catalog.topics) validateGroup(topic, '', true);
	return paths;
}