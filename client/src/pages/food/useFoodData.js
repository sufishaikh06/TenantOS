// client/src/pages/food/useFoodData.js
// Loads live Food tenant data from GET /api/workspace/items and returns
// dashboard metrics and the order/SLA feed.
import { useCallback, useEffect, useState } from 'react';
import api from '../../api'; // adjust if your api.js exports differently
import { buildMetrics, buildSlaFeed, getOrders } from './foodMetrics';

const EMPTY_METRICS = {
  totalOrders: 0,
  revenue: 0,
  averageOrderValue: 0,
  onTimePercent: 0,
  delayedCount: 0,
  byStatus: {},
};

export default function useFoodData() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/workspace/items');
      const list = Array.isArray(res.data) ? res.data : (Array.isArray(res.data?.items) ? res.data.items : []);
      setItems(list);
    } catch (err) {
      const status = err.response && err.response.status;
      if (status === 401) setError('Your session has expired. Please log in again.');
      else if (status === 403) setError('You do not have access to this workspace.');
      else setError(err.response?.data?.message || 'Could not load live data.');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const orders = getOrders(items);
  const metrics = items.length ? buildMetrics(items) : EMPTY_METRICS;
  const slaFeed = buildSlaFeed(orders);

  return { items, orders, metrics, slaFeed, loading, error, reload: load };
}
