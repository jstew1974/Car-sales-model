import type { Appointment, DealerProfile, SalesLead, Vehicle } from '../types/dealership';

/**
 * Builds a complete, 100% self-contained single-file HTML version of Meridian Auto Desk
 * that works offline directly from file:// in any browser with zero external runtime dependencies.
 */
export function buildStandaloneHtml(
  vehicles: Vehicle[],
  appointments: Appointment[],
  dealer: DealerProfile,
  leads: SalesLead[] = []
): string {
  const safeVehiclesJson = JSON.stringify(
    vehicles.map(({ imageUrl: _img, ...rest }) => rest)
  ).replace(/</g, '\\u003c');
  const safeAppointmentsJson = JSON.stringify(appointments).replace(/</g, '\\u003c');
  const safeDealerJson = JSON.stringify(dealer).replace(/</g, '\\u003c');
  const safeLeadsJson = JSON.stringify(leads).replace(/</g, '\\u003c');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(dealer.name)} — Dealership Sales Platform (Standalone)</title>
  <style>
    :root {
      --bg: #f8fafc;
      --surface: #ffffff;
      --rail: #0f172a;
      --border: #e2e8f0;
      --text: #0f172a;
      --muted: #64748b;
      --accent: #1d4ed8;
      --accent-hover: #1e40af;
      --green: #15803d;
      --amber: #b45309;
      --red: #b91c1c;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
    }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-variant-numeric: tabular-nums; }
    .num { font-variant-numeric: tabular-nums; }
    .app-shell { display: flex; min-height: 100vh; }
    .sidebar {
      width: 244px;
      background: var(--rail);
      color: #f8fafc;
      padding: 20px 14px;
      flex-shrink: 0;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .brand { font-size: 17px; font-weight: 700; padding: 6px 10px 16px; border-bottom: 1px solid #1e293b; margin-bottom: 8px; }
    .nav-btn {
      width: 100%; text-align: left; background: transparent; border: none; color: #cbd5e1;
      padding: 10px 12px; border-radius: 8px; font-size: 14px; font-weight: 500; cursor: pointer;
      display: flex; justify-content: space-between; align-items: center;
    }
    .nav-btn:hover { background: #1e293b; color: #ffffff; }
    .nav-btn.active { background: var(--accent); color: #ffffff; }
    .main { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    .topbar {
      background: var(--surface); border-bottom: 1px solid var(--border);
      padding: 14px 28px; display: flex; justify-content: space-between; align-items: center; gap: 16px;
    }
    .breadcrumb { font-size: 14px; color: var(--muted); }
    .breadcrumb strong { color: var(--text); font-weight: 600; }
    .content { padding: 24px 28px; max-width: 1240px; width: 100%; }
    .kpi-grid {
      display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
      background: var(--surface); border: 1px solid var(--border); border-radius: 10px;
      margin-bottom: 20px; overflow: hidden;
    }
    .kpi { padding: 16px 20px; border-right: 1px solid var(--border); }
    .kpi:last-child { border-right: none; }
    .kpi-label { font-size: 12px; color: var(--muted); margin-bottom: 4px; }
    .kpi-value { font-size: 24px; font-weight: 700; }
    .kpi-sub { font-size: 12px; color: var(--muted); margin-top: 2px; }
    .panel { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 20px; }
    .toolbar { display: flex; flex-wrap: wrap; gap: 12px; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    input[type="text"], input[type="number"], select {
      border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px 12px; font-size: 14px; background: #fff; color: var(--text);
    }
    .seg { display: inline-flex; background: #f1f5f9; padding: 3px; border-radius: 8px; gap: 2px; }
    .seg button {
      border: none; background: transparent; padding: 6px 12px; border-radius: 6px; font-size: 13px;
      font-weight: 500; color: #475569; cursor: pointer; white-space: nowrap;
    }
    .seg button.active { background: #fff; color: var(--text); box-shadow: 0 1px 2px rgba(15,23,42,0.08); }
    .btn {
      border: 1px solid #cbd5e1; background: #fff; color: var(--text); padding: 7px 12px;
      border-radius: 7px; font-size: 13px; font-weight: 500; cursor: pointer; white-space: nowrap;
    }
    .btn:hover { background: #f8fafc; }
    .btn-primary { background: var(--accent); border-color: var(--accent); color: #fff; }
    .btn-primary:hover { background: var(--accent-hover); }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    th { text-align: left; font-size: 12px; font-weight: 600; color: var(--muted); padding: 10px 12px; border-bottom: 1px solid var(--border); }
    td { padding: 12px; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
    tr:hover td { background: #f8fafc; }
    .right { text-align: right; }
    .risk { color: var(--red); font-weight: 600; }
    .aging { color: var(--amber); font-weight: 600; }
    .fresh { color: var(--green); font-weight: 600; }
    .two-col { display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 20px; align-items: start; }
    .field { margin-bottom: 16px; }
    .field-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; font-size: 13px; font-weight: 500; }
    input[type="range"] { width: 100%; accent-color: var(--accent); cursor: pointer; }
    .row-item { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
    .chat-box { height: 420px; overflow-y: auto; display: flex; flex-direction: column; gap: 12px; padding: 14px; background: #f8fafc; border: 1px solid var(--border); border-radius: 8px; margin-bottom: 12px; }
    .msg { max-width: 82%; padding: 10px 14px; border-radius: 10px; font-size: 14px; white-space: pre-line; }
    .msg.ai { align-self: flex-start; background: #ffffff; border: 1px solid var(--border); }
    .msg.buyer { align-self: flex-end; background: var(--accent); color: #ffffff; }
    .modal-backdrop {
      position: fixed; inset: 0; background: rgba(15,23,42,0.55); display: none;
      align-items: center; justify-content: center; padding: 20px; z-index: 50;
    }
    .modal-backdrop.open { display: flex; }
    .modal { background: #fff; border-radius: 12px; max-width: 720px; width: 100%; max-height: 85vh; overflow: auto; padding: 22px; }
    pre { background: #0f172a; color: #e2e8f0; padding: 16px; border-radius: 8px; overflow: auto; font-size: 12px; line-height: 1.55; }
    .hidden { display: none !important; }
    @media (max-width: 900px) {
      .app-shell { flex-direction: column; }
      .sidebar { width: 100%; flex-direction: row; overflow-x: auto; padding: 10px; }
      .brand { border-bottom: none; margin-bottom: 0; padding: 8px; white-space: nowrap; }
      .kpi-grid { grid-template-columns: repeat(2, 1fr); }
      .two-col { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <div class="app-shell">
    <aside class="sidebar">
      <div class="brand">Meridian Auto Desk</div>
      <button class="nav-btn active" data-view="radar" onclick="switchView('radar')">SEO Radar &amp; CRM <span id="nav-lead-count" class="mono"></span></button>
      <button class="nav-btn" data-view="inventory" onclick="switchView('inventory')">Live Inventory <span id="nav-inv-count" class="mono"></span></button>
      <button class="nav-btn" data-view="desking" onclick="switchView('desking')">Deal Desking</button>
      <button class="nav-btn" data-view="bdc" onclick="switchView('bdc')">AI BDC Chat <span id="nav-apt-count" class="mono"></span></button>
    </aside>

    <div class="main">
      <header class="topbar">
        <div class="breadcrumb">${escapeHtml(dealer.name)} / <strong id="view-title">SEO Buyer Radar &amp; CRM</strong></div>
        <div style="font-size:13px;color:var(--muted);">Standalone Single-File Edition</div>
      </header>

      <main class="content">
        <!-- SEO BUYER RADAR & CRM VIEW -->
        <section id="view-radar">
          <div class="panel">
            <div class="toolbar">
              <input id="lead-search" type="text" placeholder="Search buyer name, keyword (Audi, SUV, hybrid), or phone..." style="min-width:280px;flex:1;" oninput="renderLeads()" />
            </div>
            <div id="leads-list" style="display:flex;flex-direction:column;gap:12px;"></div>
          </div>
        </section>

        <!-- INVENTORY VIEW -->
        <section id="view-inventory" class="hidden">
          <div class="kpi-grid" id="kpi-strip"></div>
          <div class="panel">
            <div class="toolbar">
              <input id="search-input" type="text" placeholder="Search VIN, year, make, model, stock #..." style="min-width:280px;flex:1;" oninput="renderInventory()" />
              <div class="seg" id="age-filters">
                <button class="active" onclick="setAgeFilter('all', this)">All</button>
                <button onclick="setAgeFilter('fresh', this)">Fresh (&le;30d)</button>
                <button onclick="setAgeFilter('aging', this)">Aging (31-59d)</button>
                <button onclick="setAgeFilter('risk', this)">60+ Day Risk</button>
              </div>
            </div>
            <div style="overflow-x:auto;">
              <table>
                <thead>
                  <tr>
                    <th>Vehicle</th>
                    <th>VIN</th>
                    <th class="right">Price</th>
                    <th class="right">Mileage</th>
                    <th>Days on Lot &amp; Depreciation</th>
                    <th class="right">Actions</th>
                  </tr>
                </thead>
                <tbody id="inventory-tbody"></tbody>
              </table>
            </div>
          </div>
        </section>

        <!-- DESKING VIEW -->
        <section id="view-desking" class="hidden">
          <div class="two-col">
            <div class="panel">
              <h2 style="margin:0 0 14px;font-size:18px;">Deal Structure Inputs</h2>
              <div class="field">
                <label class="field-head">Select Vehicle from Lot</label>
                <select id="desk-vehicle" style="width:100%;" onchange="loadDeskVehicle(this.value)"></select>
              </div>
              <div class="field">
                <div class="field-head"><label for="desk-price">Vehicle Selling Price</label><span class="mono" id="lbl-price"></span></div>
                <input id="desk-price" type="range" min="10000" max="140000" step="250" oninput="updateDesk()" />
              </div>
              <div class="field">
                <div class="field-head"><label for="desk-down">Down Payment</label><span class="mono" id="lbl-down"></span></div>
                <input id="desk-down" type="range" min="0" max="40000" step="500" value="6000" oninput="updateDesk()" />
              </div>
              <div class="field">
                <div class="field-head"><label for="desk-trade">Trade-In Value</label><span class="mono" id="lbl-trade"></span></div>
                <input id="desk-trade" type="range" min="0" max="50000" step="500" value="0" oninput="updateDesk()" />
              </div>
              <div class="field">
                <div class="field-head"><label for="desk-apr">APR (%)</label><span class="mono" id="lbl-apr"></span></div>
                <input id="desk-apr" type="range" min="0" max="16" step="0.1" value="6.4" oninput="updateDesk()" />
              </div>
              <div class="field">
                <div class="field-head"><label for="desk-term">Loan Term (Months)</label><span class="mono" id="lbl-term"></span></div>
                <input id="desk-term" type="range" min="36" max="72" step="12" value="60" oninput="updateDesk()" />
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
                <div class="field">
                  <div class="field-head"><label for="desk-cost">Dealer Cost Basis ($)</label></div>
                  <input id="desk-cost" type="number" style="width:100%;" oninput="updateDesk()" />
                </div>
                <div class="field">
                  <div class="field-head"><label for="desk-fi">Back-End F&amp;I Gross ($)</label></div>
                  <input id="desk-fi" type="number" value="1250" style="width:100%;" oninput="updateDesk()" />
                </div>
              </div>
            </div>

            <div class="panel">
              <div style="font-size:13px;color:var(--muted);">Estimated Monthly Payment</div>
              <div id="out-monthly" class="mono" style="font-size:40px;font-weight:700;color:var(--accent);margin:4px 0 16px;">$0/mo</div>
              <div class="row-item"><span>Out-The-Door (OTD) Price</span><strong class="mono" id="out-otd">$0</strong></div>
              <div class="row-item"><span>Sales Tax (8.25% est.)</span><span class="mono" id="out-tax">$0</span></div>
              <div class="row-item"><span>Doc &amp; Title Fees</span><span class="mono">$595</span></div>
              <div class="row-item"><span>Amount Financed</span><strong class="mono" id="out-financed">$0</strong></div>
              <div class="row-item"><span>Total Interest</span><span class="mono" id="out-interest">$0</span></div>
              <h3 style="margin:18px 0 8px;font-size:15px;">Dealer Profitability</h3>
              <div class="row-item"><span>Front-End Gross (After Lot Hold)</span><span class="mono" id="out-front">$0</span></div>
              <div class="row-item"><span>Back-End F&amp;I Gross</span><span class="mono" id="out-back">$0</span></div>
              <div class="row-item" style="border-bottom:none;"><strong>Total Deal Gross Profit</strong><strong class="mono" id="out-total-gross">$0</strong></div>
            </div>
          </div>
        </section>

        <!-- AI BDC CHAT VIEW -->
        <section id="view-bdc" class="hidden">
          <div class="two-col">
            <div class="panel">
              <h2 style="margin:0 0 6px;font-size:18px;">Elena Vance — 24/7 AI BDC Showroom Specialist</h2>
              <p style="margin:0 0 14px;font-size:13px;color:var(--muted);">Checks live lot inventory, estimates payments, and books showroom appointments.</p>
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
                <button class="btn" onclick="sendQuickChat('Show me SUVs under $45,000')">SUVs under $45k</button>
                <button class="btn" onclick="sendQuickChat('What are your best deals on aged vehicles?')">Best aged-lot deals</button>
                <button class="btn" onclick="sendQuickChat('Estimate monthly payment on the Ford F-150 with $8k down')">F-150 payment</button>
                <button class="btn" onclick="sendQuickChat('Book a test drive tomorrow at 2pm for Alex Rivera 512-555-0199')">Book test drive</button>
              </div>
              <div class="chat-box" id="chat-log"></div>
              <form onsubmit="handleChatSubmit(event)" style="display:flex;gap:8px;">
                <input id="chat-input" type="text" placeholder="Ask about vehicles, pricing, financing, or book a test drive..." style="flex:1;" />
                <button type="submit" class="btn btn-primary">Send</button>
              </form>
            </div>

            <div class="panel">
              <h3 style="margin:0 0 12px;font-size:16px;">Scheduled Showroom Appointments</h3>
              <div id="appointments-list" style="display:flex;flex-direction:column;gap:10px;"></div>
            </div>
          </div>
        </section>
      </main>
    </div>
  </div>

  <!-- SCHEMA MODAL -->
  <div class="modal-backdrop" id="schema-modal" onclick="if(event.target===this) closeSchema()">
    <div class="modal">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <h3 id="schema-title" style="margin:0;font-size:18px;">Schema.org Vehicle JSON-LD</h3>
        <button class="btn" onclick="closeSchema()">Close</button>
      </div>
      <pre id="schema-code" class="mono"></pre>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;">
        <button class="btn btn-primary" onclick="copySchema(this)">Copy JSON-LD</button>
      </div>
    </div>
  </div>

  <script>
    const DEALER = ${safeDealerJson};
    const VEHICLES = ${safeVehiclesJson};
    const APPOINTMENTS = ${safeAppointmentsJson};
    const LEADS = ${safeLeadsJson};
    let ageFilter = 'all';
    let currentDeskVehicle = VEHICLES[0];

    const fmt = (n) => (n < 0 ? '-' : '') + '$' + Math.abs(Math.round(n)).toLocaleString('en-US');

    function switchView(view) {
      ['radar', 'inventory', 'desking', 'bdc'].forEach((v) => {
        document.getElementById('view-' + v).classList.toggle('hidden', v !== view);
      });
      document.querySelectorAll('.nav-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.view === view);
      });
      const titles = {
        radar: 'SEO Buyer Radar & CRM',
        inventory: 'Live Inventory',
        desking: 'Interactive Deal Desking',
        bdc: 'AI BDC Chat Simulator'
      };
      document.getElementById('view-title').textContent = titles[view];
    }

    function renderLeads() {
      const q = (document.getElementById('lead-search')?.value || '').trim().toLowerCase();
      document.getElementById('nav-lead-count').textContent = LEADS.length;
      const filtered = LEADS.filter((l) => !q || [l.name, l.phone, l.email, l.searchQuery, l.stage].join(' ').toLowerCase().includes(q));
      const box = document.getElementById('leads-list');
      box.innerHTML = filtered.map((l) => {
        const match = VEHICLES.find((v) => l.searchQuery.toLowerCase().includes(v.make.toLowerCase()) || l.searchQuery.toLowerCase().includes(v.model.toLowerCase())) || VEHICLES.find((v) => v.price <= l.budgetMax);
        return '<div style="border:1px solid var(--border);border-radius:8px;padding:14px;">' +
          '<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
            '<div><strong>' + l.name + '</strong> <span style="font-size:12px;color:var(--muted);">(' + l.city + ' &middot; ' + l.source + ')</span></div>' +
            '<div style="font-size:12px;font-weight:600;color:var(--accent);">' + l.temperature + ' &middot; ' + l.stage + '</div>' +
          '</div>' +
          '<div style="font-size:13px;margin:6px 0;">Searched: <span class="mono">"' + l.searchQuery + '"</span></div>' +
          '<div style="font-size:12px;color:var(--muted);" class="mono">' + l.phone + ' &middot; ' + l.email + ' &middot; Budget ' + fmt(l.budgetMax) + '</div>' +
          (match ? '<div style="margin-top:10px;padding-top:10px;border-top:1px solid #f1f5f9;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
            '<span style="font-size:13px;">Lot Match: <strong>' + match.year + ' ' + match.make + ' ' + match.model + '</strong> (' + fmt(match.price) + ')</span>' +
            '<button class="btn btn-primary" onclick="openDeskFor(\\'' + match.id + '\\')">Desk Match</button>' +
          '</div>' : '') +
        '</div>';
      }).join('');
    }

    function setAgeFilter(val, btn) {
      ageFilter = val;
      document.querySelectorAll('#age-filters button').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderInventory();
    }

    function renderInventory() {
      const q = document.getElementById('search-input').value.trim().toLowerCase();
      const filtered = VEHICLES.filter((v) => {
        const tier = v.daysOnLot >= 60 ? 'risk' : v.daysOnLot >= 31 ? 'aging' : 'fresh';
        if (ageFilter !== 'all' && tier !== ageFilter) return false;
        if (!q) return true;
        return [v.vin, v.stockNumber, v.year, v.make, v.model, v.trim, v.bodyStyle].join(' ').toLowerCase().includes(q);
      });

      const totalVal = VEHICLES.reduce((s, v) => s + v.price, 0);
      const avgDays = Math.round(VEHICLES.reduce((s, v) => s + v.daysOnLot, 0) / VEHICLES.length);
      const riskUnits = VEHICLES.filter((v) => v.daysOnLot >= 60);
      document.getElementById('nav-inv-count').textContent = VEHICLES.length;
      document.getElementById('nav-apt-count').textContent = APPOINTMENTS.length;

      document.getElementById('kpi-strip').innerHTML =
        '<div class="kpi"><div class="kpi-label">Active Units</div><div class="kpi-value num">' + VEHICLES.length + '</div><div class="kpi-sub">In-stock showroom lot</div></div>' +
        '<div class="kpi"><div class="kpi-label">Total Lot Value</div><div class="kpi-value num">' + fmt(totalVal) + '</div><div class="kpi-sub">Retail asking basis</div></div>' +
        '<div class="kpi"><div class="kpi-label">Avg. Days on Lot</div><div class="kpi-value num">' + avgDays + ' days</div><div class="kpi-sub">Target turn: 35 days</div></div>' +
        '<div class="kpi"><div class="kpi-label">60+ Day Depreciation Risk</div><div class="kpi-value num risk">' + riskUnits.length + ' units</div><div class="kpi-sub">Est. hold drag: ' + fmt(riskUnits.reduce((s,v)=>s+v.daysOnLot*45,0)) + '</div></div>';

      const tbody = document.getElementById('inventory-tbody');
      tbody.innerHTML = filtered.map((v) => {
        const cls = v.daysOnLot >= 60 ? 'risk' : v.daysOnLot >= 31 ? 'aging' : 'fresh';
        const warn = v.daysOnLot >= 60
          ? 'Depreciation Risk (-' + fmt(v.daysOnLot * 45) + ' hold)'
          : v.daysOnLot >= 31 ? 'Aging' : 'Fresh';
        return '<tr>' +
          '<td><strong>' + v.year + ' ' + v.make + ' ' + v.model + '</strong><div style="font-size:12px;color:var(--muted);">' + v.trim + ' &middot; ' + v.stockNumber + '</div></td>' +
          '<td class="mono" style="font-size:12px;">' + v.vin + '</td>' +
          '<td class="right mono"><strong>' + fmt(v.price) + '</strong></td>' +
          '<td class="right mono">' + v.mileage.toLocaleString('en-US') + ' mi</td>' +
          '<td class="' + cls + '"><span class="mono">' + v.daysOnLot + 'd</span> &middot; ' + warn + '</td>' +
          '<td class="right" style="white-space:nowrap;">' +
            '<button class="btn btn-primary" onclick="openDeskFor(\\'' + v.id + '\\')">Desk Deal</button> ' +
            '<button class="btn" onclick="openSchema(\\'' + v.id + '\\')">JSON-LD</button>' +
          '</td>' +
        '</tr>';
      }).join('');
    }

    function openDeskFor(id) {
      document.getElementById('desk-vehicle').value = id;
      loadDeskVehicle(id);
      switchView('desking');
    }

    function loadDeskVehicle(id) {
      currentDeskVehicle = VEHICLES.find((v) => v.id === id) || VEHICLES[0];
      document.getElementById('desk-price').value = currentDeskVehicle.price;
      document.getElementById('desk-cost').value = currentDeskVehicle.dealerCost;
      updateDesk();
    }

    function updateDesk() {
      const price = Number(document.getElementById('desk-price').value);
      const down = Number(document.getElementById('desk-down').value);
      const trade = Number(document.getElementById('desk-trade').value);
      const apr = Number(document.getElementById('desk-apr').value);
      const term = Number(document.getElementById('desk-term').value);
      const cost = Number(document.getElementById('desk-cost').value) || 0;
      const fi = Number(document.getElementById('desk-fi').value) || 0;

      document.getElementById('lbl-price').textContent = fmt(price);
      document.getElementById('lbl-down').textContent = fmt(down);
      document.getElementById('lbl-trade').textContent = fmt(trade);
      document.getElementById('lbl-apr').textContent = apr.toFixed(2) + '%';
      document.getElementById('lbl-term').textContent = term + ' mo';

      const taxable = Math.max(0, price - trade);
      const tax = Math.round(taxable * 0.0825);
      const otd = price + tax + 595;
      const financed = Math.max(0, otd - down - trade);
      const r = apr / 100 / 12;
      const monthly = financed === 0 ? 0 : (r === 0 ? financed / term : financed * (r * Math.pow(1 + r, term)) / (Math.pow(1 + r, term) - 1));
      const totalInterest = Math.max(0, Math.round(monthly * term - financed));
      const hold = (currentDeskVehicle ? currentDeskVehicle.daysOnLot : 0) * 45;
      const front = price - cost - hold;
      const totalGross = front + fi;

      document.getElementById('out-monthly').textContent = fmt(monthly) + '/mo';
      document.getElementById('out-otd').textContent = fmt(otd);
      document.getElementById('out-tax').textContent = fmt(tax);
      document.getElementById('out-financed').textContent = fmt(financed);
      document.getElementById('out-interest').textContent = fmt(totalInterest);
      document.getElementById('out-front').textContent = fmt(front);
      document.getElementById('out-back').textContent = fmt(fi);
      const grossEl = document.getElementById('out-total-gross');
      grossEl.textContent = fmt(totalGross);
      grossEl.className = 'mono ' + (totalGross >= 0 ? 'fresh' : 'risk');
    }

    function openSchema(id) {
      const v = VEHICLES.find((x) => x.id === id);
      if (!v) return;
      const schema = {
        '@context': 'https://schema.org',
        '@type': ['Vehicle', 'Car'],
        name: v.year + ' ' + v.make + ' ' + v.model + ' ' + v.trim,
        vehicleIdentificationNumber: v.vin,
        brand: { '@type': 'Brand', name: v.make },
        model: v.model,
        vehicleModelDate: String(v.year),
        bodyType: v.bodyStyle,
        color: v.exteriorColor,
        mileageFromOdometer: { '@type': 'QuantitativeValue', value: v.mileage, unitCode: 'SMI' },
        fuelType: v.fuelType,
        vehicleTransmission: v.transmission,
        driveWheelConfiguration: v.drivetrain,
        itemCondition: v.condition === 'New' ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition',
        offers: {
          '@type': 'Offer',
          price: v.price,
          priceCurrency: 'USD',
          availability: 'https://schema.org/InStock',
          seller: { '@type': 'AutoDealer', name: DEALER.name, telephone: DEALER.phone }
        }
      };
      document.getElementById('schema-title').textContent = v.year + ' ' + v.make + ' ' + v.model + ' — Schema.org/Vehicle';
      document.getElementById('schema-code').textContent = '<script type="application/ld+json">\\n' + JSON.stringify(schema, null, 2) + '\\n<\\/script>';
      document.getElementById('schema-modal').classList.add('open');
    }

    function closeSchema() {
      document.getElementById('schema-modal').classList.remove('open');
    }

    function copySchema(btn) {
      navigator.clipboard.writeText(document.getElementById('schema-code').textContent);
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.textContent = 'Copy JSON-LD'; }, 1500);
    }

    function addChatMessage(sender, text) {
      const box = document.getElementById('chat-log');
      const div = document.createElement('div');
      div.className = 'msg ' + sender;
      div.textContent = text;
      box.appendChild(div);
      box.scrollTop = box.scrollHeight;
    }

    function renderAppointments() {
      document.getElementById('nav-apt-count').textContent = APPOINTMENTS.length;
      document.getElementById('appointments-list').innerHTML = APPOINTMENTS.map((a) =>
        '<div style="padding:12px;border:1px solid var(--border);border-radius:8px;">' +
          '<div style="font-weight:600;font-size:14px;">' + a.customerName + ' &middot; ' + a.dateLabel + ' at ' + a.timeLabel + '</div>' +
          '<div style="font-size:13px;color:var(--muted);margin-top:2px;">' + a.vehicleLabel + '</div>' +
          '<div style="font-size:12px;color:var(--green);margin-top:4px;">' + a.status + ' &middot; ' + a.contact + '</div>' +
        '</div>'
      ).join('');
    }

    function sendQuickChat(prompt) {
      document.getElementById('chat-input').value = prompt;
      handleChatSubmit({ preventDefault: () => {} });
    }

    function handleChatSubmit(e) {
      e.preventDefault();
      const input = document.getElementById('chat-input');
      const msg = input.value.trim();
      if (!msg) return;
      input.value = '';
      addChatMessage('buyer', msg);

      const lower = msg.toLowerCase();
      let reply = '';
      if (/book|test drive|schedule|appointment/i.test(lower)) {
        const v = VEHICLES.find((x) => lower.includes(x.make.toLowerCase()) || lower.includes(x.model.toLowerCase())) || VEHICLES[0];
        const time = (msg.match(/\\b(\\d{1,2}(?::\\d{2})?\\s*(?:am|pm))\\b/i) || [null, '2:00 PM'])[1].toUpperCase();
        const apt = {
          customerName: (msg.match(/for\\s+([A-Z][a-z]+(?:\\s+[A-Z][a-z]+)?)/) || [null, 'Showroom Guest'])[1],
          contact: (msg.match(/\\d{3}[-.\\s]?\\d{3}[-.\\s]?\\d{4}/) || ['Provided at check-in'])[0],
          vehicleLabel: v.year + ' ' + v.make + ' ' + v.model + ' ' + v.trim,
          dateLabel: /today/i.test(lower) ? 'Today' : 'Tomorrow',
          timeLabel: time,
          status: 'Confirmed'
        };
        APPOINTMENTS.unshift(apt);
        renderAppointments();
        reply = 'Confirmed! I booked ' + apt.customerName + ' for a test drive in the ' + apt.vehicleLabel + ' ' + apt.dateLabel + ' at ' + apt.timeLabel + '. Ask for Elena when you arrive.';
      } else if (/aged|deal|oldest|discount/i.test(lower)) {
        const aged = VEHICLES.filter((v) => v.daysOnLot >= 60).sort((a, b) => b.daysOnLot - a.daysOnLot);
        reply = 'Our top aged-lot deals (60+ days on lot):\\n' + aged.map((v) => '• ' + v.year + ' ' + v.make + ' ' + v.model + ' — ' + fmt(v.price) + ' (' + v.daysOnLot + ' days on lot)').join('\\n');
      } else if (/payment|monthly|finance/i.test(lower)) {
        const v = VEHICLES.find((x) => lower.includes(x.make.toLowerCase()) || lower.includes(x.model.toLowerCase())) || VEHICLES[0];
        const down = Math.round(v.price * 0.15);
        const otd = Math.round(v.price * 1.0825 + 595);
        const fin = Math.max(0, otd - down);
        const r = 0.0649 / 12;
        const pmt = Math.round(fin * (r * Math.pow(1 + r, 60)) / (Math.pow(1 + r, 60) - 1));
        reply = 'On the ' + v.year + ' ' + v.make + ' ' + v.model + ' (' + fmt(v.price) + ') with ' + fmt(down) + ' down, estimated 60-month financing at 6.49% APR is ~' + fmt(pmt) + '/mo (est. ' + fmt(otd) + ' OTD).';
      } else {
        const capMatch = msg.match(/(\\d{2,3})(?:,000|k)/i);
        const cap = capMatch ? Number(capMatch[1]) * 1000 : Infinity;
        const matches = VEHICLES.filter((v) => {
          if (v.price > cap) return false;
          if (/suv/i.test(lower) && !v.bodyStyle.toLowerCase().includes('suv')) return false;
          if (/truck/i.test(lower) && v.bodyStyle !== 'Truck') return false;
          if (/electric|ev/i.test(lower) && v.fuelType !== 'Electric') return false;
          return true;
        }).slice(0, 3);
        reply = matches.length
          ? 'In-stock matches from our live lot:\\n' + matches.map((v) => '• ' + v.year + ' ' + v.make + ' ' + v.model + ' — ' + fmt(v.price) + ' (' + v.mileage.toLocaleString('en-US') + ' mi)').join('\\n')
          : 'We currently have ' + VEHICLES.length + ' vehicles in stock. Ask about SUVs, trucks, monthly payments, or type "book a test drive" to schedule a visit!';
      }
      addChatMessage('ai', reply);
    }

    // Boot
    document.getElementById('desk-vehicle').innerHTML = VEHICLES.map((v) =>
      '<option value="' + v.id + '">' + v.year + ' ' + v.make + ' ' + v.model + ' ' + v.trim + ' — ' + fmt(v.price) + '</option>'
    ).join('');
    renderLeads();
    renderInventory();
    loadDeskVehicle(VEHICLES[0].id);
    renderAppointments();
    addChatMessage('ai', 'Hi! I am Elena Vance at ' + DEALER.name + '. I can check live inventory, calculate monthly payments, or book a showroom test drive 24/7. How can I help?');
  </script>
</body>
</html>`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
