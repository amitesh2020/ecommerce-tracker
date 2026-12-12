// State initialization with sample data if localStorage is empty
const STORAGE_KEY = 'trackCart_orders_v1';

const defaultOrders = [
  {
    id: '101',
    productName: 'Keychron K2 V2 Mechanical Keyboard',
    platform: 'Amazon',
    originalPrice: 8999,
    paidPrice: 7499,
    status: 'Delivered',
    date: '2026-11-28'
  },
  {
    id: '102',
    productName: 'Sony WH-1000XM5 Headphones',
    platform: 'Flipkart',
    originalPrice: 29990,
    paidPrice: 24990,
    status: 'Shipped',
    date: '2026-12-08'
  },
  {
    id: '103',
    productName: 'Samsung 27" IPS Monitor',
    platform: 'Croma',
    originalPrice: 18500,
    paidPrice: 14999,
    status: 'Wishlist',
    date: '2026-12-11'
  }
];

let orders = JSON.parse(localStorage.getItem(STORAGE_KEY)) || defaultOrders;

// DOM Elements
const trackerForm = document.getElementById('trackerForm');
const trackerTableBody = document.getElementById('trackerTableBody');
const emptyState = document.getElementById('emptyState');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');
const sortSelect = document.getElementById('sortSelect');
const clearAllBtn = document.getElementById('clearAllBtn');
const orderDateInput = document.getElementById('orderDate');

// Set default date input to today
orderDateInput.valueAsDate = new Date();

// Save state to localStorage
function saveOrders() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
}

// Format currency in INR
function formatINR(amount) {
  return '₹' + Number(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });
}

// Prevent HTML injection
function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// Update top summary metrics
function updateMetrics() {
  const activeOrders = orders.filter(item => item.status !== 'Wishlist');
  
  const totalOrders = activeOrders.length;
  const totalSpent = activeOrders.reduce((sum, item) => sum + item.paidPrice, 0);
  const totalSavings = activeOrders.reduce((sum, item) => {
    const diff = item.originalPrice - item.paidPrice;
    return sum + (diff > 0 ? diff : 0);
  }, 0);
  const inTransitCount = orders.filter(
    item => item.status === 'Ordered' || item.status === 'Shipped'
  ).length;

  document.getElementById('totalOrders').textContent = totalOrders;
  document.getElementById('totalSpent').textContent = formatINR(totalSpent);
  document.getElementById('totalSavings').textContent = formatINR(totalSavings);
  document.getElementById('inTransitCount').textContent = inTransitCount;
}

// Render filtered and sorted table rows
function renderTable() {
  const query = searchInput.value.toLowerCase().trim();
  const selectedStatus = statusFilter.value;
  const sortBy = sortSelect.value;

  // 1. Filter
  let filtered = orders.filter(item => {
    const matchesQuery =
      item.productName.toLowerCase().includes(query) ||
      item.platform.toLowerCase().includes(query);
    const matchesStatus =
      selectedStatus === 'All' || item.status === selectedStatus;

    return matchesQuery && matchesStatus;
  });

  // 2. Sort
  filtered.sort((a, b) => {
    if (sortBy === 'priceHigh') return b.paidPrice - a.paidPrice;
    if (sortBy === 'priceLow') return a.paidPrice - b.paidPrice;
    if (sortBy === 'savingsHigh') {
      return (b.originalPrice - b.paidPrice) - (a.originalPrice - a.paidPrice);
    }
    return new Date(b.date) - new Date(a.date); // Default: newest
  });

  // 3. Render DOM
  trackerTableBody.innerHTML = '';

  if (filtered.length === 0) {
    emptyState.classList.remove('hidden');
  } else {
    emptyState.classList.add('hidden');

    filtered.forEach(item => {
      const savings = item.originalPrice - item.paidPrice;
      const savingsPercent = item.originalPrice > 0
        ? Math.round((savings / item.originalPrice) * 100)
        : 0;

      const row = document.createElement('tr');
      row.innerHTML = `
        <td><strong>${escapeHTML(item.productName)}</strong></td>
        <td>${escapeHTML(item.platform)}</td>
        <td>${formatINR(item.originalPrice)}</td>
        <td>${formatINR(item.paidPrice)}</td>
        <td class="${savings > 0 ? 'text-success' : ''}">
          ${savings > 0 ? `${formatINR(savings)} (${savingsPercent}%)` : '—'}
        </td>
        <td><span class="badge badge-${item.status}">${item.status}</span></td>
        <td>${item.date}</td>
        <td>
          <div class="action-btns">
            <button class="btn-sm" onclick="cycleStatus('${item.id}')" title="Advance Status">
              Next Stage
            </button>
            <button class="btn-sm btn-delete" onclick="deleteOrder('${item.id}')" title="Delete">
              Delete
            </button>
          </div>
        </td>
      `;
      trackerTableBody.appendChild(row);
    });
  }

  updateMetrics();
}

// Add new item
trackerForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const newOrder = {
    id: Date.now().toString(),
    productName: document.getElementById('productName').value.trim(),
    platform: document.getElementById('platform').value,
    originalPrice: parseFloat(document.getElementById('originalPrice').value),
    paidPrice: parseFloat(document.getElementById('paidPrice').value),
    status: document.getElementById('status').value,
    date: document.getElementById('orderDate').value
  };

  orders.unshift(newOrder);
  saveOrders();
  renderTable();

  trackerForm.reset();
  orderDateInput.valueAsDate = new Date();
});

// Cycle status: Wishlist -> Ordered -> Shipped -> Delivered -> Wishlist
window.cycleStatus = function(id) {
  const stages = ['Wishlist', 'Ordered', 'Shipped', 'Delivered'];
  const order = orders.find(item => item.id === id);
  if (!order) return;

  const nextIndex = (stages.indexOf(order.status) + 1) % stages.length;
  order.status = stages[nextIndex];

  saveOrders();
  renderTable();
};

// Delete individual item
window.deleteOrder = function(id) {
  orders = orders.filter(item => item.id !== id);
  saveOrders();
  renderTable();
};

// Clear all data
clearAllBtn.addEventListener('click', () => {
  if (confirm('Are you sure you want to clear all tracked items?')) {
    orders = [];
    saveOrders();
    renderTable();
  }
});

// Event listeners for search, filter, and sort
searchInput.addEventListener('input', renderTable);
statusFilter.addEventListener('change', renderTable);
sortSelect.addEventListener('change', renderTable);

// Initial render
renderTable();