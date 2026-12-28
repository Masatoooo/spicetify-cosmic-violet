// Cosmic Violet for Spicetify: moving sky, avatar in the library panel, and its settings.
// One slow timer (30 per second) moves whole layers with `transform`, so nothing is redrawn.
// It stops while you scroll and when Spotify is hidden, and runs at half speed without focus.
(function cosmicViolet() {
	const root = document.querySelector(".Root__top-container");
	const nav = document.querySelector(".Root__nav-bar");
	if (!root || !nav) {
		setTimeout(cosmicViolet, 200);
		return;
	}
	if (document.getElementById("cv-sky")) return;

	const FRAME = 33;
	const DRIFT_FAR = 36; // px; the star layers circle slowly, near ones wider than far ones
	const DRIFT_NEAR = 80;
	const DEFAULT_AVATAR = "luna";
	const rand = (a, b) => a + Math.random() * (b - a);
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");

	// Spotify's player is not ready yet when themes load, so every call to it may fail.
	const attempt = (fn, fallback) => {
		try {
			return fn();
		} catch {
			return fallback;
		}
	};
	const isPlaying = () => attempt(() => !!Spicetify.Player.isPlaying(), false);
	const read = (key, fallback) => attempt(() => localStorage.getItem(`cosmic-violet:${key}`), null) ?? fallback;
	const save = (key, value) => attempt(() => localStorage.setItem(`cosmic-violet:${key}`, value));

	const locale = attempt(() => Spicetify.Locale.getLocale(), null) || navigator.language || "en";
	const T = /^(id|in)\b/i.test(locale)
		? {
				open: "Pengaturan Cosmic Violet", avatar: "Avatar", none: "Tanpa avatar", luna: "Luna", cat: "Kucing bulan",
				custom: "Gambar sendiri", change: "Ganti gambar", soft: "Haluskan tepi gambar", size: "Ukuran",
				small: "Kecil", medium: "Sedang", large: "Besar", motion: "Latar dan avatar bergerak", close: "Tutup",
				bad: "Gambar itu tidak bisa dibuka. Coba PNG, JPG, WebP, atau GIF di bawah 12 MB.",
			}
		: {
				open: "Cosmic Violet settings", avatar: "Avatar", none: "No avatar", luna: "Luna", cat: "Moon cat",
				custom: "Your image", change: "Change image", soft: "Soften image edges", size: "Size",
				small: "Small", medium: "Medium", large: "Large", motion: "Moving sky and avatar", close: "Close",
				bad: "That image could not be opened. Try a PNG, JPG, WebP or GIF under 12 MB.",
			};

	const make = (tag, className, ...kids) => {
		const el = document.createElement(tag);
		if (className) el.className = className;
		el.append(...kids);
		return el;
	};
	const layer = (name) => make("div", `cv-l cv-${name}`);

	/* ---------- State ---------- */

	let motion = read("motion", "on") !== "off";
	let choice = read("avatar", read("girl", "on") === "off" ? "none" : DEFAULT_AVATAR);
	let size = read("size", "medium");
	let picture = null; // { src, ratio, clear } of the user's own image
	let avatar = null; // the avatar on screen, or null
	let timer = 0;
	let last = 0;
	let time = 0;
	let ticks = 0;
	let quietUntil = 0;
	let busyUntil = 0;
	let box = { x: 0, y: 0, u: 1 };
	const mouse = { x: 0, y: 0, moved: -1e9 };
	const look = { x: 0, y: 0, tx: 0, ty: 0 };
	let playing = isPlaying();
	let beat = playing ? 1 : 0; // eases the sway in and out
	let nextComet = 0.8;
	const live = new Set(); // short one-off animations

	/* ---------- Moving things ---------- */

	// Skips changes too small to see, so a resting scene costs almost nothing.
	const placed = new WeakMap();
	const setTransform = (el, next) => {
		if (placed.get(el) === next) return;
		placed.set(el, next);
		el.style.transform = next;
	};
	const r5 = (v) => Math.round(v * 5) / 5;
	const r10 = (v) => Math.round(v * 10) / 10;
	const place = (el, x, y, deg = 0) =>
		setTransform(el, `translate3d(${r5(x)}px, ${r5(y)}px, 0) rotate(${r10(deg)}deg)`);
	const tilt = (el, strength, sway, breath) =>
		setTransform(
			el,
			`perspective(620px) rotateY(${r10(look.x * 9 * strength)}deg) rotateX(${r10(-look.y * 6 * strength)}deg) rotate(${r10(sway)}deg) scale(${Math.round((1.012 + breath * 0.006) * 1000) / 1000})`
		);

	const run = (el, frames, options, done) => {
		const a = el.animate(frames, options);
		live.add(a);
		const end = () => {
			live.delete(a);
			done?.();
		};
		a.onfinish = end;
		a.oncancel = end;
	};

	/* ---------- Sky ---------- */

	const far = make("div", "cv-stars cv-far");
	const near = make("div", "cv-stars cv-near");
	const sky = make("div", "", far, near);
	sky.id = "cv-sky";
	sky.setAttribute("aria-hidden", "true");

	const comet = () => {
		if (!timer || sky.childElementCount > 11) return;
		const w = sky.clientWidth;
		const h = sky.clientHeight;
		const el = make("i", "cv-comet");
		el.style.width = `${rand(180, 340)}px`;
		sky.append(el);
		const x = rand(w * 0.3, w * 1.08);
		const y = rand(-h * 0.1, h * 0.6);
		const travel = rand(420, 780);
		const at = (d) => `translate3d(${x - d * 0.8387}px, ${y + d * 0.5446}px, 0) rotate(-33deg)`;
		run(
			el,
			[
				{ transform: at(0), opacity: 0 },
				{ transform: at(travel * 0.18), opacity: 1, offset: 0.18 },
				{ transform: at(travel * 0.7), opacity: 1, offset: 0.7 },
				{ transform: at(travel), opacity: 0 },
			],
			{ duration: rand(1100, 1900), easing: "linear" },
			() => el.remove()
		);
	};
	const shower = (count) => {
		for (let i = 0; i < count; i++) setTimeout(comet, i * 140);
	};

	/* ---------- Effects shared by all avatars ---------- */

	const shine = (glow, scale, duration) =>
		run(
			glow,
			[
				{ transform: "scale(.2)", opacity: 0 },
				{ transform: `scale(${scale})`, opacity: 1, offset: 0.3 },
				{ transform: `scale(${scale * 1.35})`, opacity: 0 },
			],
			{ duration, easing: "ease-out" }
		);

	// Small pieces that fly up from (left, top) and fall. `text` cycles through symbols; without it they are petals.
	const scatter = (host, count, left, top, text) => {
		for (let i = 0; i < count; i++) {
			const el = make("b", text ? "cv-bit" : "cv-bit cv-petal", text ? text[i % text.length] : "");
			el.style.left = left;
			el.style.top = top;
			host.append(el);
			const x = rand(-110, 120);
			const up = rand(-120, -30);
			const turn = text ? rand(-40, 40) : rand(-260, 260);
			const scale = rand(0.6, 1.25);
			run(
				el,
				[
					{ transform: "translate3d(0,0,0) scale(.3)", opacity: 0 },
					{ transform: `translate3d(${x * 0.6}px,${up}px,0) rotate(${turn * 0.5}deg) scale(${scale})`, opacity: 1, offset: 0.35 },
					{ transform: `translate3d(${x}px,${up + (text ? -20 : rand(110, 190))}px,0) rotate(${turn}deg) scale(${scale * 0.9})`, opacity: 0 },
				],
				{ duration: rand(1300, 2300), easing: "cubic-bezier(.25,.6,.5,1)" },
				() => el.remove()
			);
		}
	};

	const hop = (el) =>
		run(
			el,
			[
				{ translate: "0 0" },
				{ translate: "0 -14px", offset: 0.4 },
				{ translate: "0 0", offset: 0.75 },
				{ translate: "0 -3px", offset: 0.88 },
				{ translate: "0 0" },
			],
			{ duration: 520, easing: "ease-out" }
		);

	/* ---------- Avatars ----------
	   Each returns { ratio, el, update(u, breath), react(strong) }. */

	const AVATARS = {
		luna() {
			const back = layer("hairback");
			const body = layer("body");
			const iris = layer("iris");
			const head = make("div", "cv-l cv-head", layer("face"), layer("sclera"), layer("mouth"), layer("mouthopen"), iris, layer("lash"), layer("blink"), layer("happy"), layer("hairfront"));
			const el = make("div", "cv-lift", back, body, head);
			let nextBlink = time + 2;
			let blinkEnd = 0;
			let happyEnd = 0;
			let shut = false;
			return {
				ratio: 640 / 680,
				el,
				update(u, breath) {
					const step = Math.sin(time * 3.3) * beat;
					place(iris, look.x * 2.8 * u, look.y * 2 * u);
					place(head, look.x * 3 * u, (look.y * 2 + Math.abs(step) * 1.6 + breath * 0.7) * u, look.x * 3 + step * 1.7);
					place(back, look.x * 1.2 * u, breath * 0.6 * u, look.x * 1.2 + Math.sin(time * 3.3 - 0.7) * 0.8 * beat);
					place(body, 0, breath * u);
					if (happyEnd && time > happyEnd) {
						happyEnd = 0;
						el.classList.remove("cv-is-happy");
					}
					if (time > nextBlink) {
						blinkEnd = time + 0.13;
						nextBlink = time + rand(2.6, 6.5);
					}
					// She dozes off when the music is paused and nobody is around.
					const now = time < blinkEnd || (!playing && performance.now() - mouse.moved > 25000);
					if (now !== shut) el.classList.toggle("cv-is-blinking", (shut = now));
				},
				react(strong) {
					happyEnd = time + (strong ? 1.8 : 1.1);
					el.classList.add("cv-is-happy");
					scatter(el, strong ? 10 : 3, "48%", "30%", ["★", "♪", "✦"]);
					if (strong) hop(el);
				},
			};
		},

		cat() {
			const art = layer("cat");
			const glow = make("div", "cv-glow");
			glow.style.cssText = "left:52%;top:55%";
			const el = make("div", "cv-lift", glow, art);
			return {
				ratio: 260 / 300,
				el,
				update(u, breath) {
					place(art, look.x * 3 * u, (look.y * 2 + breath * 2) * u, Math.sin(time * 1.2) * 1.4 + look.x * 1.5 + Math.sin(time * 3.3) * 1.2 * beat);
				},
				react(strong) {
					shine(glow, strong ? 2 : 1.2, 1100);
					scatter(el, strong ? 10 : 3, "50%", "28%", ["♪", "♫", "✦"]);
					if (strong) hop(el);
				},
			};
		},
		custom() {
			if (!picture) return null;
			const art = layer("custom");
			art.style.backgroundImage = `url("${picture.shown}")`;
			const glow = make("div", "cv-glow");
			glow.style.cssText = "left:50%;top:50%";
			const el = make("div", "cv-lift", art, glow);
			return {
				ratio: picture.ratio,
				el,
				update(u, breath) {
					tilt(el, 1, Math.sin(time * 1.9) * 1.1 * beat, breath);
				},
				react(strong) {
					shine(glow, strong ? 2.2 : 1.3, 1200);
					scatter(el, strong ? 12 : 4, "50%", "50%", ["✦", "★", "✧"]);
					if (strong) hop(el);
				},
			};
		},
	};

	const holder = make("div");
	holder.id = "cv-avatar";
	holder.setAttribute("aria-hidden", "true");

	const layout = () => {
		const wide = nav.clientWidth >= 200;
		const state = !wide ? "narrow" : avatar ? "on" : "none";
		if (nav.dataset.cvAvatar !== state) nav.dataset.cvAvatar = state;
		if (nav.dataset.cvSize !== size) nav.dataset.cvSize = size;
		requestAnimationFrame(() => {
			const r = holder.getBoundingClientRect();
			box = { x: r.left + r.width / 2, y: r.top + r.height * 0.4, u: (r.height || 300) / 300 };
		});
	};

	const showAvatar = () => {
		holder.replaceChildren();
		avatar = AVATARS[choice]?.() ?? null;
		if (avatar) {
			holder.style.aspectRatio = String(avatar.ratio);
			holder.append(avatar.el);
			avatar.update(box.u, 0);
		}
		layout();
	};

	/* ---------- The user's own image, kept on this computer in IndexedDB ---------- */

	const store = (mode, action) =>
		new Promise((resolve, reject) => {
			const open = indexedDB.open("cosmic-violet", 1);
			open.onupgradeneeded = () => open.result.createObjectStore("files");
			open.onerror = () => reject(open.error);
			open.onsuccess = () => {
				const db = open.result;
				const request = action(db.transaction("files", mode).objectStore("files"));
				request.onsuccess = () => { resolve(request.result); db.close(); };
				request.onerror = () => { reject(request.error); db.close(); };
			};
		});

	const loadImage = (src) =>
		new Promise((resolve, reject) => {
			const img = new Image();
			img.onload = () => resolve(img);
			img.onerror = reject;
			img.src = src;
		});

	const toCanvas = (img, limit) => {
		const scale = Math.min(1, limit / Math.max(img.naturalWidth, img.naturalHeight));
		const canvas = make("canvas");
		canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
		canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
		const g = canvas.getContext("2d");
		g.drawImage(img, 0, 0, canvas.width, canvas.height);
		return [canvas, g];
	};

	// The fade is drawn into the picture once, which is cheaper than a CSS mask on every frame.
	const soften = async (src) => {
		const [canvas, g] = toCanvas(await loadImage(src), 1000);
		const { width: w, height: h } = canvas;
		g.globalCompositeOperation = "destination-in";
		const fade = (x0, y0, x1, y1, stops) => {
			const line = g.createLinearGradient(x0, y0, x1, y1);
			for (const [at, alpha] of stops) line.addColorStop(at, `rgba(0,0,0,${alpha})`);
			g.fillStyle = line;
			g.fillRect(0, 0, w, h);
		};
		fade(0, 0, w, 0, [[0, 0], [0.06, 0.25], [0.18, 1], [0.82, 1], [0.94, 0.25], [1, 0]]);
		fade(0, 0, 0, h, [[0, 0], [0.05, 0.3], [0.14, 1], [1, 1]]);
		return canvas.toDataURL("image/webp", 0.9);
	};

	const preparePicture = async (saved) => {
		if (!saved?.src) return;
		const soft = read("soft", saved.clear ? "off" : "on") === "on" && !saved.moving;
		picture = { ...saved, soft, shown: soft ? await soften(saved.src) : saved.src };
	};

	const importFile = async (file) => {
		if (!file || !file.type.startsWith("image/") || file.size > 12e6) throw new Error("unsupported");
		const url = await new Promise((resolve, reject) => {
			const reader = new FileReader();
			reader.onload = () => resolve(reader.result);
			reader.onerror = () => reject(reader.error);
			reader.readAsDataURL(file);
		});
		const img = await loadImage(url);
		const saved = { src: url, ratio: Math.min(img.naturalWidth / img.naturalHeight, 1.4), moving: file.type === "image/gif", clear: false };
		if (!saved.moving) {
			const [canvas, g] = toCanvas(img, 1000);
			const { width: w, height: h } = canvas;
			const corners = [[0, 0], [w - 1, 0], [0, h >> 1], [w - 1, h >> 1]];
			saved.clear = corners.some(([x, y]) => g.getImageData(x, y, 1, 1).data[3] < 200);
			saved.src = canvas.toDataURL("image/webp", 0.92);
		}
		attempt(() => localStorage.removeItem("cosmic-violet:soft"));
		await store("readwrite", (files) => files.put(saved, "avatar"));
		await preparePicture(saved);
	};

	/* ---------- Settings panel ---------- */

	const button = (className, label, onClick) => {
		const el = make("button", className);
		el.type = "button";
		if (label) el.append(label);
		el.addEventListener("click", onClick);
		return el;
	};

	const gear = button("cv-gear", "", () => (panel ? closePanel() : openPanel()));
	gear.innerHTML = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M8 0l1.7 5.1L15 7l-5.300 1.900L8 14l-1.700-5.100L1 7l5.300-1.900zM13.500 10.500l.7 1.800 1.800.7-1.800.7-.7 1.800-.7-1.800-1.800-.7 1.800-.7z"/></svg>';
	gear.title = T.open;
	gear.setAttribute("aria-label", T.open);

	let panel = null;

	const chooser = make("input");
	chooser.type = "file";
	chooser.accept = "image/png,image/jpeg,image/webp,image/gif";
	chooser.addEventListener("change", async () => {
		const file = chooser.files[0];
		chooser.value = "";
		if (!file) return;
		try {
			await importFile(file);
			pick("custom");
		} catch {
			drawPanel(T.bad);
		}
	});

	const pick = (name) => {
		choice = name;
		save("avatar", name);
		showAvatar();
		drawPanel();
	};

	const drawPanel = (message) => {
		if (!panel) return;
		const focused = document.activeElement?.dataset?.cvKey;
		const tile = (name) => {
			const art = make("span", `cv-thumb cv-thumb-${name}`);
			if (name === "custom" && picture) art.style.backgroundImage = `url("${picture.shown}")`;
			const el = button("cv-tile", "", () => (name === "custom" && !picture ? chooser.click() : pick(name)));
			el.append(art, make("span", "", T[name]));
			el.setAttribute("role", "radio");
			el.setAttribute("aria-checked", String(choice === name));
			el.dataset.cvKey = name;
			return el;
		};
		const toggle = (label, on, key, apply) => {
			const el = button("cv-row", label, () => apply(!on));
			el.append(make("i", "cv-switch"));
			el.setAttribute("role", "switch");
			el.setAttribute("aria-checked", String(on));
			el.dataset.cvKey = key;
			return el;
		};

		const grid = make("div", "cv-grid", ...["none", ...Object.keys(AVATARS)].map(tile));
		if (grid.childElementCount === 4) grid.classList.add("cv-two");
		grid.setAttribute("role", "radiogroup");
		grid.setAttribute("aria-label", T.avatar);
		const close = button("cv-close", "×", closePanel);
		close.setAttribute("aria-label", T.close);
		const parts = [make("header", "", make("h2", "", T.avatar), close), grid];

		if (message) {
			const note = make("p", "cv-note", message);
			note.setAttribute("role", "alert");
			parts.push(note);
		}
		if (choice === "custom" && picture) {
			parts.push(button("cv-link", T.change, () => chooser.click()));
			if (!picture.moving)
				parts.push(
					toggle(T.soft, picture.soft, "soft", async (on) => {
						save("soft", on ? "on" : "off");
						await preparePicture(picture);
						showAvatar();
						drawPanel();
					})
				);
		}
		if (choice !== "none") {
			const sizes = make(
				"div",
				"cv-sizes",
				...["small", "medium", "large"].map((name) => {
					const el = button("", T[name], () => {
						size = name;
						save("size", name);
						layout();
						drawPanel();
					});
					el.setAttribute("role", "radio");
					el.setAttribute("aria-checked", String(size === name));
					el.dataset.cvKey = name;
					return el;
				})
			);
			sizes.setAttribute("role", "radiogroup");
			sizes.setAttribute("aria-label", T.size);
			parts.push(make("div", "cv-row", T.size, sizes));
		}
		parts.push(
			toggle(T.motion, motion, "motion", (on) => {
				motion = on;
				save("motion", on ? "on" : "off");
				update();
				drawPanel();
			})
		);
		panel.replaceChildren(...parts);
		if (focused) panel.querySelector(`[data-cv-key="${focused}"]`)?.focus();
	};

	const outside = (e) => {
		if (!panel.contains(e.target) && !gear.contains(e.target)) closePanel();
	};
	const openPanel = () => {
		panel = make("section");
		panel.id = "cv-panel";
		panel.setAttribute("role", "dialog");
		panel.setAttribute("aria-label", T.open);
		// Keys pressed here are for the panel, not Spotify's shortcuts.
		panel.addEventListener("keydown", (e) => {
			e.stopPropagation();
			if (e.key === "Escape") closePanel();
		});
		const r = gear.getBoundingClientRect();
		// Beside the library, so the avatar stays visible while choosing.
		panel.style.left = `${Math.max(12, Math.min(nav.getBoundingClientRect().right + 8, innerWidth - 352))}px`;
		panel.style.bottom = `${Math.max(12, innerHeight - r.bottom)}px`;
		document.body.append(panel);
		drawPanel();
		panel.querySelector('[aria-checked="true"]')?.focus({ preventScroll: true });
		gear.setAttribute("aria-expanded", "true");
		document.addEventListener("pointerdown", outside, true);
	};
	const closePanel = () => {
		document.removeEventListener("pointerdown", outside, true);
		panel?.remove();
		panel = null;
		gear.setAttribute("aria-expanded", "false");
		gear.focus({ preventScroll: true });
	};

	if (choice !== "none" && !AVATARS[choice]) choice = DEFAULT_AVATAR;

	/* ---------- Mounting ---------- */

	// The full-size now playing view covers the window, so the sky moves in there while it is open.
	const cinema = document.getElementsByClassName("xT1RZwPYcz7B6Ce7d5_5");
	const mount = () => {
		const host = cinema[0] || root;
		if (sky.parentNode !== host) host.prepend(sky);
		if (holder.parentNode !== nav) nav.append(holder);
		if (gear.parentNode !== nav) nav.append(gear);
	};
	setInterval(mount, 1000); // Spotify may rebuild these containers

	/* ---------- The timer ---------- */

	const tick = () => {
		const now = performance.now();
		ticks++;
		if (ticks % 15 === 0) {
			mount();
			playing = isPlaying();
		}
		if (ticks % 2 && !document.hasFocus()) return;
		const dt = Math.min(now - last, 120) / 1000;
		last = now;
		if (now < quietUntil) return;
		for (const a of live) if (a.playState === "paused") a.play();
		time += dt;

		// The stars move about one screen pixel per two ticks, so every second tick is enough.
		if (ticks % 2 === 0) {
			const c = Math.cos(time / 10);
			const s = Math.sin(time / 10);
			place(far, c * DRIFT_FAR, s * DRIFT_FAR);
			place(near, c * DRIFT_NEAR, s * DRIFT_NEAR);
		}
		if (time > nextComet) {
			comet();
			if (Math.random() < 0.4) setTimeout(comet, 320);
			nextComet = time + rand(1.8, 4.2);
		}
		if (nav.dataset.cvAvatar !== "on") return;

		// The avatar turns towards the pointer; after a while it returns to the front.
		if (now - mouse.moved < 6000) {
			const dx = mouse.x - box.x;
			const dy = mouse.y - box.y;
			const d = Math.hypot(dx, dy) || 1;
			const reach = Math.min(d / 220, 1);
			look.tx = (dx / d) * reach;
			look.ty = (dy / d) * reach;
		} else {
			look.tx = look.ty = 0;
		}
		look.x += (look.tx - look.x) * 0.12;
		look.y += (look.ty - look.y) * 0.12;
		beat += ((playing ? 1 : 0) - beat) * 0.05;
		avatar.update(box.u, Math.sin(time * 1.3));
	};

	const update = () => {
		const on = motion && !reduced.matches && !document.hidden;
		if (on && !timer) {
			last = performance.now();
			timer = setInterval(tick, FRAME);
		} else if (!on && timer) {
			clearInterval(timer);
			timer = 0;
			for (const a of [...live]) a.finish();
		}
	};

	/* ---------- Events ---------- */

	const passive = { passive: true, capture: true };
	addEventListener("wheel", () => {
		const now = performance.now();
		if (now >= quietUntil) for (const a of live) a.pause();
		quietUntil = now + 220;
	}, passive);
	addEventListener("pointermove", (e) => {
		mouse.x = e.clientX;
		mouse.y = e.clientY;
		mouse.moved = performance.now();
	}, passive);
	addEventListener("resize", layout, { passive: true });
	document.addEventListener("visibilitychange", update);
	reduced.addEventListener("change", update);
	new ResizeObserver(layout).observe(nav);

	holder.addEventListener("click", () => {
		if (!timer || !avatar || time < busyUntil) return;
		busyUntil = time + 3.2;
		avatar.react(true);
		shower(7);
	});

	/* ---------- Start ---------- */

	mount();
	if (choice !== "custom") showAvatar();
	update();
	store("readonly", (files) => files.get("avatar"))
		.then(preparePicture)
		.catch(() => {})
		.then(() => {
			if (choice === "custom") showAvatar();
		});

	let tries = 0;
	(function connect() {
		if (attempt(() => Spicetify.Player.origin._state && Spicetify.Player.addEventListener, false)) {
			attempt(() =>
				Spicetify.Player.addEventListener("songchange", () => {
					if (!timer) return;
					if (nav.dataset.cvAvatar === "on") avatar.react(false);
					comet();
				})
			);
		} else if (++tries < 120) setTimeout(connect, 500);
	})();
})();
