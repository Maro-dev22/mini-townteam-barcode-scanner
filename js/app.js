const barcodeInput = document.getElementById("barcodeInput");

const statusText = document.getElementById("status");
const counterText = document.getElementById("counter");

const itemCodeValue = document.getElementById("itemCodeValue");
const colorValue = document.getElementById("colorValue");
const sizeValue = document.getElementById("sizeValue");
const toValue = document.getElementById("toValue");
const optionsBox = document.getElementById("optionsBox");
const colorOptions = document.getElementById("colorOptions");
const sizeOptions = document.getElementById("sizeOptions");
const confirmBtn = document.getElementById("confirmBtn");

let selectedCount = 0;
let currentResults = [];
let currentColor = "";

let collected = 0;

function normalizeStr(val) {
    return String(val ?? "").trim().toLowerCase();
}

function findMissionItems(code) {
    if (!code) return [];
    const norm = normalizeStr(code);
    return window.missionMap.get(norm) || window.missionMap.get(code) || [];
}

function findExactVariant(missionItems, itemCode, color, size) {
    if (!missionItems || !Array.isArray(missionItems)) return null;
    const normCode = normalizeStr(itemCode);
    const normColor = normalizeStr(color);
    const normSize = normalizeStr(size);

    return missionItems.find(item => {
        const itemCodeMatch = !normCode || normalizeStr(item.itemCode) === normCode;
        const colorMatch = normalizeStr(item.color) === normColor;
        const sizeMatch = normalizeStr(item.size) === normSize;
        return itemCodeMatch && colorMatch && sizeMatch;
    }) || null;
}

// =========================
// Dashboard & Progress UI
// =========================
window.updateDashboard = function() {
    const total = window.missionTotalRequired || (window.excelData ? window.excelData.length : 0);
    const remaining = Math.max(0, total - collected);

    const progressBar = document.getElementById("progressBar");
    const remainingCounter = document.getElementById("remainingCounter");
    const totalCounter = document.getElementById("totalCounter");

    if (remainingCounter) remainingCounter.textContent = `Remaining: ${remaining}`;
    if (totalCounter) totalCounter.textContent = `Total: ${total}`;

    if (progressBar) {
        const percent = total > 0 ? (collected / total) * 100 : 0;
        progressBar.style.width = `${percent}%`;
    }
};

window.resetMissionProgress = function() {
    collected = 0;
    selectedCount = 0;
    currentResults = [];
    currentColor = "";
    if (counterText) counterText.textContent = `0 / ${window.missionTotalRequired || 0}`;
    if (itemCodeValue) itemCodeValue.textContent = "-----";
    if (colorValue) colorValue.textContent = "-----";
    if (sizeValue) sizeValue.textContent = "-----";
    if (toValue) toValue.textContent = "-----";
    window.updateDashboard();
};

window.updateLastScanned = function(text) {
    const lastScanned = document.getElementById("lastScannedItem");
    if (lastScanned) {
        lastScanned.textContent = text;
    }
};

// =========================
// Status Function
// =========================
function setStatus(message, className) {
    if (statusText) {
        statusText.textContent = message;
        statusText.className = className;
    }
}

window.setStatus = setStatus;

// =========================
// Barcode Input
// =========================
if (barcodeInput) {
    barcodeInput.addEventListener("keydown", function (e) {

        if (e.key === "Enter") {

            searchBarcode(barcodeInput.value);

        }

    });
}

