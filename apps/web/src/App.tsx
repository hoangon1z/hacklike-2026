import { AdminBlog } from './AdminBlog';
import { parseOrderLinks, chargePerOrder, planQuantities, type PendingBatch, type BatchReceipt } from './orderBatch';
import { UserAvatar } from './UserAvatar';
import { useDepositMonitor, DepositRecord } from './useDepositMonitor';
import { CryptoWalletSettings } from './CryptoWalletSettings';
import { DepositTxId } from './DepositTxId';
import { depositStatusText, depositNotice } from './depositStatus';
import { formatVND, formatUnitNumber } from './utils/formatVND';
import { AppSidebar } from './components/smm/AppSidebar';
import { TopNavbar } from './components/smm/TopNavbar';
import { AccountSummary } from './components/smm/AccountSummary';
import { ServiceSelector } from './components/smm/ServiceSelector';
import { ReactionSelector } from './components/smm/ReactionSelector';
import { HelpVideoCard } from './components/smm/HelpVideoCard';
import { NoticeCard } from './components/smm/NoticeCard';
import { FloatContactWidget } from './components/smm/FloatContactWidget';
import { OrderHistoryTab } from './components/smm/OrderHistoryTab';
import './smm-panel.css';
import { SeasonalEffectsOverlay } from './components/theme/SeasonalEffects';
import {
  ChristmasTree3D,
  Reindeer3D,
  Snowflake3D,
  TetBlossom3D,
  TetLantern3D,
} from './components/theme/SeasonalVectors';
import { notifySiteThemeUpdated, useSiteTheme } from './theme/SiteThemeContext';
import {
  SiteThemeAnimationLevel,
  SiteThemePreset,
} from './theme/siteTheme';
import { FormEvent, useEffect, useRef, useState } from "react";
import { AdminFinanceOverview } from './AdminFinanceOverview';
import { AdminProviderBalance } from './AdminProviderBalance';
import { LandingPage } from './LandingPage';
import { PlatformIcon } from './PlatformIcon';
import { AuthPages } from './AuthPages';
import {
  Routes,
  Route,
  NavLink,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  BarChart3,
  Bell,
  BookOpen,
  Boxes,
  CalendarClock,
  ChevronDown,
  CircleDollarSign,
  ClipboardList,
  CreditCard,
  Copy,
  Headphones,
  Info,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { api, ApiError, errorText, SessionUser } from "./api";
import { RequiredPasswordChange } from './RequiredPasswordChange';
import { PageLoader } from './PageLoader';
import { BrandLogo } from './BrandLogo';
import { OrderSuccessDialog, NotificationDialog } from './OrderSuccessDialog';
import { REACTIONS, groupReactionServices, serviceReaction, ReactionCode } from './serviceReactions';
import { DashboardHome, ProfilePage, NotificationsPage, AdminAnnouncements } from "./CustomerPages";
import { QRCodeSVG } from "qrcode.react";
import { ManagedUsers, ManagedOrders, ManagedPayments, ManagedAudits } from './AdminManagementPages';

type Service = {
  id: string | number;
  name: string;
  platform: string;
  price: number;
  providerRate?: number;
  providerServiceId?: string;
  previousProviderRate?: number;
  categoryEnabled?: boolean;
  updatedAt?: string;
  min: number;
  max: number;
  enabled: boolean;
  pricingMode?: "PERCENTAGE" | "FIXED_MARKUP" | "FIXED_PRICE";
  markupValue?: number;
  minimumSafeMargin?: number;
  systemEnabled?: boolean;
  providerEnabled?: boolean;
  providerType?: string;
  providerName?: string;
  providerDescription?: string | null;
  description?: string | null;
};
type RealOrder = {
  id: string;
  publicId: string;
  status: string;
  quantity: number;
  chargeAmount: string;
  costAmount?: string;
  providerOrderId?: string | null;
  createdAt: string;
  service: { displayName: string };
  user?: { email: string; displayName: string };
};
const unitMoney = (v: number) => formatVND(v / 1000, 3) + '/lượt';
const servicePlatform = (service: Service) => {
  const text = (service.platform + " " + service.name).toLowerCase();
  if (text.includes("facebook") || text.includes(" fb ")) return "Facebook";
  if (text.includes("tiktok")) return "TikTok";
  if (text.includes("instagram") || text.includes(" ig ")) return "Instagram";
  if (text.includes("youtube")) return "YouTube";
  if (text.includes("telegram")) return "Telegram";
  if (text.includes("twitter") || text.includes(" x ")) return "X";
  if (text.includes("thread")) return "Threads";
  if (text.includes("shopee") || text.includes("shoppe")) return "Shopee";
  return "Khác";
};
const serviceType = (service: Service) => {
  const text = (service.name + " " + service.platform).toLowerCase();
  const types: [string, string[]][] = [
    ["Like / Cảm xúc", ["like", "cảm xúc", "reaction"]],
    ["Theo dõi", ["follow", "follower", "theo dõi"]],
    ["Lượt xem", ["view", "mắt live", "lượt xem"]],
    ["Bình luận", ["comment", "bình luận", "cmt"]],
    ["Chia sẻ", ["share", "chia sẻ"]],
    ["Thành viên", ["member", "thành viên", "subscribers"]],
    ["Lưu bài", ["save", "lưu bài"]],
    ["Tương tác", ["engagement", "tương tác"]],
    ["Đánh giá", ["review", "đánh giá"]],
  ];
  return (
    types.find(([, keys]) => keys.some((key) => text.includes(key)))?.[0] ??
    "Khác"
  );
};


function Logo() {
  return (
    <div className="logo">
      <BrandLogo/>
      <img className="brand-logo-compact" src="/hacklike43-icon-192.png?v=3" alt="Hacklike43" width="38" height="38"/>
    </div>
  );
}

function LogoutConfirmation({ onClose, onConfirm }: { onClose: () => void; onConfirm: () => void | Promise<void> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  async function confirm() {
    if (busy) return;
    setBusy(true);
    setError("");
    try { await onConfirm(); }
    catch { setError("Chưa thể đăng xuất. Vui lòng thử lại."); setBusy(false); }
  }
  return <dialog ref={dialog} className="logout-dialog" aria-labelledby="logout-title" aria-describedby="logout-description" onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
    <span className="logout-dialog-icon"><LogOut size={25}/></span>
    <h2 id="logout-title">Bạn chắc chắn muốn đăng xuất?</h2>
    <p id="logout-description">Bạn sẽ cần đăng nhập lại để tiếp tục sử dụng tài khoản. Các đơn hàng đang chạy không bị ảnh hưởng.</p>
    {error && <p className="field-error" role="alert">{error}</p>}
    <div className="logout-dialog-actions">
      <button className="secondary" autoFocus disabled={busy} onClick={onClose}>Ở lại</button>
      <button className="primary" disabled={busy} onClick={confirm}>{busy ? "Đang đăng xuất…" : "Đăng xuất"}</button>
    </div>
  </dialog>;
}

function Shell({
  admin = false,
  user,
  onLogout,
}: {
  admin?: boolean;
  user: SessionUser;
  onLogout: () => void | Promise<void>;
}) {
  const { effectivePreset } = useSiteTheme();
  const [open, setOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [currentUser, setCurrentUser] = useState<SessionUser>(user);
  const [serviceNav, setServiceNav] = useState<Service[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  useEffect(() => {
    let active = true;
    const refresh = () => api<Array<{read:boolean}>>("/account/notifications").then(rows => { if(active) setUnreadNotifications(rows.filter(row => !row.read).length); }).catch(() => {});
    refresh();
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener("notifications-updated", refresh);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener("notifications-updated", refresh); };
  }, []);
  useEffect(() => {
    setCurrentUser(user);
  }, [user]);

  useEffect(() => {
    let active = true;
    const refreshUser = () => {
      api<SessionUser>("/auth/me").then(u => {
        if (active && u) setCurrentUser(u);
      }).catch(() => {});
    };
    window.addEventListener("wallet-updated", refreshUser);
    return () => {
      active = false;
      window.removeEventListener("wallet-updated", refreshUser);
    };
  }, []);

  const location = useLocation();
  const requestedPlatform =
    new URLSearchParams(location.search).get("platform") ?? "";
  const [expandedPlatform, setExpandedPlatform] = useState(requestedPlatform);

  useEffect(() => {
    if (admin) return;
    api<
      Array<{
        id: string;
        displayName: string;
        sellingRate: string;
        min: number;
        max: number;
        category: { name: string };
      }>
    >("/services")
      .then((rows) =>
        setServiceNav(
          rows.map((x) => ({
            id: x.id,
            name: x.displayName,
            platform: x.category.name,
            price: Number(x.sellingRate),
            min: x.min,
            max: x.max,
            enabled: true,
          })),
        ),
      )
      .catch(() => null);
  }, [admin]);

  useEffect(() => {
    if (requestedPlatform) setExpandedPlatform(requestedPlatform);
  }, [requestedPlatform]);

  const serviceMenu = [...new Set(serviceNav.map(servicePlatform))]
    .sort()
    .map((platformName) => ({
      platform: platformName,
      groups: [
        ...new Set(
          serviceNav
            .filter((service) => servicePlatform(service) === platformName)
            .map((service) => service.platform),
        ),
      ].sort(),
    }));

  const adminLinks = [
    ["/admin", "Tổng quan", LayoutDashboard],
    ["/admin/users", "Thành viên", Users],
    ["/admin/services", "Dịch vụ & giá", Boxes],
    ["/admin/orders", "Đơn hàng", ClipboardList],
    ["/admin/payments", "Nạp tiền", CreditCard],
    ["/admin/system", "Hệ thống", ShieldCheck],
    ["/admin/settings", "Cấu hình", Settings],
    ["/admin/announcements", "Bảng tin & khuyến mãi", BookOpen],
    ["/admin/blog", "Blog & SEO", BookOpen],
    ["/admin/audits", "Nhật ký quản trị", ShieldCheck],
  ];

  const initials = user.displayName
    .split(" ")
    .slice(-2)
    .map((x) => x[0])
    .join("")
    .toUpperCase();

  return (
    <div className={admin ? "shell admin-shell" : "shell customer-shell"}>
      {!admin && (effectivePreset !== 'noel' || location.pathname === '/dashboard') && <SeasonalEffectsOverlay showGarland={false} />}
      {!admin && (
        <AppSidebar
          open={open}
          onClose={() => setOpen(false)}
          serviceMenu={serviceMenu}
          user={user}
          onLogoutClick={() => setConfirmLogout(true)}
        />
      )}
      {admin && (
        <aside
        className={`${open ? "sidebar open" : "sidebar"} ${admin ? "admin-sidebar" : "customer-sidebar"}`}
      >
        <Logo />
        <button className="mobile-close" onClick={() => setOpen(false)} aria-label="Đóng menu">
          <X size={18} />
        </button>

        <nav className={admin ? "" : "customer-nav"}>
          {admin ? (
            <>
              <small className="nav-section-title">QUẢN TRỊ HỆ THỐNG</small>
              {adminLinks.map(([to, label, Icon]) => (
                <NavLink
                  key={to as string}
                  to={to as string}
                  end={to === "/admin"}
                  onClick={() => setOpen(false)}
                >
                  <Icon size={18} />
                  <span>{label as string}</span>
                </NavLink>
              ))}
            </>
          ) : (
            <>
              <small className="nav-section-title">CHỨC NĂNG CHÍNH</small>
              <NavLink to="/dashboard" onClick={() => setOpen(false)}>
                <LayoutDashboard size={18} />
                <span>Tổng quan</span>
              </NavLink>


              {serviceMenu.length > 0 && (
                <>
                  <small className="nav-section-title">NỀN TẢNG DỊCH VỤ</small>
                  {serviceMenu.map((item) => {
                    const expanded = expandedPlatform === item.platform;
                    return (
                      <div className="service-nav-group" key={item.platform}>
                        <button
                          type="button"
                          aria-expanded={expanded}
                          className={
                            expanded
                              ? "service-nav-parent open"
                              : "service-nav-parent"
                          }
                          onClick={() =>
                            setExpandedPlatform(expanded ? "" : item.platform)
                          }
                        >
                          <div className="platform-meta">
                            <span className="sidebar-platform-icon">
                              <PlatformIcon platform={item.platform} size={17} />
                            </span>
                            <b>{item.platform}</b>
                          </div>
                          <ChevronDown size={14} className="chevron" />
                        </button>
                        <div className={expanded ? "sidebar-accordion expanded" : "sidebar-accordion"}>
                          <div className="sidebar-accordion-inner">
                          <div className="service-nav-children">
                            {item.groups.map((groupName) => {
                              const target = `/order?platform=${encodeURIComponent(item.platform)}&group=${encodeURIComponent(groupName)}`;
                              const isActive =
                                location.pathname === "/order" &&
                                new URLSearchParams(location.search).get("platform") === item.platform &&
                                new URLSearchParams(location.search).get("group") === groupName;
                              return (
                                <NavLink
                                  key={groupName}
                                  to={target}
                                  className={() => isActive ? "active" : ""}
                                  onClick={() => setOpen(false)}
                                >
                                  {groupName}
                                </NavLink>
                              );
                            })}
                          </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </>
              )}

              <small className="nav-section-title">TÀI CHÍNH & HỖ TRỢ</small>
              <NavLink to="/profile" onClick={() => setOpen(false)}><Users size={18}/><span>Hồ sơ tài khoản</span></NavLink>
              <NavLink to="/notifications" onClick={() => setOpen(false)}><Bell size={18}/><span>Thông báo{unreadNotifications > 0 ? ` (${unreadNotifications})` : ""}</span></NavLink>
              <NavLink to="/deposit" onClick={() => setOpen(false)}>
                <Wallet size={18} />
                <span>Nạp tiền</span>
              </NavLink>
              <NavLink to="/pricing" onClick={() => setOpen(false)}>
                <BookOpen size={18} />
                <span>Bảng giá</span>
              </NavLink>
              <NavLink to="/support" onClick={() => setOpen(false)}>
                <Headphones size={18} />
                <span>Hỗ trợ trực tuyến</span>
              </NavLink>
            </>
          )}
        </nav>

        <div className="side-foot">
          <div className="avatar"><UserAvatar avatar={currentUser.avatar} initials={initials} /></div>
          <div className="user-info">
            <b>{user.displayName}</b>
            <span>
              <i />
              {admin ? "Quản trị viên" : "Khách hàng"}
            </span>
          </div>
          <button
            className="logout-btn"
            onClick={() => setConfirmLogout(true)}
            title="Đăng xuất tài khoản"
            aria-label="Đăng xuất"
          >
            <LogOut size={15} />
          </button>
        </div>
      </aside>
      )}

      <main>
        {admin ? (
        <header>
          <button className="menu" onClick={() => setOpen(true)} aria-label="Mở menu">
            <Menu size={19} />
          </button>
          <div className="search">
            <Search size={16} />
            <input placeholder="Tìm dịch vụ hoặc mã đơn..." />
          </div>
          <div className="header-actions">
            <NavLink to="/deposit" className="wallet-chip" title="Nạp thêm tiền vào tài khoản">
              <Wallet size={16} />
              <span>
                {user.wallet
                  ? formatVND(
                      Number(user.wallet.balance) - Number(user.wallet.reserved),
                    )
                  : formatVND(0)}
              </span>
              <span className="wallet-add">+</span>
            </NavLink>
            <NavLink to="/notifications" className="icon" title="Thông báo" aria-label="Thông báo">
              <Bell size={17} />
              {unreadNotifications > 0 && <i />}
            </NavLink>
            <NavLink to="/profile" className="mini-avatar" title="Hồ sơ tài khoản"><UserAvatar avatar={currentUser.avatar} initials={initials} /></NavLink>
          </div>
        </header>
        ) : (
          <TopNavbar
            serviceMenu={serviceMenu}
            breadcrumbPlatform={location.pathname === '/order' ? (requestedPlatform || 'Facebook') : ''}
            breadcrumbGroup={
              location.pathname === '/dashboard' ? 'Tổng quan' :
              location.pathname === '/pricing' ? 'Bảng giá' :
              location.pathname === '/profile' ? 'Thông tin cá nhân' :
              location.pathname === '/deposit' ? 'Nạp tiền' :
              location.pathname === '/notifications' ? 'Thông báo' :
              location.pathname === '/orders' ? (new URLSearchParams(location.search).get("group") ?? 'Lịch sử') :
              location.pathname === '/schedule' ? 'Đặt lịch' :
              location.pathname === '/order' ? (new URLSearchParams(location.search).get("group") ?? ((requestedPlatform || 'Facebook') === 'Facebook' ? 'FB Speed' : (requestedPlatform || 'Dịch vụ'))) :
              'Hệ thống'
            }
            user={currentUser}
            unreadNotifications={unreadNotifications}
            onOpenMobileMenu={() => setOpen(true)}
            onLogoutClick={() => setConfirmLogout(true)}
          />
        )}
        {admin ? <AdminRoutes /> : <CustomerRoutes userId={user.id} user={user} />}
      </main>
      {open && <div className="backdrop" onClick={() => setOpen(false)} />}
      {confirmLogout && <LogoutConfirmation onClose={() => setConfirmLogout(false)} onConfirm={onLogout}/>}
    </div>
  );
}

function CustomerRoutes({userId, user}:{userId:string; user: SessionUser}) {
  return (
    <Routes>
      <Route path="/dashboard" element={<DashboardHome />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/notifications" element={<NotificationsPage />} />
      <Route path="/order" element={<OrderPage user={user} />} />
      <Route path="/orders" element={<OrderPage user={user} />} />
      <Route path="/schedule" element={<ScheduledOrdersPage />} />
      <Route path="/deposit" element={<DepositPage key={userId} userId={userId} />} />
      <Route path="/pricing" element={<Pricing />} />
      <Route path="/support" element={<Support />} />
      <Route path="*" element={<Navigate to="/dashboard" />} />
    </Routes>
  );
}
function AdminRoutes() {
  return (
    <Routes>
      <Route index element={<AdminDashboard />} />
      <Route path="users" element={<ManagedUsers />} />
      <Route path="services" element={<AdminServicesAdvanced />} />
      <Route path="orders" element={<ManagedOrders />} />
      <Route path="payments" element={<ManagedPayments />} />
      <Route path="audits" element={<ManagedAudits />} />
      <Route path="system" element={<SystemHealth />} />
      <Route path="settings" element={<SettingsPage />} />
      <Route path="announcements" element={<AdminAnnouncements />} />
      <Route path="blog" element={<AdminBlog />} />
      <Route path="*" element={<Navigate to="/admin" />} />
    </Routes>
  );
}

function PageHead({
  eyebrow,
  title,
  desc,
  children,
}: {
  eyebrow: string;
  title: string;
  desc: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="page-head">
      <div>
        <small>{eyebrow}</small>
        <h1>{title}</h1>
        <p>{desc}</p>
      </div>
      {children}
    </div>
  );
}
function Stat({
  label,
  value,
  delta,
  color = "violet",
}: {
  label: string;
  value: string;
  delta: string;
  color?: string;
}) {
  return (
    <article className="stat">
      <div className={"stat-icon " + color}>
        <BarChart3 />
      </div>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{delta}</small>
      </div>
    </article>
  );
}


function ServiceOrderTabs() {
  const location = useLocation();
  const group = new URLSearchParams(location.search).get("group");
  if (!group) return null;
  return <nav className="service-order-tabs" aria-label="Quản lý đơn theo dịch vụ">
    {[["/order", "Mua dịch vụ"], ["/orders", "Danh sách đơn"], ["/schedule", "Lịch chạy đơn"]].map(([path, label]) => <NavLink key={path} to={`${path}${location.search}`} className={location.pathname === path ? "selected" : ""}>{path==='/order'?<Boxes size={16}/>:path==='/orders'?<ClipboardList size={16}/>:<CalendarClock size={16}/>} {label}</NavLink>)}
  </nav>;
}

function OrderPage({ user }: { user?: SessionUser }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [submittedOrder, setSubmittedOrder] = useState<{ publicId: string; scheduled: boolean } | null>(null);
  const queryParams = new URLSearchParams(location.search);
  const requestedPlatform = queryParams.get("platform") ?? "";
  const requestedGroup = queryParams.get("group") ?? "";
  const [services, setServices] = useState<Service[]>([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [serviceId, setServiceId] = useState("");
  const [confirmedReactionId, setConfirmedReactionId] = useState("");
  const [selectedReactionIds, setSelectedReactionIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [comments, setComments] = useState("");
  const [link, setLink] = useState("");
  const [batchMode, setBatchMode] = useState(false);
  const [batchText, setBatchText] = useState('');
  const pendingKey = 'order-batch-pending:' + user?.id;
  const [pendingBatch, setPendingBatch] = useState<PendingBatch | null>(() => {
    try { return JSON.parse(sessionStorage.getItem(pendingKey) || 'null'); } catch { return null; }
  });
  const [batchReceipt, setBatchReceipt] = useState<(BatchReceipt & { singlePost: boolean; scheduled: boolean }) | null>(null);
  const submitting = useRef(false);
  const batch = parseOrderLinks(batchText);
  const [notes, setNotes] = useState("");
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [scheduledAt, setScheduledAt] = useState("");
  const [feedback, setFeedback] = useState("");
  const [feedbackError, setFeedbackError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [orderSupport, setOrderSupport] = useState<Capabilities | null>(null);
  const [account, setAccount] = useState<SessionUser | null>(user ?? null);
  const [deposited, setDeposited] = useState<number | null>(null);
  const [loadingDeposited, setLoadingDeposited] = useState(true);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      void api<SessionUser>('/auth/me').then(value => { if(active)setAccount(value); }).catch(()=>{});
      void api<{totalDeposited:number}>('/account/dashboard').then(value=>{if(active){setDeposited(value.totalDeposited);setLoadingDeposited(false);}}).catch(()=>{if(active)setLoadingDeposited(false);});
    };
    refresh();window.addEventListener('wallet-updated',refresh);
    return()=>{active=false;window.removeEventListener('wallet-updated',refresh);};
  }, []);

  const loadOrderServices = () =>
    api<
      Array<{
        id: string;
        displayName: string;
        providerServiceId?: string;
        reactionGroup?: string;
        reactionCode?: ReactionCode;
        sellingRate: string;
        providerType: string;
        providerDescription: string | null;
        description: string | null;
        min: number;
        max: number;
        category: { name: string };
      }>
    >("/services").then((rows) => {
      const mapped = rows.map((x) => ({
        id: x.id,
        name: x.displayName,
        providerServiceId: x.providerServiceId || x.id,
        reactionGroup: x.reactionGroup,
        reactionCode: x.reactionCode,
        platform: x.category.name,
        price: Number(x.sellingRate),
        providerType: x.providerType,
        providerDescription: x.description ?? x.providerDescription,
        min: x.min,
        max: x.max,
        enabled: true,
      }));
      setServices(mapped);
      setLoadingServices(false);
    });

  useEffect(() => {
    loadOrderServices().catch(() => {
      setLoadingServices(false);
      setFeedbackError(true);
      setFeedback("Chưa thể tải danh sách dịch vụ. Vui lòng thử lại sau.");
    });
  }, []);

  useEffect(() => {
    api<Capabilities>("/health/capabilities")
      .then(setOrderSupport)
      .catch(() => null);
  }, []);

  // Graceful fallback to Facebook if no query params present
  const activePlatform = requestedPlatform || 'Facebook';
  const platformServices = services.filter((s) => servicePlatform(s) === activePlatform && s.enabled);
  const availableGroups = [...new Set(platformServices.map((s) => s.platform))];
  const activeGroup =
    requestedGroup && availableGroups.includes(requestedGroup)
      ? requestedGroup
      : (availableGroups[0] ?? (activePlatform === 'Facebook' ? 'LIKE BÀI VIẾT ( FB )' : ''));

  const filtered = services.filter(
    (s) =>
      servicePlatform(s) === activePlatform &&
      s.platform === activeGroup && s.enabled,
  );
  const serviceGroups = groupReactionServices(filtered);

  useEffect(() => {
    setServiceId((current) => {
      const nextId = filtered.some((x) => String(x.id) === current)
        ? current
        : String(serviceGroups[0]?.variants[0]?.id ?? "");
      if (nextId) {
        setConfirmedReactionId(nextId);
        setSelectedReactionIds((prev) => {
          const group = serviceGroups.find(g => g.variants.some(v => String(v.id) === nextId));
          const validPrev = prev.filter(id => group?.variants.some(v => String(v.id) === id));
          return validPrev.length ? validPrev : [nextId];
        });
      } else {
        setSelectedReactionIds([]);
      }
      return nextId;
    });
  }, [requestedPlatform, requestedGroup, services]);

  const selected = filtered.find((x) => String(x.id) === serviceId);
  const selectedGroup = serviceGroups.find(group => group.variants.some(service => String(service.id) === serviceId));
  const availableReactionCodes = (selectedGroup?.variants || [])
    .map(v => serviceReaction(v))
    .filter((r): r is ReactionCode => Boolean(r));
  const fbReactionSet = new Set<ReactionCode>(['like', 'love', 'care', 'haha', 'wow', 'sad', 'angry']);
  const canMultiSelectReactions = availableReactionCodes.length > 1 && availableReactionCodes.every(code => fbReactionSet.has(code));
  const selectedVariants = canMultiSelectReactions
    ? (selectedGroup?.variants ?? []).filter(v => selectedReactionIds.includes(String(v.id)))
    : (selected ? [selected] : []);
  const activeVariants = selectedVariants.length ? selectedVariants : (selected ? [selected] : []);
  const selectedReactionCodes = activeVariants
    .map(v => serviceReaction(v))
    .filter((r): r is ReactionCode => Boolean(r));
  const reaction = selected ? serviceReaction(selected) : null;
  const validReaction = !reaction || (canMultiSelectReactions ? selectedVariants.length > 0 : confirmedReactionId === serviceId);
  const reactionDetails = REACTIONS.find(item => item.code === reaction);
  const customComments = selected?.providerType === "Custom Comments";
  const commentLines = comments.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const orderQuantity = customComments ? commentLines.length : quantity;
  const descriptionDocument = new DOMParser().parseFromString(selected?.providerDescription ?? "", "text/html");
  descriptionDocument.querySelectorAll("style,script").forEach(node => node.remove());
  const serviceDescription = descriptionDocument.body.textContent?.trim();

  const { quantities, min: minQuantity, max: maxQuantity, valid: validQuantity } =
    planQuantities(activeVariants, orderQuantity);
  const splitQuantity = activeVariants.length > 1;
  useEffect(() => {
    if (maxQuantity !== undefined && minQuantity <= maxQuantity) {
      setQuantity(current => current < minQuantity || current > maxQuantity ? minQuantity : current);
    }
  }, [serviceId, minQuantity, maxQuantity]);

  const validLink = batchMode ? batch.links.length > 0 && !batch.errors.length : /^https?:\/\/\S+$/i.test(link.trim());
  const validSchedule =
    !scheduleEnabled ||
    (Boolean(scheduledAt) &&
      new Date(scheduledAt+'+07:00').getTime() >= Date.now() + 30_000);
  const total = selected ? (selected.price * orderQuantity) / 1000 : 0;

  const isMultiOrder = batchMode || activeVariants.length > 1;
  const linkCount = batchMode ? batch.links.length : 1;
  const totalOrdersCount = linkCount * activeVariants.length;
  const batchTooLarge = totalOrdersCount > 150;
  const unitPrices = [...new Set(activeVariants.map(v => v.price))].sort((a, b) => a - b);
  const unitPriceLabel = unitPrices.length > 1
    ? `${formatUnitNumber(unitPrices[0])} – ${formatUnitNumber(unitPrices[unitPrices.length - 1])}`
    : formatUnitNumber(unitPrices[0] ?? 0);
  const perOrder = selected ? chargePerOrder(selected.price, orderQuantity) : 0;
  const perLinkTotal = activeVariants.reduce((sum, v, i) => sum + chargePerOrder(v.price, quantities[i]), 0);
  const batchTotal = Math.round(perLinkTotal * 100) * linkCount / 100;

  async function sendBatch(request: PendingBatch) {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true); setFeedback(''); setFeedbackError(false);
    try {
      sessionStorage.setItem(pendingKey, JSON.stringify(request));
      setPendingBatch(request);
      const result = await api<BatchReceipt>('/orders/batch', {
        method: 'POST', headers: { 'idempotency-key': request.key }, body: JSON.stringify(request.body),
      });
      setBatchReceipt({
        ...result,
        singlePost: Boolean(request.body.splitQuantity && request.body.links.length === 1),
        scheduled: Boolean(request.body.scheduledAt),
      });
      setBatchText(''); setLink(''); setPendingBatch(null);
      sessionStorage.removeItem(pendingKey);
      window.dispatchEvent(new Event('wallet-updated'));
    } catch (err) {
      const code = err instanceof ApiError ? err.code : '';
      const errors: Record<string,string> = {
        INSUFFICIENT_BALANCE: 'Số dư không đủ cho cả lô. Chưa tạo đơn nào.',
        SERVICE_PRICE_UPDATED: 'Giá dịch vụ đã thay đổi. Vui lòng kiểm tra lại tổng tiền.',
        INVALID_SCHEDULE_TIME: 'Giờ hẹn phải cách hiện tại từ 30 giây đến 90 ngày.',
        SERVICE_UNAVAILABLE: 'Server hiện không khả dụng.',
        ORDER_QUANTITY_OUT_OF_RANGE: 'Số lượng mỗi bài nằm ngoài giới hạn server.',
        INVALID_COMMENTS: 'Vui lòng kiểm tra nội dung bình luận.',
        BATCH_TOO_LARGE: 'Tổng số đơn mỗi lần mua tối đa 150 đơn (số bài × số cảm xúc).',
        VALIDATION_ERROR: 'Dữ liệu chưa hợp lệ. Vui lòng kiểm tra lại danh sách link.',
      };
      if (errors[code]) {
        setPendingBatch(null); sessionStorage.removeItem(pendingKey);
        if (code === 'SERVICE_PRICE_UPDATED') await loadOrderServices().catch(() => null);
      }
      setFeedbackError(true);
      setFeedback(errors[code] || 'Chưa xác nhận được kết quả. Kiểm tra lại lần mua đang chờ bằng cùng mã yêu cầu.');
    } finally {
      submitting.current = false; setBusy(false);
    }
  }

  async function submit() {
    if (busy || submitting.current || pendingBatch) return;
    if (!selected || !validLink || !validQuantity || !validSchedule || !validReaction) {
      setFeedbackError(true);
      setFeedback(
        !validReaction
          ? "Vui lòng chọn cảm xúc trước khi đặt đơn."
          : !validLink
          ? "Đường dẫn phải bắt đầu bằng http:// hoặc https://."
          : !validQuantity
            ? "Số lượng chưa nằm trong giới hạn của dịch vụ."
            : "Thời gian chạy phải cách hiện tại ít nhất 30 giây.",
      );
      return;
    }
    if (isMultiOrder) {
      if (batchTooLarge) {
        setFeedbackError(true);
        setFeedback('Tổng số đơn mỗi lần mua tối đa 150 đơn (số bài × số cảm xúc).');
        return;
      }
      const primary = activeVariants[0];
      await sendBatch({ key: crypto.randomUUID(), body: {
        serviceId: String(primary.id),
        serviceIds: activeVariants.map(v => String(v.id)),
        links: batchMode ? batch.links : [link.trim()],
        quantity: orderQuantity,
        splitQuantity: splitQuantity || undefined,
        expectedRate: primary.price,
        expectedRates: Object.fromEntries(activeVariants.map(v => [String(v.id), v.price])),
        comments: customComments ? commentLines.join('\n') : undefined,
        scheduledAt: scheduleEnabled ? new Date(scheduledAt + '+07:00').toISOString() : undefined,
      } });
      return;
    }
    setBusy(true);
    setFeedback("");
    setFeedbackError(false);
    try {
      const order = await api<{ publicId: string }>("/orders", {
        method: "POST",
        headers: { "idempotency-key": crypto.randomUUID() },
        body: JSON.stringify({
          serviceId: String(selected.id),
          expectedRate: selected.price,
          link,
          quantity: orderQuantity,
          comments: customComments ? commentLines.join("\n") : undefined,
          scheduledAt: scheduleEnabled
            ? new Date(scheduledAt+'+07:00').toISOString()
            : undefined,
        }),
      });
      setSubmittedOrder({ publicId: order.publicId, scheduled: scheduleEnabled });
      window.dispatchEvent(new Event('wallet-updated'));
      setConfirmedReactionId("");
      setLink("");
      setComments("");
    } catch (e) {
      setFeedbackError(true);
      const code = e instanceof ApiError ? e.code : "INTERNAL_ERROR";
      if (code === "SERVICE_PRICE_UPDATED")
        await loadOrderServices().catch(() => null);
      setFeedback(
        code === "INSUFFICIENT_BALANCE"
          ? "Số dư không đủ để tạo đơn. Vui lòng nạp thêm tiền."
          : code === "ORDER_QUANTITY_OUT_OF_RANGE"
            ? "Số lượng nằm ngoài giới hạn dịch vụ."
            : code === "SERVICE_PRICE_UPDATED"
              ? "Giá dịch vụ vừa thay đổi và giá cũ có thể gây bán lỗ. Hệ thống đã tải lại giá mới; vui lòng kiểm tra tổng tiền rồi đặt lại."
              : code === "INVALID_COMMENTS" ? "Vui lòng nhập mỗi bình luận trên một dòng, đúng giới hạn dịch vụ." : errorText(code),
      );
    } finally {
      setBusy(false);
    }
  }

  // Map serviceGroups to clean ServiceSelector items
  const selectorItems = serviceGroups.map((group) => {
    const checked = group.variants.some(service => String(service.id) === serviceId);
    const service = (checked ? selected : undefined) ?? group.variants[0];
    return {
      id: String(service.id),
      name: group.name,
      providerServiceId: (service as any).providerServiceId || String(service.id),
      price: service.price,
      min: service.min,
      max: service.max,
      providerDescription: service.providerDescription,
      enabled: service.enabled,
    };
  });

  const handleServiceSelect = (id: string) => {
    setServiceId(id);
    const s = filtered.find(x => String(x.id) === id);
    const r = s ? serviceReaction(s) : null;
    if (r) {
      setConfirmedReactionId(id);
      setSelectedReactionIds([id]);
    } else {
      setConfirmedReactionId("");
      setSelectedReactionIds([]);
    }
  };

  const handleReactionSelect = (code: ReactionCode) => {
    const variant = selectedGroup?.variants.find(v => serviceReaction(v) === code);
    if (!variant) return;
    const vid = String(variant.id);
    if (canMultiSelectReactions) {
      setSelectedReactionIds((prev) => {
        const exists = prev.includes(vid);
        if (exists) {
          if (prev.length <= 1) return prev;
          const next = prev.filter((id) => id !== vid);
          if (serviceId === vid) {
            setServiceId(next[0]);
            setConfirmedReactionId(next[0]);
          }
          return next;
        }
        setServiceId(vid);
        setConfirmedReactionId(vid);
        return [...prev, vid];
      });
      return;
    }
    setServiceId(vid);
    setConfirmedReactionId(vid);
    setSelectedReactionIds([vid]);
  };

  return (
    <div className="smm-customer-page-wrap">
      {pendingBatch && <section className="card batch-receipt" role="status">
        <strong>Lần mua đang chờ xác nhận</strong>
        <button className="secondary" disabled={busy} onClick={() => sendBatch(pendingBatch)}>Kiểm tra lại lần mua</button>
      </section>}
      {batchReceipt?.singlePost && <NotificationDialog
        title={batchReceipt.scheduled ? 'Đã tạo lịch chạy đơn' : 'Đã tiếp nhận đơn hàng'}
        onClose={() => setBatchReceipt(null)}
        actions={<button type="button" className="primary" onClick={() => {
          setBatchReceipt(null);
          navigate(batchReceipt.scheduled ? '/schedule' : '/orders?batch=' + encodeURIComponent(batchReceipt.batchId));
        }}>Xem đơn hàng</button>}
      >
        <div className="order-success-code"><span>Mã giao dịch</span><strong>{batchReceipt.batchId}</strong></div>
        <p>{batchReceipt.orders.reduce((sum, order) => sum + order.quantity, 0).toLocaleString('vi-VN')} lượt cảm xúc</p>
      </NotificationDialog>}
      {batchReceipt && !batchReceipt.singlePost && <section className="card batch-receipt" aria-label="Kết quả mua nhiều đơn">
        <h2>Đã tạo {batchReceipt.orders.length} đơn</h2>
        <p>Mã lô {batchReceipt.batchId}. Theo dõi tiến trình từng đơn trong lịch sử.</p>
        <ul>{batchReceipt.orders.map(order => <li key={order.publicId}><strong>{order.publicId}</strong>{order.service?.displayName ? ` · ${order.service.displayName}` : ''} · {order.quantity} lượt · {formatVND(order.chargeAmount, 2)}<small>{order.link}</small></li>)}</ul>
        <NavLink to={'/orders?batch=' + encodeURIComponent(batchReceipt.batchId)} onClick={() => setBatchReceipt(null)}>Xem lịch sử lô</NavLink>
        <button className="secondary" onClick={() => setBatchReceipt(null)}>Đóng</button>
      </section>}
      {submittedOrder && <OrderSuccessDialog
        publicId={submittedOrder.publicId}
        scheduled={submittedOrder.scheduled}
        onClose={() => setSubmittedOrder(null)}
        onViewOrders={() => {
          setSubmittedOrder(null);
          navigate(`${submittedOrder.scheduled ? '/schedule' : '/orders'}${location.search}`);
        }}
      />}

      {/* 3 Summary Cards with Red Marquee Warning */}
      <AccountSummary user={account || user || null} totalDeposited={deposited} loadingDeposited={loadingDeposited} />

      {/* ONE Large White Rounded Container */}
      <div className="smm-main-container">
        {/* Top Tabs: [ Mua Dịch Vụ ]  [ Lịch Sử ] */}
        <div className="smm-top-tabs">
          <NavLink
            to={`/order${location.search}`}
            className={location.pathname === '/order' ? 'smm-tab-link active' : 'smm-tab-link'}
          >
            <Boxes size={16} />
            <span>Mua Dịch Vụ</span>
          </NavLink>
          <NavLink
            to={`/orders${location.search}`}
            className={location.pathname === '/orders' ? 'smm-tab-link active' : 'smm-tab-link'}
          >
            <ClipboardList size={16} />
            <span>Lịch Sử</span>
          </NavLink>
        </div>

        {location.pathname === '/orders' ? (
          <OrderHistoryTab
            key={queryParams.get('batch') || activeGroup}
            activeGroup={queryParams.has('batch') ? undefined : activeGroup}
            initialSearch={queryParams.get('batch') || ''}
            onNewOrderClick={() => navigate(`/order${location.search}`)}
          />
        ) : (
          /* 2-Column Content Grid (Desktop: 72% / 28%, gap: 20px) */
          <div className="smm-order-grid">
          {/* LEFT Form Column (72%) */}
          <div className="smm-form-column">
            {/* Batch toggle switch */}
            <div className="smm-batch-toggle-row">
              <button
                type="button"
                className={`smm-switch ${batchMode ? 'active' : ''}`}
                disabled={busy || !!pendingBatch}
                onClick={() => setBatchMode(!batchMode)}
                role="switch"
                aria-checked={batchMode}
                aria-label="Mua nhiều đơn cùng lúc"
              >
                <span className="smm-switch-thumb" />
              </button>
              <span className="smm-batch-label">Mua nhiều đơn cùng lúc</span>
            </div>

            {/* ID hoặc link bài viết */}
            <div className="smm-form-field">
              <label className="smm-form-label">
                {batchMode ? "Danh sách link — mỗi dòng một bài" : customComments ? "Link bài viết / video cần bình luận" : "ID hoặc link bài viết cần chạy"}
              </label>
              {batchMode ? <>
                <textarea className="smm-textarea" rows={5} aria-label="Danh sách link" value={batchText} disabled={busy}
                  placeholder={'https://…/bai-viet-1\nhttps://…/bai-viet-2'} onChange={event => setBatchText(event.target.value)} />
                {batch.errors.map(error => <small className="field-error" key={error}>{error}</small>)}
              </> : <input
                className="smm-input-text"
                placeholder="Hãy nhập đúng link, sai k hoàn tiền"
                value={link}
                onChange={(e) => setLink(e.target.value)}
              />
              }
              {!batchMode && link && !validLink && (
                <small className="field-error">
                  Đường dẫn phải bắt đầu bằng http:// hoặc https://
                </small>
              )}
            </div>

            {/* Server Selection */}
            <div className="smm-service-section">
              <label className="smm-form-label">Chọn server</label>
              <ServiceSelector
                services={selectorItems}
                selectedId={serviceId}
                onSelect={handleServiceSelect}
                serviceDescription={serviceDescription}
                loading={loadingServices}
              />
            </div>

            {/* Facebook-style circular reactions: ONLY when this service group has reactions */}
            {availableReactionCodes.length > 0 && (
              <ReactionSelector
                availableCodes={availableReactionCodes}
                selectedCode={reactionDetails?.code ?? availableReactionCodes[0]}
                selectedCodes={selectedReactionCodes}
                multiSelect={canMultiSelectReactions}
                onSelect={handleReactionSelect}
                disabled={busy}
              />
            )}

            {/* Custom comments if applicable */}
            {customComments && (
              <div className="smm-form-field">
                <label className="smm-form-label">
                  Nội dung bình luận <span className="field-error">*</span>
                </label>
                <textarea
                  className="smm-textarea"
                  rows={5}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="Nhập mỗi bình luận trên một dòng"
                />
                <small>
                  {batchMode && "Danh sách bình luận này áp dụng giống nhau cho từng bài. "}Mỗi dòng không trống tương ứng 1 bình luận. Đã nhập <b>{commentLines.length}</b> bình luận.
                </small>
              </div>
            )}

            {/* Số lượng */}
            <div className="smm-form-field">
              <label className="smm-form-label">
                {splitQuantity
                  ? (batchMode ? "Tổng số lượt mỗi bài (chia đều cho các cảm xúc)" : "Tổng số lượt (chia đều cho các cảm xúc)")
                  : batchMode ? "Số lượng mỗi bài" : "Số lượng"}
              </label>
              <input
                className="smm-input-text"
                type="number"
                value={orderQuantity}
                readOnly={customComments}
                min={minQuantity}
                max={maxQuantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
              />
              {selected && !validQuantity && (
                <small className="field-error">
                  {maxQuantity !== undefined && minQuantity > maxQuantity
                    ? "Không thể chia đều trong giới hạn của các dịch vụ này. Vui lòng đổi cảm xúc."
                    : `Nhập số nguyên từ ${minQuantity.toLocaleString("vi-VN")} đến ${(maxQuantity ?? selected.max).toLocaleString("vi-VN")}.`}
                </small>
              )}
            </div>

            {/* Giá Tiền Mỗi Tương Tác (read-only) */}
            <div className="smm-form-field">
              <label className="smm-form-label">Giá Tiền Mỗi Tương Tác</label>
              <input
                className="smm-input-text read-only"
                readOnly
                value={unitPriceLabel}
              />
            </div>

            {/* Tổng Giá (read-only) */}
            <div className="smm-form-field">
              <label className="smm-form-label">Tổng Giá</label>
              <input
                className="smm-input-text read-only"
                readOnly
                value={isMultiOrder ? formatVND(batchTotal, 2) : selected ? `${new Intl.NumberFormat('vi-VN').format(Math.round(total))} VND` : "0 VND"}
              />
            </div>

            {/* Hẹn giờ lên đơn */}
            <div className="schedule-order-setting">
              <div>
                <b>Hẹn giờ lên đơn</b>
                <small>Đơn chỉ được gửi sang nhà cung cấp khi đến thời gian đã chọn.</small>
              </div>
              <button
                className={scheduleEnabled ? "toggle on" : "toggle"}
                onClick={() => setScheduleEnabled((value) => !value)}
                aria-label="Bật tắt hẹn giờ lên đơn"
                role="switch"
                aria-checked={scheduleEnabled}
              >
                <i />
              </button>
            </div>
            {scheduleEnabled && (
              <div className="smm-form-field">
                <label className="smm-form-label">Thời gian chạy (giờ Việt Nam, UTC+7)</label>
                <input
                  className="smm-input-text"
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                />
              </div>
            )}

            {/* Ghi chú */}
            <div className="smm-form-field">
              <label className="smm-form-label">Ghi chú</label>
              <input
                className="smm-input-text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tuỳ chọn. Dùng để ghi chú đơn hàng của bạn"
              />
            </div>

            {/* Feedback / Error */}
            {feedback && (
              <div className={feedbackError ? "form-error" : "form-success"}>
                {feedback}
              </div>
            )}

            {batchMode && selected && (!reaction || !fbReactionSet.has(reaction)) && <div className="batch-summary" aria-live="polite">
              <strong>{linkCount} đơn × {orderQuantity.toLocaleString("vi-VN")} lượt = {(linkCount * orderQuantity).toLocaleString("vi-VN")} lượt</strong>
              <small>{formatVND(perOrder, 2)} mỗi đơn · Tổng giữ từ ví: {formatVND(batchTotal, 2)}</small>
            </div>}
            {batchTooLarge && <small className="field-error">Tổng số đơn mỗi lần mua tối đa 150 đơn (số bài × số cảm xúc).</small>}
            {/* Bottom Actions: [ Mua ] [ Quản Lý ID ] */}
            <div className="smm-order-actions-row">
              <button
                className="smm-btn-buy"
                disabled={
                  !selected ||
                  !validLink ||
                  !validQuantity ||
                  !validSchedule ||
                  !validReaction || batchTooLarge || !!pendingBatch ||
                  busy
                }
                onClick={submit}
              >
                {busy
                  ? "Đang ghi nhận…"
                  : isMultiOrder && !(splitQuantity && linkCount === 1) ? `Xác nhận mua ${totalOrdersCount} đơn` : scheduleEnabled
                    ? "Xác nhận đặt lịch"
                    : "Mua"}
              </button>
              <NavLink to={`/orders${location.search}`} className="smm-btn-manage-id">
                <CalendarClock size={16} />
                <span>Quản Lý ID</span>
              </NavLink>
            </div>
          </div>

          {/* RIGHT Column (28%) */}
          <div className="smm-sidebar-column">
            {selected && (customComments || serviceType(selected) === "Bình luận") && <HelpVideoCard />}
            <NoticeCard
              serviceDescription={serviceDescription}
              orderSupport={orderSupport}
            />
          </div>
        </div>
        )}

        {/* Footer */}
        <footer className="smm-page-footer">
          <span>2020 © @hacklike43.net</span> | <a href="#terms">Điều khoản sử dụng</a>
        </footer>
      </div>

      {/* Floating Support Dock */}
      <FloatContactWidget support={orderSupport} />
    </div>
  );
}

function RealOrderTable({
  items,
  admin = false,
}: {
  items: RealOrder[];
  admin?: boolean;
}) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Mã đơn</th>
            {admin && <th>Khách hàng</th>}
            <th>Dịch vụ</th>
            <th>Trạng thái</th>
            <th>Số lượng</th>
            <th>Thành tiền</th>
          </tr>
        </thead>
        <tbody>
          {items.map((o) => (
            <tr key={o.id}>
              <td>
                <b>{o.publicId}</b>
              </td>
              {admin && <td>{o.user?.email ?? "—"}</td>}
              <td>{o.service.displayName}</td>
              <td>
                <span
                  className={
                    "status " +
                    (o.status === "COMPLETED"
                      ? "success"
                      : o.status.includes("WAITING")
                        ? "warning"
                        : "info")
                  }
                >
                  <i />
                  {statusLabel[o.status] ?? o.status}
                </span>
              </td>
              <td>{o.quantity.toLocaleString("vi-VN")}</td>
              <td>
                <b>{formatVND(Number(o.chargeAmount))}</b>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!items.length && <div className="empty">Chưa có dữ liệu.</div>}
    </div>
  );
}
const statusLabel: Record<string, string> = {
  CREATED: "Đã tiếp nhận",
  SCHEDULED: "Đang chờ lịch",
  FUNDS_RESERVED: "Đã tiếp nhận",
  QUEUED: "Đang chờ xử lý",
  WAITING_PROVIDER_BALANCE: "Đang chờ xử lý",
  WAITING_PROVIDER_SYNC: "Đang chờ hệ thống",
  PRICE_CONFLICT: "Đang được kiểm tra",
  SUBMITTING: "Đang khởi tạo",
  SUBMISSION_UNKNOWN: "Đang được kiểm tra",
  SUBMITTED: "Đã gửi",
  IN_PROGRESS: "Đang thực hiện",
  COMPLETED: "Hoàn thành",
  PARTIAL: "Hoàn thành một phần",
  CANCELED: "Đã hủy",
  REFUNDED: "Đã hoàn tiền",
  MANUAL_REVIEW: "Đang được kiểm tra",
};
function OrdersPage() {
  const location = useLocation();
  const group = new URLSearchParams(location.search).get("group");
  const ordersUrl = group ? `/orders?group=${encodeURIComponent(group)}` : "/orders";
  const [items, setItems] = useState<
    Array<{
      id: string;
      publicId: string;
      status: string;
      quantity: number;
      chargeAmount: string;
      createdAt: string;
      publicMessage: string | null;
      service: { displayName: string };
    }>
  >([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    const refresh = () =>
      api<typeof items>(ordersUrl)
        .then((rows) => active && setItems(rows))
        .finally(() => active && setLoading(false));
    refresh();
    const timer = window.setInterval(refresh, 30_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [ordersUrl]);
  return (
    <div className="page order-page">
      <PageHead
        eyebrow="LỊCH SỬ"
        title={group ? `Đơn hàng · ${group}` : "Đơn hàng của bạn"}
        desc="Theo dõi tiến độ mà không cần tải lại trang."
      />
      <ServiceOrderTabs />
      <section className="card">
        <div className="toolbar">
          <div className="search field">
            <Search />
            <input placeholder="Tìm theo mã đơn hoặc liên kết" />
          </div>
          <button className="secondary">
            Tất cả trạng thái <ChevronDown />
          </button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Mã đơn</th>
                <th>Dịch vụ</th>
                <th>Trạng thái</th>
                <th>Số lượng</th>
                <th>Thành tiền</th>
              </tr>
            </thead>
            <tbody>
              {items.map((o) => (
                <tr key={o.id}>
                  <td>
                    <b>{o.publicId}</b>
                  </td>
                  <td>{o.service.displayName}</td>
                  <td>
                    <span
                      className={
                        "status " +
                        (o.status === "COMPLETED"
                          ? "success"
                          : o.status.includes("WAITING")
                            ? "warning"
                            : "info")
                      }
                    >
                      <i />
                      {statusLabel[o.status] ?? "Đang xử lý"}
                    </span>
                    {o.publicMessage && (
                      <small className="order-public-message">
                        {o.publicMessage}
                      </small>
                    )}
                  </td>
                  <td>{o.quantity.toLocaleString("vi-VN")}</td>
                  <td>
                    <b>{formatVND(Number(o.chargeAmount))}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && !items.length && (
            <div className="empty">Bạn chưa có đơn hàng nào.</div>
          )}
        </div>
      </section>
    </div>
  );
}

function ScheduledOrdersPage() {
  const location = useLocation();
  const group = new URLSearchParams(location.search).get("group");
  const ordersUrl = group ? `/orders?group=${encodeURIComponent(group)}` : "/orders";
  const [items, setItems] = useState<
    Array<{
      id: string;
      publicId: string;
      status: string;
      quantity: number;
      chargeAmount: string;
      scheduledAt: string | null;
      service: { displayName: string };
    }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const loadSchedules = () =>
    api<typeof items>(ordersUrl).then((rows) =>
      setItems(rows.filter((x) => x.status === "SCHEDULED")),
    );
  useEffect(() => {
    let active = true;
    const refresh = () =>
      api<typeof items>(ordersUrl)
        .then(
          (rows) =>
            active && setItems(rows.filter((x) => x.status === "SCHEDULED")),
        )
        .finally(() => active && setLoading(false));
    refresh();
    const timer = window.setInterval(refresh, 30_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [ordersUrl]);
  return (
    <div className="page order-page">
      <PageHead
        eyebrow="HẸN GIỜ"
        title={group ? `Lịch chạy · ${group}` : "Lịch chạy đơn"}
        desc="Các đơn đã giữ số dư và đang chờ đến thời gian chạy."
      />
      {message && <div className="notice">{message}</div>}
      <ServiceOrderTabs />
      <section className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Mã lịch</th>
                <th>Dịch vụ</th>
                <th>Thời gian chạy</th>
                <th>Số lượng</th>
                <th>Đã giữ</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {items.map((order) => (
                <tr key={order.id}>
                  <td>
                    <b>{order.publicId}</b>
                  </td>
                  <td>{order.service.displayName}</td>
                  <td>
                    <b>
                      {order.scheduledAt
                        ? new Date(order.scheduledAt).toLocaleString("vi-VN", {timeZone:'Asia/Ho_Chi_Minh'})
                        : "—"}
                    </b>
                  </td>
                  <td>{order.quantity.toLocaleString("vi-VN")}</td>
                  <td>{formatVND(Number(order.chargeAmount))}</td>
                  <td>
                    <span className="status warning">
                      <i />
                      Đang chờ lịch
                    </span>
                  </td>
                  <td>
                    <button
                      className="secondary compact"
                      onClick={async () => {
                        setMessage("");
                        try {
                          await api(`/orders/${order.id}/cancel-schedule`, {
                            method: "PATCH",
                          });
                          await loadSchedules();
                          setMessage(
                            `Đã hủy lịch ${order.publicId} và hoàn lại số dư giữ.`,
                          );
                        } catch (e) {
                          setMessage(
                            errorText(
                              e instanceof ApiError ? e.code : "INTERNAL_ERROR",
                            ),
                          );
                        }
                      }}
                    >
                      Hủy lịch
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && !items.length && (
            <div className="empty">Chưa có lịch chạy đơn nào.</div>
          )}
        </div>
      </section>
    </div>
  );
}

type Capabilities = {
  banking: boolean;
  timezone?:string;
  depositPromotion?:{enabled:boolean;active:boolean;days:number;percent:number;serverTime:string;timezone:string};
  bankAccounts?: Array<{ id: string; bankName: string; last4: string }>;
  usdt: boolean;
  usdtTrc20?: boolean;
  usdtBep20?: boolean;
  cryptoNetworks?:Array<{network:string;label:string;method:DepositRecord['method']}>;
  usdtRate: unknown;
  telegram: unknown;
  fanpage: unknown;
};
type DepositInstruction = DepositRecord;
function PaymentInstructions({ request }: { request: DepositInstruction }) {
  const [copyMessage, setCopyMessage] = useState("");
  const [qrFailed, setQrFailed] = useState(false);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const banking = request.method === "BANKING";
  const expired = now >= new Date(request.expiresAt).getTime();
  const networkLabel = request.network === "TRX" ? "TRON (TRC20)" : request.network === "BSC" ? "BNB Smart Chain (BEP20)" : request.network==='ETH'?'Ethereum (ERC20)':request.network==='POLYGON'?'Polygon':request.network;
  const qrParams = request.banking ? new URLSearchParams({ acc: request.banking.virtualAccountNumber || request.banking.accountNumber, bank: request.banking.bankName, amount: request.requestedVnd, des: request.paymentCode, template: "qronly" }) : null;
  async function copy(value: string, label: string) {
    try { await navigator.clipboard.writeText(value); setCopyMessage(`Đã sao chép ${label}.`); }
    catch { setCopyMessage("Chưa thể sao chép tự động. Bạn có thể chọn và sao chép thông tin bên dưới."); }
  }
  function copyField(label: string, value: string, highlight = false) {
    return <div className={highlight ? "payment-copy-field highlight" : "payment-copy-field"}><div><small>{label}</small><b>{highlight && banking ? formatVND(Number(value)) : value}</b></div><button type="button" className="payment-copy-button" onClick={() => copy(value, label.toLowerCase())} aria-label={`Sao chép ${label.toLowerCase()}`}><Copy size={16}/></button></div>;
  }
  return <section className="payment-instruction">
    <div className="payment-instruction-heading"><h3>{banking ? "Quét QR để chuyển khoản" : "Quét QR địa chỉ nhận USDT"}</h3><span className="payment-network-badge">{banking ? "Banking" : networkLabel}</span></div>
    <div className="payment-qr-layout"><div className="payment-qr-panel">
      {expired ? <div className="payment-qr-unavailable">Yêu cầu đã hết hạn. Vui lòng tạo yêu cầu mới trước khi chuyển tiền.</div> : banking && qrParams ? qrFailed ? <div className="payment-qr-unavailable">Chưa tải được QR. Bạn có thể chuyển khoản bằng thông tin bên cạnh.<button className="secondary" onClick={() => setQrFailed(false)}>Tải lại QR</button></div> : <img src={`https://vietqr.app/img?${qrParams}`} alt="QR ngân hàng chứa tài khoản, số tiền và nội dung chuyển khoản" width={220} height={220} referrerPolicy="no-referrer" onError={() => setQrFailed(true)}/> : request.destinationAddress ? <QRCodeSVG value={request.destinationAddress} size={220} level="M" marginSize={4} title={`QR địa chỉ nhận USDT trên ${networkLabel}`}/> : <p>Chưa có thông tin QR.</p>}
      <small>{banking ? "Mở ứng dụng ngân hàng để quét mã." : "QR chỉ chứa địa chỉ ví, không tự điền số tiền hoặc chọn mạng."}</small>
    </div><div className="payment-transfer-details">
      {request.banking && <>{copyField("Ngân hàng", request.banking.bankName)}{copyField("Số tài khoản", request.banking.virtualAccountNumber || request.banking.accountNumber)}{copyField("Chủ tài khoản", request.banking.accountName)}{copyField("Số tiền chuyển (VND)", request.requestedVnd, true)}{copyField("Nội dung chuyển khoản", request.paymentCode)}</>}
      {!banking && request.destinationAddress && <>{copyField("Mạng nhận USDT", networkLabel ?? "")}{copyField("Địa chỉ ví nhận", request.destinationAddress)}{copyField("Số USDT cần nhận chính xác", request.expectedUsdt ?? "", true)}<div className="payment-credit-summary">Số dư được cộng: <b>{formatVND(Number(request.requestedVnd))}</b></div></>}
      <small className="payment-expiry">{expired ? "Đã hết hạn" : "Hết hạn lúc"}: {new Date(request.expiresAt).toLocaleString("vi-VN", {timeZone:'Asia/Ho_Chi_Minh'})}</small>
    </div></div>
    {!banking && <div className="notice">Chỉ chuyển USDT trên mạng {networkLabel}, đúng số tiền hiển thị. Phí mạng thanh toán riêng để số USDT nhận không bị thiếu. {request.verificationProvider==='CRYPTO_TXID'?'Sau khi chuyển, nhập TxID bên dưới để hệ thống xác minh.':'Hệ thống tự kiểm tra blockchain và cập nhật số dư.'}</div>}
    {copyMessage && <div className="payment-copy-status" role="status">{copyMessage}</div>}
  </section>;
}

function DepositPage({userId}:{userId:string}) {
  const monitor = useDepositMonitor(userId);
  const [initialized,setInitialized] = useState(false);
  const restoredOnce=useRef(false), submitGuard=useRef(false);
  const preparedKey=useRef("");
  const preparedRequest=useRef<DepositRecord|null>(null);
  const [bankAccountId, setBankAccountId] = useState("");
  const [method, setMethod] = useState<DepositRecord['method']>(
    "BANKING",
  );
  const [amount, setAmount] = useState(100000);
  const [caps, setCaps] = useState<Capabilities | null>(null);
  const [capsRevision,setCapsRevision]=useState(0);
  const [result, setResult] = useState<DepositInstruction | null>(null);
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const [resultKey, setResultKey] = useState("");
  const [retry, setRetry] = useState(0);
  const selectionKey = `${method}:${bankAccountId}:${amount}`;
  const onchain=method!=='BANKING';
  const usdtRate=Number(caps?.usdtRate??0);
  const wholeUsdt=usdtRate>0?Number((amount/usdtRate).toFixed(6)):0;
  const validAmount = Number.isFinite(amount) && (onchain||Number.isInteger(amount)) && amount >= 50000 && amount <= 1000000000 && (!onchain||Number.isInteger(wholeUsdt)&&wholeUsdt>=1&&wholeUsdt<=1000000&&wholeUsdt*usdtRate<=1000000000);
  useEffect(() => {
    if(!caps || !monitor.ready || restoredOnce.current)return;
    restoredOnce.current=true;
    const restored=monitor.restored;
    const request=(restored?.method!=='BANKING'&&!['CRYPTO_QR','CRYPTO_TXID'].includes(restored?.verificationProvider??''))||restored?.method==="BANKING"&&!caps.bankAccounts?.some(bank=>bank.id===restored.banking?.id)?null:restored;
    if(request){
      const bank=request.banking?.id??caps.bankAccounts?.[0]?.id??"";
      const restoredAmount=Number(request.requestedVnd);
      setMethod(request.method);setAmount(restoredAmount);setBankAccountId(bank);
      preparedRequest.current=request;setResult(request);setResultKey(`${request.method}:${bank}:${restoredAmount}`);
      preparedKey.current=`${request.method}:${bank}:${restoredAmount}:0`;
    }
    setInitialized(true);
  },[caps,monitor.ready,monitor.restored]);
  useEffect(() => {
    if (!initialized) return;
    if (preparedKey.current === `${selectionKey}:${retry}`) { setResult(preparedRequest.current);setResultKey(selectionKey);setBusy(false);return; }
    if (method !== "BANKING" || !caps?.banking || !bankAccountId || !validAmount) { setBusy(false); return; }
    let active = true;
    setResult(null);
    setFeedback("");
    setBusy(true);
    const timer = window.setTimeout(async () => {
      try {
        const request = await api<DepositInstruction>("/payments/deposits", {
          method: "POST", body: JSON.stringify({ method: "BANKING", amountVnd: amount, bankAccountId }),
        });
        monitor.track(request);
        if (active) { preparedRequest.current=request;preparedKey.current=`${selectionKey}:${retry}`;setResult(request); setResultKey(selectionKey); }
      } catch (e) {
        if (active) setFeedback(errorText(e instanceof ApiError ? e.code : "INTERNAL_ERROR"));
      } finally { if (active) setBusy(false); }
    }, 700);
    return () => { active = false; window.clearTimeout(timer); };
  }, [method, caps, bankAccountId, amount, validAmount, selectionKey, retry, initialized, monitor.track]);
  useEffect(() => {
    api<Capabilities>("/health/capabilities",{cache:'no-store'}).then((c) => {
      setCaps(c);
      setBankAccountId(c.bankAccounts?.[0]?.id ?? "");
      if (!c.banking) setMethod(c.cryptoNetworks?.[0]?.method??"USDT_BEP20");
    }).catch(()=>setFeedback("Không thể tải phương thức nạp tiền. Vui lòng thử lại."));
  }, [capsRevision]);
  async function create() {
    if (submitGuard.current || busy || !initialized || !validAmount || (current && resultKey===selectionKey && !terminal && current.status!=="EXPIRED")) return;
    submitGuard.current=true;setBusy(true);setFeedback("");
    try {
      const request=await api<DepositInstruction>("/payments/deposits", {
        method:"POST",body:JSON.stringify({method,...(method==='BANKING'?{amountVnd:amount,bankAccountId}:{amountUsdt:wholeUsdt})}),
      });
      monitor.track(request);setResult(request);setResultKey(selectionKey);
    } catch(e) {
      setFeedback(errorText(e instanceof ApiError?e.code:"INTERNAL_ERROR"));
    } finally {submitGuard.current=false;setBusy(false);}
  }
  useEffect(()=>{
    let active=true;
    const refresh=()=>{void api<Capabilities>('/health/capabilities',{cache:'no-store'}).then(value=>{if(active)setCaps(value);}).catch(()=>{});};
    const timer=window.setInterval(refresh,60000);window.addEventListener('focus',refresh);
    return()=>{active=false;window.clearInterval(timer);window.removeEventListener('focus',refresh);};
  },[]);
  const current=result?(monitor.rows.find(row=>row.publicId===result.publicId)??result):null;
  const terminal=current?depositNotice(current):null;
  const quoted=current&&resultKey===selectionKey?current:null;
  if (!caps)
    return (
      <div className="page deposit-page">
        <PageHead
          eyebrow="TÀI CHÍNH"
          title="Nạp tiền"
          desc="Đang tải phương thức nạp tiền…"
        />
        {feedback&&<div className="form-error" role="alert">{feedback}<button className="secondary" onClick={()=>{setFeedback("");setCapsRevision(x=>x+1);}}>Thử lại</button></div>}
      </div>
    );
  if (!caps.banking && !caps.usdt)
    return (
      <div className="page deposit-page">
        <PageHead
          eyebrow="TÀI CHÍNH"
          title="Nạp tiền"
          desc="Quản lý số dư tài khoản của bạn."
        />
        <section className="card empty">
          <CreditCard />
          <h2>Nạp tiền tạm thời chưa khả dụng</h2>
          <p>Vui lòng quay lại sau.</p>
        </section>
      </div>
    );
  return (
    <div className="page deposit-page">
      <PageHead
        eyebrow="TÀI CHÍNH"
        title="Nạp tiền"
        desc="Chọn phương thức và số tiền, quét QR để thanh toán."
      />
      {caps.depositPromotion?.enabled&&<div className="notice" role="status"><b>{caps.depositPromotion.active?'Đang có khuyến mãi nạp':'Khuyến mãi nạp hằng tháng'}: +{caps.depositPromotion.percent}% trong {caps.depositPromotion.days} ngày đầu tháng</b><p>Theo giờ Việt Nam (UTC+7), tính khi xác nhận và cộng tiền thành công. Tiền thưởng ghi riêng, không cần nhập mã. Ví dụ nạp 100.000đ, thưởng {formatVND(100000*caps.depositPromotion.percent/100)}.</p></div>}
      <p className="deposit-minimum-warning">Số tiền nạp tối thiểu là 50.000đ. Mọi khoản nạp dưới 50.000đ đều không được hỗ trợ và không được hoàn tiền.</p>
      <div className="deposit-layout deposit-redesign">
        <section className="deposit-controls">
          <div className="deposit-panel-heading"><span className="deposit-heading-icon"><Wallet size={20}/></span><div><h2>Thông tin nạp tiền</h2><p>Chọn số tiền muốn nạp.</p></div></div>
          <div className="tabs" role="group" aria-label="Phương thức nạp tiền">
            {caps.banking && (
              <button
                onClick={() => {
                  if (method !== "BANKING") { setMethod("BANKING"); setResult(null); }
                }}
                className={method === "BANKING" ? "active" : ""}
              >
                Ngân hàng
              </button>
            )}
              <button
                disabled={!caps.usdt}
                onClick={() => {
                  if(method==='BANKING'){setMethod(caps.cryptoNetworks?.find(n=>n.network==='BSC')?.method??caps.cryptoNetworks?.[0]?.method??'USDT_BEP20');setResult(null);}
                }}
                className={method !== 'BANKING' ? "active" : ""}
              >
                USDT {method==='BANKING'||method==='USDT_BEP20'?'BEP20':method==='USDT_TRC20'?'TRC20':method==='USDT_ERC20'?'ERC20':'Polygon'}
              </button>
          </div>
          {!caps.usdt&&<p className="deposit-amount-help">Nạp USDT đang tạm tắt. Vui lòng liên hệ hỗ trợ.</p>}
          {onchain&&<><label htmlFor="deposit-network">Mạng chuyển USDT</label><select id="deposit-network" className="input" value={method} onChange={e=>{setMethod(e.target.value as DepositRecord['method']);setResult(null);}}>{caps.cryptoNetworks?.map(n=><option key={n.network} value={n.method}>{n.label}</option>)}</select></>}
          {method === 'BANKING' && (caps.bankAccounts?.length??0)>1 && <>
            <h2 className="deposit-step"><span>1</span> Chọn ngân hàng</h2>
            <div className="deposit-bank-options" role="group" aria-label="Ngân hàng nhận tiền">
              {caps.bankAccounts?.map(account => <button type="button" key={account.id}
                aria-pressed={bankAccountId === account.id}
                className={bankAccountId === account.id ? "deposit-bank selected" : "deposit-bank"}
                onClick={() => setBankAccountId(account.id)}>
                <span className={account.bankName.toLowerCase().includes("kien") ? "deposit-bank-symbol klb" : "deposit-bank-symbol mb"}>{account.bankName.toLowerCase().includes("kien") ? "K" : "MB"}</span><strong>{account.bankName === "KienLongBank" ? "KienlongBank" : account.bankName}</strong><span className="deposit-bank-radio" aria-hidden="true"/>
              </button>)}
            </div>
          </>}
          <h2 className="deposit-step">Chọn số tiền</h2>
          <div className="amount-presets">
            {(onchain?[5,10,20,50,100,200].map(n=>n*usdtRate):[50000, 100000, 200000, 500000, 1000000, 2000000]).map((preset) => (
              <button
                type="button"
                key={preset}
                aria-pressed={amount === preset}
                className={amount === preset ? "selected" : ""}
                onClick={() => setAmount(preset)}
              >
                {onchain?`${Math.round(preset/usdtRate)} USDT`:formatVND(preset)}
              </button>
            ))}
          </div>
          <label htmlFor="deposit-amount">{onchain?'Hoặc nhập số USDT':'Hoặc nhập số tiền khác (VND)'}</label>
          <div className="deposit-amount-input"><input
            id="deposit-amount"
            className="input"
            type="number"
            min={onchain?Math.max(1,Math.ceil(50000/usdtRate)):50000}
            max={onchain?Math.min(1000000,1000000000/usdtRate):1000000000}
            inputMode="numeric"
            aria-describedby="deposit-amount-help"
            aria-invalid={!validAmount}
            step={onchain?1:10000}
            value={onchain?wholeUsdt:amount}
            onChange={(e) => setAmount(Number(e.target.value)*(onchain?usdtRate:1))}
          /><span>{onchain?'USDT':'VND'}</span></div>
          <p id="deposit-amount-help" className="deposit-amount-help">{onchain?`Dự kiến cộng ${formatVND(quoted?.requestedVnd??wholeUsdt*usdtRate)} · Tỷ giá ${formatVND(quoted?.usdtRate??usdtRate)} / USDT`:`Tối thiểu ${formatVND(50000)}`}</p>
          {method !== "BANKING" && <button
            className="primary wide"
            disabled={busy || !validAmount || !initialized || Boolean(current && resultKey===selectionKey && !terminal && current.status!=="EXPIRED")}
            onClick={create}
          >
            {busy ? "Đang tạo…" : "Tạo yêu cầu nạp"}
          </button>}
          {feedback && <div className="form-error">{feedback}</div>}
          {!validAmount && <p className="form-error">Nhập số tiền từ 50.000 đến 1.000.000.000 VND, không có phần thập phân.</p>}
          {method === "BANKING" && <div className="deposit-helper"><RefreshCw size={16}/><p>QR tự cập nhật khi bạn thay đổi số tiền.</p></div>}
        </section>
        <aside className="deposit-payment" aria-label="Thông tin chuyển khoản">
          <div className="deposit-panel-heading"><span className="deposit-heading-icon"><CreditCard size={20}/></span><div><h2>{method==='BANKING'?'Quét mã để nạp tiền':'Quét QR để nạp USDT'}</h2><p>{method==='BANKING'?'Mở ứng dụng ngân hàng và quét mã bên dưới.':'Chuyển đúng mạng và số USDT hiển thị. Số dư tự cập nhật sau xác nhận.'}</p></div></div>
          {monitor.error && <div className="form-error" role="alert">{monitor.error}<button className="secondary" disabled={monitor.checking} onClick={monitor.retry}>Thử lại</button></div>}
          {current && resultKey === selectionKey && <div className="deposit-status" role="status">
            {!terminal && !monitor.error && <RefreshCw size={16} className="deposit-spinner"/>}
            <span><b>{depositStatusText(current.status)}</b><small>{current.publicId}{current.creditedVnd?` · Đã cộng: ${formatVND(current.creditedVnd)}`:''}</small></span>
          </div>}
          {current && resultKey === selectionKey && !busy ? <>
            {!terminal && ['WAITING','CONFIRMING'].includes(current.status) && <PaymentInstructions key={current.publicId} request={current}/>}
            {current.status==='MANUAL_REVIEW'&&<p className="notice">{current.verificationError??'Giao dịch cần đối soát. Vui lòng liên hệ hỗ trợ kèm mã yêu cầu; không chuyển thêm tiền cho lệnh này.'}</p>}
            {method === "BANKING" && <button className="deposit-refresh" disabled={busy || !initialized} onClick={() => setRetry(value => value + 1)}><RefreshCw size={14}/> Tạo mã QR mới</button>}
          </> : <div className="deposit-qr-placeholder" role="status"><RefreshCw size={32} className={busy?"deposit-spinner":""}/><strong>{!initialized ? "Đang kiểm tra giao dịch trước đó…" : !validAmount ? "Nhập số tiền hợp lệ để hiện QR" : feedback ? "Chưa tạo được mã QR" : method === "BANKING" ? "Đang chuẩn bị mã QR…" : "Chọn số tiền và tạo yêu cầu nạp"}</strong>
            {feedback && method === "BANKING" && <button className="secondary" onClick={() => setRetry(value => value + 1)}>Thử lại</button>}
          </div>}
          {current&&resultKey===selectionKey&&current.verificationProvider==='CRYPTO_TXID'&&<DepositTxId key={current.publicId} request={current} onAccepted={monitor.track}/>}
          <div className="deposit-note"><Info size={17}/><p>{method === "BANKING" ? "Quét mã bằng ứng dụng ngân hàng, giữ nguyên số tiền và nội dung chuyển khoản." : "Tạo yêu cầu trước khi chuyển, chọn đúng mạng và chuyển đúng số USDT hiển thị trong thời hạn thanh toán. Lệnh mới dùng số USDT tròn. Hệ thống tự xác nhận; bạn không cần nhập TxID."} Số dư được cộng sau khi giao dịch được xác nhận.</p></div>
        </aside>
      </div>
      <section className="card deposit-history">
        <h2>Lịch sử nạp tiền gần đây</h2>
        <div className="deposit-history-notice" role="note">
          <Info size={16} />
          <span>Lưu ý: Lịch sử nạp tiền quá <strong>15 ngày</strong> sẽ tự động bị xóa khỏi hệ thống.</span>
        </div>
        {monitor.rows.length>0 ? <div className="table-wrap"><table><thead><tr><th>Mã giao dịch</th><th>Số tiền</th><th>Đã cộng</th><th>Trạng thái</th></tr></thead><tbody>{monitor.rows.map(row=><tr key={row.publicId}><td>{row.publicId}</td><td>{formatVND(row.requestedVnd)}</td><td>{formatVND(row.creditedVnd)}{Number(row.bonusVnd??0)>0&&<small className="block">Thưởng thêm: {formatVND(row.bonusVnd)}</small>}</td><td>{depositStatusText(row.status)}</td></tr>)}</tbody></table></div> : <div className="empty">Chưa có giao dịch nạp tiền nào trong 15 ngày gần đây.</div>}
      </section>
      {monitor.notice && <NotificationDialog key={monitor.notice.id} title={monitor.notice.title} kind={monitor.notice.kind} autoCloseMs={4000} onClose={monitor.dismiss}>
        {monitor.notice.kind==='success'?<><p>Tiền nạp: <strong>{formatVND(monitor.notice.request.creditedVnd)}</strong></p>{Number(monitor.notice.request.bonusVnd??0)>0&&<p>Khuyến mãi đã cộng thêm: <strong>{formatVND(monitor.notice.request.bonusVnd)}</strong></p>}{monitor.notice.request.status==='OVERPAID'&&<p>Phần chuyển dư cần được đối soát riêng.</p>}</>:<p>{monitor.notice.kind==='error'?'Yêu cầu đã bị từ chối hoặc thanh toán không thành công. Liên hệ hỗ trợ nếu bạn đã chuyển tiền.':'Yêu cầu thanh toán đã bị hủy.'}</p>}
        <p>{monitor.notice.request.publicId}</p>
      </NotificationDialog>}
    </div>
  );
}
function Pricing() {
  const [items, setItems] = useState<Service[]>([]);
  useEffect(() => {
    api<
      Array<{
        id: string;
        displayName: string;
        sellingRate: string;
        min: number;
        max: number;
        category: { name: string };
      }>
    >("/services").then((rows) =>
      setItems(
        rows.map((x) => ({
          id: x.id,
          name: x.displayName,
          platform: x.category.name,
          price: Number(x.sellingRate),
          min: x.min,
          max: x.max,
          enabled: true,
        })),
      ),
    );
  }, []);
  return (
    <div className="page">
      <PageHead
        eyebrow="DỊCH VỤ"
        title="Bảng giá"
        desc="Chỉ hiển thị dịch vụ đang được bật và giá bán hiện tại."
      />
      <section className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Dịch vụ</th>
                <th>Nền tảng</th>
                <th>Giá / 1.000</th>
                <th>Tối thiểu</th>
                <th>Tối đa</th>
              </tr>
            </thead>
            <tbody>
              {items.map((s) => (
                <tr key={s.id}>
                  <td>
                    <b>{s.name}</b>
                  </td>
                  <td>{s.platform}</td>
                  <td>
                    <b>{formatVND(s.price)}</b>
                  </td>
                  <td>{s.min.toLocaleString("vi-VN")}</td>
                  <td>{s.max.toLocaleString("vi-VN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!items.length && (
            <div className="empty">Chưa có dịch vụ đang được mở bán.</div>
          )}
        </div>
      </section>
    </div>
  );
}
function Support() {
  const [caps, setCaps] = useState<Capabilities | null>(null);
  useEffect(() => {
    api<Capabilities>("/health/capabilities").then(setCaps);
  }, []);
  const telegram = typeof caps?.telegram === "string" ? caps.telegram : "";
  const fanpage = typeof caps?.fanpage === "string" ? caps.fanpage : "";
  if (caps && !telegram && !fanpage)
    return (
      <div className="page">
        <PageHead
          eyebrow="HỖ TRỢ"
          title="Bạn cần trợ giúp?"
          desc="Các kênh hỗ trợ trực tuyến."
        />
        <section className="card empty">
          <Headphones />
          <h2>Hỗ trợ trực tuyến tạm thời chưa khả dụng</h2>
          <p>Vui lòng quay lại sau.</p>
        </section>
      </div>
    );
  return (
    <div className="page">
      <PageHead
        eyebrow="HỖ TRỢ"
        title="Bạn cần trợ giúp?"
        desc="Chọn kênh liên hệ phù hợp."
      />
      <div className="support-grid">
        {telegram && (
          <article className="card support">
            <div className="support-icon telegram">
              <Send size={24} />
            </div>
            <h2>Telegram Hỗ trợ</h2>
            <p>Trao đổi nhanh với bộ phận hỗ trợ 24/7.</p>
            <a
              className="primary"
              href={telegram}
              target="_blank"
              rel="noreferrer"
            >
              Mở Telegram
            </a>
          </article>
        )}
        {fanpage && (
          <article className="card support">
            <div className="support-icon fanpage">
              <MessageCircle size={24} />
            </div>
            <h2>Fanpage Hỗ trợ</h2>
            <p>Nhắn tin trực tiếp qua Facebook Messenger.</p>
            <a
              className="secondary"
              href={fanpage}
              target="_blank"
              rel="noreferrer"
            >
              Mở Fanpage
            </a>
          </article>
        )}
      </div>
    </div>
  );
}

type AdminDashboardData = {
  users: number;
  totalOrders: number;
  todayOrders: number;
  completed: number;
  attention: number;
  serviceCount: number;
  activeServices: number;
  payments: number;
  revenue: number;
  profit: number;
  providerConfigured: boolean;
  provider: null | {
    balance: string;
    currency: string;
    status: string;
    lastCheckedAt: string | null;
  };
  queues: Array<{ status: string; _count: { _all: number } }>;
};
function AdminDashboard() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = async () => {
    setLoading(true);
    setError("");
    try { setData(await api<AdminDashboardData>("/admin/dashboard")); }
    catch { setError("Chưa tải được số liệu tổng quan. Vui lòng thử lại."); }
    finally { setLoading(false); }
  };
  useEffect(() => {
    load();
  }, []);
  const queues = data?.queues ?? [];
  return (
    <div className="page admin-overview-page" aria-busy={loading}>
      <PageHead
        eyebrow="QUẢN TRỊ HỆ THỐNG"
        title="Tổng quan vận hành"
        desc="Theo dõi doanh thu, hàng đợi và số dư nhà cung cấp."
      >
        <button className="secondary" disabled={loading} onClick={() => load()}>
          <RefreshCw size={16} />
          {loading ? "Đang tải…" : "Làm mới"}
        </button>
      </PageHead>
      {error && <div className="form-error" role="alert">{error}</div>}
      <AdminProviderBalance />
      <AdminFinanceOverview />
      {!data ? <div className="card admin-overview-loading" role="status">{loading ? "Đang tải số liệu tổng quan…" : "Chưa có số liệu để hiển thị."}</div> : <>
      <div className="stats">
        <Stat
          label="Đơn tạo hôm nay"
          value={String(data?.todayOrders ?? 0)}
          delta={`${data?.totalOrders ?? 0} đơn toàn hệ thống`}
        />
        <Stat
          label="Thành viên"
          value={String(data?.users ?? 0)}
          delta={`${data?.completed ?? 0} đơn đã hoàn thành`}
          color="green"
        />
        <Stat
          label="Số dư nhà cung cấp"
          value={
            data?.provider
              ? (data.provider.currency === "VND" ? formatVND(data.provider.balance) : `${new Intl.NumberFormat("vi-VN").format(Number(data.provider.balance))} ${data.provider.currency}`)
              : "—"
          }
          delta={
            data?.providerConfigured ? "Đã cấu hình API" : "Chưa cấu hình API"
          }
          color="blue"
        />
        <Stat
          label="Đơn cần chú ý"
          value={String(data?.attention ?? 0)}
          delta={`${data?.totalOrders ?? 0} tổng đơn`}
          color="orange"
        />
      </div>
      <div className="dashboard-grid">
        <section className="card">
          <div className="card-title">
            <div>
              <h2>Hàng đợi vận hành</h2>
              <p>Trạng thái thực tế cần theo dõi</p>
            </div>
          </div>
          <div className="queue-list">
            {queues.map((x) => (
              <div key={x.status}>
                <span>
                  <i />
                  {statusLabel[x.status] ?? x.status}
                </span>
                <b>{x._count._all}</b>
              </div>
            ))}
            {!queues.length && (
              <div className="empty">Không có đơn cần xử lý.</div>
            )}
          </div>
        </section>
        <section className="card provider">
          <div className="card-title">
            <div>
              <h2>Nhà cung cấp</h2>
              <p>API chính</p>
            </div>
            <span
              className={
                "status " + (data?.providerConfigured ? "success" : "warning")
              }
            >
              <i />
              {data?.providerConfigured ? "Đã cấu hình" : "Chưa cấu hình"}
            </span>
          </div>
          <div className="provider-balance">
            <small>SỐ DƯ GẦN NHẤT</small>
            <strong>
              {data?.provider
                ? (data.provider.currency === "VND" ? formatVND(data.provider.balance) : `${new Intl.NumberFormat("vi-VN").format(Number(data.provider.balance))} ${data.provider.currency}`)
                : "Chưa có dữ liệu"}
            </strong>
            <p>
              {data?.provider?.lastCheckedAt
                ? `Kiểm tra: ${new Date(data.provider.lastCheckedAt).toLocaleString("vi-VN", {timeZone:'Asia/Ho_Chi_Minh'})}`
                : "Chưa từng kiểm tra số dư"}
            </p>
          </div>
          <dl>
            <div>
              <dt>Thành viên</dt>
              <dd>{data?.users ?? 0}</dd>
            </div>
            <div>
              <dt>Dịch vụ đang bán</dt>
              <dd>
                {data?.activeServices ?? 0} / {data?.serviceCount ?? 0}
              </dd>
            </div>
            <div>
              <dt>Thanh toán ghi nhận</dt>
              <dd>{data?.payments ?? 0}</dd>
            </div>
          </dl>
        </section>
      </div>
      </>}
    </div>
  );
}
function AdminServices() {
  const [items, setItems] = useState<Service[]>([]);
  const load = () =>
    api<
      Array<{
        id: string;
        displayName: string;
        sellingRate: string;
        providerRate: string;
        min: number;
        max: number;
        adminEnabled: boolean;
        category: { name: string };
      }>
    >("/admin/services").then((rows) =>
      setItems(
        rows.map((x) => ({
          id: x.id,
          name: x.displayName,
          platform: x.category.name,
          price: Number(x.sellingRate),
          providerRate: Number(x.providerRate),
          min: x.min,
          max: x.max,
          enabled: x.adminEnabled,
        })),
      ),
    );
  useEffect(() => {
    load().catch(() => null);
  }, []);
  async function toggle(s: Service) {
    await api(`/admin/services/${s.id}`, {
      method: "PATCH",
      body: JSON.stringify({ adminEnabled: !s.enabled }),
    });
    setItems((xs) =>
      xs.map((x) => (x.id === s.id ? { ...x, enabled: !x.enabled } : x)),
    );
  }
  const active = items.filter((x) => x.enabled).length;
  return (
    <div className="page">
      <PageHead
        eyebrow="DANH MỤC"
        title="Dịch vụ & định giá"
        desc={`${active}/${items.length} dịch vụ đang được bán. Dịch vụ tắt thủ công không tự bật lại sau đồng bộ.`}
      >
        <button
          className="primary"
          onClick={() => api("/services/sync", { method: "POST" }).then(load)}
        >
          <RefreshCw />
          Đồng bộ giá
        </button>
      </PageHead>
      <section className="card">
        <div className="toolbar">
          <div className="search field">
            <Search />
            <input placeholder="Tìm dịch vụ" />
          </div>
          <span>{items.length} dịch vụ thực tế</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Dịch vụ</th>
                <th>Giá vốn</th>
                <th>Giá bán</th>
                <th>Chênh lệch</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {items.map((s) => (
                <tr key={s.id}>
                  <td>
                    <b>{s.name}</b>
                    <small className="block">
                      #{s.id} · {s.platform}
                    </small>
                  </td>
                  <td>{formatVND(s.providerRate ?? 0)}</td>
                  <td>
                    <b>{formatVND(s.price)}</b>
                  </td>
                  <td>
                    <span className="profit">
                      {formatVND(s.price - (s.providerRate ?? 0))}
                    </span>
                  </td>
                  <td>
                    <button
                      aria-label={`Bật tắt ${s.name}`}
                      className={s.enabled ? "toggle on" : "toggle"}
                      onClick={() => toggle(s)}
                    >
                      <i />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!items.length && (
            <div className="empty">Chưa đồng bộ dịch vụ từ nhà cung cấp.</div>
          )}
        </div>
      </section>
    </div>
  );
}
function AdminServicesEditor() {
  const [items, setItems] = useState<Service[]>([]);
  const [query, setQuery] = useState("");
  const [platformFilter, setPlatformFilter] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState("");
  const [showGuide, setShowGuide] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [bulkMode, setBulkMode] =
    useState<Service["pricingMode"]>("PERCENTAGE");
  const [bulkValue, setBulkValue] = useState(20);
  const [bulkMargin, setBulkMargin] = useState(2);
  const [bulkBusy, setBulkBusy] = useState(false);
  const load = () =>
    api<
      Array<{
        id: string;
        displayName: string;
        sellingRate: string;
        providerRate: string;
        min: number;
        max: number;
        adminEnabled: boolean;
        systemEnabled: boolean;
        providerEnabled: boolean;
        pricingMode: Service["pricingMode"];
        markupValue: string;
        minimumSafeMargin: string;
        category: { name: string };
      }>
    >("/admin/services").then((rows) =>
      setItems(
        rows.map((x) => ({
          id: x.id,
          name: x.displayName,
          platform: x.category.name,
          price: Number(x.sellingRate),
          providerRate: Number(x.providerRate),
          min: x.min,
          max: x.max,
          enabled: x.adminEnabled,
          systemEnabled: x.systemEnabled,
          providerEnabled: x.providerEnabled,
          pricingMode: x.pricingMode,
          markupValue: Number(x.markupValue),
          minimumSafeMargin: Number(x.minimumSafeMargin),
        })),
      ),
    );
  useEffect(() => {
    load().catch(() => null);
  }, []);
  const update = (id: Service["id"], patch: Partial<Service>) =>
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  async function save(s: Service, enabled = s.enabled) {
    setMessage("");
    try {
      await api(`/admin/services/${s.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          adminEnabled: enabled,
          pricingMode: s.pricingMode,
          markupValue: s.markupValue,
          minimumSafeMargin: s.minimumSafeMargin,
        }),
      });
      await load();
      setMessage(`Đã lưu ${s.name}.`);
    } catch (e) {
      setMessage(
        e instanceof ApiError && e.code === "UNSAFE_SELLING_PRICE"
          ? "Giá bán không đạt biên an toàn nên không thể bật dịch vụ."
          : errorText(e instanceof ApiError ? e.code : "INTERNAL_ERROR"),
      );
    }
  }
  async function applyBulk() {
    const targets = selected.size
      ? items.filter((x) => selected.has(String(x.id)))
      : items;
    if (!targets.length) return;
    setBulkBusy(true);
    setMessage("");
    try {
      const result = await api<{ updated: number; suspended: number }>(
        "/admin/services-pricing/bulk",
        {
          method: "PATCH",
          body: JSON.stringify({
            ids: targets.map((x) => String(x.id)),
            pricingMode: bulkMode,
            markupValue: bulkValue,
            minimumSafeMargin: bulkMargin,
          }),
        },
      );
      await load();
      setMessage(
        `Đã cập nhật ${result.updated} dịch vụ.${result.suspended ? ` ${result.suspended} dịch vụ tạm dừng vì chưa đạt biên an toàn.` : ""}`,
      );
    } catch (e) {
      setMessage(errorText(e instanceof ApiError ? e.code : "INTERNAL_ERROR"));
    } finally {
      setBulkBusy(false);
    }
  }
  const platforms = [...new Set(items.map(servicePlatform))].sort();
  const groups = [...new Set(items.map((x) => x.platform))].sort();
  const types = [...new Set(items.map(serviceType))].sort();
  const visible = items.filter(
    (x) =>
      (x.name + " " + x.platform).toLowerCase().includes(query.toLowerCase()) &&
      (!platformFilter || servicePlatform(x) === platformFilter) &&
      (!groupFilter || x.platform === groupFilter) &&
      (!typeFilter || serviceType(x) === typeFilter),
  );
  const active = items.filter(
    (x) => x.enabled && x.systemEnabled && x.providerEnabled,
  ).length;
  const allVisibleSelected =
    visible.length > 0 && visible.every((x) => selected.has(String(x.id)));
  const toggleSelected = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const toggleAllVisible = () =>
    setSelected((current) => {
      const next = new Set(current);
      if (allVisibleSelected) visible.forEach((x) => next.delete(String(x.id)));
      else visible.forEach((x) => next.add(String(x.id)));
      return next;
    });
  return (
    <div className="page">
      <PageHead
        eyebrow="DANH MỤC"
        title="Dịch vụ & định giá"
        desc={`${active}/${items.length} dịch vụ đang được bán. Dịch vụ không an toàn sẽ tự dừng sau đồng bộ.`}
      >
        <div className="head-actions">
          <button
            className="icon info-button"
            aria-label="Hướng dẫn định giá"
            title="Hướng dẫn định giá"
            onClick={() => setShowGuide(true)}
          >
            <Info size={20} />
          </button>
          <button
            className="primary"
            onClick={() => api("/services/sync", { method: "POST" }).then(load)}
          >
            <RefreshCw />
            Đồng bộ giá
          </button>
        </div>
      </PageHead>
      {message && <div className="notice">{message}</div>}
      <section className="card bulk-pricing">
        <div>
          <b>Áp dụng giá cho toàn bộ dịch vụ</b>
          <small>
            Thiết lập một lần cho {items.length} dịch vụ; giá bán được tính lại
            ngay.
          </small>
        </div>
        <select
          className="compact-input"
          value={bulkMode}
          onChange={(e) =>
            setBulkMode(e.target.value as Service["pricingMode"])
          }
        >
          <option value="PERCENTAGE">Cộng theo %</option>
          <option value="FIXED_MARKUP">Cộng VND cố định</option>
          <option value="FIXED_PRICE">Đặt giá cố định</option>
        </select>
        <label>
          <span>
            {bulkMode === "PERCENTAGE"
              ? "Mức cộng (%)"
              : bulkMode === "FIXED_MARKUP"
                ? "Mức cộng (VND)"
                : "Giá bán (VND)"}
          </span>
          <input
            className="compact-input number"
            type="number"
            min="0"
            value={bulkValue}
            onChange={(e) => setBulkValue(Number(e.target.value))}
          />
        </label>
        <label>
          <span>Biên tối thiểu (%)</span>
          <input
            className="compact-input number"
            type="number"
            min="0"
            value={bulkMargin}
            onChange={(e) => setBulkMargin(Number(e.target.value))}
          />
        </label>
        <button
          className="primary"
          disabled={bulkBusy || !items.length}
          onClick={applyBulk}
        >
          {bulkBusy ? "Đang áp dụng…" : "Áp dụng tất cả"}
        </button>
      </section>
      <section className="card">
        <div className="toolbar">
          <div className="search field">
            <Search />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm dịch vụ"
            />
          </div>
          <span>{visible.length} dịch vụ</span>
        </div>
        <div className="services-list">
          <div className="service-list-head">
            <span>Dịch vụ</span>
            <span>Giá vốn</span>
            <span>Giá bán & cấu hình</span>
            <span>Trạng thái</span>
          </div>
          {visible.map((s) => (
            <article className="service-row" key={s.id}>
              <div className="service-name">
                <b>{s.name}</b>
                <small>
                  #{s.id} · {s.platform}
                </small>
                {(!s.providerEnabled || !s.systemEnabled) && (
                  <small className="danger">
                    {!s.providerEnabled ? "Nguồn đã tắt" : "Tạm dừng an toàn"}
                  </small>
                )}
              </div>
              <div className="price-stack">
                <small>Giá vốn / 1.000</small>
                <b>{formatVND(s.providerRate ?? 0)}</b>
              </div>
              <div className="price-stack">
                <b>{formatVND(s.price)}</b>
                <small className="profit">
                  Lãi {formatVND(s.price - (s.providerRate ?? 0))}
                </small>
                <small>
                  {s.pricingMode === "PERCENTAGE"
                    ? `Cộng ${s.markupValue}%`
                    : s.pricingMode === "FIXED_MARKUP"
                      ? `Cộng ${formatVND(s.markupValue ?? 0)}`
                      : `Giá cố định`}{" "}
                  · Biên ≥ {s.minimumSafeMargin}%
                </small>
              </div>
              <div className="service-actions">
                <button
                  className="secondary compact"
                  onClick={() => setEditing({ ...s })}
                >
                  Chỉnh sửa
                </button>
                <button
                  aria-label={`Bật tắt ${s.name}`}
                  className={s.enabled ? "toggle on" : "toggle"}
                  onClick={() => save(s, !s.enabled)}
                >
                  <i />
                </button>
              </div>
            </article>
          ))}
          {!visible.length && (
            <div className="empty">Không tìm thấy dịch vụ.</div>
          )}
        </div>
      </section>
      {showGuide && (
        <div className="modal-backdrop" onClick={() => setShowGuide(false)}>
          <section
            className="card guide-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close"
              aria-label="Đóng"
              onClick={() => setShowGuide(false)}
            >
              <X />
            </button>
            <Info className="guide-icon" />
            <h2>Hướng dẫn định giá dịch vụ</h2>
            <div className="guide-item">
              <b>Cộng theo phần trăm</b>
              <p>
                Giá bán = giá vốn + phần trăm. Ví dụ vốn {formatVND(10000)}, cộng 20% thì
                bán {formatVND(12000)}.
              </p>
            </div>
            <div className="guide-item">
              <b>Cộng VND cố định</b>
              <p>
                Giá bán = giá vốn + số tiền cố định trên mỗi 1.000 tương tác.
              </p>
            </div>
            <div className="guide-item">
              <b>Đặt giá cố định</b>
              <p>
                Dùng đúng giá bạn nhập, không phụ thuộc giá vốn. Dịch vụ sẽ tự
                tạm dừng nếu giá này thấp hơn biên an toàn.
              </p>
            </div>
            <div className="guide-item">
              <b>Biên tối thiểu</b>
              <p>
                Là lợi nhuận tối thiểu so với giá vốn. Khi giá nguồn tăng làm
                biên lợi nhuận thấp hơn mức này, hệ thống tự dừng dịch vụ để
                tránh lỗ.
              </p>
            </div>
            <div className="guide-note">
              Thanh “Áp dụng giá cho toàn bộ dịch vụ” cập nhật tất cả dịch vụ
              một lần. Bạn vẫn có thể chỉnh riêng từng dịch vụ bên dưới.
            </div>
            <button
              className="primary wide"
              onClick={() => setShowGuide(false)}
            >
              Đã hiểu
            </button>
          </section>
        </div>
      )}
      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <section
            className="card edit-service-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close"
              aria-label="Đóng"
              onClick={() => setEditing(null)}
            >
              <X />
            </button>
            <small className="modal-eyebrow">CHỈNH SỬA DỊCH VỤ</small>
            <h2>{editing.name}</h2>
            <div className="edit-price-summary">
              <span>Giá vốn / 1.000</span>
              <b>{formatVND(editing.providerRate ?? 0)}</b>
            </div>
            <label>Cách tính giá bán</label>
            <select
              className="input"
              value={editing.pricingMode}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  pricingMode: e.target.value as Service["pricingMode"],
                })
              }
            >
              <option value="PERCENTAGE">Cộng theo phần trăm</option>
              <option value="FIXED_MARKUP">Cộng VND cố định</option>
              <option value="FIXED_PRICE">Đặt giá cố định</option>
            </select>
            <label>
              {editing.pricingMode === "PERCENTAGE"
                ? "Mức cộng (%)"
                : editing.pricingMode === "FIXED_MARKUP"
                  ? "Mức cộng (VND / 1.000)"
                  : "Giá bán (VND / 1.000)"}
            </label>
            <input
              className="input"
              type="number"
              min="0"
              value={editing.markupValue}
              onChange={(e) =>
                setEditing({ ...editing, markupValue: Number(e.target.value) })
              }
            />
            <label>Biên lợi nhuận tối thiểu (%)</label>
            <input
              className="input"
              type="number"
              min="0"
              value={editing.minimumSafeMargin}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  minimumSafeMargin: Number(e.target.value),
                })
              }
            />
            <div className="edit-price-preview">
              <span>Giá bán hiện tại</span>
              <b>{formatVND(editing.price)}</b>
              <small>Giá mới được tính sau khi lưu.</small>
            </div>
            <button
              className="primary wide"
              onClick={async () => {
                await save(editing);
                setEditing(null);
              }}
            >
              Lưu thay đổi
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
function AdminServicesAdvanced() {
  type SyncStatus = {CATALOG_SUCCESS?:{time:string,result:{increased:number,decreased:number,paused:number,missing:number}},CATALOG_FAILURE?:{time:string,result:string}};
  type Entry = {id:string,createdAt:string,source:string,oldProviderRate:string,newProviderRate:string,oldSellingRate:string,newSellingRate:string,previousConfig?:{pricingMode:Service["pricingMode"],markupValue:string,minimumSafeMargin:string}};
  const [status,setStatus]=useState<SyncStatus>({});
  const [risk,setRisk]=useState("");
  const [history,setHistory]=useState<{service:Service,rows:Entry[]} | null>(null);
  const last=status.CATALOG_SUCCESS;
  const failure=status.CATALOG_FAILURE;
  const [items, setItems] = useState<Service[]>([]);
  const [query, setQuery] = useState("");
  const [platform, setPlatform] = useState("");
  const [group, setGroup] = useState("");
  const [kind, setKind] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<Service | null>(null);
  const [guide, setGuide] = useState(false);
  const [message, setMessage] = useState("");
  const [bulkMode, setBulkMode] = useState<Service["pricingMode"]>(() => {
    const saved = localStorage.getItem("admin.services.bulkMode");
    return saved === "FIXED_MARKUP" || saved === "FIXED_PRICE"
      ? saved
      : "PERCENTAGE";
  });
  const [bulkValue, setBulkValue] = useState(() => {
    const raw = localStorage.getItem("admin.services.bulkValue");
    const saved = raw === null ? Number.NaN : Number(raw);
    return Number.isFinite(saved) && saved >= 0 ? saved : 20;
  });
  const [bulkMargin, setBulkMargin] = useState(() => {
    const raw = localStorage.getItem("admin.services.bulkMargin");
    const saved = raw === null ? Number.NaN : Number(raw);
    return Number.isFinite(saved) && saved >= 0 ? saved : 2;
  });
  const [preventLossSales, setPreventLossSales] = useState(true);
  const [busy, setBusy] = useState(false);
  const load = () =>
    api<
      Array<{
        id: string;
        displayName: string;
        description: string | null;
        providerDescription: string | null;
        sellingRate: string;
        providerRate: string;
        min: number;
        max: number;
        adminEnabled: boolean;
        systemEnabled: boolean;
        providerEnabled: boolean;
        pricingMode: Service["pricingMode"];
        markupValue: string;
        minimumSafeMargin: string;
        category: { name: string; enabled:boolean };
        providerServiceId:string;
        previousProviderRate:string|null;
        updatedAt:string;
      }>
    >("/admin/services").then((rows) =>
      setItems(
        rows.map((x) => ({
          id: x.id, providerServiceId:x.providerServiceId, updatedAt:x.updatedAt,
          previousProviderRate:x.previousProviderRate===null?undefined:Number(x.previousProviderRate),
          categoryEnabled:x.category.enabled,
          name: x.displayName,
          description: x.description,
          providerDescription: x.providerDescription,
          platform: x.category.name,
          price: Number(x.sellingRate),
          providerRate: Number(x.providerRate),
          min: x.min,
          max: x.max,
          enabled: x.adminEnabled,
          systemEnabled: x.systemEnabled,
          providerEnabled: x.providerEnabled,
          pricingMode: x.pricingMode,
          markupValue: Number(x.markupValue),
          minimumSafeMargin: Number(x.minimumSafeMargin),
        })),
      ),
    );
  useEffect(() => {
    load().catch(() => setMessage("Không tải được danh sách dịch vụ."));
    const refresh=()=>api<SyncStatus>("/admin/services-sync/status").then(setStatus).catch(()=>setStatus({}));
    refresh();
    const timer=window.setInterval(()=>{refresh();load().catch(()=>setMessage("Chưa tải được giá mới. Hãy tải lại trước khi chỉnh sửa."));},60000);
    api<{ preventLossSales: boolean }>("/admin/settings")
      .then((settings) =>
        setPreventLossSales(settings.preventLossSales !== false),
      )
      .catch(() => null);
    return ()=>window.clearInterval(timer);
  }, []);
  useEffect(() => {
    localStorage.setItem("admin.services.bulkMode", bulkMode ?? "PERCENTAGE");
    localStorage.setItem("admin.services.bulkValue", String(bulkValue));
    localStorage.setItem("admin.services.bulkMargin", String(bulkMargin));
  }, [bulkMode, bulkValue, bulkMargin]);
  const platforms = [...new Set(items.map(servicePlatform))].sort();
  const groups = [...new Set(items.map((x) => x.platform))].sort();
  const kinds = [...new Set(items.map(serviceType))].sort();
  const visible = items.filter(
    (x) =>
      (x.name + " " + x.platform + " " + x.providerServiceId + " " + x.id).toLowerCase().includes(query.toLowerCase()) &&
      (!platform || servicePlatform(x) === platform) &&
      (!group || x.platform === group) &&
      (!kind || serviceType(x) === kind) &&
      (!risk || (risk==="missing" ? !x.providerEnabled : risk==="loss" ? x.price<(x.providerRate??0) : risk==="up" ? (x.providerRate??0)>(x.previousProviderRate??Infinity)*1.2 : !x.systemEnabled)) ,
  );
  const active = items.filter(
    (x) => x.enabled && x.systemEnabled && x.providerEnabled && x.categoryEnabled,
  ).length;
  useEffect(()=>setSelected(new Set()),[query,platform,group,kind,risk]);
  const allVisible =
    visible.length > 0 && visible.every((x) => selected.has(String(x.id)));
  const toggleOne = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const toggleVisible = () =>
    setSelected((current) => {
      const next = new Set(current);
      visible.forEach((x) =>
        allVisible ? next.delete(String(x.id)) : next.add(String(x.id)),
      );
      return next;
    });
  async function syncPrices() {
    setBusy(true);
    setMessage("Đang tải giá nguồn…");
    try {
      const result=await api<{changed:number,added:number,paused:number,missing:number}>("/services/sync",{method:"POST"});
      setMessage(`Đã cập nhật ${result.changed} giá, thêm ${result.added} dịch vụ, tạm dừng ${result.paused}, mất nguồn ${result.missing}.`);
    } catch(e) {
      setMessage(e instanceof ApiError && e.code==="CATALOG_BUSY"?"Đang có thao tác cập nhật khác.":"Chưa xác nhận được đồng bộ. Kiểm tra thời gian thành công trước khi thử lại.");
    } finally {
      await Promise.allSettled([load(),api<SyncStatus>("/admin/services-sync/status").then(setStatus)]);
      setBusy(false);
    }
  }
  async function save(service: Service,approve=false) {
    setMessage("");
    try {
      await api(`/admin/services/${service.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          displayName: service.name.trim(), version:service.updatedAt, approve,
          description: service.description ?? null,
          adminEnabled: service.enabled,
          pricingMode: service.pricingMode,
          markupValue: service.markupValue,
          minimumSafeMargin: service.minimumSafeMargin,
        }),
      });
      await load();
      setEditing(null);
      setMessage(`Đã lưu ${service.name}.`);
    } catch (e) {
      if(e instanceof ApiError && e.code==="CATALOG_CHANGED"){
        setEditing(null); await load(); setMessage("Dữ liệu đã thay đổi. Vui lòng kiểm tra giá mới trước khi lưu.");return;
      }
      setMessage(
        e instanceof ApiError && e.code === "UNSAFE_SELLING_PRICE"
          ? "Giá bán chưa đạt biên an toàn nên không thể bật dịch vụ."
          : errorText(e instanceof ApiError ? e.code : "INTERNAL_ERROR"),
      );
    }
  }
  async function toggle(service: Service) {
    await save({ ...service, enabled: !service.enabled });
  }
  async function setBulkVisibility(enabled: boolean) {
    const targets = selected.size
      ? visible.filter((x) => selected.has(String(x.id)))
      : visible;
    if (!targets.length) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await api<{ updated: number }>(
        "/admin/services-status/bulk",
        {
          method: "PATCH",
          body: JSON.stringify({
            ids: targets.map((x) => String(x.id)),
            enabled,
          }),
        },
      );
      await load();
      setMessage(
        `Đã ${enabled ? "bật" : "tắt"} hiển thị ${result.updated} dịch vụ.`,
      );
    } catch (e) {
      setMessage(
        e instanceof ApiError && e.code === "UNSAFE_SELLING_PRICE"
          ? "Có dịch vụ chưa đạt biên an toàn. Hãy cấu hình giá trước khi bật."
          : errorText(e instanceof ApiError ? e.code : "INTERNAL_ERROR"),
      );
    } finally {
      setBusy(false);
    }
  }
  async function toggleLossProtection() {
    const next = !preventLossSales;
    setBusy(true);
    setMessage("");
    try {
      await api("/admin/settings", {
        method: "PUT",
        body: JSON.stringify({ preventLossSales: next }),
      });
      setPreventLossSales(next);
      setMessage(
        next
          ? "Đã bật kiểm tra mức cộng tối thiểu."
          : "Đã tắt kiểm tra bổ sung khi đặt đơn. Giá dưới vốn vẫn bị chặn.",
      );
    } catch (e) {
      setMessage(errorText(e instanceof ApiError ? e.code : "INTERNAL_ERROR"));
    } finally {
      setBusy(false);
    }
  }
  async function applyBulk() {
    const targets = selected.size
      ? visible.filter((x) => selected.has(String(x.id)))
      : visible;
    if (!targets.length) return;
    let up=0,down=0,paused=0;
    for(const row of targets){
      const cost=row.providerRate??0;
      const price=bulkMode==="PERCENTAGE"?cost*(1+bulkValue/100):bulkMode==="FIXED_MARKUP"?cost+bulkValue:bulkValue;
      if(price>row.price) up++;
      if(price<row.price) down++;
      if(!row.systemEnabled || price<cost*(1+bulkMargin/100)) paused++;
    }
    if(!window.confirm(`Áp dụng cho ${targets.length} dịch vụ đang lọc? Dự kiến tăng ${up}, giảm ${down}, tạm dừng ${paused}. Các cấu hình riêng sẽ bị thay thế.`)) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await api<{ updated: number; suspended: number }>(
        "/admin/services-pricing/bulk",
        {
          method: "PATCH",
          body: JSON.stringify({
            ids: targets.map((x) => String(x.id)),
            versions:targets.map(x=>x.updatedAt), pricingMode: bulkMode,
            markupValue: bulkValue,
            minimumSafeMargin: bulkMargin,
          }),
        },
      );
      await load();
      setMessage(
        `Đã cập nhật ${result.updated} dịch vụ.${result.suspended ? ` ${result.suspended} dịch vụ được tạm dừng để tránh lỗ.` : ""}`,
      );
    } catch (e) {
      if(e instanceof ApiError && e.code==="CATALOG_CHANGED"){
        setMessage("Giá hoặc cấu hình đã thay đổi. Hãy kiểm tra lại danh sách trước khi áp dụng.");
        await load();
      } else setMessage(errorText(e instanceof ApiError ? e.code : "INTERNAL_ERROR"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="page admin-services-page">
      <PageHead
        eyebrow="DANH MỤC"
        title="Dịch vụ & định giá"
        desc={`${active}/${items.length} dịch vụ đang hiển thị cho khách.`}
      >
        <div className="head-actions">
          <button
            className="icon info-button"
            onClick={() => setGuide(true)}
            aria-label="Hướng dẫn"
          >
            <Info />
          </button>
          <button
            className="primary"
            disabled={busy} onClick={syncPrices}
          >
            <RefreshCw />
            Đồng bộ giá
          </button>
        </div>
      </PageHead>
      {message && <div className="notice">{message}</div>}
      <section className="auto-price-note">
        <RefreshCw />
        <div>
          <b>Đồng bộ mỗi 10 phút · Thành công gần nhất {last?new Date(last.time).toLocaleString("vi-VN"):"chưa xác nhận"}</b>
          {last && <p>Tăng {last.result.increased} · Giảm {last.result.decreased} · Mới tạm dừng {last.result.paused} · Mới mất nguồn {last.result.missing}</p>}
          {failure && (!last || failure.time>last.time) && <p className="danger">Lần gần nhất thất bại lúc {new Date(failure.time).toLocaleString("vi-VN")} ({failure.result}).</p>}
          {(!last || Date.now()-Date.parse(last.time)>=1800000) && <p className="danger">Đơn mới cần bảng giá đồng bộ thành công trong 30 phút gần nhất.</p>}
          <p>Giá vốn tăng trên 20% hoặc dịch vụ vừa trở lại nguồn cần được duyệt thủ công. Dịch vụ mới mặc định tắt.</p>
        </div>
      </section>
      <section className="card bulk-pricing">
        <div>
          <b>Cấu hình bảng giá nhanh</b>
          <small>
            {selected.size
              ? `Áp dụng cho ${selected.size} dịch vụ đã chọn.`
              : `Không có lựa chọn riêng: áp dụng cho toàn bộ ${items.length} dịch vụ.`}
          </small>
        </div>
        <select
          className="compact-input"
          value={bulkMode}
          onChange={(e) =>
            setBulkMode(e.target.value as Service["pricingMode"])
          }
        >
          <option value="PERCENTAGE">Cộng theo %</option>
          <option value="FIXED_MARKUP">Cộng VND cố định</option>
          <option value="FIXED_PRICE">Đặt giá cố định</option>
        </select>
        <label>
          <span>
            {bulkMode === "PERCENTAGE"
              ? "Mức cộng (%)"
              : bulkMode === "FIXED_MARKUP"
                ? "Mức cộng (VND)"
                : "Giá bán (VND)"}
          </span>
          <input
            className="compact-input number"
            type="number"
            min="0"
            value={bulkValue}
            onChange={(e) => setBulkValue(Number(e.target.value))}
          />
        </label>
        <label>
          <span>Biên tối thiểu (%)</span>
          <input
            className="compact-input number"
            type="number"
            min="0"
            value={bulkMargin}
            onChange={(e) => setBulkMargin(Number(e.target.value))}
          />
        </label>
        <button
          className="primary"
          disabled={busy || !visible.length}
          onClick={applyBulk}
        >
          {busy
            ? "Đang áp dụng…"
            : selected.size
              ? `Áp dụng ${selected.size} mục`
              : `Áp dụng ${visible.length} mục đang lọc`}
        </button>
      </section>
      <section className="card no-loss-setting">
        <div>
          <b>Kiểm tra mức cộng tối thiểu khi đặt đơn</b>
          <p>
            Giá bán dưới vốn luôn bị chặn. Khi bật, đơn mới phải đạt mức cộng tối thiểu đã cấu hình.
          </p>
        </div>
        <button
          aria-label="Kiểm tra mức cộng tối thiểu"
          className={preventLossSales ? "toggle on" : "toggle"}
          disabled={busy}
          onClick={toggleLossProtection}
        >
          <i />
        </button>
      </section>
      <section className="card">
        <select aria-label="Cảnh báo giá" className="compact-input" value={risk} onChange={e=>setRisk(e.target.value)}>
          <option value="">Tất cả trạng thái giá</option><option value="missing">Mất nguồn</option><option value="paused">Chờ duyệt</option><option value="loss">Bán dưới vốn</option><option value="up">Vốn tăng trên 20%</option>
        </select>
        <div className="service-filters">
          <div className="search field">
            <Search />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tên hoặc mã dịch vụ"
            />
          </div>
          <select
            className="compact-input"
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
          >
            <option value="">Tất cả nền tảng</option>
            {platforms.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select
            className="compact-input"
            value={group}
            onChange={(e) => setGroup(e.target.value)}
          >
            <option value="">Tất cả nhóm dịch vụ</option>
            {groups.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select
            className="compact-input"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          >
            <option value="">Tất cả loại dịch vụ</option>
            {kinds.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <button
            className="secondary compact"
            onClick={() => {
              setQuery("");
              setPlatform("");
              setGroup("");
              setKind("");
            }}
          >
            Xóa lọc
          </button>
        </div>
        <div className="selection-bar">
          <label>
            <input
              type="checkbox"
              checked={allVisible}
              onChange={toggleVisible}
            />{" "}
            Chọn tất cả kết quả lọc
          </label>
          <div className="selection-actions">
            <span>
              {selected.size} đã chọn · {visible.length} kết quả
            </span>
            <button
              className="secondary compact"
              disabled={busy || !visible.length}
              onClick={() => setBulkVisibility(true)}
            >
              Bật {selected.size ? "mục đã chọn" : "toàn bộ đang lọc"}
            </button>
            <button
              className="secondary compact"
              disabled={busy || !visible.length}
              onClick={() => setBulkVisibility(false)}
            >
              Tắt {selected.size ? "mục đã chọn" : "toàn bộ đang lọc"}
            </button>
          </div>
        </div>
        <div className="services-list">
          <div className="service-list-head">
            <span>Dịch vụ</span>
            <span>Giá vốn</span>
            <span>Giá bán & cấu hình</span>
            <span>Hiển thị</span>
            <span>Thao tác</span>
          </div>
          {visible.map((service) => (
            <article className="service-row" key={service.id}>
              <div className="service-name-with-check">
                <input
                  type="checkbox"
                  checked={selected.has(String(service.id))}
                  onChange={() => toggleOne(String(service.id))}
                />
                <div className="service-name">
                  <b>{service.name}</b>
                  <small>
                    Nguồn #{service.providerServiceId} · {servicePlatform(service)} ·{" "}
                    {service.platform}
                  </small>
                  <small>{serviceType(service)}</small>
                  {!service.categoryEnabled && <small className="danger">Danh mục đã tắt</small>}
                  {(!service.providerEnabled || !service.systemEnabled) && (
                    <small className="danger">
                      {!service.providerEnabled
                        ? "Nguồn đã tắt"
                        : "Tạm dừng an toàn"}
                    </small>
                  )}
                </div>
              </div>
              <div className="price-stack">
                <small>Giá vốn mỗi lượt</small>
                {!!service.previousProviderRate && <small>Trước {formatVND(service.previousProviderRate)} / 1.000 ({(((service.providerRate??0)/service.previousProviderRate-1)*100).toFixed(1)}%)</small>}
                <b>{unitMoney(service.providerRate ?? 0)}</b>
                <small>{formatVND(service.providerRate ?? 0)} / 1.000 lượt</small>
              </div>
              <div className="price-stack">
                <b>{unitMoney(service.price)}</b>
                <small>{formatVND(service.price)} / 1.000 lượt</small>
                <small className="profit">
                  Lãi gộp {unitMoney(service.price - (service.providerRate ?? 0))} · Biên {service.price>0?((1-(service.providerRate??0)/service.price)*100).toFixed(1):"—"}%
                </small>
                <small>
                  {service.pricingMode === "PERCENTAGE"
                    ? `Cộng ${service.markupValue}%`
                    : service.pricingMode === "FIXED_MARKUP"
                      ? `Cộng ${formatVND(service.markupValue ?? 0)}`
                      : "Giá cố định"}{" "}
                  · Cộng tối thiểu {service.minimumSafeMargin}%
                </small>
              </div>
              <div className="visibility-cell">
                <button
                  aria-label={`Bật tắt ${service.name}`}
                  className={service.enabled ? "toggle on" : "toggle"}
                  onClick={() => toggle(service)}
                >
                  <i />
                </button>
              </div>
              <div className="service-actions" style={{flexDirection:"column"}}>
                <button className="secondary compact" onClick={()=>api<Entry[]>(`/admin/services/${service.id}/history`).then(rows=>setHistory({service,rows})).catch(()=>setMessage("Không tải được lịch sử giá."))}>Lịch sử</button>
                {!service.systemEnabled && service.providerEnabled && <button disabled={busy} className="primary compact" onClick={()=>{if(window.confirm(`Duyệt #${service.providerServiceId} với giá bán ${formatVND(service.price)} / 1.000?`)) void save(service,true)}}>Duyệt giá</button>}
                <button
                  className="secondary compact"
                  onClick={() => setEditing({ ...service })}
                >
                  Chỉnh sửa
                </button>
              </div>
            </article>
          ))}
          {!visible.length && (
            <div className="empty">Không có dịch vụ phù hợp bộ lọc.</div>
          )}
        </div>
      </section>
      {history && <div className="modal-backdrop" onClick={()=>setHistory(null)}>
        <section role="dialog" aria-label="Lịch sử giá" className="card edit-service-modal" style={{maxHeight:"85vh",overflowY:"auto"}} onClick={e=>e.stopPropagation()}>
          <button className="modal-close" onClick={()=>setHistory(null)}><X/></button>
          <h2>Lịch sử giá #{history.service.providerServiceId}</h2>
          <p>Giá trên 1.000 lượt · 30 lần gần nhất</p>
          {!history.rows.length && <p>Chưa ghi nhận thay đổi.</p>}
          {history.rows.map(row=><div className="guide-item" key={row.id}>
            <b>{new Date(row.createdAt).toLocaleString("vi-VN")} · {row.source}</b>
            <p>Vốn {formatVND(+row.oldProviderRate)} → {formatVND(+row.newProviderRate)} · Bán {formatVND(+row.oldSellingRate)} → {formatVND(+row.newSellingRate)}</p>
            {row.previousConfig && <button className="secondary compact" onClick={()=>{const c=row.previousConfig!;setEditing({...history.service,pricingMode:c.pricingMode,markupValue:+c.markupValue,minimumSafeMargin:+c.minimumSafeMargin});setHistory(null)}}>Xem lại cấu hình cũ</button>}
          </div>)}
        </section>
      </div>}
      {guide && (
        <div className="modal-backdrop" onClick={() => setGuide(false)}>
          <section
            className="card guide-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="modal-close" onClick={() => setGuide(false)}>
              <X />
            </button>
            <Info className="guide-icon" />
            <h2>Hướng dẫn dịch vụ và định giá</h2>
            <div className="guide-item">
              <b>Giá vốn / 1.000 là gì?</b>
              <p>
                Là số tiền web trả cho site mẹ khi mua 1.000 lượt. Ví dụ {formatVND(16450)}
                / 1.000 lượt; mua 2.000 lượt có vốn {formatVND(32900)}.
              </p>
            </div>
            <div className="guide-item">
              <b>Nền tảng, nhóm và loại dịch vụ</b>
              <p>
                Các bộ lọc được tách tự động từ danh mục và tên dịch vụ thật của
                site chính.
              </p>
            </div>
            <div className="guide-item">
              <b>Cấu hình nhanh</b>
              <p>
                Tích chọn các dịch vụ cần thay đổi rồi áp dụng. Nếu không tích
                chọn mục nào, cấu hình chỉ áp dụng cho danh sách đang lọc.
              </p>
            </div>
            <div className="guide-item">
              <b>Biên tối thiểu</b>
              <p>
                Khi giá nguồn làm lợi nhuận thấp hơn mức này, dịch vụ tự tạm
                dừng để tránh lỗ.
              </p>
            </div>
            <button className="primary wide" onClick={() => setGuide(false)}>
              Đã hiểu
            </button>
          </section>
        </div>
      )}
      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <section
            className="card edit-service-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="modal-close" onClick={() => setEditing(null)}>
              <X />
            </button>
            <small className="modal-eyebrow">CHỈNH SỬA DỊCH VỤ</small>
            <h2>{editing.name}</h2>
            <label htmlFor="service-display-name">Tên dịch vụ</label>
            <input id="service-display-name" className="input" maxLength={300}
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            <label htmlFor="service-description">Mô tả dịch vụ</label>
            <textarea id="service-description" className="input" rows={5} maxLength={10000}
              value={editing.description ?? editing.providerDescription ?? ""}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
            <small>Mô tả hỗ trợ xuống dòng. Nội dung tùy chỉnh được giữ khi đồng bộ dịch vụ.</small>
            <button className="secondary compact" onClick={() => setEditing({ ...editing, description: null })}>
              Dùng mô tả từ nhà cung cấp
            </button>

            <div className="edit-price-summary">
              <span>Giá vốn mỗi lượt</span>
              <b>{unitMoney(editing.providerRate ?? 0)}</b>
              <small>{formatVND(editing.providerRate ?? 0)} / 1.000 lượt</small>
            </div>
            <div className="visibility-setting">
              <div>
                <b>Hiển thị dịch vụ</b>
                <p>
                  Nếu bạn tắt, dịch vụ này sẽ ẩn khỏi web, khách hàng sẽ không
                  thể nhìn thấy và mua.
                </p>
              </div>
              <button
                className={editing.enabled ? "toggle on" : "toggle"}
                onClick={() =>
                  setEditing({ ...editing, enabled: !editing.enabled })
                }
              >
                <i />
              </button>
            </div>
            <label>Cách tính giá bán</label>
            <select
              className="input"
              value={editing.pricingMode}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  pricingMode: e.target.value as Service["pricingMode"],
                })
              }
            >
              <option value="PERCENTAGE">Cộng theo phần trăm</option>
              <option value="FIXED_MARKUP">Cộng VND cố định</option>
              <option value="FIXED_PRICE">Đặt giá cố định</option>
            </select>
            <label>
              {editing.pricingMode === "PERCENTAGE"
                ? "Mức cộng (%)"
                : editing.pricingMode === "FIXED_MARKUP"
                  ? "Mức cộng (VND / 1.000)"
                  : "Giá bán (VND / 1.000)"}
            </label>
            <input
              className="input"
              type="number"
              min="0"
              value={editing.markupValue}
              onChange={(e) =>
                setEditing({ ...editing, markupValue: Number(e.target.value) })
              }
            />
            <label>Biên lợi nhuận tối thiểu (%)</label>
            <input
              className="input"
              type="number"
              min="0"
              value={editing.minimumSafeMargin}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  minimumSafeMargin: Number(e.target.value),
                })
              }
            />
            <button className="primary wide" disabled={!editing.name.trim()} onClick={() => save(editing)}>
              Lưu thay đổi
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
function AdminOrders() {
  const [items, setItems] = useState<RealOrder[]>([]);
  useEffect(() => {
    api<RealOrder[]>("/admin/orders").then(setItems);
  }, []);
  const attention = items.filter((x) =>
    ["SUBMISSION_UNKNOWN", "PRICE_CONFLICT", "MANUAL_REVIEW"].includes(
      x.status,
    ),
  ).length;
  return (
    <div className="page">
      <PageHead
        eyebrow="VẬN HÀNH"
        title="Quản lý đơn hàng"
        desc="Đơn không xác định không được tự động gửi lại."
      />
      <section className="card">
        {attention > 0 && (
          <div className="alert">
            <ShieldCheck />
            {attention} đơn cần đối soát thủ công để tránh tạo trùng.
          </div>
        )}
        <RealOrderTable items={items} admin />
      </section>
    </div>
  );
}
function AdminOrdersManager() {
  const [items, setItems] = useState<RealOrder[]>([]);
  const [providerIds, setProviderIds] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const load = () => api<RealOrder[]>("/admin/orders").then(setItems);
  useEffect(() => {
    load();
  }, []);
  async function act(
    order: RealOrder,
    action: "RETRY" | "CANCEL_RELEASE" | "CONFIRM_SUBMITTED",
  ) {
    setMessage("");
    try {
      await api(`/admin/orders/${order.id}/action`, {
        method: "PATCH",
        body: JSON.stringify({
          action,
          providerOrderId: providerIds[order.id],
        }),
      });
      await load();
      setMessage(`Đã xử lý đơn ${order.publicId}.`);
    } catch (e) {
      setMessage(errorText(e instanceof ApiError ? e.code : "INTERNAL_ERROR"));
    }
  }
  const attention = items.filter((x) =>
    ["SUBMISSION_UNKNOWN", "PRICE_CONFLICT", "MANUAL_REVIEW"].includes(
      x.status,
    ),
  ).length;
  return (
    <div className="page">
      <PageHead
        eyebrow="VẬN HÀNH"
        title="Quản lý đơn hàng"
        desc="Đối soát trước khi thao tác để tránh gửi trùng hoặc hoàn nhầm."
      />
      <section className="card">
        {attention > 0 && (
          <div className="alert">
            <ShieldCheck />
            {attention} đơn cần đối soát thủ công.
          </div>
        )}
        {message && <div className="notice">{message}</div>}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Mã đơn</th>
                <th>Khách hàng</th>
                <th>Dịch vụ</th>
                <th>Trạng thái</th>
                <th>Giá trị</th>
                <th>Xử lý</th>
              </tr>
            </thead>
            <tbody>
              {items.map((o) => {
                const retry = [
                  "WAITING_PROVIDER_BALANCE",
                  "WAITING_PROVIDER_SYNC",
                  "PRICE_CONFLICT",
                ].includes(o.status);
                const cancel =
                  !o.providerOrderId &&
                  [
                    "FUNDS_RESERVED",
                    "QUEUED",
                    "WAITING_PROVIDER_BALANCE",
                    "WAITING_PROVIDER_SYNC",
                    "PRICE_CONFLICT",
                  ].includes(o.status);
                return (
                  <tr key={o.id}>
                    <td>
                      <b>{o.publicId}</b>
                      <small className="block">
                        Nguồn: {o.providerOrderId ?? "—"}
                      </small>
                    </td>
                    <td>{o.user?.email ?? "—"}</td>
                    <td>{o.service.displayName}</td>
                    <td>
                      <span className="status">
                        <i />
                        {statusLabel[o.status] ?? o.status}
                      </span>
                    </td>
                    <td>{formatVND(Number(o.chargeAmount))}</td>
                    <td>
                      {o.status === "SUBMISSION_UNKNOWN" ? (
                        <div className="reconcile">
                          <input
                            className="compact-input"
                            placeholder="Mã đơn nguồn"
                            value={providerIds[o.id] ?? ""}
                            onChange={(e) =>
                              setProviderIds((x) => ({
                                ...x,
                                [o.id]: e.target.value,
                              }))
                            }
                          />
                          <button
                            className="secondary compact"
                            disabled={!providerIds[o.id]}
                            onClick={() => act(o, "CONFIRM_SUBMITTED")}
                          >
                            Xác nhận
                          </button>
                        </div>
                      ) : (
                        <div className="service-actions">
                          {retry && (
                            <button
                              className="secondary compact"
                              onClick={() => act(o, "RETRY")}
                            >
                              Thử lại
                            </button>
                          )}
                          {cancel && (
                            <button
                              className="secondary compact danger-button"
                              onClick={() => act(o, "CANCEL_RELEASE")}
                            >
                              Hủy & trả giữ
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!items.length && <div className="empty">Chưa có đơn hàng.</div>}
        </div>
      </section>
    </div>
  );
}
type SystemData = {
  database: { status: string; users: number; services: number; orders: number };
  provider: {
    configured: boolean;
    state: null | { status: string; lastCheckedAt: string | null };
  };
  payments: { sepayConfigured: boolean; cryptoConfigured: boolean };
  outboxPending: number;
};
function SystemHealth() {
  const [data,setData]=useState<SystemData|null>(null);
  const [error,setError]=useState(''),[checking,setChecking]=useState(false);
  useEffect(()=>{
    let active=true;
    const load=()=>api<SystemData>('/admin/system').then(value=>{if(active){setData(value);setError('');}}).catch(()=>{if(active)setError('Chưa tải được tình trạng hệ thống. Vui lòng thử lại.');});
    void load();const timer=window.setInterval(()=>void load(),30000);
    return()=>{active=false;window.clearInterval(timer);};
  },[]);
  async function checkProvider(){
    if(checking)return;setChecking(true);setError('');
    try{setData(await api<SystemData>('/admin/system/provider/check',{method:'POST'}));}
    catch{setError('Chưa hoàn thành kiểm tra. Vui lòng thử lại sau.');}
    finally{setChecking(false);}
  }
  const state=data?.provider.state;
  const status=!data?.provider.configured?'NOT_CONFIGURED':state?.status??'UNKNOWN';
  const labels:Record<string,string>={HEALTHY:'Kết nối tốt',LOW_BALANCE:'Kết nối tốt · Số dư thấp',UNAVAILABLE:'Không kết nối được',UNKNOWN:'Chưa kiểm tra',NOT_CONFIGURED:'Chưa cấu hình'};
  const rows=data?[
    {title:'PostgreSQL',status:'Hoạt động',detail:`${data.database.users} tài khoản · ${data.database.orders} đơn`,ok:true},
    {title:'Outbox',status:'Hàng đợi sự kiện',detail:`${data.outboxPending} sự kiện chờ`,ok:true},
    {title:'API nhà cung cấp',status:labels[status]??'Cần kiểm tra',detail:state?.lastCheckedAt?`Kiểm tra gần nhất: ${new Date(state.lastCheckedAt).toLocaleString('vi-VN', {timeZone:'Asia/Ho_Chi_Minh'})}`:'Chưa có lần kiểm tra kết nối được ghi nhận.',ok:status==='HEALTHY'},
    {title:'SePay',status:data.payments.sepayConfigured?'Đã cấu hình':'Chưa cấu hình',detail:'Trạng thái cấu hình, không phải xác nhận kết nối.',ok:data.payments.sepayConfigured},
    {title:'USDT · Ví nhận',status:data.payments.cryptoConfigured?'Đã cấu hình':'Chưa cấu hình',detail:'Xác minh giao dịch trên blockchain.',ok:data.payments.cryptoConfigured},
  ]:[];
  return <div className="page">
    <PageHead eyebrow="GIÁM SÁT" title="Tình trạng hệ thống" desc="API nhà cung cấp được kiểm tra khi khởi động và mỗi 3 phút. Trang cập nhật trạng thái mỗi 30 giây."/>
    <div className="system-health-actions"><button className="secondary" disabled={checking} onClick={()=>void checkProvider()}><RefreshCw size={16}/>{checking?'Đang kiểm tra…':'Kiểm tra API nhà cung cấp'}</button></div>
    {error&&<p className="form-error" role="alert">{error}</p>}
    {!data&&!error&&<p role="status">Đang tải tình trạng hệ thống…</p>}
    <div className="health-grid">{rows.map(row=><article className="card health" key={row.title}>
      <div className={row.ok?'health-icon':'health-icon pending'} aria-hidden="true">{row.ok?'✓':'!'}</div>
      <div><h3>{row.title}</h3><span>{row.status}</span></div><b>{row.detail}</b>
    </article>)}</div>
  </div>;
}
type AdminSettings = {
  supportTelegram: string;
  supportFanpage: string;
  usdtRate: number | null;
  providerRateMultiplier: number;
  defaultMarkupPercent: number;
  minimumSafeMarginPercent: number;
  providerLowBalanceThreshold: number;
  bankingEnabled: boolean;
  usdtBep20Enabled: boolean;
  depositPromotionEnabled:boolean;
  depositPromotionDays:number;
  depositPromotionPercent:number;
  themePreset: SiteThemePreset;
  themeYear: number;
  themeGreeting: string;
  themeBadgeText: string;
  themeAnimationLevel: SiteThemeAnimationLevel;
  themeAllowUserSwitch: boolean;
  readiness: { bankingCredentials: boolean; usdtWallet: boolean };
};
function SettingsPage() {
  const [data, setData] = useState<AdminSettings | null>(null);
  const [yearDraft, setYearDraft] = useState("2026");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api<AdminSettings>("/admin/settings").then((loaded) => {
      setData(loaded);
      setYearDraft(String(loaded.themeYear ?? 2026));
    });
  }, []);
  const set = <K extends keyof AdminSettings>(
    key: K,
    value: AdminSettings[K],
  ) => setData((x) => (x ? { ...x, [key]: value } : x));
  async function save() {
    if (!data) return;
    setBusy(true);
    setMessage("");
    try {
      const parsedYear = Number(yearDraft);
      const validYear =
        Number.isInteger(parsedYear) && parsedYear >= 2020 && parsedYear <= 2099
          ? parsedYear
          : data.themeYear;
      const { readiness, ...payload } = { ...data, themeYear: validYear };
      void readiness;
      const updated = await api<AdminSettings>("/admin/settings", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      setData(updated);
      setYearDraft(String(updated.themeYear ?? 2026));
      notifySiteThemeUpdated();
      setMessage("Đã lưu cấu hình.");
    } catch (e) {
      setMessage(errorText(e instanceof ApiError ? e.code : "INTERNAL_ERROR"));
    } finally {
      setBusy(false);
    }
  }
  if (!data)
    return (
      <div className="page">
        <PageHead
          eyebrow="CẤU HÌNH"
          title="Thiết lập hệ thống"
          desc="Đang tải cấu hình…"
        />
      </div>
    );
  return (
    <div className="page">
      <PageHead
        eyebrow="CẤU HÌNH"
        title="Thiết lập hệ thống"
        desc="Thông tin bí mật chỉ được đọc từ biến môi trường máy chủ."
      >
        <button className="primary" disabled={busy} onClick={save}>
          {busy ? "Đang lưu…" : "Lưu cấu hình"}
        </button>
      </PageHead>
      {message && <div className="notice">{message}</div>}
      <div className="settings-form">
        <section className="card form-card">
          <h2>Liên hệ khách hàng</h2>
          <label>Liên kết Telegram</label>
          <input
            className="input"
            value={data.supportTelegram}
            onChange={(e) => set("supportTelegram", e.target.value)}
            placeholder="https://t.me/..."
          />
          <label>Liên kết Fanpage</label>
          <input
            className="input"
            value={data.supportFanpage}
            onChange={(e) => set("supportFanpage", e.target.value)}
            placeholder="https://facebook.com/..."
          />
        </section>
        <section className="card form-card">
          <h2>Giá và cảnh báo</h2>
          <label>Tỷ giá USDT nạp tiền (VND)</label>
          <input
            className="input"
            type="number"
            min="1"
            value={data.usdtRate ?? ""}
            onChange={(e) => set("usdtRate", Number(e.target.value))}
          />
          <label>Tỷ giá quy đổi giá site mẹ (VND)</label>
          <input
            className="input"
            type="number"
            min="1"
            value={data.providerRateMultiplier}
            onChange={(e) =>
              set("providerRateMultiplier", Number(e.target.value))
            }
          />
          <small>
            SUBVIETNAM hiện công bố tỷ giá 25.000. Giá vốn / 1.000 = rate API ×
            tỷ giá này.
          </small>
          <label>Markup mặc định (%)</label>
          <input
            className="input"
            type="number"
            min="0"
            value={data.defaultMarkupPercent}
            onChange={(e) =>
              set("defaultMarkupPercent", Number(e.target.value))
            }
          />
          <label>Biên an toàn tối thiểu (%)</label>
          <input
            className="input"
            type="number"
            min="0"
            value={data.minimumSafeMarginPercent}
            onChange={(e) =>
              set("minimumSafeMarginPercent", Number(e.target.value))
            }
          />
          <label>Cảnh báo số dư nguồn (VND)</label>
          <input
            className="input"
            type="number"
            min="0"
            value={data.providerLowBalanceThreshold}
            onChange={(e) =>
              set("providerLowBalanceThreshold", Number(e.target.value))
            }
          />
        </section>
        <section className="card form-card">
          <h2>Phương thức nạp</h2>
          <CryptoWalletSettings/>
          <h3>Khuyến mãi nạp đầu tháng</h3>
          <SettingToggle label="Bật thưởng nạp đầu tháng" detail="Áp dụng cho Banking và USDT khi hệ thống xác nhận, cộng tiền thành công. Điều chỉnh ví thủ công không được thưởng." value={data.depositPromotionEnabled} onChange={v=>set('depositPromotionEnabled',v)}/>
          <label htmlFor="deposit-promo-days">Số ngày đầu tháng được khuyến mãi</label>
          <input id="deposit-promo-days" className="input" type="number" min="1" max="31" step="1" value={data.depositPromotionDays} onChange={e=>set('depositPromotionDays',Number(e.target.value))}/>
          <label htmlFor="deposit-promo-percent">Phần trăm cộng thêm (%)</label>
          <input id="deposit-promo-percent" className="input" type="number" min="0" max="100" step="0.01" value={data.depositPromotionPercent} onChange={e=>set('depositPromotionPercent',Number(e.target.value))}/>
          <small>Giờ Việt Nam (Asia/Ho_Chi_Minh, UTC+7). Áp dụng từ 00:00 ngày 1 đến hết ngày {data.depositPromotionDays} hằng tháng, theo thời điểm cộng tiền thành công. Phần thưởng tính trên tiền nạp thực được cộng, làm tròn xuống đến 0,01đ và ghi riêng trong lịch sử ví.</small>
          <small>Ví dụ: nạp 100.000đ → thưởng {formatVND(100000*data.depositPromotionPercent/100)} → tổng cộng {formatVND(100000*(1+data.depositPromotionPercent/100))}. Cấu hình mới chỉ áp dụng cho lần cộng tiền tiếp theo.</small>
          <SettingToggle
            label="Banking"
            detail={
              data.readiness.bankingCredentials
                ? "Đã có credential"
                : "Chưa có credential trong môi trường"
            }
            value={data.bankingEnabled}
            onChange={(v) => set("bankingEnabled", v)}
          />
          <SettingToggle
            label="Cho phép khách nạp USDT"
            detail={
              "Bật để hiển thị các mạng đã có ví nhận. Cần cấu hình tỷ giá USDT."
            }
            value={data.usdtBep20Enabled}
            onChange={(v) => set("usdtBep20Enabled", v)}
          />
        </section>
        <section className="card form-card theme-settings-card">
          <h2>Giao diện & Sự kiện theo mùa (3D Vector)</h2>
          <div className="theme-preset-grid" role="radiogroup" aria-label="Chọn giao diện mặc định">
            <button
              type="button"
              role="radio"
              aria-checked={data.themePreset === "default"}
              className={`theme-preset-tile is-default ${data.themePreset === "default" ? "active" : ""}`}
              onClick={() => set("themePreset", "default")}
            >
              <div className="theme-preset-preview is-default">
                <img src="/landing-hero-blue-3d.png" alt="" width="56" height="56" />
              </div>
              <b>Mặc định (Xanh dương)</b>
              <small>Giữ nguyên giao diện hiện đại nguyên bản của Hacklike43.</small>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={data.themePreset === "noel"}
              className={`theme-preset-tile is-noel ${data.themePreset === "noel" ? "active" : ""}`}
              onClick={() => set("themePreset", "noel")}
            >
              <div className="theme-preset-preview is-noel">
                <ChristmasTree3D size={52} />
                <Reindeer3D size={48} />
                <Snowflake3D size={32} />
              </div>
              <b>Giáng Sinh (Noel 3D)</b>
              <small>Tuyết & bông tuyết rơi, cây thông Noel, tuần lộc, đèn nháy ấm áp.</small>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={data.themePreset === "tet"}
              className={`theme-preset-tile is-tet ${data.themePreset === "tet" ? "active" : ""}`}
              onClick={() => {
                if (data.themePreset !== "tet" || data.themeYear !== 2027) {
                  setYearDraft("2027");
                  set("themeYear", 2027);
                  set("themePreset", "tet");
                }
              }}
            >
              <div className="theme-preset-preview is-tet">
                <TetLantern3D size={48} />
                <img src="/dinh-mui/De-Nhay-04.svg" width="64" height="64" alt="" />
                <TetBlossom3D size={48} variant="mai" />
              </div>
              <b>Tết Đinh Mùi 2027</b>
              <small>Dê Đinh Mùi vẫy chân, nhảy múa bên đèn lồng và pháo hoa.</small>
            </button>
          </div>
          <div className="theme-fields-row">
            <div className="theme-field-col">
              <label htmlFor="site-theme-year">Năm hiển thị (Tết / Noel)</label>
              <input
                id="site-theme-year"
                className="input"
                type="number"
                min="2020"
                max="2099"
                step="1"
                value={yearDraft}
                onChange={(e) => {
                  const raw = e.target.value;
                  setYearDraft(raw);
                  const n = Number(raw);
                  if (Number.isInteger(n) && n >= 2020 && n <= 2099) {
                    set("themeYear", n);
                  }
                }}
                onBlur={() => {
                  const n = Number(yearDraft);
                  const clamped = Number.isFinite(n)
                    ? Math.min(2099, Math.max(2020, Math.trunc(n)))
                    : 2026;
                  set("themeYear", clamped);
                  setYearDraft(String(clamped));
                }}
              />
            </div>
            <div className="theme-field-col">
              <label htmlFor="site-theme-badge">Huy hiệu ngắn (tùy chọn)</label>
              <input
                id="site-theme-badge"
                className="input"
                maxLength={48}
                value={data.themeBadgeText}
                onChange={(e) => set("themeBadgeText", e.target.value)}
                placeholder={data.themePreset === "noel" ? `Noel ${data.themeYear}` : `Tết ${data.themeYear}`}
              />
            </div>
            <div className="theme-field-col">
              <label htmlFor="site-theme-anim">Mức độ hiệu ứng rơi</label>
              <select
                id="site-theme-anim"
                className="input"
                value={data.themeAnimationLevel}
                onChange={(e) => set("themeAnimationLevel", e.target.value as SiteThemeAnimationLevel)}
              >
                <option value="rich">Đầy đủ (Tuyết / Hoa & Pháo hoa)</option>
                <option value="light">Nhẹ nhàng (Tiết kiệm pin)</option>
                <option value="off">Tắt hiệu ứng chuyển động</option>
              </select>
            </div>
          </div>
          <label htmlFor="site-theme-greeting">Lời chúc / Tiêu đề nổi bật (tùy chọn)</label>
          <input
            id="site-theme-greeting"
            className="input"
            maxLength={120}
            value={data.themeGreeting}
            onChange={(e) => set("themeGreeting", e.target.value)}
            placeholder={
              data.themePreset === "noel"
                ? `Giáng Sinh An Lành ${data.themeYear}`
                : `Chúc Mừng Năm Mới ${data.themeYear} · An Khang Thịnh Vượng`
            }
          />
          <small>
            Số năm có thể đổi tự do (VD: 2026, 2027, 2028…) và sẽ tự cập nhật trên huy hiệu 3D, trang chủ, đăng nhập và dashboard khách hàng. Để trống huy hiệu hoặc lời chúc để dùng mẫu mặc định theo chủ đề.
          </small>
        </section>
      </div>
    </div>
  );
}
function SettingToggle({
  label,
  detail,
  value,
  onChange,
}: {
  label: string;
  detail: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="setting-row">
      <span>
        <b>{label}</b>
        <small>{detail}</small>
      </span>
      <button
        aria-label={`Bật tắt ${label}`}
        className={value ? "toggle on" : "toggle"}
        onClick={() => onChange(!value)}
      >
        <i />
      </button>
    </div>
  );
}
type AdminUser = {
  id: string;
  email: string;
  displayName: string;
  role: string;
  status: string;
  createdAt: string;
  wallet: null | { balance: string; reserved: string };
};
function AdminUsers() {
  const [items, setItems] = useState<AdminUser[]>([]);
  useEffect(() => {
    api<AdminUser[]>("/admin/users").then(setItems);
  }, []);
  return (
    <div className="page">
      <PageHead
        eyebrow="THÀNH VIÊN"
        title="Tài khoản người dùng"
        desc="Danh sách trực tiếp từ database."
      />
      <section className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Thành viên</th>
                <th>Vai trò</th>
                <th>Trạng thái</th>
                <th>Số dư</th>
                <th>Đang giữ</th>
                <th>Ngày tạo</th>
              </tr>
            </thead>
            <tbody>
              {items.map((u) => (
                <tr key={u.id}>
                  <td>
                    <b>{u.displayName}</b>
                    <small className="block">{u.email}</small>
                  </td>
                  <td>{u.role}</td>
                  <td>
                    <span
                      className={
                        "status " +
                        (u.status === "ACTIVE" ? "success" : "warning")
                      }
                    >
                      <i />
                      {u.status}
                    </span>
                  </td>
                  <td>
                    <b>{formatVND(Number(u.wallet?.balance ?? 0))}</b>
                  </td>
                  <td>{formatVND(Number(u.wallet?.reserved ?? 0))}</td>
                  <td>{new Date(u.createdAt).toLocaleDateString("vi-VN", {timeZone:'Asia/Ho_Chi_Minh'})}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!items.length && <div className="empty">Chưa có thành viên.</div>}
        </div>
      </section>
    </div>
  );
}
function AdminUsersManager() {
  const [items, setItems] = useState<AdminUser[]>([]);
  const [adjustments, setAdjustments] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const load = () => api<AdminUser[]>("/admin/users").then(setItems);
  useEffect(() => {
    load();
  }, []);
  async function update(id: string, body: object) {
    setMessage("");
    try {
      await api(`/admin/users/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      await load();
      setMessage("Đã cập nhật tài khoản.");
    } catch (e) {
      setMessage(errorText(e instanceof ApiError ? e.code : "INTERNAL_ERROR"));
    }
  }
  async function adjust(u: AdminUser) {
    const amount = Number(adjustments[u.id]);
    if (!amount) return;
    const reason = amount > 0 ? "Admin cộng số dư" : "Admin trừ số dư";
    setMessage("");
    try {
      await api(`/admin/users/${u.id}/wallet`, {
        method: "PATCH",
        body: JSON.stringify({ amount, reason }),
      });
      setAdjustments((x) => ({ ...x, [u.id]: "" }));
      await load();
      setMessage("Đã điều chỉnh số dư và ghi sổ giao dịch.");
    } catch (e) {
      setMessage(errorText(e instanceof ApiError ? e.code : "INTERNAL_ERROR"));
    }
  }
  return (
    <div className="page">
      <PageHead
        eyebrow="THÀNH VIÊN"
        title="Tài khoản người dùng"
        desc="Thay đổi đều được ghi nhật ký quản trị."
      />
      {message && <div className="notice">{message}</div>}
      <section className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Thành viên</th>
                <th>Vai trò</th>
                <th>Trạng thái</th>
                <th>Số dư</th>
                <th>Đang giữ</th>
                <th>Điều chỉnh số dư</th>
              </tr>
            </thead>
            <tbody>
              {items.map((u) => (
                <tr key={u.id}>
                  <td>
                    <b>{u.displayName}</b>
                    <small className="block">{u.email}</small>
                  </td>
                  <td>
                    <select
                      className="compact-input"
                      value={u.role}
                      onChange={(e) => update(u.id, { role: e.target.value })}
                    >
                      <option value="CUSTOMER">Khách hàng</option>
                      <option value="ADMIN">Admin</option>
                      <option value="SUPER_ADMIN">Super Admin</option>
                    </select>
                  </td>
                  <td>
                    <select
                      className="compact-input"
                      value={u.status}
                      onChange={(e) => update(u.id, { status: e.target.value })}
                    >
                      <option value="ACTIVE">Hoạt động</option>
                      <option value="SUSPENDED">Tạm khóa</option>
                      <option value="PENDING">Chờ duyệt</option>
                    </select>
                  </td>
                  <td>
                    <b>{formatVND(Number(u.wallet?.balance ?? 0))}</b>
                  </td>
                  <td>{formatVND(Number(u.wallet?.reserved ?? 0))}</td>
                  <td>
                    <div className="reconcile">
                      <input
                        className="compact-input number"
                        type="number"
                        placeholder="± VND"
                        value={adjustments[u.id] ?? ""}
                        onChange={(e) =>
                          setAdjustments((x) => ({
                            ...x,
                            [u.id]: e.target.value,
                          }))
                        }
                      />
                      <button
                        className="secondary compact"
                        onClick={() => adjust(u)}
                      >
                        Ghi sổ
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!items.length && <div className="empty">Chưa có thành viên.</div>}
        </div>
      </section>
    </div>
  );
}
type AdminDeposit = {
  id: string;
  publicId: string;
  method: string;
  status: string;
  requestedVnd: string;
  creditedVnd: string | null;
  createdAt: string;
  user: { email: string; displayName: string };
  paymentTransactions: Array<{ id: string }>;
};
function AdminPayments() {
  const [items, setItems] = useState<AdminDeposit[]>([]);
  const [unmatched, setUnmatched] = useState<Array<{id:string;externalId:string;network:string|null;txHash:string|null;amount:string;receivedAt:string}>>([]);
  const [paymentError, setPaymentError] = useState("");
  useEffect(() => {
    let active = true;
    const refresh = () => Promise.all([api<AdminDeposit[]>("/admin/payments"), api<typeof unmatched>("/admin/payments/unmatched")]).then(([deposits, transfers]) => { if(active) { setItems(deposits); setUnmatched(transfers); setPaymentError(""); } }).catch(() => { if(active) setPaymentError("Chưa thể tải dữ liệu đối soát. Vui lòng thử lại."); });
    refresh();
    const timer = window.setInterval(refresh, 30000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);
  return (
    <div className="page">
      <PageHead
        eyebrow="THANH TOÁN"
        title="Nạp tiền & đối soát"
        desc="Dữ liệu yêu cầu nạp và giao dịch thực tế."
      />
      {paymentError && <div className="form-error" role="alert">{paymentError}</div>}
      {unmatched.length > 0 && <section className="card" style={{marginBottom:16}}><h2>USDT cần kiểm tra thủ công ({unmatched.length})</h2><p>Giao dịch chưa ghép được duy nhất với một yêu cầu nạp. Chưa cộng tiền vào ví khách hàng; cần xác minh trước khi xử lý.</p><div className="table-wrap"><table><thead><tr><th>ID Binance</th><th>Mạng</th><th>Số USDT</th><th>TxID</th><th>Thời gian nhận</th></tr></thead><tbody>{unmatched.map(transfer => <tr key={transfer.id}><td>{transfer.externalId}</td><td>{transfer.network}</td><td>{transfer.amount}</td><td style={{overflowWrap:"anywhere",maxWidth:300}}>{transfer.txHash}</td><td>{new Date(transfer.receivedAt).toLocaleString("vi-VN", {timeZone:'Asia/Ho_Chi_Minh'})}</td></tr>)}</tbody></table></div></section>}
      <section className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Mã yêu cầu</th>
                <th>Khách hàng</th>
                <th>Phương thức</th>
                <th>Trạng thái</th>
                <th>Yêu cầu</th>
                <th>Đã cộng</th>
              </tr>
            </thead>
            <tbody>
              {items.map((d) => (
                <tr key={d.id}>
                  <td>
                    <b>{d.publicId}</b>
                  </td>
                  <td>{d.user.email}</td>
                  <td>{d.method}</td>
                  <td>{d.status}</td>
                  <td>{formatVND(Number(d.requestedVnd))}</td>
                  <td>{d.creditedVnd ? formatVND(Number(d.creditedVnd)) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!items.length && (
            <div className="empty">Chưa có giao dịch nạp tiền.</div>
          )}
        </div>
      </section>
    </div>
  );
}
function App() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  const sessionRevision=useRef(0);
  useEffect(() => {
    let active=true,timer:number|undefined,generation=0;
    const refresh = () => {
      const revision=sessionRevision.current,requestGeneration=++generation;
      window.clearTimeout(timer);
      api<SessionUser>("/auth/me").then(value=>{if(active&&revision===sessionRevision.current&&requestGeneration===generation)setUser(value);})
        .catch(()=>{if(active&&revision===sessionRevision.current&&requestGeneration===generation)timer=window.setTimeout(refresh,4000);});
    };
    window.addEventListener("profile-updated", refresh);
    window.addEventListener("wallet-updated", refresh);
    return () => { active=false;window.clearTimeout(timer);window.removeEventListener("profile-updated", refresh);window.removeEventListener("wallet-updated", refresh); };
  }, []);
  useEffect(() => {
    const controller=new AbortController(),revision=sessionRevision.current;
    let active=true;
    const timeout=window.setTimeout(()=>controller.abort(),10000);
    api<SessionUser>("/auth/me",{signal:controller.signal})
      .catch(reason=>{
        if(!(reason instanceof ApiError)||reason.code!=='UNAUTHORIZED')throw reason;
        return api<{user:SessionUser}>("/auth/refresh",{method:'POST',signal:controller.signal}).then(x=>x.user);
      })
      .then(value=>{if(active&&revision===sessionRevision.current)setUser(value);})
      .catch(()=>null)
      .finally(()=>{window.clearTimeout(timeout);if(active&&revision===sessionRevision.current)setLoading(false);});
    return ()=>{active=false;controller.abort();window.clearTimeout(timeout);};
  }, []);
  function loggedIn(u: SessionUser) {
    sessionRevision.current++;
    setLoading(false);
    setUser(u);
    navigate(
      u.role === "ADMIN" || u.role === "SUPER_ADMIN" ? "/admin" : "/dashboard",
      { replace: true },
    );
  }
  async function logout() {
    sessionRevision.current++;
    await api("/auth/logout", { method: "POST" }).catch(() => null);
    setUser(null);
    navigate("/", { replace: true });
  }
  if (location.pathname === '/') return <LandingPage />;
  if(loading&&!user&&(location.pathname==='/login'||location.pathname==='/register'))return <AuthPages key={location.pathname} onLogin={loggedIn} checkingSession/>;
  if (loading)return <PageLoader/>;
  if (!user) return <AuthPages key={location.pathname} onLogin={loggedIn} />;
  if(user.passwordChangeRequired)return <RequiredPasswordChange onLogout={logout} onDone={()=>{setUser(null);navigate('/login',{replace:true,state:{passwordChanged:true}});}}/>;
  const admin = user.role === "ADMIN" || user.role === "SUPER_ADMIN";
  if (location.pathname === "/")
    return <Navigate to={admin ? "/admin" : "/dashboard"} replace />;
  return (
    <Routes>
      <Route
        path="/login"
        element={<Navigate to={admin ? "/admin" : "/dashboard"} />}
      />
      <Route
        path="/admin/*"
        element={
          admin ? (
            <Shell admin user={user} onLogout={logout} />
          ) : (
            <Navigate to="/dashboard" />
          )
        }
      />
      <Route path="/*" element={<Shell user={user} onLogout={logout} />} />
    </Routes>
  );
}
export default App;
