/* TWC v2 interactions. No dependencies. Every block checks its elements exist, so this file is safe on any page. */
(function () {
	'use strict';
	var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var $ = function (id) { return document.getElementById(id); };
	var all = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

	function ready(fn) {
		if (document.readyState !== 'loading') { fn(); } else { document.addEventListener('DOMContentLoaded', fn); }
	}

	/* ---------- generic tabs: [data-t2-tabs] > [data-t2-tab] + [data-t2-panel] ---------- */
	function initTabs() {
		all('[data-t2-tabs]').forEach(function (box) {
			var tabs = all('[data-t2-tab]', box).filter(function (t) { return t.closest('[data-t2-tabs]') === box; });
			var panels = all('[data-t2-panel]', box).filter(function (p) { return p.closest('[data-t2-tabs]') === box; });
			var timer = null;
			function show(id, user) {
				tabs.forEach(function (t) { t.setAttribute('aria-pressed', t.getAttribute('data-t2-tab') === id ? 'true' : 'false'); });
				panels.forEach(function (p) { p.hidden = p.getAttribute('data-t2-panel') !== id; });
				if (user && timer) { clearInterval(timer); timer = null; }
			}
			tabs.forEach(function (t) {
				var id = t.getAttribute('data-t2-tab');
				t.addEventListener('click', function () { show(id, true); });
				if (t.hasAttribute('data-t2-hover')) { t.addEventListener('mouseenter', function () { show(id, true); }); }
			});
			var rotate = parseInt(box.getAttribute('data-t2-rotate'), 10);
			if (rotate && !reduce && tabs.length > 1) {
				var i = 0;
				timer = setInterval(function () { i = (i + 1) % tabs.length; show(tabs[i].getAttribute('data-t2-tab'), false); }, rotate);
			}
		});
	}

	/* ---------- header: mega menu, mobile menu, scroll progress ---------- */
	function initHeader() {
		var hdr = $('t2-hdr');
		if (!hdr) { return; }
		var btns = all('[data-t2-menu]', hdr);
		var backdrop = $('t2-backdrop');
		var burger = $('t2-burger');
		var nav = $('t2-nav');
		var open = '';
		function setMenu(key) {
			open = key;
			btns.forEach(function (b) {
				var k = b.getAttribute('data-t2-menu');
				b.setAttribute('aria-expanded', k === key ? 'true' : 'false');
				var p = $('t2-panel-' + k);
				if (p) { p.hidden = k !== key; }
			});
			sync();
		}
		function setNav(on) {
			if (!nav || !burger) { return; }
			nav.classList.toggle('is-open', on);
			burger.setAttribute('aria-expanded', on ? 'true' : 'false');
			var label = $('t2-burger-label');
			if (label) { label.textContent = on ? 'Close' : 'Menu'; }
			sync();
		}
		function sync() {
			if (backdrop) { backdrop.hidden = !(open || (nav && nav.classList.contains('is-open'))); }
		}
		function closeAll() { setMenu(''); setNav(false); }
		btns.forEach(function (b) {
			b.addEventListener('click', function () {
				var k = b.getAttribute('data-t2-menu');
				setMenu(open === k ? '' : k);
			});
		});
		if (burger) { burger.addEventListener('click', function () { var on = !nav.classList.contains('is-open'); if (!on) { setMenu(''); } setNav(on); }); }
		if (backdrop) { backdrop.addEventListener('click', closeAll); }
		hdr.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeAll(); } });
		all('a', hdr).forEach(function (a) { a.addEventListener('click', closeAll); });

		var bar = $('t2-progress');
		if (bar) {
			var onScroll = function () {
				var d = document.documentElement;
				var max = d.scrollHeight - window.innerHeight;
				bar.style.width = (max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0) + '%';
			};
			window.addEventListener('scroll', onScroll, { passive: true });
			onScroll();
		}
	}

	/* ---------- hero: Guess / Calculate ---------- */
	function initHero() {
		var g = $('t2-guess'), c = $('t2-calc'), line = $('t2-line'), glow = $('t2-line-glow'), dot = $('t2-dot'), cap = $('t2-caption');
		if (!g || !c || !line) { return; }
		var xs = [44, 113, 182, 251, 320, 390];
		var calcY = [172, 152, 128, 98, 64, 30];
		var mode = 'guess', touched = false, jit = null;
		function draw(ys, color, dash) {
			var pts = ys.map(function (y, i) { return xs[i] + ',' + y; }).join(' ');
			line.setAttribute('points', pts); glow.setAttribute('points', pts);
			line.setAttribute('stroke', color); glow.setAttribute('stroke', color); dot.setAttribute('fill', color);
			line.setAttribute('stroke-dasharray', dash);
			dot.setAttribute('cy', ys[5]);
		}
		function randomYs() {
			var ys = [150];
			for (var i = 0; i < 5; i++) { ys.push(Math.round(31 + Math.random() * 154)); }
			return ys;
		}
		function set(m) {
			mode = m;
			g.setAttribute('aria-pressed', m === 'guess' ? 'true' : 'false');
			c.setAttribute('aria-pressed', m === 'calc' ? 'true' : 'false');
			if (jit) { clearInterval(jit); jit = null; }
			if (m === 'guess') {
				draw(randomYs(), '#D3E3E3', '2 13');
				cap.textContent = 'rankings? impressions? traffic? who knows.';
				cap.classList.remove('is-calc');
				if (!reduce) { jit = setInterval(function () { draw(randomYs(), '#D3E3E3', '2 13'); }, 550); }
			} else {
				draw(calcY, '#66FCF1', 'none');
				cap.textContent = 'bookings + leads + admissions = revenue';
				cap.classList.add('is-calc');
			}
		}
		g.addEventListener('click', function () { touched = true; set('guess'); });
		c.addEventListener('click', function () { touched = true; set('calc'); });
		if (reduce) { set('calc'); return; }
		set('guess');
		setTimeout(function () { if (!touched) { set('calc'); } }, 3400);
	}

	/* ---------- stats count-up ---------- */
	function initStats() {
		var els = all('[data-t2-count]');
		if (!els.length || reduce || !('IntersectionObserver' in window)) { return; }
		function fmt(el, v) {
			var target = parseFloat(el.getAttribute('data-t2-count'));
			var n = target >= 1000 ? Math.round(v).toLocaleString('en-IN') : (target < 10 && v < target ? v.toFixed(1) : String(Math.round(v)));
			el.textContent = (el.getAttribute('data-t2-pre') || '') + n + (el.getAttribute('data-t2-suf') || '');
		}
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (en) {
				if (!en.isIntersecting) { return; }
				io.unobserve(en.target);
				var el = en.target, target = parseFloat(el.getAttribute('data-t2-count')), start = null;
				function step(ts) {
					if (start === null) { start = ts; }
					var t = Math.min(1, (ts - start) / 1500);
					fmt(el, target * (1 - Math.pow(1 - t, 3)));
					if (t < 1) { requestAnimationFrame(step); }
				}
				requestAnimationFrame(step);
			});
		}, { threshold: 0.4 });
		els.forEach(function (el) { io.observe(el); });
	}

	/* ---------- chalkboard ---------- */
	function initBoard() {
		var svg = $('t2-board');
		if (!svg) { return; }
		var line = $('t2-board-line'), glow = $('t2-board-glow'), hint = $('t2-board-hint');
		var head = $('t2-board-head'), sub = $('t2-board-sub'), cta = $('t2-board-cta');
		var pts = [], drawing = false;
		function pt(e) {
			var r = svg.getBoundingClientRect();
			return [Math.max(0, Math.min(600, (e.clientX - r.left) / r.width * 600)), Math.max(0, Math.min(320, (e.clientY - r.top) / r.height * 320))];
		}
		function render() {
			var s = pts.map(function (q) { return q[0].toFixed(0) + ',' + q[1].toFixed(0); }).join(' ');
			line.setAttribute('points', s); glow.setAttribute('points', s);
			hint.setAttribute('opacity', pts.length ? '0' : '0.5');
			var h = 'Draw the growth you want.', t = 'Drag across the board from today to 12 months out. We will show you where we have delivered it.', show = false;
			if (pts.length) {
				var a = pts[0], z = pts[pts.length - 1];
				if (pts.length < 6 || z[0] - a[0] < 60) {
					h = 'Keep going.'; t = 'Drag from left to right, all the way across the board.';
				} else {
					var g = Math.round(((320 - z[1]) / Math.max(12, 320 - a[1]) - 1) * 100);
					if (g <= 0) {
						h = 'That line goes down.'; t = 'You do not need an agency for that. Wipe the board and aim higher.';
					} else {
						var m = g <= 60 ? 'The Fern Hotels: 38% more direct room night revenue, year on year.' : (g <= 220 ? 'Turtlemint: 150% transaction growth, with a 66% drop in cost per acquisition.' : (g <= 420 ? 'Kotak Mutual Fund: 321% growth in organic clicks.' : 'MintPro: 566% lead growth.'));
						h = 'You drew +' + g + '%.'; t = 'Closest result we have delivered: ' + m; show = true;
					}
				}
			}
			head.textContent = h; sub.textContent = t; cta.hidden = !show;
		}
		svg.addEventListener('pointerdown', function (e) {
			try { svg.setPointerCapture(e.pointerId); } catch (x) {}
			drawing = true; pts = [pt(e)]; render();
		});
		svg.addEventListener('pointermove', function (e) { if (drawing) { pts.push(pt(e)); render(); } });
		['pointerup', 'pointercancel'].forEach(function (ev) { svg.addEventListener(ev, function () { drawing = false; }); });
		all('[data-t2-preset]').forEach(function (b) {
			b.addEventListener('click', function () {
				var g = parseInt(b.getAttribute('data-t2-preset'), 10);
				pts = [];
				for (var k = 0; k <= 30; k++) { var t = k / 30; pts.push([40 + 520 * t, 320 - (50 + 50 * (g / 100) * Math.pow(t, 1.7))]); }
				drawing = false; render();
			});
		});
		var clear = $('t2-board-clear');
		if (clear) { clear.addEventListener('click', function () { pts = []; drawing = false; render(); }); }
	}

	/* ---------- AI answer simulator ---------- */
	function initAi() {
		var input = $('t2-ai-brand'), cats = $('t2-ai-cats'), catOut = $('t2-ai-cat');
		if (!input || !cats) { return; }
		input.addEventListener('input', function () {
			var v = input.value.trim() || 'Your brand';
			all('.t2-ai-name').forEach(function (n) { n.textContent = v; });
		});
		all('button', cats).forEach(function (b) {
			b.addEventListener('click', function () {
				all('button', cats).forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
				catOut.textContent = b.getAttribute('data-cat');
			});
		});
	}

	/* ---------- hotel OTA calculator ---------- */
	function initCalc() {
		var box = $('t2-calc-box');
		if (!box) { return; }
		var ids = ['rooms', 'occ', 'adr', 'share', 'comm'], el = {};
		ids.forEach(function (k) { el[k] = $('t2-c-' + k); });
		function inr(v) { return v >= 10000000 ? '₹' + (v / 10000000).toFixed(2) + ' Cr' : '₹' + (v / 100000).toFixed(1) + ' lakh'; }
		function update() {
			var v = {};
			ids.forEach(function (k) {
				v[k] = Number(el[k].value);
				var out = box.querySelector('output[for="t2-c-' + k + '"]');
				if (out) { out.textContent = (el[k].getAttribute('data-pre') || '') + v[k].toLocaleString('en-IN') + (el[k].getAttribute('data-suf') || ''); }
			});
			var nights = v.rooms * 365 * (v.occ / 100);
			$('t2-c-cost').textContent = inr(nights * (v.share / 100) * v.adr * (v.comm / 100));
			$('t2-c-save').textContent = inr(nights * 0.05 * v.adr * (v.comm / 100));
		}
		ids.forEach(function (k) { el[k].addEventListener('input', update); });
		update();
	}

	/* ---------- case study filter ---------- */
	function initFilters() {
		var bar = $('t2-filters'), list = $('t2-cases');
		if (!bar || !list) { return; }
		all('button', bar).forEach(function (b) {
			b.addEventListener('click', function () {
				var f = b.getAttribute('data-filter');
				all('button', bar).forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
				all('.t2-case', list).forEach(function (c) { c.hidden = !(f === 'All' || c.getAttribute('data-cat') === f); });
			});
		});
	}

	/* ---------- blog post: table of contents built from the article's H2s ---------- */
	function initToc() {
		var toc = $('t2-toc'), list = $('t2-toc-list');
		if (!toc || !list) { return; }
		var heads = all('.t2-prose h2');
		if (heads.length < 2) { return; }
		heads.forEach(function (h, i) {
			if (!h.id) { h.id = 't2-h-' + (i + 1); }
			h.style.scrollMarginTop = '100px';
			var li = document.createElement('li'), a = document.createElement('a');
			a.href = '#' + h.id;
			a.textContent = h.textContent;
			li.appendChild(a); list.appendChild(li);
		});
		toc.hidden = false;
	}

	ready(function () { initTabs(); initHeader(); initHero(); initStats(); initBoard(); initAi(); initCalc(); initFilters(); initToc(); });
})();

