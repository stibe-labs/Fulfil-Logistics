/* ==========================================================================
   FULFIL EXPRESS LOGISTICS — CLIENT DATA STORE (Cloudflare KV + localStorage)
   Powers News, Quotes, Careers, and Applications across public & admin URLs
   ========================================================================== */

(function (global) {
  'use strict';

  const STORAGE_KEY = 'fulfil_express_admin_v1';

  const DEFAULT_DATA = {
    news: [
      {
        id: 'maersk',
        label: 'Article 01',
        date: 'Dec 09, 2025',
        title: 'Maersk report: Trade & logistics between Indian subcontinent and Middle East/Africa remains strong',
        summary:
          'As of August 2025, Maersk’s IMEA (India–Middle East–Africa) market update says demand for air-freight and overall logistics trade remains robust — especially owing to seasonal exports and e-commerce. Gulf (Middle East / UAE / GCC) remains a key destination.',
        image: 'assets/news-maersk.jpg',
        featured: true,
      },
      {
        id: 'gcc-fta',
        label: 'Article 02',
        date: 'Dec 09, 2025',
        title: 'The Ministry of Commerce & Industry, Government of India — India is pushing trade pacts / free-trade talks with GCC countries',
        summary:
          'As of late 2025, India is actively pursuing free-trade & economic cooperation agreements with Gulf / GCC nations (beyond existing ones) to deepen export/import ties, indicating more ease in shipments and trade flows between India and GCC.',
        image: 'assets/news-gcc.png',
        featured: true,
      },
      {
        id: 'gulftainer',
        label: 'Article 03',
        date: 'Dec 09, 2025',
        title: 'Gulftainer launches “India-Gulf Express (GIX)” maritime service',
        summary:
          'On October 31 2025, Gulftainer announced a new shipping/maritime link “India-Gulf Express (GIX)” — aimed at strengthening maritime bridge connections between western India and Gulf countries. This enhances logistics connectivity for exports/imports between India and the GCC region.',
        image: 'assets/news-gulftainer.jpg',
        featured: true,
      },
    ],
    careers: [
      {
        id: 'graphic-designer',
        dept: 'Creative & Media',
        title: 'Graphic Designer',
        hub: 'New Delhi',
        status: 'Open',
        bullets: [
          'Manage company social media',
          'Regularly keep updated',
          'Upload content (both Videos and Posters)',
          'Prepare poster ads',
          'Special Day Posters and Videos',
          'Promotional Contents & Creativity',
        ],
      },
      {
        id: 'customer-care',
        dept: 'Client Operations',
        title: 'Customer Care Executive',
        hub: 'Bangalore',
        status: 'Open',
        bullets: [
          'Language: Hindi, English',
          'Basic Computer Knowledge',
          'Freshers or Experienced',
        ],
      },
      {
        id: 'logistics-manager',
        dept: 'Management',
        title: 'Logistics Manager',
        hub: 'Cochin',
        status: 'Open',
        bullets: [
          'Logistics Manager',
          'Operations Manager',
          'Supply Chain Manager',
          'Distribution Manager',
          'Warehouse Manager',
          'Transportation Manager',
          'Shipping and Receiving Manager',
          'Fulfillment Manager',
          'Inventory Control Manager',
          'Procurement Manager',
        ],
      },
    ],
    quotes: [
      {
        id: 'q-101',
        name: 'Arjun Menon',
        phone: '+91 98470 11223',
        email: 'arjun.menon@malabarexports.in',
        subject: '20ft FCL Container — Cochin to Jebel Ali',
        message: 'Need weekly scheduled FCL ocean rates and customs clearance for garment cartons.',
        source: 'Home Page',
        status: 'New',
        createdAt: '2026-12-02 11:20',
      },
      {
        id: 'q-102',
        name: 'Faisal Al-Rashid',
        phone: '+971 50 482 9104',
        email: 'faisal@gulfindustrial.ae',
        subject: 'Priority Air Freight — Delhi to Riyadh',
        message: '420 kg commercial machinery spares requiring express customs clearance.',
        source: 'Contact Page',
        status: 'Quoted',
        createdAt: '2026-12-01 16:45',
      },
    ],
    applications: [
      {
        id: 'app-201',
        name: 'Neha Sharma',
        phone: '+91 98112 74509',
        role: 'Customer Care Executive',
        hub: 'New Delhi',
        note: '2 years in courier support desk, fluent in English & Hindi.',
        status: 'Shortlisted',
        createdAt: '2026-12-02 14:10',
      },
      {
        id: 'app-202',
        name: 'Rahul Nair',
        phone: '+91 97450 88321',
        role: 'Logistics Manager',
        hub: 'Cochin',
        note: '6 years GCC freight & warehouse supervisor experience.',
        status: 'New',
        createdAt: '2026-12-03 09:30',
      },
    ],
  };

  let remoteSupported = typeof global.fetch === 'function';

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function nowStamp() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function slugify(str) {
    return (
      String(str || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') || `item-${Date.now()}`
    );
  }

  function readState() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seeded = clone(DEFAULT_DATA);
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
        return seeded;
      }
      const parsed = JSON.parse(raw);
      return {
        news: Array.isArray(parsed.news) ? parsed.news : clone(DEFAULT_DATA.news),
        careers: Array.isArray(parsed.careers) ? parsed.careers : clone(DEFAULT_DATA.careers),
        quotes: Array.isArray(parsed.quotes) ? parsed.quotes : clone(DEFAULT_DATA.quotes),
        applications: Array.isArray(parsed.applications)
          ? parsed.applications
          : clone(DEFAULT_DATA.applications),
      };
    } catch (_) {
      return clone(DEFAULT_DATA);
    }
  }

  function writeLocalState(next) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      global.dispatchEvent(new CustomEvent('fulfil:store-updated', { detail: next }));
    } catch (_) {
      // Ignore storage quota errors cleanly
    }
    return next;
  }

  function syncRemoteKey(key, value) {
    if (!remoteSupported || typeof global.fetch !== 'function') return;
    global
      .fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ op: 'save_all', key, value }),
        keepalive: true,
      })
      .catch(() => {});
  }

  function appendRemoteItem(key, item, fallbackList) {
    if (!remoteSupported || typeof global.fetch !== 'function') return;
    global
      .fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ op: 'append', key, item, fallbackList }),
        keepalive: true,
      })
      .catch(() => {});
  }

  async function syncFromCloud(adminScope = false) {
    if (typeof global.fetch !== 'function') return null;
    try {
      const endpoint = adminScope ? '/api/store?scope=admin' : '/api/store';
      const res = await global.fetch(endpoint, { cache: 'no-store' });
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) {
        remoteSupported = false;
        return null;
      }
      remoteSupported = true;
      const remote = await res.json();
      const current = readState();
      const next = clone(current);
      let changed = false;

      ['news', 'careers', 'quotes', 'applications'].forEach((key) => {
        if (Array.isArray(remote[key])) {
          if (JSON.stringify(next[key]) !== JSON.stringify(remote[key])) {
            next[key] = remote[key];
            changed = true;
          }
        }
      });

      if (changed) writeLocalState(next);
      return next;
    } catch (_) {
      remoteSupported = false;
      return null;
    }
  }

  async function getAuthSession() {
    if (typeof global.fetch !== 'function') return { configured: false, authenticated: false };
    try {
      const res = await global.fetch('/api/auth/session', { cache: 'no-store' });
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) {
        return { configured: false, authenticated: false };
      }
      return await res.json();
    } catch (_) {
      return { configured: false, authenticated: false };
    }
  }

  async function loginAdmin(username, password) {
    const res = await global.fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(payload.error || 'Invalid credentials');
    }
    await syncFromCloud(true);
    return payload;
  }

  async function logoutAdmin() {
    try {
      await global.fetch('/api/auth/logout', { method: 'POST' });
    } catch (_) {}
  }

  function escapeHTML(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const FulfilStore = {
    STORAGE_KEY,
    escapeHTML,
    syncFromCloud,
    getAuthSession,
    loginAdmin,
    logoutAdmin,

    getAll() {
      return readState();
    },

    getNews() {
      return readState().news;
    },

    saveNews(item) {
      const state = readState();
      const id = item.id ? String(item.id) : `${slugify(item.title).slice(0, 28)}-${Date.now().toString(36)}`;
      const entry = {
        id,
        label: (item.label || 'News Update').trim(),
        date: (item.date || nowStamp().slice(0, 10)).trim(),
        title: (item.title || '').trim(),
        summary: (item.summary || '').trim(),
        image: (item.image || 'assets/news-maersk.jpg').trim(),
        featured: Boolean(item.featured),
      };
      const idx = state.news.findIndex((n) => n.id === id);
      if (idx >= 0) {
        state.news[idx] = entry;
      } else {
        state.news.unshift(entry);
      }
      writeLocalState(state);
      syncRemoteKey('news', state.news);
      return entry;
    },

    deleteNews(id) {
      const state = readState();
      state.news = state.news.filter((n) => n.id !== id);
      writeLocalState(state);
      syncRemoteKey('news', state.news);
    },

    getCareers(onlyOpen) {
      const list = readState().careers;
      return onlyOpen ? list.filter((c) => c.status !== 'Paused') : list;
    },

    saveCareer(item) {
      const state = readState();
      const id = item.id ? String(item.id) : `${slugify(item.title).slice(0, 28)}-${Date.now().toString(36)}`;
      const bullets = Array.isArray(item.bullets)
        ? item.bullets.map((b) => String(b).trim()).filter(Boolean)
        : String(item.bullets || '')
            .split(/\r?\n/)
            .map((b) => b.replace(/^[•\-*]\s*/, '').trim())
            .filter(Boolean);

      const entry = {
        id,
        dept: (item.dept || 'Operations').trim(),
        title: (item.title || '').trim(),
        hub: (item.hub || 'New Delhi').trim(),
        status: item.status === 'Paused' ? 'Paused' : 'Open',
        bullets,
      };
      const idx = state.careers.findIndex((c) => c.id === id);
      if (idx >= 0) {
        state.careers[idx] = entry;
      } else {
        state.careers.push(entry);
      }
      writeLocalState(state);
      syncRemoteKey('careers', state.careers);
      return entry;
    },

    deleteCareer(id) {
      const state = readState();
      state.careers = state.careers.filter((c) => c.id !== id);
      writeLocalState(state);
      syncRemoteKey('careers', state.careers);
    },

    getQuotes() {
      return readState().quotes;
    },

    addQuote(payload) {
      const state = readState();
      const entry = {
        id: `q-${Date.now().toString(36)}`,
        name: (payload.name || '').trim(),
        phone: (payload.phone || '').trim(),
        email: (payload.email || '').trim(),
        subject: (payload.subject || '').trim(),
        message: (payload.message || '').trim(),
        source: (payload.source || 'Website').trim(),
        status: 'New',
        createdAt: nowStamp(),
      };
      const fallbackBefore = clone(state.quotes);
      state.quotes.unshift(entry);
      writeLocalState(state);
      appendRemoteItem('quotes', entry, fallbackBefore);
      return entry;
    },

    updateQuoteStatus(id, status) {
      const state = readState();
      const item = state.quotes.find((q) => q.id === id);
      if (item) {
        item.status = status;
        writeLocalState(state);
        syncRemoteKey('quotes', state.quotes);
      }
    },

    deleteQuote(id) {
      const state = readState();
      state.quotes = state.quotes.filter((q) => q.id !== id);
      writeLocalState(state);
      syncRemoteKey('quotes', state.quotes);
    },

    getApplications() {
      return readState().applications;
    },

    addApplication(payload) {
      const state = readState();
      const entry = {
        id: `app-${Date.now().toString(36)}`,
        name: (payload.name || '').trim(),
        phone: (payload.phone || '').trim(),
        role: (payload.role || 'Open Role').trim(),
        hub: (payload.hub || 'New Delhi').trim(),
        note: (payload.note || '').trim(),
        status: 'New',
        createdAt: nowStamp(),
      };
      const fallbackBefore = clone(state.applications);
      state.applications.unshift(entry);
      writeLocalState(state);
      appendRemoteItem('applications', entry, fallbackBefore);
      return entry;
    },

    updateApplicationStatus(id, status) {
      const state = readState();
      const item = state.applications.find((a) => a.id === id);
      if (item) {
        item.status = status;
        writeLocalState(state);
        syncRemoteKey('applications', state.applications);
      }
    },

    deleteApplication(id) {
      const state = readState();
      state.applications = state.applications.filter((a) => a.id !== id);
      writeLocalState(state);
      syncRemoteKey('applications', state.applications);
    },

    resetDefaults() {
      const next = clone(DEFAULT_DATA);
      writeLocalState(next);
      ['news', 'careers', 'quotes', 'applications'].forEach((k) => syncRemoteKey(k, next[k]));
      return next;
    },
  };

  if (typeof global.document !== 'undefined') {
    syncFromCloud();
  }

  global.FulfilStore = FulfilStore;
})(window);