// =========================
// Search Function
// =========================
window.searchBarcode = function (barcode) {

    barcode = String(barcode).trim();

    if (barcode === "") return;

    if (window.barcodeMap.size === 0) {

        alert("Please upload Database first.");

        return;

    }

    if (window.missionMap.size === 0) {

        alert("Please upload Mission file first.");

        return;

    }

    let itemCode = null;
    const product = window.barcodeMap.get(barcode);

    if (product) {
        itemCode = product.itemCode;
    } else {
        const directItems = findMissionItems(barcode);
        if (directItems.length > 0) {
            itemCode = barcode;
        }
    }

    if (!itemCode) {

        if (itemCodeValue) itemCodeValue.textContent = "-----";
        if (colorValue) colorValue.textContent = "-----";
        if (sizeValue) sizeValue.textContent = "-----";
        if (toValue) toValue.textContent = "-----";

        if (optionsBox) optionsBox.style.display = "none";

        setStatus("🔴 BARCODE NOT FOUND", "not-found");
        window.onScanError?.();

        if (barcodeInput) {
            barcodeInput.value = "";
            barcodeInput.focus();
        }

        return;

    }

    const missionItems = findMissionItems(itemCode);

    if (!missionItems || missionItems.length === 0) {

        if (itemCodeValue) itemCodeValue.textContent = "-----";
        if (colorValue) colorValue.textContent = "-----";
        if (sizeValue) sizeValue.textContent = "-----";
        if (toValue) toValue.textContent = "-----";

        if (optionsBox) optionsBox.style.display = "none";

        setStatus("🔴 NOT FOUND", "not-found");
        window.onScanError?.();

        if (barcodeInput) {
            barcodeInput.value = "";
            barcodeInput.focus();
        }

        return;

    }

    currentResults = missionItems;

    if (colorOptions) colorOptions.innerHTML = "";
    if (sizeOptions) sizeOptions.innerHTML = "";

    if (optionsBox) optionsBox.style.display = "block";

    // When scanned via product barcode, exact Item Code + Color + Size are all known!
    if (product && product.color && product.size) {
        const exactVariant = findExactVariant(missionItems, product.itemCode, product.color, product.size);
        if (exactVariant) {
            if (itemCodeValue) itemCodeValue.textContent = exactVariant.itemCode;
            if (colorValue) colorValue.textContent = exactVariant.color;
            if (sizeValue) sizeValue.textContent = exactVariant.size;
            if (toValue) toValue.textContent = exactVariant.to || "—";

            currentColor = exactVariant.color;

            renderColorButtons(missionItems, exactVariant.color);
            showSizes(missionItems, exactVariant.color, exactVariant.size);

            setStatus("🟢 FOUND", "found");
            window.onScanSuccess?.();

            if (barcodeInput) {
                barcodeInput.value = "";
                barcodeInput.focus();
            }

            return;
        }
    }

    // When manual Item Code entered, or barcode not matching a specific mission variant directly:
    // Display itemCode, reset Color, Size and To to placeholder until worker picks exact variant.
    if (itemCodeValue) itemCodeValue.textContent = missionItems[0].itemCode || itemCode;
    if (colorValue) colorValue.textContent = "-----";
    if (sizeValue) sizeValue.textContent = "-----";
    if (toValue) toValue.textContent = "-----";
    currentColor = "";

    const colors = [...new Set(missionItems.map(item => item.color))];

    if (colors.length === 1) {
        renderColorButtons(missionItems, colors[0]);
        showSizes(missionItems, colors[0]);
    } else {
        renderColorButtons(missionItems, "");
    }

    setStatus("🟢 FOUND", "found");
    window.onScanSuccess?.();

    if (barcodeInput) {
        barcodeInput.value = "";
        barcodeInput.focus();
    }

};

function renderColorButtons(missionItems, activeColor) {
    if (!colorOptions) return;
    colorOptions.innerHTML = "";

    const colors = [...new Set(missionItems.map(item => item.color))];

    colors.forEach(color => {
        const btn = document.createElement("button");
        btn.textContent = color;
        btn.className = "color-btn";

        if (activeColor && normalizeStr(color) === normalizeStr(activeColor)) {
            btn.classList.add("active");
        }

        btn.onclick = () => {
            document
                .querySelectorAll(".color-btn")
                .forEach(b => b.classList.remove("active"));

            btn.classList.add("active");

            showSizes(missionItems, color);
        };

        colorOptions.appendChild(btn);
    });
}

