import { motion } from 'framer-motion';
import { Leaf } from 'lucide-react';

export default function DashboardLoadingFallback({ fullscreen = false, label = 'Opening page' }) {
  return (
    <div className={`dashboard-route-loader ${fullscreen ? 'is-fullscreen' : ''}`} role="status" aria-live="polite">
      <motion.span className="dashboard-route-loader__mark" animate={{ rotate: [0, -8, 8, 0], scale: [1, 1.08, 1] }} transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}><Leaf size={22} /></motion.span>
      <div><b>{label}</b><span>Loading only what you need.</span></div>
    </div>
  );
}
