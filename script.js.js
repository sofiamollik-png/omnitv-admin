// OmniTV Store - Static Administrative Web Panel Controller Script
// Configure your Google Apps Script Web App URL below:
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbztKTju3EHjJCI-7163fH2DuW801Vi_a0KKrGMWti_11vZAl9lD6S2M92JJQNEUPMGg5g/exec"; 

// Fallback Mock database for instant offline evaluation / preview
let mockActivations = [
  { macAddress: "D3:3C:C3:1B:1D:84", isApproved: true, status: "Active", expiryDate: "Permanent", deviceName: "Chromecast Google TV", androidVersion: "Android 12" },
  { macAddress: "AA:BB:CC:11:22:33", isApproved: false, status: "Pending", expiryDate: "Permanent", deviceName: "Xiaomi TV Box S", androidVersion: "Android 11" },
  { macAddress: "E1:D2:C3:B4:A5:96", isApproved: false, status: "Rejected", expiryDate: "2026-06-30", deviceName: "Sony BRAVIA 4K", androidVersion: "Android 10" }
];

let mockFiles = [
  { id: "1001", libraryCode: "108435E6", name: "DashReels", url: "https://omni-ott.dub.link/dashreels", logoUrl: "", sizeBytes: 15400000, description: "🔥 DashReels: ছোট ভিডিওর নতুন ট্রেন্ড! লাইভ ড্রামা, রিয়েলস এবং চমৎকার ওটিটি সিনেমা সরাসরি আপনার টিভিতে।" },
  { id: "1002", libraryCode: "108435E6", name: "DramaBox", url: "https://omni-ott.dub.link/dramabox", logoUrl: "", sizeBytes: 18200000, description: "🎭 DramaBox: অসাধারণ সব শর্ট ড্রاما সিরিজ ও এক্সক্লুসিভ বাংলা কন্টেন্ট দেখুন ফুল এইচডি রেজুলেশনে।" }
];

// Document Event Hook
document.addEventListener("DOMContentLoaded", () => {
  fetchActivations();
  fetchFiles();
});

// Helper for dynamic checkboxes inside modal dialogs
function toggleApprovalCheckbox(statusValue) {
  const chk = document.getElementById("actIsApproved");
  chk.checked = (statusValue === "Active");
}

// ------------------- SYSTEM NETWORK INTEGRATION -------------------

async function fetchActivations() {
  if (!GOOGLE_SCRIPT_URL) {
    renderActivations(mockActivations);
    return;
  }

  try {
    const res = await fetch(`${GOOGLE_SCRIPT_URL}?action=getActivations`);
    const data = await res.json();
    renderActivations(data);
  } catch (err) {
    console.error("Failed to load activations", err);
    renderActivations(mockActivations);
  }
}

