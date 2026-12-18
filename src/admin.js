(function () {
  var $ = function (id) { return document.getElementById(id); };
  var app = $('app'), login = $('login');

  // ---------- shared helpers ----------
  function api(path, opts) {
    opts = opts || {};
    opts.headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    opts.credentials = 'same-origin';
    return fetch(path, opts).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.status === 401 && path.indexOf('/api/login') !== 0) showLogin();
        if (!r.ok) throw new Error(j.error || 'Request failed (' + r.status + ')');
        return j;
      });
    });
  }
  function say(el, msg, isErr) { el.textContent = msg; el.className = 'form-status' + (isErr ? ' error' : ''); }
  function fmt(d) { try { return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } }
  function toggle(el, hide) { el.classList.toggle('hidden', !!hide); }
  function slugify(s) { return s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80); }

  function showLogin() { toggle(login, false); toggle(app, true); window.scrollTo(0, 0); }
  function showApp() { toggle(login, true); toggle(app, false); }

  // ---------- tabs ----------
  var loaded = {};
  function tab(name) {
    ['messages', 'posts', 'products', 'company'].forEach(function (t) {
      $('tab-' + t).setAttribute('aria-selected', String(t === name));
      toggle($('view-' + t), t !== name);
    });
    if (name === 'messages') loadMessages();
    if (name === 'posts') loadPosts();
    if (name === 'products' || name === 'company') loadContent();
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-tab]'), function (b) {
    b.addEventListener('click', function () { tab(b.getAttribute('data-tab')); });
  });

  // ================= POSTS =================
  var current = null, slugTouched = false;
  var form = $('editor');

  function postsView(edit) { toggle($('posts-list-view'), edit); toggle($('posts-edit-view'), !edit); window.scrollTo(0, 0); }

  function loadPosts() {
    postsView(false);
    api('/api/posts').then(function (j) {
      var ul = $('post-list'); ul.innerHTML = '';
      toggle($('no-posts'), j.posts.length > 0);
      j.posts.forEach(function (p) {
        var li = document.createElement('li');
        var left = document.createElement('div');
        var line = document.createElement('div');
        var strong = document.createElement('strong'); strong.textContent = p.title;
        var tag = document.createElement('span'); tag.className = 'tag' + (p.published ? ' live' : ''); tag.textContent = p.published ? 'Published' : 'Draft';
        line.appendChild(strong); line.appendChild(tag);
        var small = document.createElement('small'); small.textContent = '/blog/' + p.slug + '  •  edited ' + fmt(p.updated_at);
        left.appendChild(line); left.appendChild(small);
        var b = document.createElement('button'); b.type = 'button'; b.className = 'btn small ghost'; b.textContent = 'Edit';
        b.addEventListener('click', function () { openPost(p.id); });
        li.appendChild(left); li.appendChild(b); ul.appendChild(li);
      });
    }).catch(function (e) { toggle($('no-posts'), false); $('no-posts').textContent = e.message; });
  }

  function fillPost(p) {
    current = p;
    form.title.value = p ? p.title : '';
    form.slug.value = p ? p.slug : '';
    form.excerpt.value = p ? (p.excerpt || '') : '';
    form.content.value = p ? p.content : '';
    form.published.checked = p ? !!p.published : false;
    slugTouched = !!p;
    toggle($('delete'), !p);
    var v = $('view-live'); toggle(v, !(p && p.published)); if (p) v.href = '/blog/' + p.slug;
    toggle($('preview'), true);
    say($('editor-status'), '', false);
    postsView(true);
  }
  function openPost(id) {
    if (!id) return fillPost(null);
    api('/api/posts?id=' + encodeURIComponent(id)).then(fillPost).catch(function (e) { alert(e.message); });
  }
  form.title.addEventListener('input', function () { if (!slugTouched) form.slug.value = slugify(form.title.value); });
  form.slug.addEventListener('input', function () { slugTouched = true; });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var body = JSON.stringify({ title: form.title.value, slug: form.slug.value, excerpt: form.excerpt.value, content: form.content.value, published: form.published.checked });
    var btn = $('save'); btn.disabled = true; say($('editor-status'), 'Saving...', false);
    var req = current ? api('/api/posts?id=' + current.id, { method: 'PUT', body: body }) : api('/api/posts', { method: 'POST', body: body });
    req.then(function (p) {
      current = p; form.slug.value = p.slug; toggle($('delete'), false);
      var v = $('view-live'); toggle(v, !p.published); v.href = '/blog/' + p.slug;
      say($('editor-status'), p.published ? 'Saved and published. It can take up to a minute to appear on the site.' : 'Saved as a draft. Only you can see it.', false);
    }).catch(function (err) { say($('editor-status'), err.message, true); })
      .then(function () { btn.disabled = false; });
  });
  $('preview-btn').addEventListener('click', function () {
    var box = $('preview');
    if (!box.classList.contains('hidden')) { toggle(box, true); return; }
    api('/api/posts', { method: 'POST', body: JSON.stringify({ action: 'preview', content: form.content.value }) })
      .then(function (j) { box.innerHTML = j.html || '<p>Nothing to preview yet.</p>'; toggle(box, false); })
      .catch(function (err) { say($('editor-status'), err.message, true); });
  });
  $('cancel').addEventListener('click', loadPosts);
  $('new-post').addEventListener('click', function () { openPost(null); });
  $('delete').addEventListener('click', function () {
    if (!current || !confirm('Delete this post permanently?')) return;
    api('/api/posts?id=' + current.id, { method: 'DELETE' }).then(loadPosts).catch(function (err) { say($('editor-status'), err.message, true); });
  });


  // ================= MESSAGES =================
  var currentMsg = null;
  function msgView(detail) { toggle($('messages-list-view'), detail); toggle($('message-detail-view'), !detail); window.scrollTo(0, 0); }
  function setBadge(n) { var c = $('msg-count'); c.textContent = n > 0 ? String(n) : ''; toggle(c, n <= 0); }
  function fmtTime(d) { try { return new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }

  function loadMessages() {
    msgView(false);
    return api('/api/messages').then(function (j) {
      setBadge(j.unread);
      var ul = $('message-list'); ul.innerHTML = '';
      toggle($('no-messages'), j.messages.length > 0);
      j.messages.forEach(function (m) {
        var li = document.createElement('li');
        var left = document.createElement('div');
        var line = document.createElement('div');
        var strong = document.createElement('strong'); strong.textContent = m.name; line.appendChild(strong);
        if (!m.read) { var t = document.createElement('span'); t.className = 'tag live'; t.textContent = 'New'; line.appendChild(t); }
        if (m.replied) { var r = document.createElement('span'); r.className = 'tag'; r.textContent = 'Replied'; line.appendChild(r); }
        var small = document.createElement('small');
        small.textContent = [m.country, m.company, fmtTime(m.created_at)].filter(Boolean).join('  •  ');
        var snippet = document.createElement('small'); snippet.textContent = m.message.length > 110 ? m.message.slice(0, 110) + '…' : m.message;
        left.appendChild(line); left.appendChild(small); left.appendChild(snippet);
        var b = document.createElement('button'); b.type = 'button'; b.className = 'btn small ghost'; b.textContent = 'Open'; b.setAttribute('aria-label', 'Open message from ' + m.name);
        b.addEventListener('click', function () { openMessage(m); });
        li.appendChild(left); li.appendChild(b); ul.appendChild(li);
      });
    }).catch(function (e) { toggle($('no-messages'), false); $('no-messages').textContent = e.message; });
  }

  function patchMsg(fields) {
    return api('/api/messages?id=' + currentMsg.id, { method: 'PATCH', body: JSON.stringify(fields) }).then(function (m) { currentMsg = m; syncMsgButtons(); return m; });
  }
  function syncMsgButtons() {
    $('msg-replied').textContent = currentMsg.replied ? 'Mark as not replied' : 'Mark as replied';
    toggle($('msg-unread'), !currentMsg.read);
  }
  function openMessage(m) {
    currentMsg = m;
    var meta = $('msg-meta'); meta.innerHTML = '';
    [['From', m.name], ['Email', m.email], ['Country', m.country], ['Company', m.company], ['Received', fmtTime(m.created_at)]].forEach(function (p) {
      if (!p[1]) return;
      var d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = p[0]; dd.textContent = p[1]; d.appendChild(dt); d.appendChild(dd); meta.appendChild(d);
    });
    $('msg-body').textContent = m.message;
    var subject = 'Re: your message to heviman', greeting = 'Hi ' + m.name.split(' ')[0] + ',\n\n';
    $('reply-gmail').href = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(m.email) + '&su=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(greeting);
    $('reply-mailto').href = 'mailto:' + encodeURIComponent(m.email).replace('%40', '@') + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(greeting);
    say($('msg-status'), '', false);
    syncMsgButtons();
    msgView(true);
    if (!m.read) patchMsg({ read: true }).then(function () { return api('/api/messages'); }).then(function (j) { setBadge(j.unread); }).catch(function () {});
  }
  $('msg-back').addEventListener('click', loadMessages);
  $('msg-replied').addEventListener('click', function () {
    patchMsg({ replied: !currentMsg.replied }).then(function () { say($('msg-status'), currentMsg.replied ? 'Marked as replied.' : 'Marked as not replied.', false); })
      .catch(function (e) { say($('msg-status'), e.message, true); });
  });
  $('msg-unread').addEventListener('click', function () {
    patchMsg({ read: false }).then(function () { say($('msg-status'), 'Marked as unread.', false); }).catch(function (e) { say($('msg-status'), e.message, true); });
  });
  $('msg-delete').addEventListener('click', function () {
    if (!currentMsg || !confirm('Delete this message permanently?')) return;
    api('/api/messages?id=' + currentMsg.id, { method: 'DELETE' }).then(loadMessages).catch(function (e) { say($('msg-status'), e.message, true); });
  });

  // ================= IMAGE UPLOAD (post editor) =================
  var input = $('image-input');
  function readBase64(blob) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(String(fr.result).split(',')[1] || ''); };
      fr.onerror = function () { reject(new Error('Could not read that file.')); };
      fr.readAsDataURL(blob);
    });
  }
  // Big photos are shrunk in the browser first (max 1600px wide) so uploads stay fast and under the size limit.
  function prepare(file) {
    var okTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (okTypes.indexOf(file.type) < 0) return Promise.reject(new Error(file.name + ': use a JPG, PNG, WebP or GIF image.'));
    if (file.size <= 1.5 * 1024 * 1024) return Promise.resolve(file);
    if (file.type === 'image/gif') return file.size <= 2.5 * 1024 * 1024 ? Promise.resolve(file) : Promise.reject(new Error(file.name + ': GIFs must be under 2.5 MB.'));
    return new Promise(function (resolve, reject) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var scale = Math.min(1, 1600 / img.width), c = document.createElement('canvas');
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        var ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { b && b.size <= 3 * 1024 * 1024 ? resolve(b) : reject(new Error(file.name + ': still too large after shrinking.')); }, 'image/jpeg', 0.85);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error(file.name + ': could not open this image.')); };
      img.src = url;
    });
  }
  function insertAtCursor(textarea, text) {
    var s = textarea.selectionStart == null ? textarea.value.length : textarea.selectionStart, e = textarea.selectionEnd == null ? s : textarea.selectionEnd;
    var before = textarea.value.slice(0, s), after = textarea.value.slice(e);
    var lead = before && !/\n\n$/.test(before) ? (/\n$/.test(before) ? '\n' : '\n\n') : '';
    textarea.value = before + lead + text + '\n\n' + after;
    var pos = (before + lead + text + '\n\n').length; textarea.focus(); textarea.setSelectionRange(pos, pos);
  }
  $('add-image').addEventListener('click', function () { input.click(); });
  input.addEventListener('change', function () {
    var files = Array.prototype.slice.call(input.files || []); input.value = '';
    var hint = $('image-hint'), btn = $('add-image'); if (!files.length) return;
    btn.disabled = true;
    files.reduce(function (chain, file, i) {
      return chain.then(function () {
        hint.textContent = 'Uploading ' + (i + 1) + ' of ' + files.length + '...'; hint.className = 'hint';
        return prepare(file).then(readBase64).then(function (b64) {
          return api('/api/upload', { method: 'POST', body: JSON.stringify({ filename: file.name, data: b64 }) });
        }).then(function (j) {
          var alt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/[\[\]]/g, '');
          insertAtCursor(form.content, '![' + alt + '](' + j.url + ')');
        });
      });
    }, Promise.resolve()).then(function () {
      hint.textContent = 'Image added. Change the text inside [ ] to describe the picture, then save the post.'; hint.className = 'hint';
    }).catch(function (err) { hint.textContent = err.message; hint.className = 'hint form-status error'; })
      .then(function () { btn.disabled = false; });
  });

  // ================= PRODUCTS + COMPANY =================
  var content = null;       // latest snapshot from the server
  var editingIndex = -1;    // -1 = adding a new product
  var pform = $('product-form'), cform = $('company-form');
  var pSlugTouched = false;

  function productsView(edit) { toggle($('products-list-view'), edit); toggle($('product-edit-view'), !edit); window.scrollTo(0, 0); }

  function apply(snapshot) {
    content = snapshot;
    renderProducts();
    fillCompany();
    toggle($('reset-products'), !content.custom.products);
    toggle($('company-reset'), !content.custom.site);
  }
  function loadContent() {
    return api('/api/content').then(apply).catch(function (e) {
      say($('products-status'), e.message, true); say($('company-status'), e.message, true);
    });
  }

  function renderProducts() {
    var ul = $('product-list'); ul.innerHTML = '';
    content.products.forEach(function (p, i) {
      var li = document.createElement('li');
      var left = document.createElement('div');
      var line = document.createElement('div');
      var strong = document.createElement('strong'); strong.textContent = p.name;
      var tag = document.createElement('span'); tag.className = 'tag' + (p.url ? ' live' : ''); tag.textContent = p.url ? 'Visit link' : 'In development';
      line.appendChild(strong); line.appendChild(tag);
      var small = document.createElement('small'); small.textContent = p.short;
      left.appendChild(line); left.appendChild(small);
      var side = document.createElement('div'); side.className = 'row-actions';
      function btn(label, aria, fn, disabled) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'btn small ghost'; b.textContent = label; b.setAttribute('aria-label', aria);
        b.disabled = !!disabled; b.addEventListener('click', fn); return b;
      }
      side.appendChild(btn('↑', 'Move ' + p.name + ' up', function () { move(i, -1); }, i === 0));
      side.appendChild(btn('↓', 'Move ' + p.name + ' down', function () { move(i, 1); }, i === content.products.length - 1));
      side.appendChild(btn('Edit', 'Edit ' + p.name, function () { openProduct(i); }));
      li.appendChild(left); li.appendChild(side); ul.appendChild(li);
    });
  }

  function saveProducts(list, okMessage, statusEl) {
    say(statusEl, 'Saving...', false);
    return api('/api/content?part=products', { method: 'PUT', body: JSON.stringify({ products: list }) })
      .then(function (snap) { apply(snap); say(statusEl, okMessage, false); return true; })
      .catch(function (err) { say(statusEl, err.message, true); return false; });
  }

  function move(i, dir) {
    var list = content.products.slice(); var j = i + dir;
    if (j < 0 || j >= list.length) return;
    var t = list[i]; list[i] = list[j]; list[j] = t;
    saveProducts(list, 'Order saved. It shows on the site within about a minute.', $('products-status'));
  }

  function openProduct(i) {
    editingIndex = i;
    var p = i >= 0 ? content.products[i] : { name: '', category: '', short: '', long: '', points: '', url: '', slug: '' };
    ['name', 'category', 'short', 'long', 'points', 'url', 'slug'].forEach(function (k) { pform[k].value = p[k] || ''; });
    pSlugTouched = i >= 0;
    toggle($('product-delete'), i < 0);
    say($('product-status'), '', false);
    productsView(true);
  }
  pform.name.addEventListener('input', function () { if (!pSlugTouched) pform.slug.value = slugify(pform.name.value); });
  pform.slug.addEventListener('input', function () { pSlugTouched = true; });

  pform.addEventListener('submit', function (e) {
    e.preventDefault();
    var item = {};
    ['name', 'category', 'short', 'long', 'points', 'url', 'slug'].forEach(function (k) { item[k] = pform[k].value; });
    var list = content.products.slice();
    if (editingIndex >= 0) list[editingIndex] = item; else list.push(item);
    var btn = $('product-save'); btn.disabled = true;
    saveProducts(list, 'Saved. It shows on the site within about a minute.', $('product-status')).then(function (ok) {
      btn.disabled = false;
      if (ok && editingIndex < 0) { editingIndex = content.products.length - 1; toggle($('product-delete'), false); }
    });
  });
  $('product-cancel').addEventListener('click', function () { productsView(false); say($('products-status'), '', false); });
  $('new-product').addEventListener('click', function () { openProduct(-1); });
  $('product-delete').addEventListener('click', function () {
    if (editingIndex < 0) return;
    var name = content.products[editingIndex].name;
    if (!confirm('Delete "' + name + '" from the site?')) return;
    var list = content.products.slice(); list.splice(editingIndex, 1);
    saveProducts(list, '"' + name + '" was removed.', $('product-status')).then(function (ok) { if (ok) { productsView(false); say($('products-status'), '"' + name + '" was removed.', false); } });
  });
  $('reset-products').addEventListener('click', function () {
    if (!confirm('Replace your product list with the original seven products? Your edits will be lost.')) return;
    say($('products-status'), 'Resetting...', false);
    api('/api/content?part=products', { method: 'DELETE' }).then(function (s) { apply(s); say($('products-status'), 'Back to the original list.', false); })
      .catch(function (err) { say($('products-status'), err.message, true); });
  });

  // ---------- company ----------
  var COMPANY_FIELDS = ['email', 'phone', 'whatsapp', 'city', 'region', 'country', 'mission', 'founderName', 'founderTitle', 'founderBio', 'youtube', 'tiktok', 'x'];
  function fillCompany() { COMPANY_FIELDS.forEach(function (k) { cform[k].value = content.site[k] || ''; }); }

  cform.addEventListener('submit', function (e) {
    e.preventDefault();
    var body = {}; COMPANY_FIELDS.forEach(function (k) { body[k] = cform[k].value; });
    var btn = $('company-save'); btn.disabled = true; say($('company-status'), 'Saving...', false);
    api('/api/content?part=site', { method: 'PUT', body: JSON.stringify(body) })
      .then(function (s) { apply(s); say($('company-status'), 'Saved. It shows on the site within about a minute.', false); })
      .catch(function (err) { say($('company-status'), err.message, true); })
      .then(function () { btn.disabled = false; });
  });
  $('company-reset').addEventListener('click', function () {
    if (!confirm('Go back to the original contact details, mission and founder text?')) return;
    api('/api/content?part=site', { method: 'DELETE' }).then(function (s) { apply(s); say($('company-status'), 'Back to the original details.', false); })
      .catch(function (err) { say($('company-status'), err.message, true); });
  });

  // ---------- sign in / out ----------
  function enter() {
    showApp();
    api('/api/messages').then(function (j) { setBadge(j.unread); tab(j.unread > 0 ? 'messages' : 'posts'); }).catch(function () { tab('posts'); });
  }
  $('logout').addEventListener('click', function () { api('/api/login', { method: 'DELETE' }).then(showLogin); });
  $('login-form').addEventListener('submit', function (e) {
    e.preventDefault();
    say($('login-status'), 'Checking...', false);
    api('/api/login', { method: 'POST', body: JSON.stringify({ email: e.target.email.value, password: e.target.password.value }) })
      .then(function () { e.target.reset(); say($('login-status'), '', false); enter(); })
      .catch(function (err) { say($('login-status'), err.message, true); });
  });

  api('/api/login').then(function (j) { if (j.admin) enter(); else showLogin(); }).catch(showLogin);
})();
