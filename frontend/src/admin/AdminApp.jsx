import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Tag,
  MessageSquare,
  Settings,
  LogOut,
  Store,
  Bell,
  ChevronRight,
  Menu,
  X,
  Trash2,
  LayoutTemplate,
  ShieldCheck,
  Star,
  Sparkles
} from 'lucide-react';
import { AdminLogin } from './components/AdminLogin';
import { AdminDashboard } from './views/AdminDashboard';
import { AdminProducts } from './views/AdminProducts';
import { AdminTrash } from './views/AdminTrash';
import { AdminBanners } from './views/AdminBanners';
import { AdminOrders } from './views/AdminOrders';
import { AdminCustomOrders } from './views/AdminCustomOrders';
import { AdminUsers } from './views/AdminUsers';
import { AdminTeam } from './views/AdminTeam';
import { AdminCoupons } from './views/AdminCoupons';
import { AdminMessages } from './views/AdminMessages';
import { AdminSettings } from './views/AdminSettings';
import { AdminReviews } from './views/AdminReviews';
import { 
  getTrashProducts, 
  getMessages, 
  getProducts, 
  getOrders, 
  getCategories, 
  getUsersList, 
  getHeroSlides,
  getPendingReviewsCount,
  getAdminAuthHeaders
} from '../lib/cloudflareService';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'orders', label: 'Orders', icon: ShoppingCart },
  { id: 'custom-orders', label: 'Custom Orders', icon: Sparkles },
  { id: 'reviews', label: 'Customer Reviews', icon: Star },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'team', label: 'Admins & Staff', icon: ShieldCheck },
  { id: 'trash', label: 'Trash Bin', icon: Trash2 },
  { id: 'banners', label: 'Banners & Media', icon: LayoutTemplate },
  { id: 'coupons', label: 'Coupons', icon: Tag },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const VIEW_COMPONENTS = {
  dashboard: AdminDashboard,
  products: AdminProducts,
  orders: AdminOrders,
  'custom-orders': AdminCustomOrders,
  reviews: AdminReviews,
  customers: AdminUsers,
  team: AdminTeam,
  trash: AdminTrash,
  banners: AdminBanners,
  coupons: AdminCoupons,
  messages: AdminMessages,
  settings: AdminSettings,
};