function renderActivations(list) {
  const tbody = document.getElementById("activationsTableBody");
  tbody.innerHTML = "";

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-center py-8 text-slate-500">No device requests found.</td></tr>`;
    return;
  }

  list.forEach(act => {
    const statusLower = (act.status || "Pending").toLowerCase();
    let badgeClass = "badge-ghost text-slate-400";
    if (statusLower === "active") badgeClass = "bg-emerald-950/40 text-emerald-400 border border-emerald-900";
    else if (statusLower === "pending") badgeClass = "bg-amber-950/40 text-amber-400 border border-amber-900";
    else if (statusLower === "rejected") badgeClass = "bg-rose-950/40 text-rose-400 border border-rose-900";

    const tr = document.createElement("tr");
    tr.className = "border-slate-800 hover:bg-slate-900/50";
    tr.innerHTML = `
      <td>
        <span class="font-mono font-bold text-indigo-400 text-sm tracking-wide block">${act.macAddress}</span>
      </td>
      <td>
        <span class="font-semibold text-slate-200 block text-xs">${act.deviceName || 'Smart TV Device'}</span>
        <span class="text-[10px] text-slate-500 uppercase font-mono">${act.androidVersion || 'Android OS'}</span>
      </td>
      <td>
        <span class="badge ${badgeClass} text-xs font-bold font-sans">${act.status || 'Pending'}</span>
      </td>
      <td class="text-slate-400 text-xs font-medium">
        ${act.expiryDate || 'Permanent'}
      </td>
      <td class="text-center">
        <div class="flex justify-center gap-2">
          <button class="btn btn-xs btn-outline btn-square text-indigo-400" onclick="editActivation('${encodeURIComponent(JSON.stringify(act))}')">
            <i class="fa-solid fa-pen"></i>
          </button>
          <button class="btn btn-xs btn-outline btn-square text-red-500 hover:bg-red-600 hover:text-white" onclick="deleteActivation('${act.macAddress}')">
            <i class="fa-solid fa-trash"></i>
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

async function saveActivation(e) {
  e.preventDefault();
  const mac = document.getElementById("actMac").value.trim().toUpperCase();
  const status = document.getElementById("actStatus").value;
  const isApproved = document.getElementById("actIsApproved").checked;
  const device = document.getElementById("actDeviceName").value.trim() || "TV Device Client";
  const expiry = document.getElementById("actExpiry").value.trim() || "Permanent";

  const payload = {
    action: "saveActivation",
    macAddress: mac,
    status: status,
    isApproved: isApproved,
    deviceName: device,
    expiryDate: expiry
  };

  if (!GOOGLE_SCRIPT_URL) {
    const idx = mockActivations.findIndex(a => a.macAddress.toUpperCase() === mac);
    if (idx !== -1) {
      mockActivations[idx] = payload;
    } else {
      mockActivations.push(payload);
    }
    renderActivations(mockActivations);
    document.getElementById("activationFormModal").close();
    document.getElementById("activationForm").reset();
    alert("Saved (Local Preview Mode)");
    return;
  }

  try {
    await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    alert("Device activation saved successfully to Google Sheets!");
    document.getElementById("activationFormModal").close();
    document.getElementById("activationForm").reset();
    setTimeout(fetchActivations, 1000);
  } catch (err) {
    alert("Connection Error: " + err.message);
  }
}

async function deleteActivation(mac) {
  if (!confirm(`Are you sure you want to revoke activation for MAC Address: ${mac}?`)) return;

  if (!GOOGLE_SCRIPT_URL) {
    mockActivations = mockActivations.filter(a => a.macAddress !== mac);
    renderActivations(mockActivations);
    return;
  }

  try {
    await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "deleteActivation", macAddress: mac })
    });
    setTimeout(fetchActivations, 800);
  } catch (err) {
    alert("Error deleting item: " + err.message);
  }
}

function editActivation(actStr) {
  const act = JSON.parse(decodeURIComponent(actStr));
  document.getElementById("actMac").value = act.macAddress;
  document.getElementById("actStatus").value = act.status || "Active";
  document.getElementById("actIsApproved").checked = (act.isApproved === true || act.isApproved === "true");
  document.getElementById("actDeviceName").value = act.deviceName || "";
  document.getElementById("actExpiry").value = act.expiryDate || "Permanent";
  document.getElementById("activationFormModal").showModal();
}

// ------------------- APPLICATION FILE HANDLERS -------------------

async function fetchFiles() {
  if (!GOOGLE_SCRIPT_URL) {
    renderFiles(mockFiles);
    return;
  }

  try {
    const res = await fetch(`${GOOGLE_SCRIPT_URL}?action=getFiles`);
    const data = await res.json();
    renderFiles(data);
  } catch (err) {
    console.error("Failed to load files", err);
    renderFiles(mockFiles);
  }
}

function renderFiles(list) {
  const tbody = document.getElementById("filesTableBody");
  tbody.innerHTML = "";

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="3" class="text-center py-8 text-slate-500">No applications files added yet.</td></tr>`;
    return;
  }

  list.forEach(file => {
    const tr = document.createElement("tr");
    tr.className = "border-slate-800 hover:bg-slate-900/50";
    tr.innerHTML = `
      <td>
        <div class="flex items-center gap-3">
          <div class="bg-indigo-950/60 text-indigo-400 font-bold border border-indigo-900 rounded-lg p-3 w-12 h-12 flex items-center justify-center text-md uppercase">
            ${file.name.take ? file.name.take(2) : file.name.substring(0, 2)}
          </div>
          <div>
            <div class="flex items-center gap-2">
              <h4 class="font-bold text-slate-100">${file.name}</h4>
              <span class="px-1.5 py-0.5 text-[10px] font-mono font-bold text-indigo-300 border border-indigo-900 bg-indigo-950/40 rounded">${file.libraryCode || '108435E6'}</span>
            </div>
            <p class="text-xs text-slate-400 max-w-sm truncate mt-0.5">${file.description || 'No description'}</p>
          </div>
        </div>
      </td>
      <td>
        <span class="font-mono text-slate-300 text-xs">${formatBytes(file.sizeBytes || 15000000)}</span>
      </td>
      <td class="text-center">
        <div class="flex justify-center gap-2">
          <button class="btn btn-xs btn-outline btn-square text-indigo-400" onclick="editFile('${encodeURIComponent(JSON.stringify(file))}')">
            <i class="fa-solid fa-pen"></i>
          </button>
          <button class="btn btn-xs btn-outline btn-square text-red-500 hover:bg-red-600 hover:text-white" onclick="deleteFile('${file.id}')">
            <i class="fa-solid fa-trash"></i>
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

async function saveFile(e) {
  e.preventDefault();
  let id = document.getElementById("fileId").value;
  if (!id) id = Date.now().toString(); // automatic id if empty

  const name = document.getElementById("fileName").value.trim();
  const libCode = document.getElementById("fileLibraryCode").value.trim() || "108435E6";
  const url = document.getElementById("fileUrl").value.trim();
  const logo = document.getElementById("fileLogo").value.trim();
  const size = parseInt(document.getElementById("fileSize").value, 10) || 15000000;
  const desc = document.getElementById("fileDescription").value.trim();
  const tutorial = document.getElementById("fileTutorial").value.trim();

  const payload = {
    action: "saveFile",
    id: id,
    libraryCode: libCode,
    name: name,
    url: url,
    logoUrl: logo,
    sizeBytes: size,
    description: desc,
    tutorialUrl: tutorial
  };

  if (!GOOGLE_SCRIPT_URL) {
    const idx = mockFiles.findIndex(f => f.id === id);
    if (idx !== -1) {
      mockFiles[idx] = payload;
    } else {
      mockFiles.push(payload);
    }
    renderFiles(mockFiles);
    clearFileForm();
    alert("Saved File (Local Preview Mode)");
    return;
  }

  try {
    await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    alert("App details sent successfully to Google Sheet!");
    clearFileForm();
    setTimeout(fetchFiles, 1000);
  } catch (err) {
    alert("Failed to connect: " + err.message);
  }
}

async function deleteFile(id) {
  if (!confirm("Are you sure you want to delete this app file from the catalog?")) return;

  if (!GOOGLE_SCRIPT_URL) {
    mockFiles = mockFiles.filter(f => f.id !== id);
    renderFiles(mockFiles);
    return;
  }

  try {
    await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "deleteFile", id: id })
    });
    setTimeout(fetchFiles, 800);
  } catch (err) {
    alert("Error: " + err.message);
  }
}

function editFile(fileStr) {
  const file = JSON.parse(decodeURIComponent(fileStr));
  document.getElementById("fileId").value = file.id;
  document.getElementById("fileName").value = file.name;
  document.getElementById("fileLibraryCode").value = file.libraryCode || "108435E6";
  document.getElementById("fileUrl").value = file.url;
  document.getElementById("fileLogo").value = file.logoUrl || "";
  document.getElementById("fileSize").value = file.sizeBytes || 15000000;
  document.getElementById("fileDescription").value = file.description;
  document.getElementById("fileTutorial").value = file.tutorialUrl || "";
}

function clearFileForm() {
  document.getElementById("fileForm").reset();
  document.getElementById("fileId").value = "";
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}