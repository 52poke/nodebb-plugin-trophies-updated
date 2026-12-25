'use strict';

define('admin/plugins/trophies', ['alerts'], function (alerts) {
	return {
		init() {
			$('.trophy-admin form').on('submit', async function (event) {
				event.preventDefault();
				const data = Object.fromEntries(new FormData(this));
				data.action = event.originalEvent.submitter.value;
				if (data.action === 'delete' && !window.confirm('从所有会员处收回并删除此奖杯？')) {
					return;
				}
				try {
					await socket.emit('admin.plugins.trophies', data);
					ajaxify.refresh();
				} catch (err) {
					alerts.error(err);
				}
			});
		},
	};
});
