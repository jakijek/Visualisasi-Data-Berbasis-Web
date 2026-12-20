'use strict';

const currency = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});
const integer = new Intl.NumberFormat('id-ID');
const percent = new Intl.NumberFormat('id-ID', {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const axisCurrency = new Intl.NumberFormat('id-ID', { notation: 'compact' });
const monthNames = new Intl.DateTimeFormat('id-ID', { month: 'long', timeZone: 'UTC' });
const monthShort = new Intl.DateTimeFormat('id-ID', { month: 'short', timeZone: 'UTC' });
const palette = ['#674ad8', '#267f9e', '#3d9a80', '#d79534', '#ca6a8a', '#8a72a6'];
const byId = (id) => document.getElementById(id);

function normalizeLabel(value) {
  return value.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
}

function summarize(transactions, products) {
  if (!Array.isArray(transactions) || !transactions.length || !Array.isArray(products) || !products.length) {
    throw new Error('File transaksi atau produk tidak berisi data.');
  }

  const productIndex = new Map();
  const categoryCounts = new Map();
  for (const { ProductName, Variant, Category } of products) {
    const variant = Variant.trim();
    const label = variant && variant !== '-' ? ProductName + ' (' + variant + ')' : ProductName;
    const key = normalizeLabel(label);
    if (productIndex.has(key) || !Category.trim()) {
      throw new Error('Katalog memuat kategori kosong atau nama dan varian yang ambigu.');
    }
    productIndex.set(key, Category);
    categoryCounts.set(Category, 0);
  }

  const receipts = new Set();
  const outlets = new Set();
  const monthlySales = new Map();
  let sales = 0;
  let itemCount = 0;

  for (const { ReceiptNumber, Date, Outlet, TotalAmount, Items, TotalItem } of transactions) {
    if (!ReceiptNumber || receipts.has(ReceiptNumber) || !Number.isSafeInteger(TotalAmount) ||
      !/^2025-0[1-9]-\d{2}$/.test(Date)) {
      throw new Error('Nomor struk, tanggal, atau nilai pembayaran tidak sesuai.');
    }
    const items = Items.split(',').map(normalizeLabel);
    if (items.length !== TotalItem) {
      throw new Error('Jumlah nama produk pada struk tidak sesuai dengan TotalItem.');
    }
    for (const item of items) {
      const category = productIndex.get(item);
      if (!category) {
        throw new Error('Ada item struk yang tidak cocok dengan katalog.');
      }
      categoryCounts.set(category, categoryCounts.get(category) + 1);
    }

    const month = Date.slice(0, 7);
    monthlySales.set(month, (monthlySales.get(month) ?? 0) + TotalAmount);
    receipts.add(ReceiptNumber);
    outlets.add(Outlet);
    sales += TotalAmount;
    itemCount += TotalItem;
  }

  return {
    sales,
    itemCount,
    receipts: receipts.size,
    outlets: outlets.size,
    categories: Array.from(categoryCounts, ([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'id')),
    months: Array.from(monthlySales, ([key, amount]) => ({
      date: new Date(key + '-01T00:00:00Z'),
      amount,
    })).sort((a, b) => a.date - b.date),
  };
}

function setText(id, value) {
  byId(id).textContent = value;
}

function renderSummary(data) {
  setText('total-sales', currency.format(data.sales));
  setText('receipt-count', integer.format(data.receipts));
  setText('outlet-count', integer.format(data.outlets));
  setText('item-count', integer.format(data.itemCount));
  setText('category-count', integer.format(data.categories.length));

  const peak = data.months.reduce((highest, month) => month.amount > highest.amount ? month : highest);
  setText('peak-caption', 'Tertinggi · ' + monthNames.format(peak.date));
  setText('peak-value', currency.format(peak.amount));

  const monthlyData = byId('monthly-data');
  for (const { date, amount } of data.months) {
    const row = monthlyData.insertRow();
    const heading = document.createElement('th');
    heading.scope = 'row';
    heading.textContent = monthNames.format(date) + ' ' + date.getUTCFullYear();
    row.append(heading);
    row.insertCell().textContent = currency.format(amount);
  }

  const legend = byId('share-legend');
  data.categories.forEach(({ name, count }, index) => {
    const entry = document.createElement('li');
    const swatch = document.createElement('span');
    const label = document.createElement('span');
    const quantity = document.createElement('span');
    const share = document.createElement('span');
    swatch.className = 'legend-swatch';
    swatch.setAttribute('aria-hidden', 'true');
    swatch.style.backgroundColor = palette[index];
    label.className = 'legend-label';
    label.textContent = name;
    quantity.className = 'legend-count';
    quantity.textContent = integer.format(count) + ' item';
    share.className = 'legend-share';
    share.textContent = percent.format(count / data.itemCount);
    label.append(quantity);
    entry.append(swatch, label, share);
    legend.append(entry);
  });
}

function cartesianOptions(formatTick, tooltip, splitWords = false) {
  return {
    interaction: { mode: 'index', intersect: false },
    scales: {
      x: {
        grid: { display: false },
        border: { color: '#dce0eb' },
        ticks: {
          autoSkip: false,
          maxRotation: 0,
          padding: 5,
          font: { size: 11 },
          callback(value) {
            const label = this.getLabelForValue(value);
            return splitWords ? label.split(' ') : label;
          },
        },
      },
      y: {
        beginAtZero: true,
        border: { display: false },
        grid: { color: '#e9eaf2', drawTicks: false },
        ticks: { maxTicksLimit: 5, padding: 8, callback: formatTick },
      },
    },
    plugins: { tooltip: { callbacks: tooltip } },
  };
}

function renderCharts(data) {
  const Chart = window.Chart;
  Chart.defaults.color = '#545b70';
  Chart.defaults.font.family = "'Segoe UI', system-ui, sans-serif";
  Chart.defaults.font.size = 12;
  Chart.defaults.maintainAspectRatio = false;
  Chart.defaults.animation = false;
  Chart.defaults.plugins.legend.display = false;
  Chart.defaults.plugins.tooltip.backgroundColor = '#222239';
  Chart.defaults.plugins.tooltip.padding = 10;

  new Chart(byId('trend-chart'), {
    type: 'line',
    data: {
      labels: data.months.map(({ date }) => monthShort.format(date)),
      datasets: [{
        data: data.months.map(({ amount }) => amount),
        borderColor: '#674ad8',
        backgroundColor: 'rgba(103, 74, 216, 0.10)',
        fill: true,
        borderWidth: 2.5,
        tension: 0,
        pointBackgroundColor: '#674ad8',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      }],
    },
    options: cartesianOptions((value) => axisCurrency.format(value), {
      title: ([{ dataIndex }]) => monthNames.format(data.months[dataIndex].date),
      label: ({ raw }) => currency.format(raw),
    }),
  });

  const labels = data.categories.map(({ name }) => name);
  const counts = data.categories.map(({ count }) => count);

  new Chart(byId('category-chart'), {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        data: counts,
        backgroundColor: '#785ce0',
        hoverBackgroundColor: '#573ccc',
        borderRadius: 4,
        maxBarThickness: 48,
      }],
    },
    options: cartesianOptions((value) => integer.format(value), {
      label: ({ raw }) => integer.format(raw) + ' item',
    }, true),
  });

  new Chart(byId('share-chart'), {
    type: 'pie',
    data: {
      labels,
      datasets: [{
        data: counts,
        backgroundColor: palette,
        borderColor: '#fff',
        borderWidth: 2,
        hoverOffset: 4,
      }],
    },
    options: {
      layout: { padding: 5 },
      plugins: {
        tooltip: { callbacks: {
          label: ({ label, raw }) => label + ' · ' + integer.format(raw) + ' item (' +
            percent.format(raw / data.itemCount) + ')',
        } },
      },
    },
  });
}

async function loadJson(path) {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(path + ' gagal dimuat (HTTP ' + response.status + ').');
  }
  return response.json();
}

async function startDashboard() {
  const status = byId('status');
  const dashboard = byId('dashboard');
  status.hidden = false;
  try {
    if (!window.Chart) throw new Error('Pustaka Chart.js tidak tersedia.');
    const [transactions, products] = await Promise.all([
      loadJson('./data/transactions.json'),
      loadJson('./data/products.json'),
    ]);
    const data = summarize(transactions, products);
    renderSummary(data);
    dashboard.hidden = false;
    renderCharts(data);
    status.hidden = true;
  } catch (error) {
    dashboard.hidden = true;
    status.classList.add('error');
    status.setAttribute('role', 'alert');
    status.textContent = 'Dashboard gagal dimuat. Pastikan situs dibuka melalui server HTTP dan kedua file JSON serta Chart.js dapat diakses.';
    console.error('Gagal memuat dashboard:', error);
  }
}

startDashboard();
