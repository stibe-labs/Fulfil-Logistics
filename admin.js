/* ==========================================================================
   FULFIL EXPRESS LOGISTICS — ADMIN DASHBOARD CONTROLLER
   ========================================================================== */

(function () {
  'use strict';

  const Store = window.FulfilStore;
  if (!Store) return;

  const esc = Store.escapeHTML;

  // Mobile Menu Drawer
  const menuBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  if (menuBtn && mobileDrawer) {
    menuBtn.addEventListener('click', () => {
      const open = mobileDrawer.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
  }

  const toastEl = document.getElementById('adminToast');
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-highlight');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove('is-highlight'), 2400);
  }

  // Tabs
  const tabBtns = Array.from(document.querySelectorAll('[data-admin-tab]'));
  const panels = {
    quotes: document.getElementById('panel-quotes'),
    news: document.getElementById('panel-news'),
    careers: document.getElementById('panel-careers'),
    applications: document.getElementById('panel-applications'),
  };

  function switchTab(name) {
    tabBtns.forEach((btn) => {
      const active = btn.dataset.adminTab === name;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    Object.entries(panels).forEach(([key, el]) => {
      if (el) el.classList.toggle('is-active', key === name);
    });
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.adminTab));
  });

  // KPIs
  function renderKpis() {
    const data = Store.getAll();
    const newQuotes = data.quotes.filter((q) => q.status === 'New').length;
    const featuredNews = data.news.filter((n) => n.featured).length;
    const openCareers = data.careers.filter((c) => c.status !== 'Paused').length;
    const newApps = data.applications.filter((a) => a.status === 'New').length;

    document.getElementById('kpiQuotes').textContent = String(data.quotes.length);
    document.getElementById('kpiQuotesSub').textContent = `Quote Enquiries (${newQuotes} New)`;
    document.getElementById('kpiNews').textContent = String(data.news.length);
    document.getElementById('kpiNewsSub').textContent = `News Articles (${featuredNews} Featured)`;
    document.getElementById('kpiCareers').textContent = String(openCareers);
    document.getElementById('kpiCareersSub').textContent = `Open Roles (${data.careers.length} Total)`;
    document.getElementById('kpiApps').textContent = String(data.applications.length);
    document.getElementById('kpiAppsSub').textContent = `Applications (${newApps} New)`;

    document.getElementById('tabQuotesMeta').textContent = `${data.quotes.length} Enquiries`;
    document.getElementById('tabNewsMeta').textContent = `${data.news.length} Articles`;
    document.getElementById('tabCareersMeta').textContent = `${data.careers.length} Roles`;
    document.getElementById('tabAppsMeta').textContent = `${data.applications.length} Candidates`;
  }

  // CSV Export Helper
  function downloadCSV(filename, headers, rows) {
    const csvCell = (val) => `"${String(val == null ? '' : val).replace(/"/g, '""')}"`;
    const lines = [headers.map(csvCell).join(',')].concat(
      rows.map((r) => r.map(csvCell).join(','))
    );
    const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // ========================================================================
  // 1. QUOTES INBOX
  // ========================================================================
  const quoteSearchEl = document.getElementById('quoteSearch');
  const quoteFilterStatusEl = document.getElementById('quoteFilterStatus');
  const quotesListEl = document.getElementById('quotesList');

  function renderQuotes() {
    if (!quotesListEl) return;
    const query = (quoteSearchEl.value || '').trim().toLowerCase();
    const statusFilter = quoteFilterStatusEl.value || 'All';

    const list = Store.getQuotes().filter((q) => {
      if (statusFilter !== 'All' && q.status !== statusFilter) return false;
      if (!query) return true;
      return `${q.name} ${q.email} ${q.phone} ${q.subject} ${q.message}`.toLowerCase().includes(query);
    });

    if (list.length === 0) {
      quotesListEl.innerHTML = `<div class="admin-empty">No quote enquiries match this filter. Submissions from Home and Contact forms appear here automatically.</div>`;
      return;
    }

    const statuses = ['New', 'Contacted', 'Quoted', 'Closed'];
    quotesListEl.innerHTML = list
      .map(
        (q) => `
      <article class="admin-row-card" data-quote-id="${esc(q.id)}">
        <div class="admin-row-main">
          <div class="admin-row-meta">
            <span class="admin-badge admin-badge--${esc(q.status.toLowerCase())}">${esc(q.status)}</span>
            <span class="cell-num">${esc(q.source)} &bull; ${esc(q.createdAt)}</span>
          </div>
          <h3 class="admin-row-title">${esc(q.subject || 'Cargo Quote Enquiry')}</h3>
          <p class="admin-row-sub">
            <strong>${esc(q.name)}</strong> &bull;
            <a href="mailto:${esc(q.email)}">${esc(q.email)}</a> &bull;
            <a href="tel:${esc(q.phone)}">${esc(q.phone)}</a>
          </p>
          ${q.message ? `<p class="admin-row-note">${esc(q.message)}</p>` : ''}
        </div>
        <div class="admin-row-actions">
          <select class="field-control admin-inline-select" data-quote-status="${esc(q.id)}" aria-label="Update quote status">
            ${statuses
              .map((s) => `<option value="${s}"${s === q.status ? ' selected' : ''}>${s}</option>`)
              .join('')}
          </select>
          <button class="admin-btn-ghost" type="button" data-quote-delete="${esc(q.id)}">Delete</button>
        </div>
      </article>`
      )
      .join('');
  }

  quotesListEl.addEventListener('change', (e) => {
    const sel = e.target.closest('[data-quote-status]');
    if (!sel) return;
    Store.updateQuoteStatus(sel.dataset.quoteStatus, sel.value);
    renderAll();
    showToast(`Quote marked as ${sel.value}.`);
  });

  quotesListEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-quote-delete]');
    if (!btn) return;
    Store.deleteQuote(btn.dataset.quoteDelete);
    renderAll();
    showToast('Quote enquiry removed.');
  });

  quoteSearchEl.addEventListener('input', renderQuotes);
  quoteFilterStatusEl.addEventListener('change', renderQuotes);

  document.getElementById('exportQuotesBtn').addEventListener('click', () => {
    const rows = Store.getQuotes().map((q) => [
      q.createdAt, q.status, q.source, q.name, q.email, q.phone, q.subject, q.message,
    ]);
    downloadCSV('fulfil-quotes.csv', ['Date', 'Status', 'Source', 'Name', 'Email', 'Phone', 'Subject', 'Message'], rows);
    showToast('Exported quotes CSV.');
  });

  // ========================================================================
  // 2. NEWS & UPDATES MANAGER
  // ========================================================================
  const newsForm = document.getElementById('newsEditorForm');
  const newsEditId = document.getElementById('newsEditId');
  const newsFormMode = document.getElementById('newsFormMode');
  const newsCancelEditBtn = document.getElementById('newsCancelEditBtn');
  const newsLabelInput = document.getElementById('newsLabelInput');
  const newsDateInput = document.getElementById('newsDateInput');
  const newsTitleInput = document.getElementById('newsTitleInput');
  const newsSummaryInput = document.getElementById('newsSummaryInput');
  const newsImgPreset = document.getElementById('newsImgPreset');
  const newsImgFile = document.getElementById('newsImgFile');
  const newsImgUrl = document.getElementById('newsImgUrl');
  const newsFeaturedInput = document.getElementById('newsFeaturedInput');
  const newsSaveBtn = document.getElementById('newsSaveBtn');
  const newsAdminList = document.getElementById('newsAdminList');

  function formatTodayLabel() {
    return new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    });
  }

  function resetNewsForm() {
    newsEditId.value = '';
    newsFormMode.textContent = 'Add News Article';
    newsSaveBtn.innerHTML = 'Publish Article <span aria-hidden="true">&rarr;</span>';
    newsCancelEditBtn.hidden = true;
    newsLabelInput.value = `Article ${String(Store.getNews().length + 1).padStart(2, '0')}`;
    newsDateInput.value = formatTodayLabel();
    newsTitleInput.value = '';
    newsSummaryInput.value = '';
    newsImgPreset.value = 'assets/news-maersk.jpg';
    newsImgUrl.value = 'assets/news-maersk.jpg';
    newsImgFile.value = '';
    newsFeaturedInput.checked = true;
  }

  newsImgPreset.addEventListener('change', () => {
    newsImgUrl.value = newsImgPreset.value;
  });

  newsImgFile.addEventListener('change', () => {
    const file = newsImgFile.files && newsImgFile.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 900;
        const scale = Math.min(1, maxW / Math.max(1, img.width));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        newsImgUrl.value = canvas.toDataURL('image/jpeg', 0.8);
        showToast('Uploaded & optimized article image.');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  newsCancelEditBtn.addEventListener('click', resetNewsForm);

  newsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const saved = Store.saveNews({
      id: newsEditId.value || undefined,
      label: newsLabelInput.value,
      date: newsDateInput.value,
      title: newsTitleInput.value,
      summary: newsSummaryInput.value,
      image: newsImgUrl.value || newsImgPreset.value,
      featured: newsFeaturedInput.checked,
    });
    const wasEdit = Boolean(newsEditId.value);
    resetNewsForm();
    renderAll();
    showToast(wasEdit ? `Updated "${saved.title.slice(0, 32)}..."` : 'Published new article to News & Homepage.');
  });

  function renderNewsList() {
    if (!newsAdminList) return;
    const list = Store.getNews();
    if (list.length === 0) {
      newsAdminList.innerHTML = `<div class="admin-empty">No news articles yet. Publish one using the form.</div>`;
      return;
    }

    newsAdminList.innerHTML = list
      .map(
        (n) => `
      <article class="admin-row-card">
        <img class="admin-thumb" src="${esc(n.image)}" alt="" />
        <div class="admin-row-main">
          <div class="admin-row-meta">
            ${n.featured ? '<span class="admin-badge admin-badge--quoted">Homepage Top 3</span>' : '<span class="admin-badge admin-badge--closed">News Only</span>'}
            <span class="cell-num">${esc(n.label)} &bull; ${esc(n.date)}</span>
          </div>
          <h3 class="admin-row-title">${esc(n.title)}</h3>
          <p class="admin-row-note">${esc(n.summary)}</p>
        </div>
        <div class="admin-row-actions">
          <button class="admin-btn-dark" type="button" data-news-edit="${esc(n.id)}">Edit</button>
          <button class="admin-btn-ghost" type="button" data-news-delete="${esc(n.id)}">Delete</button>
        </div>
      </article>`
      )
      .join('');
  }

  newsAdminList.addEventListener('click', (e) => {
    const editBtn = e.target.closest('[data-news-edit]');
    if (editBtn) {
      const item = Store.getNews().find((n) => n.id === editBtn.dataset.newsEdit);
      if (!item) return;
      newsEditId.value = item.id;
      newsFormMode.textContent = 'Edit News Article';
      newsSaveBtn.innerHTML = 'Save Changes <span aria-hidden="true">&rarr;</span>';
      newsCancelEditBtn.hidden = false;
      newsLabelInput.value = item.label;
      newsDateInput.value = item.date;
      newsTitleInput.value = item.title;
      newsSummaryInput.value = item.summary;
      newsImgUrl.value = item.image;
      newsFeaturedInput.checked = Boolean(item.featured);
      newsForm.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }

    const delBtn = e.target.closest('[data-news-delete]');
    if (delBtn) {
      Store.deleteNews(delBtn.dataset.newsDelete);
      if (newsEditId.value === delBtn.dataset.newsDelete) resetNewsForm();
      renderAll();
      showToast('Article deleted.');
    }
  });

  // ========================================================================
  // 3. CAREERS MANAGER (UPLOAD NEW & EDIT CAREERS)
  // ========================================================================
  const careerForm = document.getElementById('careerEditorForm');
  const careerEditId = document.getElementById('careerEditId');
  const careerFormMode = document.getElementById('careerFormMode');
  const careerCancelEditBtn = document.getElementById('careerCancelEditBtn');
  const careerTitleInput = document.getElementById('careerTitleInput');
  const careerDeptInput = document.getElementById('careerDeptInput');
  const careerHubInput = document.getElementById('careerHubInput');
  const careerStatusInput = document.getElementById('careerStatusInput');
  const careerBulletsInput = document.getElementById('careerBulletsInput');
  const careerSaveBtn = document.getElementById('careerSaveBtn');
  const careersAdminList = document.getElementById('careersAdminList');

  function resetCareerForm() {
    careerEditId.value = '';
    careerFormMode.textContent = 'Upload New Career';
    careerSaveBtn.innerHTML = 'Upload Career <span aria-hidden="true">&rarr;</span>';
    careerCancelEditBtn.hidden = true;
    careerTitleInput.value = '';
    careerDeptInput.value = 'Logistics Operations';
    careerHubInput.value = 'New Delhi';
    careerStatusInput.value = 'Open';
    careerBulletsInput.value = '';
  }

  careerCancelEditBtn.addEventListener('click', resetCareerForm);

  careerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const saved = Store.saveCareer({
      id: careerEditId.value || undefined,
      title: careerTitleInput.value,
      dept: careerDeptInput.value,
      hub: careerHubInput.value,
      status: careerStatusInput.value,
      bullets: careerBulletsInput.value,
    });
    const wasEdit = Boolean(careerEditId.value);
    resetCareerForm();
    renderAll();
    showToast(wasEdit ? `Updated role "${saved.title}".` : `Uploaded new role "${saved.title}".`);
  });

  function renderCareersList() {
    if (!careersAdminList) return;
    const list = Store.getCareers(false);
    if (list.length === 0) {
      careersAdminList.innerHTML = `<div class="admin-empty">No career postings yet. Upload a role on the left.</div>`;
      return;
    }

    careersAdminList.innerHTML = list
      .map(
        (c, i) => `
      <article class="admin-row-card">
        <div class="admin-row-main">
          <div class="admin-row-meta">
            <span class="admin-badge ${c.status === 'Open' ? 'admin-badge--quoted' : 'admin-badge--closed'}">${esc(c.status)}</span>
            <span class="cell-num">${String(i + 1).padStart(2, '0')} / ${esc(c.dept)} &bull; ${esc(c.hub)}</span>
          </div>
          <h3 class="admin-row-title">${esc(c.title)}</h3>
          <p class="admin-row-note">${c.bullets.length} requirement items: ${esc(c.bullets.slice(0, 3).join(' · '))}${c.bullets.length > 3 ? '…' : ''}</p>
        </div>
        <div class="admin-row-actions">
          <button class="admin-btn-dark" type="button" data-career-edit="${esc(c.id)}">Edit</button>
          <button class="admin-btn-ghost" type="button" data-career-toggle="${esc(c.id)}">${c.status === 'Open' ? 'Pause' : 'Reopen'}</button>
          <button class="admin-btn-ghost" type="button" data-career-delete="${esc(c.id)}">Delete</button>
        </div>
      </article>`
      )
      .join('');
  }

  careersAdminList.addEventListener('click', (e) => {
    const editBtn = e.target.closest('[data-career-edit]');
    if (editBtn) {
      const item = Store.getCareers(false).find((c) => c.id === editBtn.dataset.careerEdit);
      if (!item) return;
      careerEditId.value = item.id;
      careerFormMode.textContent = `Edit Career — ${item.title}`;
      careerSaveBtn.innerHTML = 'Save Career <span aria-hidden="true">&rarr;</span>';
      careerCancelEditBtn.hidden = false;
      careerTitleInput.value = item.title;
      careerDeptInput.value = item.dept;
      careerHubInput.value = item.hub;
      careerStatusInput.value = item.status;
      careerBulletsInput.value = (item.bullets || []).join('\n');
      careerForm.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }

    const toggleBtn = e.target.closest('[data-career-toggle]');
    if (toggleBtn) {
      const item = Store.getCareers(false).find((c) => c.id === toggleBtn.dataset.careerToggle);
      if (!item) return;
      Store.saveCareer({
        ...item,
        status: item.status === 'Open' ? 'Paused' : 'Open',
      });
      renderAll();
      showToast(`${item.title} marked ${item.status === 'Open' ? 'Paused' : 'Open'}.`);
      return;
    }

    const delBtn = e.target.closest('[data-career-delete]');
    if (delBtn) {
      Store.deleteCareer(delBtn.dataset.careerDelete);
      if (careerEditId.value === delBtn.dataset.careerDelete) resetCareerForm();
      renderAll();
      showToast('Career posting deleted.');
    }
  });

  // ========================================================================
  // 4. CAREER APPLICATIONS INBOX
  // ========================================================================
  const appSearchEl = document.getElementById('appSearch');
  const appFilterRoleEl = document.getElementById('appFilterRole');
  const appFilterStatusEl = document.getElementById('appFilterStatus');
  const appsListEl = document.getElementById('appsList');

  function syncAppRoleFilter() {
    const prev = appFilterRoleEl.value || 'All';
    const roles = new Set();
    Store.getCareers(false).forEach((c) => roles.add(c.title));
    Store.getApplications().forEach((a) => roles.add(a.role));

    appFilterRoleEl.innerHTML = `<option value="All">All Positions</option>` +
      Array.from(roles)
        .map((r) => `<option value="${esc(r)}">${esc(r)}</option>`)
        .join('');
    if (Array.from(roles).includes(prev) || prev === 'All') {
      appFilterRoleEl.value = prev;
    }
  }

  function renderApplications() {
    if (!appsListEl) return;
    const query = (appSearchEl.value || '').trim().toLowerCase();
    const roleFilter = appFilterRoleEl.value || 'All';
    const statusFilter = appFilterStatusEl.value || 'All';

    const list = Store.getApplications().filter((a) => {
      if (roleFilter !== 'All' && a.role !== roleFilter) return false;
      if (statusFilter !== 'All' && a.status !== statusFilter) return false;
      if (!query) return true;
      return `${a.name} ${a.phone} ${a.role} ${a.hub} ${a.note}`.toLowerCase().includes(query);
    });

    if (list.length === 0) {
      appsListEl.innerHTML = `<div class="admin-empty">No career applications match this filter. Submissions from Careers page appear here automatically.</div>`;
      return;
    }

    const appStatuses = ['New', 'Shortlisted', 'Interview', 'Hired', 'Rejected'];
    appsListEl.innerHTML = list
      .map(
        (a) => `
      <article class="admin-row-card">
        <div class="admin-row-main">
          <div class="admin-row-meta">
            <span class="admin-badge admin-badge--${esc(a.status.toLowerCase())}">${esc(a.status)}</span>
            <span class="cell-num">${esc(a.role)} &bull; ${esc(a.hub)} &bull; ${esc(a.createdAt)}</span>
          </div>
          <h3 class="admin-row-title">${esc(a.name)}</h3>
          <p class="admin-row-sub">Contact: <strong>${esc(a.phone)}</strong></p>
          ${a.note ? `<p class="admin-row-note">${esc(a.note)}</p>` : ''}
        </div>
        <div class="admin-row-actions">
          <select class="field-control admin-inline-select" data-app-status="${esc(a.id)}" aria-label="Update candidate status">
            ${appStatuses
              .map((s) => `<option value="${s}"${s === a.status ? ' selected' : ''}>${s}</option>`)
              .join('')}
          </select>
          <button class="admin-btn-ghost" type="button" data-app-delete="${esc(a.id)}">Delete</button>
        </div>
      </article>`
      )
      .join('');
  }

  appsListEl.addEventListener('change', (e) => {
    const sel = e.target.closest('[data-app-status]');
    if (!sel) return;
    Store.updateApplicationStatus(sel.dataset.appStatus, sel.value);
    renderAll();
    showToast(`Candidate status updated to ${sel.value}.`);
  });

  appsListEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-app-delete]');
    if (!btn) return;
    Store.deleteApplication(btn.dataset.appDelete);
    renderAll();
    showToast('Application removed.');
  });

  appSearchEl.addEventListener('input', renderApplications);
  appFilterRoleEl.addEventListener('change', renderApplications);
  appFilterStatusEl.addEventListener('change', renderApplications);

  document.getElementById('exportAppsBtn').addEventListener('click', () => {
    const rows = Store.getApplications().map((a) => [
      a.createdAt, a.status, a.role, a.hub, a.name, a.phone, a.note,
    ]);
    downloadCSV('fulfil-applications.csv', ['Date', 'Status', 'Role', 'Hub', 'Candidate', 'Contact', 'Notes'], rows);
    showToast('Exported applications CSV.');
  });

  // Reset Demo Data
  document.getElementById('adminResetBtn').addEventListener('click', () => {
    Store.resetDefaults();
    resetNewsForm();
    resetCareerForm();
    renderAll();
    showToast('Restored default demo news, careers, quotes, and applications.');
  });

  // Resolve public-site links when hosted on standalone admin origin
  if (window.location.hostname.endsWith('.workers.dev')) {
    document.querySelectorAll('[data-public-link]').forEach((a) => {
      const raw = a.getAttribute('href') || 'index.html';
      const cleanPath = raw === 'index.html' ? '' : raw.replace('.html', '');
      a.setAttribute('href', `${Store.PUBLIC_SITE_ORIGIN}/${cleanPath}`);
    });
    const brandLink = document.querySelector('.nav-brand');
    if (brandLink) brandLink.setAttribute('href', '/');
  }

  // Sync Now + Focus Auto-Refresh + Live Cross-Tab Sync
  const refreshBtn = document.getElementById('adminRefreshBtn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', async () => {
      await Store.syncFromCloud();
      renderAll();
      showToast('Synced latest Quotes, News, Careers & Applications.');
    });
  }

  window.addEventListener('focus', () => {
    Store.syncFromCloud();
  });

  window.addEventListener('storage', (e) => {
    if (e.key === Store.STORAGE_KEY) renderAll();
  });

  window.addEventListener('fulfil:store-updated', () => {
    renderAll();
  });

  function renderAll() {
    renderKpis();
    renderQuotes();
    renderNewsList();
    renderCareersList();
    syncAppRoleFilter();
    renderApplications();
  }

  resetNewsForm();
  resetCareerForm();
  renderAll();
})();