/* ---------- 2.7.0: context calculators (one engine for every page) ---------- */
(function () {
	'use strict';
	function fmtMoney(v, box) {
		var cur = box.getAttribute('data-cur'), sym = box.getAttribute('data-sym') || '';
		var neg = v < 0, a = Math.abs(v), s;
		if (cur === 'INR') {
			if (a >= 10000000) { s = (a / 10000000).toFixed(2) + ' Cr'; }
			else if (a >= 100000) { s = (a / 100000).toFixed(1) + ' lakh'; }
			else { s = Math.round(a).toLocaleString('en-IN'); }
		} else {
			if (a >= 1000000) { s = (a / 1000000).toFixed(2) + 'M'; }
			else if (a >= 10000) { s = (a / 1000).toFixed(1) + 'k'; }
			else { s = Math.round(a).toLocaleString('en-GB'); }
		}
		return (neg ? '-' : '') + sym + s;
	}
	function num(v) { return Math.round(v).toLocaleString('en-IN'); }
	var F = {
		hotel: function (v, m) {
			var n = v.rooms * 365 * (v.occ / 100);
			return [m(n * (v.share / 100) * v.adr * (v.comm / 100)), m(n * 0.05 * v.adr * (v.comm / 100))];
		},
		bfsi: function (v, m) {
			var leads = v.spend / v.cpl, funded = leads * (v.rate / 100);
			return [funded > 0 ? m(v.spend / funded) : '-', '+' + num(leads * 0.05 * 12)];
		},
		education: function (v, m) {
			var enq = v.spend / v.cpe, adm = enq * (v.conv / 100);
			return [adm > 0 ? m(v.spend / adm) : '-', m(enq * 0.01 * v.fee)];
		},
		ecommerce: function (v, m) {
			var unit = (v.margin - v.costs) / 100;
			var be = unit > 0 ? (1 / unit).toFixed(2) + 'x' : 'Not reachable';
			var per100 = 100 * v.roas * unit - 100;
			return [be, (per100 >= 0 ? '+' : '') + m(per100)];
		},
		local: function (v, m) {
			var cust = v.searches * (v.ctr / 100) * (v.close / 100);
			return [m(cust * v.value * 12), num(cust)];
		},
		seo: function (v, m) {
			var clicks = v.searches * (v.ctr / 100);
			return [m(clicks * (v.conv / 100) * v.value * 12), m(clicks * v.cpc * 12)];
		},
		paid: function (v, m) {
			var clicks = v.budget / v.cpc, cust = clicks * (v.conv / 100) * (v.close / 100);
			return [cust > 0 ? m(v.budget / cust) : '-', (cust * v.value / v.budget).toFixed(1) + 'x'];
		},
		cro: function (v, m) {
			var extra = v.visitors * (v.conv / 100) * (v.lift / 100);
			return [m(extra * v.value * 12), '+' + num(extra)];
		}
	};
	function init(box) {
		var type = box.getAttribute('data-calc'), fn = F[type];
		if (!fn) { return; }
		var ins = box.querySelectorAll('input[data-k]');
		var a = box.querySelector('[data-o="a"]'), b = box.querySelector('[data-o="b"]');
		function m(x) { return fmtMoney(x, box); }
		function update() {
			var v = {};
			Array.prototype.forEach.call(ins, function (i) {
				var val = Number(i.value);
				v[i.getAttribute('data-k')] = val;
				var out = box.querySelector('output[for="' + i.id + '"]');
				if (out) {
					var pre = i.getAttribute('data-pre') || '', suf = i.getAttribute('data-suf') || '';
					out.textContent = pre ? m(val) : (val % 1 ? val.toFixed(1) : val.toLocaleString('en-IN')) + suf;
				}
			});
			var r = fn(v, m);
			a.textContent = r[0];
			b.textContent = r[1];
		}
		Array.prototype.forEach.call(ins, function (i) { i.addEventListener('input', update); });
		update();
	}
	function tabs(sec) {
		var btns = sec.querySelectorAll('[data-calc-tab]');
		Array.prototype.forEach.call(btns, function (btn) {
			btn.addEventListener('click', function () {
				var t = btn.getAttribute('data-calc-tab');
				Array.prototype.forEach.call(btns, function (o) { o.setAttribute('aria-selected', o === btn ? 'true' : 'false'); });
				Array.prototype.forEach.call(sec.querySelectorAll('.t2-calc'), function (c) { c.hidden = c.getAttribute('data-calc') !== t; });
			});
		});
	}
	function go() {
		Array.prototype.forEach.call(document.querySelectorAll('.t2-calc[data-calc]'), init);
		Array.prototype.forEach.call(document.querySelectorAll('.t2-calc-sec'), tabs);
	}
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', go); } else { go(); }
}());


