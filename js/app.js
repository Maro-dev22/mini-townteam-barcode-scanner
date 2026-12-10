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

// هنستخدمها بعدين لما يبقى الاختيار بالكود + اللون + المقاس
const scannedItems = new Map();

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

    statusText.textContent = message;
    statusText.className = className;

}

window.setStatus = setStatus;

// =========================
// Barcode Input
// =========================
barcodeInput.addEventListener("keydown", function (e) {

    if (e.key === "Enter") {

        searchBarcode(barcodeInput.value);

    }

});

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

    const normalizedInput = barcode.toUpperCase();
    let catalogCode = "";
    for (const product of window.barcodeMap.values()) {
        if (String(product.itemCode || "").trim().toUpperCase() === normalizedInput) {
            catalogCode = product.itemCode;
            break;
        }
    }

    if (catalogCode && window.showCatalogProductPreview?.(catalogCode)) {
        barcodeInput.value = "";
        barcodeInput.focus();
        return;
    }

    window.clearCatalogProductPreview?.();
    const product = window.barcodeMap.get(barcode);

    if (window.missionMap.size === 0) {

        if (product && window.showCatalogProductPreview?.(product.itemCode)) {
            barcodeInput.value = "";
            barcodeInput.focus();
            return;
        }

        alert("Please upload Mission file first.");

        return;

    }

    if (!product) {

        itemCodeValue.textContent = "-----";
        colorValue.textContent = "-----";
        sizeValue.textContent = "-----";
        if (toValue) toValue.textContent = "-----";

        optionsBox.style.display = "none";

        setStatus("🔴 BARCODE NOT FOUND", "not-found");
        window.onScanError?.();

        barcodeInput.value = "";
        barcodeInput.focus();

        return;

    }

    const itemCode = product.itemCode;

    const missionItems = window.missionMap.get(itemCode);

    if (!missionItems) {

        if (window.showCatalogProductPreview?.(itemCode)) {
            barcodeInput.value = "";
            barcodeInput.focus();
            return;
        }

        itemCodeValue.textContent = "-----";
        colorValue.textContent = "-----";
        sizeValue.textContent = "-----";
        if (toValue) toValue.textContent = "-----";

        optionsBox.style.display = "none";

        setStatus("🔴 NOT FOUND", "not-found");
        window.onScanError?.();

        barcodeInput.value = "";
        barcodeInput.focus();

        return;

    }

    const normalizeVariantValue = value => String(value ?? "").trim().toUpperCase();
    const exactVariant = missionItems.find(item =>
        normalizeVariantValue(item.color) === normalizeVariantValue(product.color) &&
        normalizeVariantValue(item.size) === normalizeVariantValue(product.size)
    );

    if (!exactVariant) {
        itemCodeValue.textContent = itemCode;
        colorValue.textContent = product.color || "-----";
        sizeValue.textContent = product.size || "-----";
        if (toValue) toValue.textContent = "-----";
        optionsBox.style.display = "none";
        setStatus("🔴 VARIANT NOT IN MISSION", "not-found");
        window.onScanError?.();
        barcodeInput.value = "";
        barcodeInput.focus();
        return;
    }

    itemCodeValue.textContent = itemCode;
    colorValue.textContent = "-----";
    sizeValue.textContent = "-----";
    if (toValue) toValue.textContent = exactVariant.to || "-----";

    currentResults = missionItems;
    currentColor = "";

    // Keep the original mission item references so scan counts survive every
    // redraw of the size selector and the To getter remains available.
    const sizeView = missionItems;

    colorOptions.innerHTML = "";
    sizeOptions.innerHTML = "";

    optionsBox.style.display = "block";

    const colors = [...new Set(

        missionItems.map(item => item.color)

    )];

    if (colors.length === 1) {

        showSizes(sizeView, colors[0]);

    } else {

        colors.forEach(color => {

            const btn = document.createElement("button");

            btn.textContent = color;

            btn.className = "color-btn";

            btn.onclick = () => {

                document
                    .querySelectorAll(".color-btn")
                    .forEach(b => b.classList.remove("active"));

                btn.classList.add("active");

                showSizes(sizeView, color);

            };

            colorOptions.appendChild(btn);

        });

    }

    // The master database maps each barcode to one exact color and size.
    // Preselect that mission variant so the operator does not need to choose
    // it manually after every scan.
    const exactColorButton = [...colorOptions.querySelectorAll(".color-btn")]
        .find(button => normalizeVariantValue(button.textContent) === normalizeVariantValue(exactVariant.color));
    if (exactColorButton) exactColorButton.classList.add("active");

    showSizes(sizeView, exactVariant.color);
    const exactSizeButton = [...sizeOptions.querySelectorAll(".size-btn")]
        .find(button => normalizeVariantValue(button.dataset.size) === normalizeVariantValue(exactVariant.size));
    colorValue.textContent = exactVariant.color;
    sizeValue.textContent = exactVariant.size;
    if (exactSizeButton && !exactSizeButton.disabled) {
        exactSizeButton.dataset.selected = "true";
        exactSizeButton.classList.add("selected");
        selectedCount = 1;
        confirmBtn.disabled = false;
        confirmBtn.textContent = "✅ Confirm (1)";
    }

    setStatus("🟢 FOUND", "found");
    window.onScanSuccess?.();

    barcodeInput.value = "";

    barcodeInput.focus();

};

 function showSizes(results, color) {
selectedCount = 0;

confirmBtn.disabled = true;

confirmBtn.textContent = "✅ Confirm Selection";
currentResults = results;
currentColor = color;

colorValue.textContent = color;

confirmBtn.style.display = "block";
    sizeOptions.innerHTML = "";

    const sizes = [...new Set(
        results
            .filter(item => item.color === color)
            .map(item => item.size)
    )];

    sizes.forEach(size => {

        const btn = document.createElement("button");

        const variant = results.find(item => item.size === size && item.color === color);
        btn.textContent = variant ? `${size} (${variant.scannedQty}/${variant.requiredQty})` : size;

        btn.className = "size-btn";
        btn.dataset.size = String(size);

     const key = `${itemCodeValue.textContent}-${color}-${size}`;

if (variant && variant.scannedQty >= variant.requiredQty) {

    btn.classList.add("collected");

    btn.disabled = true;

}

        btn.dataset.selected = "false";

      btn.onclick = () => {

    if (btn.disabled) return;

    if (btn.dataset.selected === "false") {

        btn.dataset.selected = "true";

        btn.classList.add("selected");

        selectedCount++;
        if (variant && toValue) toValue.textContent = variant.to || "-----";

    } else {

        btn.dataset.selected = "false";

        btn.classList.remove("selected");

        selectedCount--;

    }

    if (selectedCount > 0) {

        confirmBtn.disabled = false;

        confirmBtn.textContent =
            `✅ Confirm (${selectedCount})`;

    } else {

        confirmBtn.disabled = true;

        confirmBtn.textContent =
            "✅ Confirm Selection";

    }

};

        sizeOptions.appendChild(btn);

    });

}

