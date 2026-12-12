const overlay = document.getElementById("cameraOverlay");

// =========================
// Camera Overlay Controls
// =========================

function syncScannerStageActive(isActive) {
  const stage = document.querySelector(".scanner-stage");
  const stateText = document.getElementById("scannerStateText");
  if (stage) {
    stage.classList.toggle("is-active", isActive);
  }
  if (stateText) {
    stateText.textContent = isActive ? "Scanner Active" : "Scanner Ready";
  }
}

function openCameraOverlay() {
  if (overlay) {
    overlay.classList.add("show");
  }
  syncScannerStageActive(true);
}

function closeCameraOverlay() {
  if (overlay) {
    overlay.classList.remove("show");
  }
  syncScannerStageActive(false);
}

// =========================
// App UI Enhancements
// =========================

document.addEventListener("DOMContentLoaded", () => {
  const appFrame = document.getElementById("appFrame");
  const viewTabs = document.querySelectorAll(".view-tab[data-tab]");
  const scannerView = document.getElementById("scanner");
  const historyView = document.getElementById("history");
  const remainingView = document.getElementById("remaining");
  const backToScannerBtn = document.getElementById("backToScannerBtn");
  const returnScannerButtons = document.querySelectorAll("[data-return-scanner]");
  const lastScannedBtn = document.getElementById("lastScannedBtn");
  const brandLink = document.querySelector(".brand[data-nav='scanner']");

  const missionFileInput = document.getElementById("missionFile");
  const missionPill = document.getElementById("missionPill");
  const missionFileLabel = document.getElementById("missionFileLabel");
  const idleHintText = document.getElementById("idleHintText");

  const barcodeInput = document.getElementById("barcodeInput");
  const manualInputWrap = document.getElementById("manualInputWrap");
  const manualToggleBtn = document.getElementById("manualToggleBtn");
  const focusInputBtn = document.getElementById("focusInputBtn");
  const scanBtn = document.getElementById("scanBtn");

  const productCard = document.getElementById("productCard");
  const statusEl = document.getElementById("status");
  const statusBadgeIcon = document.getElementById("statusBadgeIcon");
  const matchTag = document.getElementById("matchTag");
  const productIdleState = document.getElementById("productIdleState");
  const notFoundBanner = document.getElementById("notFoundBanner");
  const notFoundTitle = document.getElementById("notFoundTitle");
  const notFoundSubtitle = document.getElementById("notFoundSubtitle");
  const alreadyScannedBanner = document.getElementById("alreadyScannedBanner");
  const productDetailsBody = document.getElementById("productDetailsBody");
  const itemCodeValue = document.getElementById("itemCodeValue");
  const productImageWrap = document.getElementById("productImageWrap");
  const productImage = document.getElementById("productImage");
  const productImageModal = document.getElementById("productImageModal");
  const enlargedProductImage = document.getElementById("enlargedProductImage");
  const closeProductImageModal = document.getElementById("closeProductImageModal");
  const productDetailsContent = document.querySelector(".product-details-content");
  const optionsBox = document.getElementById("optionsBox");
  const sizeOptions = document.getElementById("sizeOptions");

  const counterEl = document.getElementById("counter");
  const progressPercent = document.getElementById("progressPercent");

  const historyList = document.getElementById("historyList");
  const historyEmptyState = document.getElementById("historyEmptyState");
  const historyTabCount = document.getElementById("historyTabCount");
  const historySummaryText = document.getElementById("historySummaryText");
  const remainingGroups = document.getElementById("remainingGroups");
  const remainingEmptyState = document.getElementById("remainingEmptyState");
  const remainingSummaryText = document.getElementById("remainingSummaryText");
  const remainingTabCount = document.getElementById("remainingTabCount");

  const historyEntries = [];
  let isSyncingStatus = false;

  function openProductImageModal() {
    if (!productImage?.src || !enlargedProductImage || !productImageModal) return;
    enlargedProductImage.src = productImage.src;
    enlargedProductImage.alt = productImage.alt;
    productImageModal.hidden = false;
    document.body.classList.add("image-modal-open");
    closeProductImageModal?.focus();
  }

  function closeProductImageViewer() {
    if (!productImageModal || productImageModal.hidden) return;
    productImageModal.hidden = true;
    enlargedProductImage?.removeAttribute("src");
    document.body.classList.remove("image-modal-open");
    productImage?.focus();
  }

  productImage?.addEventListener("click", openProductImageModal);
  productImage?.setAttribute("tabindex", "0");
  productImage?.setAttribute("role", "button");
  productImage?.setAttribute("aria-label", "Enlarge product image");
  productImage?.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openProductImageModal();
    }
  });
  closeProductImageModal?.addEventListener("click", closeProductImageViewer);
  productImageModal?.addEventListener("click", (event) => {
    if (event.target === productImageModal) closeProductImageViewer();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeProductImageViewer();
  });

  const productImageCache = new Map();
  const productImageRequests = new Map();

  const ICONS = {
    idle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
    found: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="8.5 12.5 11 15 16 9.5"/></svg>`,
    notFound: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
    already: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  };

  // -------------------------
  // View Switching (Scanner / History / Remaining)
  // -------------------------
  function switchView(target) {
    const isScanner = target === "scanner";
    const isHistory = target === "history";
    const isRemaining = target === "remaining";
    if (appFrame) {
      appFrame.dataset.activeView = target;
    }

    viewTabs.forEach((tab) => {
      const active = tab.dataset.tab === target;
      tab.classList.toggle("active", active);
      if (active) {
        tab.setAttribute("aria-current", "page");
      } else {
        tab.removeAttribute("aria-current");
      }
    });

    if (scannerView && historyView && remainingView) {
      scannerView.hidden = !isScanner;
      scannerView.classList.toggle("active", isScanner);
      historyView.hidden = !isHistory;
      historyView.classList.toggle("active", isHistory);
      remainingView.hidden = !isRemaining;
      remainingView.classList.toggle("active", isRemaining);
    }
  }

  viewTabs.forEach((tab) => {
    tab.addEventListener("click", () => switchView(tab.dataset.tab));
  });

  backToScannerBtn?.addEventListener("click", () => switchView("scanner"));
  returnScannerButtons.forEach((button) => button.addEventListener("click", () => switchView("scanner")));
  lastScannedBtn?.addEventListener("click", () => switchView("history"));
  brandLink?.addEventListener("click", (e) => {
    e.preventDefault();
    switchView("scanner");
  });

  // -------------------------
  // Manual Input Focus Helpers
  // -------------------------
  function focusManualBarcodeInput() {
    if (!barcodeInput) return;
    if (manualInputWrap?.hidden) {
      manualInputWrap.hidden = false;
      manualToggleBtn?.setAttribute("aria-expanded", "true");
      manualToggleBtn?.setAttribute("aria-label", "Hide manual barcode input");
    }
    barcodeInput.focus();
    barcodeInput.select?.();
  }

  manualToggleBtn?.addEventListener("click", () => {
    if (!manualInputWrap) {
      focusManualBarcodeInput();
      return;
    }

    const shouldOpen = manualInputWrap.hidden;
    manualInputWrap.hidden = !shouldOpen;
    manualToggleBtn.setAttribute("aria-expanded", String(shouldOpen));
    manualToggleBtn.setAttribute("aria-label", shouldOpen ? "Hide manual barcode input" : "Show manual barcode input");

    if (shouldOpen) {
      focusManualBarcodeInput();
    }
  });
  focusInputBtn?.addEventListener("click", focusManualBarcodeInput);

  // -------------------------
  // Mission File Feedback & Counter Sync
  // -------------------------
  function nudgeMissionPill() {
    if (!missionPill || (window.missionMap && window.missionMap.size > 0)) return;
    missionPill.classList.remove("needs-file");
    void missionPill.offsetWidth;
    missionPill.classList.add("needs-file");
  }

  scanBtn?.addEventListener("click", () => {
    if (window.missionMap && window.missionMap.size === 0) {
      nudgeMissionPill();
    }
  });

  barcodeInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && window.missionMap && window.missionMap.size === 0) {
      nudgeMissionPill();
    }
  });

  function syncProgressPercent() {
    if (!progressPercent) return;
    const total = window.excelData ? window.excelData.length : 0;
    const text = counterEl ? counterEl.textContent : "0 / 0";
    const collectedCount = parseInt(text.split("/")[0], 10) || 0;
    const pct = total > 0 ? Math.round((collectedCount / total) * 100) : 0;
    progressPercent.textContent = `${pct}%`;
  }

  if (missionFileInput) {
    missionFileInput.addEventListener("change", () => {
      const file = missionFileInput.files && missionFileInput.files[0];
      if (!file) return;

      // excel.js parses asynchronously via FileReader; check shortly after load completes
      let attempts = 0;
      const poll = setInterval(() => {
        attempts++;
        if (window.missionMap && window.missionMap.size > 0 && window.excelData && window.excelData.length > 0) {
          clearInterval(poll);
          missionPill?.classList.remove("needs-file");
          missionPill?.classList.add("loaded");
          if (missionFileLabel) {
            missionFileLabel.textContent = file.name;
          }
          if (idleHintText) {
            idleHintText.textContent = "Mission loaded — scan a barcode or enter it manually.";
          }
          if (counterEl) {
            counterEl.textContent = `0 / ${window.excelData.length}`;
          }
          window.updateDashboard?.();
          renderRemaining();
          syncProgressPercent();
        } else if (attempts >= 30 || missionFileInput.value === "") {
          clearInterval(poll);
          if (missionFileInput.value === "") {
            missionPill?.classList.remove("loaded");
            if (missionFileLabel) missionFileLabel.textContent = "Load Mission";
          }
        }
      }, 80);
    });
  }

  // -------------------------
  // Product Card State & Feedback Sync
  // -------------------------
  function cleanStatusLabel(raw) {
    return String(raw || "")
      .replace(/^[🟢🔴🟡✅\s]+/u, "")
      .trim() || "Ready";
  }

  function checkAllSizesCollected() {
    if (!sizeOptions) return false;
    const btns = sizeOptions.querySelectorAll(".size-btn");
    if (btns.length === 0) return false;
    return Array.from(btns).every((btn) => btn.classList.contains("collected"));
  }

  function syncProductImage() {
    if (!productImage || !productImageWrap || !productDetailsContent || !itemCodeValue) return;

    const itemCode = itemCodeValue.textContent.trim();
    const hideProductImage = () => {
      productImage.onload = null;
      productImage.onerror = null;
      productImage.removeAttribute("src");
      productImageWrap.hidden = true;
      productDetailsContent.classList.remove("has-product-image");
    };

    if (!itemCode || itemCode === "-----") {
      hideProductImage();
      return;
    }

    if (productImageCache.has(itemCode)) {
      const imageUrl = productImageCache.get(itemCode);
      if (imageUrl) {
        if (productImage.dataset.source === imageUrl && productImage.complete && productImage.naturalWidth > 0) {
          productImageWrap.hidden = false;
          productDetailsContent.classList.add("has-product-image");
          return;
        }
        loadProductImage(imageUrl, itemCode);
      } else {
        hideProductImage();
      }
      return;
    }

    hideProductImage();
    if (productImageRequests.has(itemCode)) return;

    const request = fetch(`/api/product-image?code=${encodeURIComponent(itemCode)}`)
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        const imageUrl = data && data.itemCode === itemCode && typeof data.imageUrl === "string"
          ? data.imageUrl
          : "";
        productImageCache.set(itemCode, imageUrl);
        if (itemCodeValue.textContent.trim() === itemCode && imageUrl) {
          loadProductImage(imageUrl, itemCode);
        }
      })
      .catch(() => productImageCache.set(itemCode, ""))
      .finally(() => productImageRequests.delete(itemCode));
    productImageRequests.set(itemCode, request);
  }

  function loadProductImage(imageUrl, itemCode) {
    productImageWrap.hidden = true;
    productDetailsContent.classList.remove("has-product-image");
    productImage.dataset.source = imageUrl;
    productImage.alt = `MINI TOWNTEAM product ${itemCode}`;
    productImage.onload = () => {
      if (itemCodeValue.textContent.trim() !== itemCode) return;
      productImageWrap.hidden = false;
      productDetailsContent.classList.add("has-product-image");
    };
    productImage.onerror = () => {
      productImageCache.set(itemCode, "");
      productImageWrap.hidden = true;
      productDetailsContent.classList.remove("has-product-image");
    };
    productImage.src = imageUrl;
  }

  window.showCatalogProductPreview = function (itemCode) {
    const normalizedCode = String(itemCode || "").trim().toUpperCase();
    if (!window.barcodeMap) return false;

    const variants = Array.from(window.barcodeMap.values()).filter(
      (product) => String(product.itemCode || "").trim().toUpperCase() === normalizedCode
    );
    if (variants.length === 0) return false;

    const colors = [...new Set(variants.map((product) => product.color).filter(Boolean))];
    const sizes = [...new Set(variants.map((product) => product.size).filter(Boolean))];

    window.productImagePreviewOnly = true;
    itemCodeValue.textContent = normalizedCode;
    document.getElementById("colorValue").textContent = colors.join(", ") || "-----";
    document.getElementById("sizeValue").textContent = sizes.join(", ") || "-----";
    optionsBox.style.display = "none";
    statusEl.className = "";
    statusEl.textContent = "🟡 CATALOG PREVIEW";
    renderProductCardState();
    return true;
  };

  window.clearCatalogProductPreview = function () {
    if (!window.productImagePreviewOnly) return;
    window.productImagePreviewOnly = false;
    itemCodeValue.textContent = "-----";
    document.getElementById("colorValue").textContent = "-----";
    document.getElementById("sizeValue").textContent = "-----";
    optionsBox.style.display = "none";
    statusEl.className = "";
    statusEl.textContent = "🟡 Ready";
    renderProductCardState();
  };

  function renderProductCardState() {
    if (!productCard || !statusEl) return;

    syncProductImage();

    const rawText = statusEl.textContent || "";
    const cls = statusEl.className || "";
    const hasLookup =
      itemCodeValue &&
      itemCodeValue.textContent.trim() !== "" &&
      itemCodeValue.textContent.trim() !== "-----" &&
      optionsBox &&
      (optionsBox.style.display !== "none" || window.productImagePreviewOnly === true);

    const allCollected = hasLookup && checkAllSizesCollected();
    const isFound = cls.includes("found");
    const isNotFound = cls.includes("not-found");
    const isCollectedMsg = rawText.includes("Collected");

    // Clean leading emoji from status text without triggering infinite observer loops
    const cleaned = cleanStatusLabel(rawText);
    const displayLabel =
      isFound && !isCollectedMsg && cleaned.toUpperCase() === "FOUND"
        ? "ITEM FOUND"
        : cleaned;

    if (statusEl.textContent !== displayLabel) {
      isSyncingStatus = true;
      statusEl.textContent = displayLabel;
      isSyncingStatus = false;
    }

    if (isNotFound) {
      productCard.dataset.state = "not-found";
      if (statusBadgeIcon) statusBadgeIcon.innerHTML = ICONS.notFound;
      if (matchTag) {
        matchTag.hidden = false;
        matchTag.textContent = rawText.includes("BARCODE") ? "Unmatched" : "Not in Mission";
      }
      if (notFoundTitle) {
        notFoundTitle.textContent = rawText.includes("BARCODE")
          ? "Barcode Not Found"
          : "Item Not in Mission";
      }
      if (notFoundSubtitle) {
        notFoundSubtitle.textContent = rawText.includes("BARCODE")
          ? "Barcode not recognized in the master product database."
          : "This product is not included in the loaded mission file.";
      }
      if (productIdleState) productIdleState.hidden = true;
      if (notFoundBanner) notFoundBanner.hidden = false;
      if (alreadyScannedBanner) alreadyScannedBanner.hidden = true;
      if (productDetailsBody) productDetailsBody.hidden = true;
      return;
    }

    if (allCollected && !isCollectedMsg) {
      productCard.dataset.state = "already";
      if (statusBadgeIcon) statusBadgeIcon.innerHTML = ICONS.already;
      if (matchTag) {
        matchTag.hidden = false;
        matchTag.textContent = "Already Scanned";
      }
      if (productIdleState) productIdleState.hidden = true;
      if (notFoundBanner) notFoundBanner.hidden = true;
      if (alreadyScannedBanner) alreadyScannedBanner.hidden = false;
      if (productDetailsBody) productDetailsBody.hidden = false;
      return;
    }

    if (isFound || hasLookup) {
      productCard.dataset.state = isFound ? "found" : "idle";
      if (statusBadgeIcon) {
        statusBadgeIcon.innerHTML = isFound ? ICONS.found : ICONS.idle;
      }
      if (matchTag) {
        const isCatalogPreview = window.productImagePreviewOnly === true;
        matchTag.hidden = !isFound && !isCatalogPreview;
        if (isCatalogPreview) {
          matchTag.textContent = "Catalog preview";
        } else if (isFound) {
          matchTag.textContent = isCollectedMsg ? "Collected" : "Matched";
        }
      }
      if (productIdleState) productIdleState.hidden = true;
      if (notFoundBanner) notFoundBanner.hidden = true;
      if (alreadyScannedBanner) alreadyScannedBanner.hidden = true;
      if (productDetailsBody) productDetailsBody.hidden = false;
      return;
    }

    // Default idle state: never show ITEM FOUND or product info
    productCard.dataset.state = "idle";
    if (statusBadgeIcon) statusBadgeIcon.innerHTML = ICONS.idle;
    if (matchTag) matchTag.hidden = true;
    if (productIdleState) productIdleState.hidden = false;
    if (notFoundBanner) notFoundBanner.hidden = true;
    if (alreadyScannedBanner) alreadyScannedBanner.hidden = true;
    if (productDetailsBody) productDetailsBody.hidden = true;
  }

  if (statusEl) {
    const statusObserver = new MutationObserver(() => {
      if (isSyncingStatus) return;
      renderProductCardState();
    });
    statusObserver.observe(statusEl, {
      childList: true,
      characterData: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class"],
    });
  }

  if (sizeOptions) {
    const sizeObserver = new MutationObserver(() => {
      renderProductCardState();
    });
    sizeObserver.observe(sizeOptions, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class"],
    });
  }

  // -------------------------
  // Counter Bump & History Recording
  // -------------------------
  if (counterEl) {
    const counterObserver = new MutationObserver(() => {
      syncProgressPercent();
      counterEl.classList.remove("counter-bump");
      void counterEl.offsetWidth;
      counterEl.classList.add("counter-bump");
      setTimeout(() => counterEl.classList.remove("counter-bump"), 240);
    });
    counterObserver.observe(counterEl, { childList: true, characterData: true, subtree: true });
  }

  const origUpdateDashboard = window.updateDashboard;
  if (typeof origUpdateDashboard === "function") {
    window.updateDashboard = function (...args) {
      origUpdateDashboard.apply(this, args);
      syncProgressPercent();
      renderRemaining();
    };
  }

  function renderRemaining() {
    if (!remainingGroups || !remainingEmptyState) return;

    const missionItems = Array.isArray(window.missionItems) ? window.missionItems : [];
    const remainingItems = missionItems
      .map((item) => ({
        item,
        quantity: Math.max(0, Number(item.requiredQty || 0) - Number(item.scannedQty || 0)),
      }))
      .filter((entry) => entry.quantity > 0);
    const totalRemaining = remainingItems.reduce((sum, entry) => sum + entry.quantity, 0);
    const groups = new Map();

    remainingItems.forEach((entry) => {
      const itemCode = String(entry.item.itemCode || "").trim();
      const groupMatch = itemCode.match(/^[A-Za-z]+/);
      const groupName = (groupMatch ? groupMatch[0] : itemCode || "Other").toUpperCase();
      if (!groups.has(groupName)) groups.set(groupName, []);
      groups.get(groupName).push(entry);
    });

    if (remainingTabCount) {
      remainingTabCount.hidden = totalRemaining === 0;
      remainingTabCount.textContent = String(totalRemaining);
    }

    if (remainingSummaryText) {
      if (missionItems.length === 0) {
        remainingSummaryText.textContent = "Load a mission to see remaining quantities by product group.";
      } else if (totalRemaining === 0) {
        remainingSummaryText.textContent = "Mission complete — no items remaining.";
      } else {
        remainingSummaryText.textContent = `${totalRemaining} piece${totalRemaining === 1 ? "" : "s"} remaining across ${groups.size} product group${groups.size === 1 ? "" : "s"}.`;
      }
    }

    if (remainingItems.length === 0) {
      remainingGroups.replaceChildren();
      remainingGroups.hidden = true;
      remainingEmptyState.hidden = false;
      const heading = remainingEmptyState.querySelector("h3");
      const message = remainingEmptyState.querySelector("p");
      if (missionItems.length === 0) {
        if (heading) heading.textContent = "No mission loaded";
        if (message) message.textContent = "Load a mission file to view remaining items.";
      } else {
        if (heading) heading.textContent = "Mission complete";
        if (message) message.textContent = "All required pieces have been scanned.";
      }
      return;
    }

    remainingEmptyState.hidden = true;
    remainingGroups.hidden = false;
    const fragment = document.createDocumentFragment();
    [...groups.entries()]
      .map(([name, entries]) => ({
        name,
        entries: entries.sort((a, b) =>
          String(a.item.itemCode).localeCompare(String(b.item.itemCode)) ||
          String(a.item.color).localeCompare(String(b.item.color)) ||
          String(a.item.size).localeCompare(String(b.item.size))
        ),
        quantity: entries.reduce((sum, entry) => sum + entry.quantity, 0),
      }))
      .sort((a, b) => a.name.localeCompare(b.name))
      .forEach((group) => {
        const details = document.createElement("details");
        details.className = "remaining-group";

        const summary = document.createElement("summary");
        summary.className = "remaining-group-summary";

        const info = document.createElement("span");
        info.className = "remaining-group-info";
        const name = document.createElement("strong");
        name.textContent = group.name;
        const meta = document.createElement("span");
        meta.textContent = `${group.entries.length} remaining variant${group.entries.length === 1 ? "" : "s"}`;
        info.append(name, meta);

        const quantity = document.createElement("span");
        quantity.className = "remaining-group-quantity";
        quantity.textContent = `${group.quantity} left`;
        summary.append(info, quantity);
        details.appendChild(summary);

        const list = document.createElement("ul");
        list.className = "remaining-item-list";
        group.entries.forEach(({ item, quantity: itemQuantity }) => {
          const row = document.createElement("li");
          row.className = "remaining-item-row";
          const itemInfo = document.createElement("span");
          itemInfo.className = "remaining-item-info";
          const code = document.createElement("strong");
          code.textContent = item.itemCode || "-----";
          const variant = document.createElement("span");
          variant.textContent = [item.color, item.size, item.to ? `To: ${item.to}` : ""]
            .filter(Boolean)
            .join(" · ");
          itemInfo.append(code, variant);
          const count = document.createElement("span");
          count.className = "remaining-item-quantity";
          count.textContent = `× ${itemQuantity}`;
          row.append(itemInfo, count);
          list.appendChild(row);
        });
        details.appendChild(list);
        fragment.appendChild(details);
      });
    remainingGroups.replaceChildren(fragment);
  }

  function renderHistoryList() {
    if (!historyList || !historyEmptyState) return;
    if (historyEntries.length === 0) {
      historyList.hidden = true;
      historyEmptyState.hidden = false;
      if (historyTabCount) historyTabCount.hidden = true;
      return;
    }

    historyEmptyState.hidden = true;
    historyList.hidden = false;

    if (historyTabCount) {
      historyTabCount.hidden = false;
      historyTabCount.textContent = String(historyEntries.length);
    }

    if (historySummaryText) {
      historySummaryText.textContent = `${historyEntries.length} item${historyEntries.length === 1 ? "" : "s"} confirmed in this session.`;
    }

    const fragment = document.createDocumentFragment();
    historyEntries.forEach((entry) => {
      const li = document.createElement("li");
      li.className = "history-item";
      li.innerHTML = `
        <div class="history-item-main">
          <span class="history-item-badge" aria-hidden="true">${ICONS.found}</span>
          <div class="history-item-info">
            <div class="history-item-code"></div>
            <div class="history-item-sub"></div>
          </div>
        </div>
        <span class="history-item-time"></span>
      `;
      li.querySelector(".history-item-code").textContent = entry.itemCode;
      li.querySelector(".history-item-sub").textContent = entry.details;
      li.querySelector(".history-item-time").textContent = entry.time;
      fragment.appendChild(li);
    });

    historyList.replaceChildren(fragment);
  }

  const origUpdateLastScanned = window.updateLastScanned;
  if (typeof origUpdateLastScanned === "function") {
    window.updateLastScanned = function (text, ...rest) {
      origUpdateLastScanned.call(this, text, ...rest);

      const clean = String(text || "").trim();
      if (clean && clean !== "-----") {
        const knownCode = itemCodeValue?.textContent?.trim();
        const colorEl = document.getElementById("colorValue");
        const knownColor = colorEl?.textContent?.trim();

        let itemCode = clean;
        let details = "Confirmed item";

        if (knownCode && knownCode !== "-----" && knownColor && knownColor !== "-----") {
          const prefix = `${knownCode}-${knownColor}-`;
          if (clean.startsWith(prefix)) {
            itemCode = knownCode;
            const size = clean.slice(prefix.length);
            details = `Color: ${knownColor} · Size: ${size}`;
          }
        } else {
          const parts = clean.split("-");
          if (parts.length >= 3) {
            itemCode = parts.slice(0, -2).join("-");
            details = `Color: ${parts[parts.length - 2]} · Size: ${parts[parts.length - 1]}`;
          }
        }

        const time = new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        });

        historyEntries.unshift({ itemCode, details, time });
        renderHistoryList();
      }
    };
  }

  // Initial state render
  renderProductCardState();
  syncProgressPercent();
  renderHistoryList();
  renderRemaining();
});
