'use strict';

const db = nodebb.require('./src/database');
const user = nodebb.require('./src/user');
const { escapeHTML } = nodebb.require('./src/utils');

async function getTrophies(uid) {
	const ids = await db.getSetMembers(uid ? `trophy-plugin:user:${uid}` : 'trophy-plugin:trophies');
	const trophies = await db.getObjects(ids.map(id => `trophy-plugin:trophy:${id}`));
	return trophies.filter(Boolean).sort((a, b) => a.trophyId - b.trophyId);
}

exports.widgets = async widgets => widgets.concat({ widget: 'trophies', name: 'Trophies', description: '' });

exports.render = async (widget) => {
	const uid = widget.templateData.uid;
	if (!uid) {
		return widget;
	}
	const trophies = await getTrophies(uid);
	if (trophies.length) {
		const items = trophies.map(trophy => (
			`<li title="${escapeHTML(trophy.description || '')}"><img src="${escapeHTML(trophy.image)}" alt="">` +
			`<span>${escapeHTML(trophy.name)}</span></li>`
		));
		widget.html = `<ul class="profile-trophies list-unstyled d-flex flex-wrap gap-3 justify-content-center">${items.join('')}</ul>`;
	}
	return widget;
};

async function adminData() {
	const logs = await db.getSortedSetRevRangeWithScores('trophy-plugin:logs', 0, 99);
	const events = await db.getObjects(logs.map(log => `trophy-plugin:log:${log.value}`));
	return {
		trophies: await getTrophies(),
		events: events.map((event, i) => ({ ...event, when: new Date(logs[i].score).toISOString() })),
	};
}

async function log(fromUserId, action, trophyId, toUserId = -1) {
	const id = await db.incrObjectField('global', 'nextTrophyLogId');
	await db.setObject(`trophy-plugin:log:${id}`, { fromUserId, action, trophyId, toUserId });
	await db.sortedSetAdd('trophy-plugin:logs', Date.now(), id);
}

async function removeFromAll(id) {
	const owners = await db.getSetMembers('trophy-plugin:users');
	await Promise.all(owners.map(async (uid) => {
		const key = `trophy-plugin:user:${uid}`;
		await db.setRemove(key, id);
		if (!await db.setCount(key)) {
			await db.setRemove('trophy-plugin:users', uid);
		}
	}));
}

exports.init = async ({ router, middleware }) => {
	const routes = nodebb.require('./src/routes/helpers');
	routes.setupAdminPageRoute(router, '/admin/plugins/trophies', [], async (req, res) => {
		res.render('admin/plugins/trophies', await adminData());
	});
	router.get('/api/plugins/trophies/:userslug', middleware.canViewUsers, async (req, res, next) => {
		try {
			const uid = await user.getUidByUserslug(req.params.userslug);
			if (!uid) {
				return res.status(404).json({ error: '[[error:no-user]]' });
			}
			res.json(await getTrophies(uid));
		} catch (err) {
			next(err);
		}
	});

	const admin = nodebb.require('./src/socket.io/admin').plugins;
	admin.trophies = async (socket, data) => {
		if (data.action === 'create') {
			const { name, image, description } = data;
			if (!name.trim() || !/^(https?:\/\/|\/(?!\/))/.test(image)) {
				throw new Error('[[error:invalid-data]]');
			}
			const trophyId = await db.incrObjectField('global', 'nextTrophyId');
			await db.setObject(`trophy-plugin:trophy:${trophyId}`, { trophyId, name, image, description });
			await db.setAdd('trophy-plugin:trophies', trophyId);
			return await log(socket.uid, 'created', trophyId);
		}
		const id = Number(data.trophy);
		if (!await db.isSetMember('trophy-plugin:trophies', id)) {
			throw new Error('[[error:invalid-data]]');
		}
		if (data.action === 'delete') {
			await removeFromAll(id);
			await db.setRemove('trophy-plugin:trophies', id);
			await db.delete(`trophy-plugin:trophy:${id}`);
			return await log(socket.uid, 'deleted', id);
		}
		const uid = await user.getUidByUserslug(data.user);
		if (!uid) {
			throw new Error('[[error:no-user]]');
		}
		if (data.steal) {
			await removeFromAll(id);
		}
		await db.setAdd('trophy-plugin:users', uid);
		await db.setAdd(`trophy-plugin:user:${uid}`, id);
		await log(socket.uid, data.steal ? 'awarded (stealing)' : 'awarded', id, uid);
	};
};

exports.admin = async (header) => {
	header.plugins.push({ route: '/plugins/trophies', icon: 'fa-trophy', name: 'Trophies' });
	return header;
};