/* 2.9.0: client logo drift and the time-zone overlap chart */
(function () {
	'use strict';
	function marquee() {
		var row = document.querySelector('.t2-clients .t2-logos');
		if (!row || row.children.length < 6 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { return; }
		var wrap = document.createElement('div');
		wrap.className = 't2-marq';
		row.parentNode.insertBefore(wrap, row);
		wrap.appendChild(row);
		Array.prototype.slice.call(row.children).forEach(function (el) {
			var c = el.cloneNode(true);
			c.setAttribute('aria-hidden', 'true');
			row.appendChild(c);
		});
		row.classList.add('is-marquee');
	}
	var CITIES = [['London', 'Europe/London'], ['Dubai', 'Asia/Dubai'], ['New York', 'America/New_York'], ['Singapore', 'Asia/Singapore'], ['Sydney', 'Australia/Sydney'], ['Mumbai', 'Asia/Kolkata']];
	var US = { tz: 'Asia/Kolkata', start: 600, end: 1140 }; /* team hours, 10:00 to 19:00 India time, Monday to Friday */
	function parts(tz, d) {
		var o = {};
		new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour12: false, weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(d).forEach(function (p) { o[p.type] = p.value; });
		return o;
	}
	function offset(tz, d) {
		var p = parts(tz, d);
		var asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute);
		return Math.round((asUtc - Math.floor(d.getTime() / 60000) * 60000) / 60000);
	}
	function hm(min) {
		min = ((min % 1440) + 1440) % 1440;
		var h = Math.floor(min / 60), m = min % 60;
		return h + ':' + (m < 10 ? '0' : '') + m;
	}
	function dur(min) {
		var h = Math.floor(min / 60), m = min % 60;
		return (h ? h + (h === 1 ? ' hour' : ' hours') : '') + (h && m ? ' ' : '') + (m ? m + ' minutes' : '');
	}
	function segs(a, b) { /* clip [a,b] and its day-shifted copies to 0..1440 */
		var out = [];
		[-1440, 0, 1440].forEach(function (s) {
			var x = Math.max(0, a + s), y = Math.min(1440, b + s);
			if (y > x) { out.push([x, y]); }
		});
		return out;
	}
	function tz(box) {
		if (!window.Intl || !Intl.DateTimeFormat) { return; }
		var mine;
		try { mine = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { mine = ''; }
		if (mine === 'Asia/Calcutta') { mine = 'Asia/Kolkata'; }
		var list = CITIES.slice(), pick = 0, i;
		for (i = 0; i < list.length; i++) { if (list[i][1] === mine) { pick = i; } }
		if (mine && list[pick][1] !== mine) {
			try { offset(mine, new Date()); list.unshift(['Your time zone', mine]); pick = 0; } catch (e2) { /* unknown zone, keep the list */ }
		}
		var btns = box.querySelector('.t2-tz-cities'), chart = box.querySelector('.t2-tz-chart'), sum = box.querySelector('.t2-tz-sum'), live = box.querySelector('.t2-tz-live');
		chart.innerHTML = '<div class="t2-tz-row t2-tz-you"><b>Your working day<small></small></b><div class="t2-tz-track"></div></div>' +
			'<div class="t2-tz-row t2-tz-us"><b>Our team in Mumbai<small></small></b><div class="t2-tz-track"></div></div>' +
			'<div class="t2-tz-row t2-tz-both"><b>Hours we share<small></small></b><div class="t2-tz-track"></div></div>' +
			'<div class="t2-tz-axis"><div></div><div><span>0:00</span><span>6:00</span><span>12:00</span><span>18:00</span><span>24:00</span></div></div><span class="t2-tz-now" hidden></span>';
		btns.innerHTML = '';
		list.forEach(function (c, n) {
			var b = document.createElement('button');
			b.type = 'button';
			b.innerHTML = c[0] + '<small></small>';
			b.setAttribute('aria-pressed', n === pick ? 'true' : 'false');
			b.addEventListener('click', function () { pick = n; draw(); });
			btns.appendChild(b);
		});
		function bars(row, list2) {
			var track = chart.querySelector(row + ' .t2-tz-track');
			track.innerHTML = '';
			list2.forEach(function (s) {
				var d = document.createElement('span');
				d.className = 't2-tz-bar';
				d.style.left = (s[0] / 14.4) + '%';
				d.style.width = ((s[1] - s[0]) / 14.4) + '%';
				track.appendChild(d);
			});
		}
		function draw() {
			var now = new Date(), city = list[pick], off = offset(city[1], now), offUs = offset(US.tz, now);
			var a = US.start + off - offUs, b = US.end + off - offUs; /* our hours on the visitor's clock */
			var you = [[540, 1080]], us = segs(a, b), both = [], shared = 0;
			us.forEach(function (s) {
				var x = Math.max(s[0], 540), y = Math.min(s[1], 1080);
				if (y > x) { both.push([x, y]); shared += y - x; }
			});
			bars('.t2-tz-you', you); bars('.t2-tz-us', us); bars('.t2-tz-both', both);
			chart.querySelector('.t2-tz-you small').textContent = '9:00 to 18:00';
			chart.querySelector('.t2-tz-us small').textContent = hm(a) + ' to ' + hm(b) + ' your time';
			chart.querySelector('.t2-tz-both small').textContent = shared ? dur(shared) : 'none in office hours';
			Array.prototype.forEach.call(btns.children, function (bt, n) {
				bt.setAttribute('aria-pressed', n === pick ? 'true' : 'false');
				var p = parts(list[n][1], now);
				bt.querySelector('small').textContent = (+p.hour % 24) + ':' + p.minute;
			});
			var where = city[0] === 'Your time zone' ? 'where you are' : 'in ' + city[0];
			if (city[1] === US.tz) {
				sum.innerHTML = 'Same clock as us. <strong>Every working hour is shared.</strong>';
			} else if (shared) {
				sum.innerHTML = 'We share <strong>' + dur(shared) + '</strong> of the working day ' + where + ', from ' + hm(both[0][0]) + ' to ' + hm(both[both.length - 1][1]) + '.';
			} else {
				sum.innerHTML = 'Office hours ' + where + ' do not overlap with ours, so <strong>we agree a fixed weekly call slot</strong> before work starts.';
			}
			var pu = parts(US.tz, now), mu = (+pu.hour % 24) * 60 + (+pu.minute), wk = pu.weekday !== 'Sat' && pu.weekday !== 'Sun', on = wk && mu >= US.start && mu < US.end;
			live.innerHTML = '<i' + (on ? '' : ' class="off"') + '></i>It is ' + hm(mu) + ' in Mumbai. ' + (on ? 'The team is at work for another ' + dur(US.end - mu) + '.' : 'The team is offline and replies on the next working day.');
			var pc = parts(city[1], now), mc = (+pc.hour % 24) * 60 + (+pc.minute), line = chart.querySelector('.t2-tz-now'), track = chart.querySelector('.t2-tz-track');
			line.hidden = false;
			line.style.left = (track.offsetLeft + track.offsetWidth * mc / 1440) + 'px';
		}
		draw();
		window.setInterval(draw, 30000);
		window.addEventListener('resize', draw);
	}
	function go() {
		marquee();
		Array.prototype.forEach.call(document.querySelectorAll('[data-t2-tz]'), tz);
	}
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', go); } else { go(); }
}());


/* 3.0.0: site search palette, growth memo, currency switch, hero light */
(function () {
	'use strict';
	var each = function (l, f) { Array.prototype.forEach.call(l, f); };
	function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
	function overlay(cls, label) {
		var prev = document.activeElement, ov = document.createElement('div');
		ov.className = 't2-ov ' + cls;
		ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', label);
		function close() { document.removeEventListener('keydown', key, true); ov.remove(); document.documentElement.style.overflow = ''; if (prev && prev.focus) { prev.focus(); } }
		function key(e) {
			if (e.key === 'Escape') { e.preventDefault(); close(); return; }
			if (e.key === 'Tab') {
				var f = ov.querySelectorAll('a[href],button,input');
				if (!f.length) { return; }
				if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
				else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
			}
		}
		ov.addEventListener('mousedown', function (e) { if (e.target === ov) { close(); } });
		document.addEventListener('keydown', key, true);
		document.documentElement.style.overflow = 'hidden';
		document.body.appendChild(ov);
		ov.t2close = close;
		return ov;
	}

	/* ----- search palette ----- */
	var data = null, loading = false, openPal = null;
	var QUICK = [];
	function quick() {
		if (QUICK.length) { return QUICK; }
		var audit = document.querySelector('.t2-nav-cta'), calc = document.getElementById('calculator'), tel = document.querySelector('.t2-nav-phone');
		if (audit) { QUICK.push({ t: 'Get a free growth audit', u: audit.getAttribute('href'), g: 'Start here' }); }
		if (calc) { QUICK.push({ t: 'Open the calculator on this page', u: '#calculator', g: 'Start here' }); }
		var allc = document.querySelector('.t2-nav-calc');
		if (allc) { QUICK.push({ t: 'Open all eight calculators', u: allc.getAttribute('href'), g: 'Start here' }); }
		if (tel) { QUICK.push({ t: 'Call ' + tel.textContent.trim(), u: tel.getAttribute('href'), g: 'Start here' }); }
		return QUICK;
	}
	function load(cb) {
		if (data) { cb(); return; }
		if (loading || !window.twc2Search) { return; }
		loading = true;
		fetch(window.twc2Search, { credentials: 'omit' }).then(function (r) { return r.json(); }).then(function (j) { data = j; cb(); }).catch(function () { data = []; cb(); });
	}
	function search(q) {
		var words = q.toLowerCase().split(/\s+/).filter(Boolean);
		if (!words.length) { return quick().concat((data || []).filter(function (d) { return d.g === 'Services' || d.g === 'Industries'; }).slice(0, 9)); }
		var res = [];
		(data || []).concat(quick()).forEach(function (d) {
			var t = d.t.toLowerCase(), k = (d.k || '').toLowerCase(), score = 0, ok = true;
			words.forEach(function (w) {
				var i = t.indexOf(w);
				if (i >= 0) { score += (i === 0 || t.charAt(i - 1) === ' ') ? 10 : 6; }
				else if (k.indexOf(w) >= 0) { score += 2; }
				else { ok = false; }
			});
			if (ok) { res.push({ d: d, s: score + ({ Services: 3, Industries: 3, 'Case studies': 2 }[d.g] || 0) }); }
		});
		res.sort(function (a, b) { return b.s - a.s || a.d.t.length - b.d.t.length; });
		return res.slice(0, 14).map(function (r) { return r.d; });
	}
	function mark(t, q) {
		var out = esc(t);
		q.split(/\s+/).filter(Boolean).forEach(function (w) {
			out = out.replace(new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![^<]*>)', 'ig'), '<mark>$1</mark>');
		});
		return out;
	}
	function palette() {
		if (openPal) { return; }
		var ov = overlay('t2-ov-pal', 'Search the site');
		openPal = ov;
		var close0 = ov.t2close;
		ov.t2close = function () { openPal = null; close0(); };
		ov.innerHTML = '<div class="t2-pal"><div class="t2-pal-top"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg><input type="text" placeholder="Search services, industries, case studies, guides" aria-label="Search" autocomplete="off" spellcheck="false"><button type="button">Esc</button></div><div class="t2-pal-list" role="listbox"></div><div class="t2-pal-foot"><span><kbd>&uarr;</kbd><kbd>&darr;</kbd>move</span><span><kbd>Enter</kbd>open</span><span><kbd>Esc</kbd>close</span></div></div>';
		var input = ov.querySelector('input'), list = ov.querySelector('.t2-pal-list'), on = 0, items = [];
		ov.querySelector('.t2-pal-top button').addEventListener('click', function () { ov.t2close(); });
		new MutationObserver(function () { if (!document.body.contains(ov)) { openPal = null; } }).observe(document.body, { childList: true });
		function render() {
			var q = input.value.trim(), res = search(q), html = '', last = '';
			items = res;
			if (!res.length) { list.innerHTML = '<p class="t2-pal-none">' + (data ? 'Nothing matches that. Try a service, an industry or a client name.' : 'Loading the index.') + '</p>'; return; }
			if (on >= res.length) { on = 0; }
			res.forEach(function (d, i) {
				if (d.g !== last) { html += '<div class="t2-pal-g">' + esc(d.g) + '</div>'; last = d.g; }
				html += '<a role="option" href="' + esc(d.u) + '" data-i="' + i + '"' + (i === on ? ' class="on" aria-selected="true"' : '') + '><span>' + mark(d.t, q) + '</span>' + (d.n ? '<small>' + esc(d.n) + '</small>' : '') + '</a>';
			});
			list.innerHTML = html;
			var cur = list.querySelector('a.on');
			if (cur && cur.scrollIntoView) { cur.scrollIntoView({ block: 'nearest' }); }
		}
		input.addEventListener('input', function () { on = 0; render(); });
		input.addEventListener('keydown', function (e) {
			if (e.key === 'ArrowDown') { e.preventDefault(); on = Math.min(on + 1, items.length - 1); render(); }
			else if (e.key === 'ArrowUp') { e.preventDefault(); on = Math.max(on - 1, 0); render(); }
			else if (e.key === 'Enter' && items[on]) { e.preventDefault(); var u = items[on].u; ov.t2close(); window.location.href = u; }
		});
		list.addEventListener('click', function (e) { var a = e.target.closest ? e.target.closest('a') : null; if (a && a.getAttribute('href').charAt(0) === '#') { ov.t2close(); } });
		render(); load(render);
		input.focus();
	}

	/* ----- currency switch on calculators ----- */
	var RATE = { INR: 1, AED: 0.044, GBP: 0.0095, USD: 0.012 }, SYM = { INR: '₹', AED: 'AED ', GBP: '£', USD: '$' };
	function nice(x) {
		if (x <= 0) { return 1; }
		var p = Math.pow(10, Math.floor(Math.log(x) / Math.LN10)), f = x / p;
		return (f < 1.5 ? 1 : f < 2.25 ? 2 : f < 3.75 ? 2.5 : f < 7.5 ? 5 : 10) * p;
	}
	function setCur(box, to) {
		var from = box.getAttribute('data-cur');
		if (from === to || !RATE[to] || !RATE[from]) { return; }
		var f = RATE[to] / RATE[from];
		each(box.querySelectorAll('input[data-k]'), function (i) {
			if (!i.getAttribute('data-pre')) { return; }
			if (!i.t2base) { i.t2base = { cur: from, min: +i.min, max: +i.max, step: +i.step, value: +i.value }; }
			var b = i.t2base, g = RATE[to] / RATE[b.cur], pos = (+i.value - +i.min) / ((+i.max - +i.min) || 1);
			var step = b.cur === to ? b.step : nice(b.step * g), min = b.cur === to ? b.min : Math.max(step, Math.round(b.min * g / step) * step), max = b.cur === to ? b.max : Math.max(min + step, Math.round(b.max * g / step) * step);
			i.step = step; i.min = min; i.max = max;
			i.value = Math.round((min + pos * (max - min)) / step) * step;
			i.setAttribute('data-pre', SYM[to]);
		});
		box.setAttribute('data-cur', to); box.setAttribute('data-sym', SYM[to]);
		var first = box.querySelector('input[data-k]');
		if (first) { first.dispatchEvent(new Event('input', { bubbles: true })); }
		each(box.querySelectorAll('.t2-cur button'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-c') === to ? 'true' : 'false'); });
	}
	function curSwitch(box) {
		if (!box.querySelector('input[data-pre]:not([data-pre=""])')) { return; }
		var host = box.querySelector('.t2-calc-inputs .t2-body') || box.querySelector('.t2-calc-inputs h2');
		if (!host) { return; }
		var d = document.createElement('div'), cur = box.getAttribute('data-cur');
		d.className = 't2-cur'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Currency');
		d.innerHTML = '<span>Currency</span>' + ['INR', 'AED', 'GBP', 'USD'].map(function (c) { return '<button type="button" data-c="' + c + '" aria-pressed="' + (c === cur ? 'true' : 'false') + '">' + c + '</button>'; }).join('');
		host.parentNode.insertBefore(d, host.nextSibling);
		d.addEventListener('click', function (e) { var c = e.target.getAttribute('data-c'); if (c) { setCur(box, c); } });
	}

	/* ----- one-page growth memo ----- */
	var MOVES = {
		hotel: ['Fix the booking path on your own site: speed, the rate shown against OTAs, and the handover to the booking engine.', 'Win the searches that already name you, where OTAs currently sit above your own site.', 'Track direct room nights and revenue each month, so the shift away from OTAs is a number and not a feeling.'],
		bfsi: ['Give every product query a compliant page: product, comparison and calculator pages with wording your compliance team has cleared.', 'Optimise campaigns to funded accounts that pass KYC, not to form fills.', 'Get your products into the answers people now ask AI assistants for.'],
		education: ['Build programme pages around the course, fee and placement searches students actually make.', 'Optimise campaigns to applications and admissions, with counsellor follow-up tracked.', 'Report cost per admission by programme and by campus.'],
		ecommerce: ['Work out break-even ROAS for each category and stop spend that sits below it.', 'Fix category and product pages for search: structure, speed and product data.', 'Split new-customer revenue from repeat revenue in every report.'],
		local: ['Complete and verify the Google Business Profile: categories, services, photos and opening hours.', 'Earn new reviews and answer every one on a weekly rhythm.', 'Build location pages and listings with the same name, address and phone everywhere.'],
		seo: ['Run a technical audit: crawling, indexing, speed and structured data.', 'Rework the pages that already sit closest to page one before writing anything new.', 'Report organic leads and revenue, not rankings.'],
		paid: ['Audit the account: structure, search terms and spend that never converts.', 'Rebuild conversion tracking so the platforms optimise to qualified leads.', 'Move budget each month toward the lowest cost per qualified lead.'],
		cro: ['Find where visitors drop out, using funnel data and session recordings.', 'Test the highest-traffic page first: headline, form and proof.', 'Measure the lift in leads or revenue and keep a log of every test.']
	};
	function memo(box) {
		var type = box.getAttribute('data-calc'), title = (box.querySelector('h2') || {}).textContent || 'Your numbers', rows = '', outs = '';
		each(box.querySelectorAll('.t2-range'), function (r) {
			var l = r.querySelector('label'), o = r.querySelector('output');
			if (l && o) { rows += '<dt>' + esc(l.textContent) + '</dt><dd>' + esc(o.textContent) + '</dd>'; }
		});
		var labels = box.querySelectorAll('.t2-calc-out .t2-calc-l'), a = box.querySelector('[data-o="a"]'), b = box.querySelector('[data-o="b"]');
		outs = '<small>' + esc(labels[0] ? labels[0].textContent : '') + '</small><strong>' + esc(a ? a.textContent : '') + '</strong><small>' + esc(labels[1] ? labels[1].textContent : '') + '</small><strong class="b">' + esc(b ? b.textContent : '') + '</strong>';
		var note = box.querySelector('.t2-calc-out .t2-small'), audit = box.querySelector('.t2-calc-out a.t2-btn');
		var today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
		var ov = overlay('t2-ov-memo', 'Your one-page growth memo');
		ov.innerHTML = '<div class="t2-memo"><button type="button" class="t2-memo-x" aria-label="Close">&times;</button>' +
			'<div class="t2-memo-hd"><b>The White Chalk Media</b><span>Growth memo<br>' + esc(today) + '</span></div>' +
			'<h2>' + esc(title) + '</h2>' +
			'<p class="t2-memo-for">Prepared for <input type="text" placeholder="your company name" aria-label="Your company name"></p>' +
			'<div class="t2-memo-grid"><div><h3>The figures you entered</h3><dl>' + rows + '</dl></div><div><h3>What the maths says</h3><div class="t2-memo-out">' + outs + '</div></div></div>' +
			'<div class="t2-memo-moves"><h3>The first three things we would do</h3><ol>' + (MOVES[type] || MOVES.seo).map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ol></div>' +
			'<p class="t2-memo-note">these are your numbers, not ours.</p>' +
			'<div class="t2-memo-ft"><p>' + esc(note ? note.textContent : 'Illustrative estimate.') + ' A free audit replaces these with figures from your own analytics.</p><div class="t2-memo-act"><button type="button" data-print>Save as PDF</button><a href="' + esc(audit ? audit.getAttribute('href') : '#') + '">Get my real numbers</a></div></div></div>';
		ov.querySelector('.t2-memo-x').addEventListener('click', function () { ov.t2close(); });
		ov.querySelector('[data-print]').addEventListener('click', function () {
			document.body.classList.add('t2-printing');
			var done = function () { document.body.classList.remove('t2-printing'); window.removeEventListener('afterprint', done); };
			window.addEventListener('afterprint', done);
			window.print();
		});
		ov.querySelector('.t2-memo-for input').focus();
	}
	function memoBtn(box) {
		var out = box.querySelector('.t2-calc-out');
		if (!out || out.querySelector('.t2-memo-btn')) { return; }
		var b = document.createElement('button');
		b.type = 'button'; b.className = 't2-memo-btn'; b.textContent = 'See this as a one-page memo';
		out.appendChild(b);
		b.addEventListener('click', function () { memo(box); });
	}

	/* ----- hero light follows the pointer ----- */
	function heroLight() {
		var hero = document.querySelector('.t2-sec.t2-hero');
		if (!hero || !window.matchMedia('(hover: hover) and (pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { return; }
		var raf = 0;
		hero.addEventListener('pointermove', function (e) {
			if (raf) { return; }
			raf = window.requestAnimationFrame(function () {
				var r = hero.getBoundingClientRect();
				hero.style.setProperty('--mx', (e.clientX - r.left) + 'px');
				hero.style.setProperty('--my', (e.clientY - r.top) + 'px');
				hero.classList.add('is-lit');
				raf = 0;
			});
		});
	}

	function go() {
		each(document.querySelectorAll('[data-t2-find]'), function (b) { b.addEventListener('click', palette); });
		document.addEventListener('keydown', function (e) {
			var tag = (e.target.tagName || '').toLowerCase(), typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
			if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey)) {
				if (!document.querySelector('[data-t2-find]')) { return; }
				e.preventDefault(); palette();
			}
		});
		each(document.querySelectorAll('.t2-calc[data-calc]'), function (box) { curSwitch(box); memoBtn(box); });
		heroLight();
	}
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', go); } else { go(); }
}());


/* 3.1.0: network hero, service icons, scroll reveal, phone header button */
(function () {
	'use strict';
	var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	function network(host) {
		if (reduce || !host || host.querySelector('.t2-net')) { return; }
		var c = document.createElement('canvas'), x = c.getContext && c.getContext('2d');
		if (!x) { return; }
		c.className = 't2-net'; c.setAttribute('aria-hidden', 'true');
		host.insertBefore(c, host.firstChild);
		var w = 0, h = 0, pts = [], dpr = Math.min(window.devicePixelRatio || 1, 2), run = true, raf = 0;
		function size() {
			w = host.offsetWidth; h = host.offsetHeight;
			c.width = w * dpr; c.height = h * dpr;
			x.setTransform(dpr, 0, 0, dpr, 0, 0);
			var n = Math.max(18, Math.min(70, Math.round(w * h / 17000)));
			pts = [];
			for (var i = 0; i < n; i++) { pts.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.28, vy: (Math.random() - 0.5) * 0.28, r: Math.random() * 1.8 + 0.8, a: Math.random() > 0.8 }); }
		}
		function frame() {
			raf = 0;
			if (!run) { return; }
			x.clearRect(0, 0, w, h);
			var i, j, p, q, d, max = Math.min(170, w / 3.2);
			for (i = 0; i < pts.length; i++) {
				p = pts[i]; p.x += p.vx; p.y += p.vy;
				if (p.x < 0 || p.x > w) { p.vx = -p.vx; }
				if (p.y < 0 || p.y > h) { p.vy = -p.vy; }
				for (j = i + 1; j < pts.length; j++) {
					q = pts[j]; d = Math.sqrt((p.x - q.x) * (p.x - q.x) + (p.y - q.y) * (p.y - q.y));
					if (d < max) { x.strokeStyle = 'rgba(102,252,241,' + (0.2 * (1 - d / max)).toFixed(3) + ')'; x.lineWidth = 1; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(q.x, q.y); x.stroke(); }
				}
				x.fillStyle = p.a ? 'rgba(102,252,241,.9)' : 'rgba(69,162,158,.75)';
				if (p.a) { x.shadowColor = '#66FCF1'; x.shadowBlur = 10; }
				x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.2832); x.fill(); x.shadowBlur = 0;
			}
			raf = window.requestAnimationFrame(frame);
		}
		size(); frame();
		var t = 0;
		window.addEventListener('resize', function () { window.clearTimeout(t); t = window.setTimeout(size, 200); });
		if (window.IntersectionObserver) {
			new IntersectionObserver(function (e) { run = e[0].isIntersecting; if (run && !raf) { frame(); } }).observe(host);
		}
		document.addEventListener('visibilitychange', function () { run = !document.hidden; if (run && !raf) { frame(); } });
	}
	var ICONS = [
		'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/><path d="M8 12l2-2 2 1.5 2-3"/>',
		'<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15 9a4 4 0 0 1 0 6M17.5 6.5a8 8 0 0 1 0 11"/>',
		'<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
		'<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>',
		'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'
	];
	function icons() {
		Array.prototype.forEach.call(document.querySelectorAll('.t2-cards-5 .t2-card'), function (card, i) {
			if (!ICONS[i] || card.querySelector('.t2-svc-ico')) { return; }
			var s = document.createElement('span');
			s.className = 't2-svc-ico'; s.setAttribute('aria-hidden', 'true');
			s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + ICONS[i] + '</svg>';
			card.insertBefore(s, card.firstChild);
		});
	}
	function reveal() {
		if (reduce || !window.IntersectionObserver) { return; }
		var els = document.querySelectorAll('.t2-sec:not(.t2-hero) .t2-headrow, .t2-sec:not(.t2-hero) .t2-card, .t2-sec:not(.t2-hero) .t2-split>*, .t2-markets a, .t2-global-head, .t2-faq, .t2-steps>li'), vh = window.innerHeight, armed = [];
		var io = new IntersectionObserver(function (list) {
			list.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
		}, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
		Array.prototype.forEach.call(els, function (el, i) {
			var r = el.getBoundingClientRect();
			if (el.offsetParent === null || r.top < vh * 0.92 || r.left >= window.innerWidth - 8 || r.right <= 8) { return; } /* skip on-screen, hidden-tab and swipe-rail items */ /* already on screen: leave visible */
			el.classList.add('t2-rv'); el.style.transitionDelay = (i % 4) * 60 + 'ms';
			armed.push(el); io.observe(el);
		});
		/* never leave content hidden: hidden tabs, print, or an observer that does not fire */
		window.addEventListener('beforeprint', function () { armed.forEach(function (el) { el.classList.add('is-in'); }); });
		document.addEventListener('click', function () { window.setTimeout(function () { armed.forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight) { el.classList.add('is-in'); } }); }, 60); });
	}
	function phoneCta() {
		var cta = document.querySelector('.t2-nav .t2-nav-cta'), burger = document.getElementById('t2-burger');
		if (!cta || !burger || document.querySelector('.t2-hdr-cta')) { return; }
		var c = cta.cloneNode(true);
		c.className = 't2-btn t2-hdr-cta';
		burger.parentNode.insertBefore(c, burger);
	}
	function go() {
		network(document.querySelector('.t2-sec.t2-hero'));
		network(document.querySelector('.t2-pagehead'));
		icons(); phoneCta(); reveal();
	}
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', go); } else { go(); }
}());