function showSizes(results, color, preselectSize = null) {
    selectedCount = 0;

    if (confirmBtn) {
        confirmBtn.disabled = true;
        confirmBtn.textContent = "✅ Confirm Selection";
        confirmBtn.style.display = "block";
    }

    currentResults = results;
    currentColor = color;

    if (colorValue) colorValue.textContent = color;
    if (sizeOptions) sizeOptions.innerHTML = "";

    const colorItems = results.filter(item => normalizeStr(item.color) === normalizeStr(color));
    const sizes = [...new Set(colorItems.map(item => item.size))];

    if (sizes.length === 1) {
        const exact = colorItems[0];
        if (sizeValue) sizeValue.textContent = exact.size;
        if (toValue) toValue.textContent = exact.to || "—";
    } else if (preselectSize) {
        const exact = findExactVariant(colorItems, itemCodeValue?.textContent, color, preselectSize);
        if (exact) {
            if (sizeValue) sizeValue.textContent = exact.size;
            if (toValue) toValue.textContent = exact.to || "—";
        } else {
            if (sizeValue) sizeValue.textContent = "-----";
            if (toValue) toValue.textContent = "-----";
        }
    } else {
        if (sizeValue) sizeValue.textContent = "-----";
        if (toValue) toValue.textContent = "-----";
    }

    sizes.forEach(size => {
        const btn = document.createElement("button");
        btn.className = "size-btn";
        btn.dataset.size = size;

        const variant = colorItems.find(item => normalizeStr(item.size) === normalizeStr(size));

        if (variant && variant.scannedQty >= variant.requiredQty) {
            btn.classList.add("collected");
            btn.disabled = true;
        }

        btn.textContent = variant ? `${size} (${variant.scannedQty}/${variant.requiredQty})` : size;

        if (preselectSize && normalizeStr(size) === normalizeStr(preselectSize) && !btn.disabled) {
            btn.dataset.selected = "true";
            btn.classList.add("selected");
            selectedCount++;
            if (confirmBtn) {
                confirmBtn.disabled = false;
                confirmBtn.textContent = `✅ Confirm (${selectedCount})`;
            }
        } else {
            btn.dataset.selected = "false";
        }

        btn.onclick = () => {
            if (btn.disabled) return;

            if (btn.dataset.selected === "false") {
                btn.dataset.selected = "true";
                btn.classList.add("selected");
                selectedCount++;

                // When user selects a specific size, exact Item Code + Color + Size are all known!
                const exact = findExactVariant(currentResults, itemCodeValue?.textContent, currentColor, size);
                if (exact) {
                    if (sizeValue) sizeValue.textContent = exact.size;
                    if (toValue) toValue.textContent = exact.to || "—";
                }
            } else {
                btn.dataset.selected = "false";
                btn.classList.remove("selected");
                selectedCount--;

                const remainingSelected = document.querySelectorAll(".size-btn.selected");
                if (remainingSelected.length === 0) {
                    if (sizeValue) sizeValue.textContent = "-----";
                    if (toValue) toValue.textContent = "-----";
                } else {
                    const lastSelectedSize = remainingSelected[remainingSelected.length - 1].dataset.size;
                    const exact = findExactVariant(currentResults, itemCodeValue?.textContent, currentColor, lastSelectedSize);
                    if (exact) {
                        if (sizeValue) sizeValue.textContent = exact.size;
                        if (toValue) toValue.textContent = exact.to || "—";
                    }
                }
            }

            if (confirmBtn) {
                if (selectedCount > 0) {
                    confirmBtn.disabled = false;
                    confirmBtn.textContent = `✅ Confirm (${selectedCount})`;
                } else {
                    confirmBtn.disabled = true;
                    confirmBtn.textContent = "✅ Confirm Selection";
                }
            }
        };

        if (sizeOptions) sizeOptions.appendChild(btn);
    });
}

