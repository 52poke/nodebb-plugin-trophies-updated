'use strict';

$(function () {
	function showFallback(image) {
		const icon = document.createElement('i');
		icon.className = 'fa-solid fa-trophy text-warning';
		icon.setAttribute('aria-hidden', 'true');
		image.replaceWith(icon);
	}

	function checkTrophies() {
		document.querySelectorAll('.profile-trophies img').forEach((image) => {
			if (image.complete && !image.naturalWidth) {
				showFallback(image);
			} else if (!image.complete) {
				image.addEventListener('error', () => showFallback(image), { once: true });
			}
		});
	}

	checkTrophies();
	$(window).on('action:ajaxify.end', checkTrophies);
});