/* 3.3.0: AIDA orb that walks through the funnel */
(function () {
	'use strict';
	function aida() {
		var out = document.querySelector('.t2-funnel-out'), steps = document.querySelectorAll('.t2-funnel-step');
		if (!out || steps.length < 3 || document.querySelector('.t2-aida')) { return; }
		var side = document.createElement('div'), orb = document.createElement('div');
		side.className = 't2-funnel-side';
		out.parentNode.insertBefore(side, out);
		orb.className = 't2-aida';
		orb.innerHTML = '<div class="t2-aida-orb" aria-hidden="true"><span class="t2-aida-dot"></span><span class="t2-aida-word"><b>A</b><b>I</b><b>D</b><b>A</b></span></div><span class="t2-aida-cap">Model integration</span><div class="t2-aida-steps"><span>Attention</span><i>&middot;</i><span>Interest</span><i>&middot;</i><span>Desire</span><i>&middot;</i><span>Action</span></div>';
		side.appendChild(orb); side.appendChild(out);
		var letters = orb.querySelectorAll('.t2-aida-word b'), words = orb.querySelectorAll('.t2-aida-steps span'), map = [0, 1, 1, 2], n = 0, auto = true, timer = 0, self = false;
		function show(i) {
			Array.prototype.forEach.call(letters, function (l, k) { l.classList.toggle('on', k === i); });
			Array.prototype.forEach.call(words, function (w, k) { w.classList.toggle('on', k === i); });
		}
		function tick() {
			show(n);
			var st = steps[map[n]];
			if (st && st.getAttribute('aria-pressed') !== 'true') { self = true; st.click(); self = false; }
			n = (n + 1) % 4;
		}
		Array.prototype.forEach.call(steps, function (st, k) {
			st.addEventListener('click', function () {
				if (self) { return; }
				auto = false; window.clearInterval(timer); /* the visitor took over */
				show(k === 0 ? 0 : k === 1 ? 1 : 3);
			});
		});
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { show(0); return; }
		tick();
		var sec = out.closest ? out.closest('section') : null;
		function start() { if (auto && !timer) { timer = window.setInterval(tick, 2400); } }
		function stop() { window.clearInterval(timer); timer = 0; }
		if (sec && window.IntersectionObserver) {
			new IntersectionObserver(function (e) { if (e[0].isIntersecting) { start(); } else { stop(); } }, { threshold: 0.25 }).observe(sec);
		} else { start(); }
	}
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', aida); } else { aida(); }
}());