function Sidebar({ activeView, onNavigate, onLogout, session, mobileOpen, onMobileClose, trashCount = 0, unreadMessagesCount = 0, unreadCustomOrdersCount = 0, pendingReviewsCount = 0 }) {

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={onMobileClose}
        />
      )}

      <aside
        className={`
          fixed top-0 left-0 h-full z-50 flex flex-col transition-transform duration-300
          lg:relative lg:translate-x-0 lg:z-auto
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
        style={{
          width: '240px',
          background: '#0f1117',
          borderRight: '1px solid rgba(255,255,255,0.06)',
          flexShrink: 0,
        }}
      >
        {/* Logo */}
        <div className="px-5 py-5 border-b border-white/5">
          <div className="flex items-center gap-3">
            <img
              src="/logo/logo without bg.png"
              alt="Azim Crafts"
              className="w-10 h-10 object-contain flex-shrink-0"
            />
            <div className="min-w-0">
              <p className="text-white font-bold text-sm leading-tight truncate">Azim Crafts</p>
              <p className="text-[10px] tracking-widest uppercase font-semibold" style={{ color: '#c8924b' }}>Admin Panel</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeView === id;
            return (
              <button
                key={id}
                onClick={() => { onNavigate(id); onMobileClose(); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group relative"
                style={{
                  background: isActive ? 'rgba(200,146,75,0.15)' : 'transparent',
                  color: isActive ? '#c8924b' : 'rgba(255,255,255,0.6)',
                }}
                onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.background = '#1a1d26'; e.currentTarget.style.color = 'rgba(255,255,255,0.9)'; }}
                onMouseLeave={(e) => { if (!isActive) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.6)'; } }}
              >
                {isActive && (
                  <span
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r-full"
                    style={{ background: '#c8924b' }}
                  />
                )}
                <Icon size={17} />
                <span className="flex-1 text-left truncate">{label}</span>
                {id === 'trash' && trashCount > 0 && (
                  <span className="bg-red-500/20 text-red-400 text-[10px] font-bold px-2 py-0.5 rounded-full border border-red-500/30">
                    {trashCount}
                  </span>
                )}
                {id === 'custom-orders' && unreadCustomOrdersCount > 0 && (
                  <span className="bg-amber-500/20 text-[#c8924b] text-[10px] font-bold px-2 py-0.5 rounded-full border border-amber-500/30 animate-pulse">
                    {unreadCustomOrdersCount}
                  </span>
                )}
                {id === 'messages' && unreadMessagesCount > 0 && (
                  <span className="bg-amber-500/20 text-[#c8924b] text-[10px] font-bold px-2 py-0.5 rounded-full border border-amber-500/30 animate-pulse">
                    {unreadMessagesCount}
                  </span>
                )}
                {id === 'reviews' && pendingReviewsCount > 0 && (
                  <span className="bg-amber-500/20 text-[#c8924b] text-[10px] font-bold px-2 py-0.5 rounded-full border border-amber-500/30 animate-pulse">
                    {pendingReviewsCount}
                  </span>
                )}
                {isActive && <ChevronRight size={13} className="opacity-60" />}
              </button>
            );
          })}
        </nav>

        {/* Session info + logout */}
        <div className="px-4 py-4 border-t border-white/5">
          <div className="flex items-center gap-3 mb-3 px-1">
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0" style={{ background: '#c8924b' }}>
              {(session?.name || 'A').charAt(0)}
            </div>
            <div className="min-w-0">
              <p className="text-white text-xs font-semibold truncate">{session?.name || 'Store Admin'}</p>
              <p className="text-gray-500 text-[10px] truncate">{session?.email || ''}</p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm transition-all text-red-400 hover:bg-red-900/20"
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export function AdminApp() {
  const [session, setSession] = useState(null);
  const [logoutReason, setLogoutReason] = useState('');
  const [activeView, setActiveView] = useState('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [trashCount, setTrashCount] = useState(0);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
  const [unreadCustomOrdersCount, setUnreadCustomOrdersCount] = useState(0);
  const [pendingReviewsCount, setPendingReviewsCount] = useState(0);

  const updateCounts = async () => {
    try {
      const [trash, msgs, chats, pendingRev] = await Promise.all([
        getTrashProducts().catch(() => []),
        getMessages().catch(() => []),
        fetch('/api/chat', { headers: getAdminAuthHeaders() }).then(r => r.ok ? r.json() : []).catch(() => []),
        getPendingReviewsCount().catch(() => 0)
      ]);
      setTrashCount(Array.isArray(trash) ? trash.length : 0);

      const isCustom = m => m.type === 'custom_order' || m.subject?.includes('Custom Quote') || m.subject?.includes('Custom Order') || m.subject?.includes('Bespoke');
      const customOrders = Array.isArray(msgs) ? msgs.filter(isCustom) : [];
      const normalMsgs = Array.isArray(msgs) ? msgs.filter(m => !isCustom(m)) : [];

      const unreadCustom = customOrders.filter(m => !m.read && !m.isResolved).length;
      const unreadMsgs = normalMsgs.filter(m => m.status === 'Unread' || !m.read).length;
      const unreadChats = Array.isArray(chats) ? chats.filter(c => !c.read && !c.isResolved).length : 0;

      setUnreadCustomOrdersCount(unreadCustom);
      setUnreadMessagesCount(unreadMsgs + unreadChats);
      setPendingReviewsCount(typeof pendingRev === 'number' ? pendingRev : 0);
    } catch {
      setTrashCount(0);
      setUnreadCustomOrdersCount(0);
      setUnreadMessagesCount(0);
      setPendingReviewsCount(0);
    }
  };

  useEffect(() => {
    updateCounts();
    window.addEventListener('vw_trash_updated', updateCounts);
    window.addEventListener('vw_messages_updated', updateCounts);
    window.addEventListener('vw_reviews_updated', updateCounts);
    return () => {
      window.removeEventListener('vw_trash_updated', updateCounts);
      window.removeEventListener('vw_messages_updated', updateCounts);
      window.removeEventListener('vw_reviews_updated', updateCounts);
    };
  }, []);

  const handleForceLogout = (reason = '') => {
    localStorage.removeItem('vw_admin_session');
    localStorage.removeItem('vw_admin_token');
    setSession(null);
    if (reason) setLogoutReason(reason);
  };

  const handleLogout = () => {
    const token = localStorage.getItem('vw_admin_token');
    if (token) {
      fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ action: 'admin_logout', token })
      }).catch(() => {});
    }
    localStorage.removeItem('vw_admin_session');
    localStorage.removeItem('vw_admin_token');
    setSession(null);
    setLogoutReason('');
  };

  // Single Active Session Verification: Checks D1 every 2.5s and logs out immediately if another device logs in
  useEffect(() => {
    let isCancelled = false;

    const checkSessionValidity = async () => {
      const stored = localStorage.getItem('vw_admin_session');
      const token = localStorage.getItem('vw_admin_token');
      if (!token || !stored) {
        if (session) handleForceLogout();
        return;
      }

      try {
        const res = await fetch('/api/auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ action: 'verify_admin_session', token })
        });
        const data = await res.json();
        if (isCancelled) return;

        if (data.success && data.valid) {
          if (!session) {
            try {
              setSession(JSON.parse(stored));
            } catch {}
          }
        } else {
          // Token is no longer active in Cloudflare D1 (e.g. another device logged in)
          const reasonMsg = data.reason === 'concurrent_login'
            ? 'Your account has been logged in on another device.'
            : (data.error || 'Your session has expired. Please log in again.');
          handleForceLogout(reasonMsg);
        }
      } catch (err) {
        // Network timeout / offline fallback
      }
    };

    // Run immediately
    checkSessionValidity();

    // Heartbeat every 2.5s to detect concurrent login from another device
    const heartbeat = setInterval(checkSessionValidity, 2500);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkSessionValidity();
      }
    };
    window.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', checkSessionValidity);

    return () => {
      isCancelled = true;
      clearInterval(heartbeat);
      window.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', checkSessionValidity);
    };
  }, [session]);

  // Pre-warm memory cache so tab switching between Products, Orders, Customers is 0ms instant!
  useEffect(() => {
    if (session) {
      getProducts().catch(() => {});
      getOrders().catch(() => {});
      getCategories().catch(() => {});
      getUsersList().catch(() => {});
      getHeroSlides().catch(() => {});
    }
  }, [session]);

  const getAuthHeaders = () => {
    const token = localStorage.getItem('vw_admin_token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    };
  };

  const handleLogin = (s) => {
    setLogoutReason('');
    setSession(s);
  };

  if (!session) {
    return <AdminLogin onLogin={handleLogin} logoutReason={logoutReason} />;
  }

  const ActiveView = VIEW_COMPONENTS[activeView] || AdminDashboard;
  const activeLabel = NAV_ITEMS.find((n) => n.id === activeView)?.label || 'Dashboard';

  return (
    <div className="flex h-screen overflow-hidden" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <Sidebar
        activeView={activeView}
        onNavigate={setActiveView}
        onLogout={handleLogout}
        session={session}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        trashCount={trashCount}
        unreadMessagesCount={unreadMessagesCount}
        unreadCustomOrdersCount={unreadCustomOrdersCount}
        pendingReviewsCount={pendingReviewsCount}
      />

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header
          className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b bg-white flex-shrink-0"
          style={{ borderColor: '#e5e7eb' }}
        >
          <div className="flex items-center gap-3">
            {/* Mobile menu button */}
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-gray-100 text-gray-600 transition-colors"
            >
              <Menu size={20} />
            </button>
            <div>
              <h1 className="font-bold text-gray-900 text-sm sm:text-base">{activeLabel}</h1>
              <p className="text-xs text-gray-400 hidden sm:block">Azim Crafts – Admin Control Panel</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 relative">
            <button 
              onClick={() => setNotificationsOpen(!notificationsOpen)}
              className="relative p-2 rounded-xl hover:bg-gray-100 text-gray-500 transition-colors cursor-pointer"
              title="Notifications & Alerts"
            >
              <Bell size={18} />
              {(unreadMessagesCount > 0 || unreadCustomOrdersCount > 0) && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#c8924b] rounded-full animate-pulse" />
              )}
            </button>

            {/* Interactive Notifications Dropdown */}
            {notificationsOpen && (
              <>
                <div 
                  className="fixed inset-0 z-40" 
                  onClick={() => setNotificationsOpen(false)} 
                />
                <div className="absolute right-0 top-12 w-80 sm:w-88 bg-white rounded-2xl shadow-2xl border border-gray-200 z-50 overflow-hidden animate-fade-in font-menu">
                  <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-neutral-50/80">
                    <div className="flex items-center gap-2">
                      <Bell size={16} className="text-[#c8924b]" />
                      <h4 className="font-bold text-gray-900 text-sm">Store Alerts &amp; Activity</h4>
                    </div>
                    {(unreadMessagesCount > 0 || unreadCustomOrdersCount > 0) && (
                      <span className="bg-amber-100 text-[#c8924b] text-[10px] font-bold px-2 py-0.5 rounded-full border border-amber-200">
                        {unreadMessagesCount + unreadCustomOrdersCount} unread
                      </span>
                    )}
                  </div>

                  <div className="p-2 space-y-1 max-h-80 overflow-y-auto divide-y divide-gray-50">
                    {/* Custom Orders Inquiries */}
                    <button
                      onClick={() => {
                        setActiveView('custom-orders');
                        setNotificationsOpen(false);
                      }}
                      className="w-full text-left p-3 hover:bg-amber-50/60 rounded-xl transition-colors flex items-start gap-3 cursor-pointer group"
                    >
                      <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-[#c8924b] flex items-center justify-center shrink-0 mt-0.5">
                        <Sparkles size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-gray-900 group-hover:text-[#c8924b]">
                            Custom Orders &amp; Commissions
                          </p>
                          <ChevronRight size={14} className="text-gray-400 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          {unreadCustomOrdersCount > 0 
                            ? `You have ${unreadCustomOrdersCount} unread custom requests`
                            : 'All custom requests are reviewed'}
                        </p>
                      </div>
                    </button>
                    {/* Live Chats & Inquiries */}
                    <button
                      onClick={() => {
                        setActiveView('messages');
                        setNotificationsOpen(false);
                      }}
                      className="w-full text-left p-3 hover:bg-amber-50/60 rounded-xl transition-colors flex items-start gap-3 cursor-pointer group"
                    >
                      <div className="w-8 h-8 rounded-lg bg-amber-100 text-[#c8924b] flex items-center justify-center shrink-0 mt-0.5">
                        <MessageSquare size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-gray-900 group-hover:text-[#c8924b]">
                            Customer Inquiries &amp; Live Chat
                          </p>
                          <ChevronRight size={14} className="text-gray-400 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          {unreadMessagesCount > 0 
                            ? `You have ${unreadMessagesCount} active conversations awaiting reply`
                            : 'All customer chats & inquiries are up to date'}
                        </p>
                      </div>
                    </button>

                    {/* Orders Notification */}
                    <button
                      onClick={() => {
                        setActiveView('orders');
                        setNotificationsOpen(false);
                      }}
                      className="w-full text-left p-3 hover:bg-blue-50/60 rounded-xl transition-colors flex items-start gap-3 cursor-pointer group"
                    >
                      <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                        <ShoppingCart size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-gray-900 group-hover:text-blue-600">
                            Orders &amp; Dispatches
                          </p>
                          <ChevronRight size={14} className="text-gray-400 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          View international customer orders &amp; tracking
                        </p>
                      </div>
                    </button>

                    {/* Catalog Status */}
                    <button
                      onClick={() => {
                        setActiveView('products');
                        setNotificationsOpen(false);
                      }}
                      className="w-full text-left p-3 hover:bg-emerald-50/60 rounded-xl transition-colors flex items-start gap-3 cursor-pointer group"
                    >
                      <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                        <Package size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-gray-900 group-hover:text-emerald-600">
                            Inventory &amp; Catalog
                          </p>
                          <ChevronRight size={14} className="text-gray-400 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          Manage 74 handcrafted products, prices &amp; stock
                        </p>
                      </div>
                    </button>
                  </div>

                  <div className="p-2.5 bg-neutral-50 border-t border-gray-100 text-center">
                    <button
                      onClick={() => {
                        setActiveView('messages');
                        setNotificationsOpen(false);
                      }}
                      className="text-[11px] font-bold text-[#c8924b] hover:underline cursor-pointer"
                    >
                      View All in Messages CRM &rarr;
                    </button>
                  </div>
                </div>
              </>
            )}
            <div className="flex items-center gap-2 pl-2 sm:pl-3 border-l border-gray-200">
              <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0" style={{ background: '#c8924b' }}>
                {(session?.name || 'A').charAt(0)}
              </div>
              <span className="text-sm font-semibold text-gray-700 hidden sm:block">{session?.name}</span>
            </div>
          </div>
        </header>

        {/* Scrollable content area */}
        <main className="flex-1 overflow-y-auto" style={{ background: '#f4f5f7' }}>
          <ActiveView onNavigate={setActiveView} getAuthHeaders={getAuthHeaders} />
        </main>
      </div>
    </div>
  );
}

export default AdminApp;
