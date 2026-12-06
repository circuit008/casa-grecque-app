const KEY = 'cg_order_history';

export function getOrderHistory() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch {
    return [];
  }
}

export function saveOrderToHistory(order) {
  const history = getOrderHistory();
  const entry = {
    order_number: order.order_number,
    location: order.location,
    total: order.total,
    created_at: order.created_at,
    payment_status: order.payment_status,
    items: order.items.map((i) => ({ id: i.id, name: i.name, price: i.price, qty: i.qty })),
  };
  localStorage.setItem(KEY, JSON.stringify([entry, ...history].slice(0, 20)));
}

export function updateOrderStatus(orderNumber, paymentStatus, status) {
  const history = getOrderHistory().map((o) =>
    o.order_number === orderNumber ? { ...o, payment_status: paymentStatus, status } : o
  );
  localStorage.setItem(KEY, JSON.stringify(history));
}