/* 3.5.0: calculator groups (by industry, by service) */
(function () {
	'use strict';
	function go() {
		Array.prototype.forEach.call(document.querySelectorAll('.t2-calc-sec'), function (sec) {
			var groups = sec.querySelectorAll('[data-calc-group]'), rows = sec.querySelectorAll('.t2-calc-tabs[data-group]'), last = {};
			if (!groups.length) { return; }
			Array.prototype.forEach.call(sec.querySelectorAll('[data-calc-tab]'), function (tab) {
				tab.addEventListener('click', function () { var row = tab.parentNode; if (row && row.getAttribute('data-group')) { last[row.getAttribute('data-group')] = tab; } });
			});
			Array.prototype.forEach.call(groups, function (g) {
				g.addEventListener('click', function () {
					var key = g.getAttribute('data-calc-group');
					Array.prototype.forEach.call(groups, function (o) { o.setAttribute('aria-selected', o === g ? 'true' : 'false'); });
					Array.prototype.forEach.call(rows, function (r) { r.hidden = r.getAttribute('data-group') !== key; });
					var row = sec.querySelector('.t2-calc-tabs[data-group="' + key + '"]'), tab = last[key] || (row && row.querySelector('[data-calc-tab]'));
					if (tab) { tab.click(); }
				});
			});
		});
	}
	if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', go); } else { go(); }
}());