if (confirmBtn) {
    confirmBtn.addEventListener("click", () => {
        const selectedButtons = document.querySelectorAll(".size-btn.selected");

        if (selectedButtons.length === 0) {
            alert("Choose at least one size");
            return;
        }

        selectedButtons.forEach(btn => {
            selectedCount = 0;

            confirmBtn.disabled = true;
            confirmBtn.textContent = "✅ Confirm Selection";

            if (barcodeInput) {
                barcodeInput.value = "";
                barcodeInput.focus();
            }

            const size = btn.dataset.size || btn.textContent;
            const variant = findExactVariant(currentResults, itemCodeValue?.textContent, currentColor, size);

            if (variant) {
                if (toValue) {
                    toValue.textContent = variant.to || "—";
                }

                if (variant.scannedQty < variant.requiredQty) {
                    variant.scannedQty += 1;
                    collected += 1;
                }

                const isComplete = variant.scannedQty >= variant.requiredQty;

                btn.classList.remove("selected");
                if (isComplete) {
                    btn.classList.add("collected");
                    btn.disabled = true;
                }

                btn.textContent = `${variant.size} (${variant.scannedQty}/${variant.requiredQty})`;

                setStatus(
                    isComplete
                        ? `✅ Item complete: ${variant.scannedQty}/${variant.requiredQty}`
                        : `✅ Scanned: ${variant.scannedQty}/${variant.requiredQty}`,
                    "found"
                );

                window.updateDashboard();
                window.updateLastScanned(`${variant.itemCode}-${variant.color}-${variant.size}`);
            }
        });

        if (counterText) {
            counterText.textContent = `${collected} / ${window.missionTotalRequired || window.excelData.length}`;
        }
    });
}

// =========================
// Export Mission
// =========================
const exportBtn = document.getElementById("exportBtn");

if (exportBtn) {
    exportBtn.addEventListener("click", () => {
        if (!window.excelData || window.excelData.length === 0) {
            alert("No mission loaded.");
            return;
        }

        const originalBtnText = exportBtn.innerHTML;
        exportBtn.innerHTML = "⏳ Exporting Mission...";
        exportBtn.disabled = true;

        setTimeout(() => {
            try {
                const remainingData = (window.missionItems || [])
                    .filter(item => item.scannedQty < item.requiredQty)
                    .map(item => ({
                        ...item.sourceRow,
                        Qty: item.requiredQty - item.scannedQty
                    }));

                if (remainingData.length === 0) {
                    alert("Mission Completed.\nNothing to export.");
                    exportBtn.innerHTML = originalBtnText;
                    exportBtn.disabled = false;
                    return;
                }

                // Create a new worksheet keeping original headers
                const exportHeaders = window.missionHeaders && window.missionHeaders.includes("Qty")
                    ? window.missionHeaders
                    : [...(window.missionHeaders || []), "Qty"];
                const ws = XLSX.utils.json_to_sheet(remainingData, { header: exportHeaders });

                // Create a new workbook
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, window.missionSheetName || "Sheet1");

                // Generate filename
                let exportName = "Mission_Remaining.xlsx";
                if (window.missionFileName) {
                    const nameParts = window.missionFileName.split('.');
                    if (nameParts.length > 1) {
                        const ext = nameParts.pop();
                        exportName = nameParts.join('.') + "_Remaining." + ext;
                    } else {
                        exportName = window.missionFileName + "_Remaining.xlsx";
                    }
                }

                // Download the file
                XLSX.writeFile(wb, exportName);

                exportBtn.innerHTML = "✅ Mission exported successfully.";
                setTimeout(() => {
                    exportBtn.innerHTML = originalBtnText;
                    exportBtn.disabled = false;
                }, 3000);

            } catch (err) {
                console.error("Export Error:", err);
                alert("An error occurred while exporting the mission.");
                exportBtn.innerHTML = originalBtnText;
                exportBtn.disabled = false;
            }
        }, 100); // Short delay to allow UI to render the 'Exporting' state
    });
}
