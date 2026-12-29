(() => {
  const { SITE_CONFIG, CATEGORIES, PRODUCTS, FAQ_ITEMS, buildWhatsAppUrl } = window.ComerBemData;

  /* ==========================================================================
     State
     ========================================================================== */
  const state = {
    activeCategory: 'todos',
    toastTimer: null,
  };

  /* ==========================================================================
     DOM References
     ========================================================================== */
  const els = {
    header: document.getElementById('site-header'),
    filterGroup: document.getElementById('category-filters'),
    productGrid: document.getElementById('product-grid'),
    catalogCount: document.getElementById('catalog-count'),
    faqList: document.getElementById('faq-list'),
    productDialog: document.getElementById('product-dialog'),
    modalB2bBtn: document.getElementById('modal-b2b-btn'),
    videoDialog: document.getElementById('video-dialog'),
    videoDialogPlayer: document.getElementById('video-dialog-player'),
    openVideoBtn: document.getElementById('open-video-modal'),
    mobileMenuBtn: document.getElementById('mobile-menu-trigger'),
    mobileNavDialog: document.getElementById('mobile-nav-dialog'),
    b2bForm: document.getElementById('b2b-form'),
    toast: document.getElementById('toast-status'),
    whatsappFab: document.getElementById('whatsapp-fab'),
    liveRegion: document.getElementById('sr-live-region'),
  };

  /* ==========================================================================
     Utilities
     ========================================================================== */
  function announce(text) {
    if (els.liveRegion) {
      els.liveRegion.textContent = '';
      requestAnimationFrame(() => {
        els.liveRegion.textContent = text;
      });
    }
  }

  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.classList.add('is-visible');
    announce(message);
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      els.toast.classList.remove('is-visible');
    }, 2600);
  }

  function syncBrandLinks() {
    document.querySelectorAll('[data-instagram-link]').forEach((link) => {
      link.href = SITE_CONFIG.instagramUrl;
    });
    document.querySelectorAll('[data-instagram-handle]').forEach((el) => {
      el.textContent = SITE_CONFIG.instagramHandle;
    });
    document.querySelectorAll('[data-whatsapp-direct]').forEach((link) => {
      const preset = link.getAttribute('data-whatsapp-msg') ||
        `Olá, ${SITE_CONFIG.brandName}! Gostaria de conhecer mais sobre as refeições e condições comerciais.`;
      link.href = buildWhatsAppUrl(preset);
    });
  }

  /* ==========================================================================
     Light-Dismiss Fallback for <dialog closedby="any">
     ========================================================================== */
  function setupDialogLightDismissFallback() {
    if ('closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutside(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e, dialog)) {
          dialog.close();
        }
        pressedOutside = false;
      });
    });
  }

  /* ==========================================================================
     Catalog Filters & Rendering (Showcase + Direct Contact)
     ========================================================================== */
  function renderFilters() {
    if (!els.filterGroup) return;
    els.filterGroup.innerHTML = '';

    for (const cat of CATEGORIES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter-pill';
      btn.dataset.category = cat.id;
      btn.setAttribute('aria-pressed', String(cat.id === state.activeCategory));
      btn.textContent = cat.label;
      btn.addEventListener('click', () => {
        state.activeCategory = cat.id;
        renderFilters();
        renderProducts();
      });
      els.filterGroup.appendChild(btn);
    }
  }

  function renderProducts() {
    if (!els.productGrid) return;
    const filtered = state.activeCategory === 'todos'
      ? PRODUCTS
      : PRODUCTS.filter((p) => p.categories.includes(state.activeCategory));

    els.productGrid.innerHTML = '';

    for (const product of filtered) {
      const li = document.createElement('li');
      li.className = 'product-card';

      const waUrl = buildWhatsAppUrl(
        `Olá, ${SITE_CONFIG.brandName}! Gostaria de mais informações sobre *${product.name} (${product.weight})*.`
      );

      li.innerHTML = `
        <div class="product-card__media">
          <img
            src="${product.image}"
            alt="${product.alt}"
            width="${product.width}"
            height="${product.height}"
            loading="lazy"
            style="--crop-pos: ${product.cropPosition};"
          >
          <div class="product-card__badges">
            <span class="chip chip--${product.badgeTone}">${product.badge}</span>
            <span class="chip chip--weight">${product.weight}</span>
          </div>
        </div>
        <div class="product-card__body">
          <span class="product-card__line">${product.line}</span>
          <h3 class="product-card__title">${product.name}</h3>
          <p class="product-card__desc">${product.shortDesc}</p>
          <div class="product-card__actions">
            <button
              type="button"
              class="btn btn--outline btn--sm"
              data-action="details"
              data-id="${product.id}"
              aria-label="Ver detalhes de ${product.name}"
            >
              Ver Detalhes
            </button>
            <a
              class="btn btn--primary btn--sm"
              href="${waUrl}"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Entrar em contato sobre ${product.name} no WhatsApp"
            >
              Consultar
            </a>
          </div>
        </div>
      `;

      els.productGrid.appendChild(li);
    }

    if (els.catalogCount) {
      const label = filtered.length === 1 ? '1 opção disponível' : `${filtered.length} opções disponíveis`;
      els.catalogCount.textContent = label;
      announce(`Exibindo ${label}`);
    }
  }

  /* ==========================================================================
     Product Detail Modal (<dialog>)
     ========================================================================== */
  function openProductModal(productId) {
    const product = PRODUCTS.find((p) => p.id === productId);
    if (!product || !els.productDialog) return;

    const modalImg = document.getElementById('modal-product-img');
    const modalLine = document.getElementById('modal-product-line');
    const modalTitle = document.getElementById('modal-product-title');
    const modalDesc = document.getElementById('modal-product-desc');
    const modalIngredients = document.getElementById('modal-product-ingredients');
    const modalPrep = document.getElementById('modal-product-prep');
    const modalStorage = document.getElementById('modal-product-storage');
    const modalWaBtn = document.getElementById('modal-wa-btn');

    modalImg.src = product.image;
    modalImg.alt = product.alt;
    modalImg.style.setProperty('--crop-pos', product.cropPosition);
    modalLine.textContent = `${product.line} • ${product.weight}`;
    modalTitle.textContent = product.name;
    modalDesc.textContent = product.shortDesc;

    modalIngredients.innerHTML = product.ingredients
      .map((ing) => `<li>${ing}</li>`)
      .join('');

    modalPrep.textContent = product.prepTime;
    modalStorage.textContent = product.storage;

    modalWaBtn.href = buildWhatsAppUrl(
      `Olá, ${SITE_CONFIG.brandName}! Tenho interesse no produto *${product.name} (${product.weight})*. Pode me passar mais informações?`
    );

    els.productDialog.showModal();
  }

  /* ==========================================================================
     FAQ Native Exclusive Accordion
     ========================================================================== */
  function renderFaq() {
    if (!els.faqList) return;
    els.faqList.innerHTML = FAQ_ITEMS.map(
      (item, idx) => `
        <details class="faq-item" name="faq" ${idx === 0 ? 'open' : ''}>
          <summary>${item.q}</summary>
          <div class="faq-item__content">
            <p>${item.a}</p>
          </div>
        </details>
      `
    ).join('');
  }

  /* ==========================================================================
     B2B Wholesale Form Handler
     ========================================================================== */
  function setupB2BForm() {
    if (!els.b2bForm) return;

    els.b2bForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!els.b2bForm.reportValidity()) return;

      const formData = new FormData(els.b2bForm);
      const name = String(formData.get('name') || '').trim();
      const company = String(formData.get('company') || '').trim();
      const businessType = String(formData.get('businessType') || '').trim();
      const city = String(formData.get('city') || '').trim();
      const volume = String(formData.get('volume') || '').trim();
      const notes = String(formData.get('notes') || '').trim();

      const msg = [
        `Olá, *${SITE_CONFIG.brandName}*! Tenho interesse em ser parceiro/revendedor:`,
        '',
        `*Contato:* ${name}`,
        `*Empresa:* ${company}`,
        `*Segmento:* ${businessType}`,
        `*Cidade/UF:* ${city}`,
        `*Volume estimado:* ${volume}`,
        notes ? `*Observações:* ${notes}` : '',
        '',
        'Poderia enviar a tabela comercial e condições de distribuição?',
      ]
        .filter(Boolean)
        .join('\n');

      window.open(buildWhatsAppUrl(msg), '_blank', 'noopener,noreferrer');
      showToast('Redirecionando sua solicitação comercial para o WhatsApp...');
    });
  }

  /* ==========================================================================
     Scroll Reveals & Sticky Header
     ========================================================================== */
  function setupScrollEffects() {
    const onScroll = () => {
      if (els.header) {
        els.header.classList.toggle('is-scrolled', window.scrollY > 24);
      }
      if (els.whatsappFab) {
        els.whatsappFab.classList.toggle('is-visible', window.scrollY > 360);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-in'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );

    document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
  }

  /* ==========================================================================
     Event Wiring
     ========================================================================== */
  function bindEvents() {
    els.productGrid?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action="details"]');
      if (!btn) return;
      openProductModal(btn.dataset.id);
    });

    els.modalB2bBtn?.addEventListener('click', () => {
      els.productDialog?.close();
    });

    els.openVideoBtn?.addEventListener('click', () => {
      if (!els.videoDialog) return;
      els.videoDialog.showModal();
      els.videoDialogPlayer?.play().catch(() => {});
    });

    els.videoDialog?.addEventListener('close', () => {
      els.videoDialogPlayer?.pause();
      els.videoDialog.returnValue = '';
    });

    els.productDialog?.addEventListener('close', () => {
      els.productDialog.returnValue = '';
    });

    els.mobileMenuBtn?.addEventListener('click', () => {
      els.mobileNavDialog?.showModal();
    });

    els.mobileNavDialog?.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        els.mobileNavDialog.close();
      });
    });
  }

  /* ==========================================================================
     Init
     ========================================================================== */
  function init() {
    syncBrandLinks();
    renderFilters();
    renderProducts();
    renderFaq();
    setupDialogLightDismissFallback();
    setupB2BForm();
    setupScrollEffects();
    bindEvents();
  }

  init();
})();