confirmBtn.addEventListener("click", () => {

    const selectedButtons = document.querySelectorAll(".size-btn.selected");

    if(selectedButtons.length===0){

        alert("Choose at least one size");

        return;

    }

    selectedButtons.forEach(btn=>{

        selectedCount = 0;

confirmBtn.disabled = true;

confirmBtn.textContent =
"✅ Confirm Selection";

barcodeInput.value = "";

barcodeInput.focus();

setStatus(
`✅ ${selectedButtons.length} Piece(s) Collected`,
"found"
);

setTimeout(()=>{

    setStatus("🟡 Ready","");

},2000);

        const size = btn.dataset.size || btn.textContent.split(" ")[0];
        const variant = currentResults.find(item => item.size === size && item.color === currentColor);
        if (!variant || variant.scannedQty >= variant.requiredQty) return;
        variant.scannedQty++;
        const key = `${itemCodeValue.textContent}-${currentColor}-${size}`;
        scannedItems.set(key, variant.scannedQty);

        btn.classList.remove("selected");

        btn.classList.add("collected");

        btn.textContent = `${size} (${variant.scannedQty}/${variant.requiredQty})`;
        if (variant.scannedQty >= variant.requiredQty) {
          btn.classList.add("collected");
          btn.disabled = true;
        } else {
          btn.dataset.selected = "false";
          btn.classList.remove("collected");
        }
        if (toValue) toValue.textContent = variant.to || "-----";

        collected++;
        window.updateDashboard();
        window.updateLastScanned(key);

    });

    counterText.textContent =
    `${collected} / ${window.missionTotalRequired || window.excelData.length}`;

});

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
                const exportHeaders = [...new Set([...(window.missionHeaders || []), "Qty"])]
                    .filter(Boolean);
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
