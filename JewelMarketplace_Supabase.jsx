import { useState, useEffect, useRef, useCallback } from "react";
import { createClient } from "@supabase/supabase-js";

// ─── SUPABASE CLIENT ─────────────────────────────────────────────────────────
const supabase = createClient(
  "https://maapizbactspttslwvrx.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1hYXBpemJhY3RzcHR0c2x3dnJ4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA1NDczOTYsImV4cCI6MjA4NjEyMzM5Nn0.YBsTKMnwp6gccw0YuaWSmZMs8r37ZPpgrpNMUi1CL2s",
  { auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true } }
);

// ─── CATEGORIES (static fallback — overridden by DB fetch) ───────────────────
// Existing DB schema: { id: uuid, name: text, slug: text, icon: text, sort_order: int }
// We use 'slug' for filtering and 'name' for display labels.
const CATEGORIES = [
  { id: "raw",      slug: "raw",      label: "Raw Crystals",         icon: "◈" },
  { id: "tumbled",  slug: "tumbled",  label: "Tumbled Stones",        icon: "○" },
  { id: "jewelry",  slug: "jewelry",  label: "Crystal Jewelry",       icon: "◇" },
  { id: "clusters", slug: "clusters", label: "Clusters & Geodes",     icon: "❋" },
  { id: "wands",    slug: "wands",    label: "Crystal Wands",         icon: "▲" },
  { id: "spheres",  slug: "spheres",  label: "Spheres & Palm Stones", icon: "●" },
  { id: "jadeite",  slug: "jadeite",  label: "Jadeite Rough",         icon: "⬡" },
];

// ─── MOCK FALLBACK LISTINGS (shown before DB has data) ───────────────────────
const MOCK_LISTINGS = [
  { id: "1", title: "Amethyst Cathedral", category_id: "clusters", category_slug: "clusters", price: 320, current_bid: 280, listing_type: "auction", auction_end: new Date(Date.now() + 86400000 * 2).toISOString(), seller: { full_name: "CrystalMoons" }, avg_rating: "4.9", review_count: 42, images: [], emoji: "🔮", description: "Natural Brazilian amethyst cathedral, deep violet clusters with stunning clarity.", healing_properties: "Calming, intuition, spiritual protection", compatibility: "Rose Quartz, Clear Quartz", care_instructions: "Keep away from direct sunlight. Cleanse with moonlight.", stock: 1 },
  { id: "2", title: "Rose Quartz Heart", category_id: "tumbled", category_slug: "tumbled", price: 48, listing_type: "fixed", seller: { full_name: "GemWhisperer" }, avg_rating: "4.7", review_count: 88, images: [], emoji: "💗", description: "Hand-carved rose quartz heart radiating loving energy.", healing_properties: "Unconditional love, emotional healing", compatibility: "Amethyst, Moonstone", care_instructions: "Rinse under cool water. Charge in soft morning sunlight.", stock: 12 },
  { id: "3", title: "Black Tourmaline Raw", category_id: "raw", category_slug: "raw", price: 35, listing_type: "fixed", seller: { full_name: "EarthStoneCo" }, avg_rating: "4.8", review_count: 134, images: [], emoji: "🖤", description: "Powerful protective stone, raw black tourmaline from Brazil.", healing_properties: "Protection, grounding, EMF shielding", compatibility: "Selenite, Obsidian", care_instructions: "Bury in earth overnight to recharge. Avoid water.", stock: 28 },
  { id: "4", title: "Citrine Point Wand", category_id: "wands", category_slug: "wands", price: 125, current_bid: 95, listing_type: "auction", auction_end: new Date(Date.now() + 86400000).toISOString(), seller: { full_name: "SunstoneShop" }, avg_rating: "4.6", review_count: 21, images: [], emoji: "✨", description: "Natural citrine wand, warm golden hue, perfect for manifestation.", healing_properties: "Abundance, joy, creativity", compatibility: "Pyrite, Clear Quartz", care_instructions: "Sunlight charging ideal.", stock: 3 },
  { id: "5", title: "Labradorite Sphere", category_id: "spheres", category_slug: "spheres", price: 210, listing_type: "fixed", seller: { full_name: "AuroraGems" }, avg_rating: "5.0", review_count: 67, images: [], emoji: "🌊", description: "Stunning labradorite sphere with full spectral flash.", healing_properties: "Transformation, intuition, magic", compatibility: "Moonstone, Amethyst", care_instructions: "Avoid harsh chemicals. Cleanse with sage smoke.", stock: 2 },
  { id: "6", title: "Jadeite Rough Chunk", category_id: "jadeite", category_slug: "jadeite", price: 580, listing_type: "fixed", seller: { full_name: "ImperialJade" }, avg_rating: "4.9", review_count: 15, images: [], emoji: "💚", description: "Rare imperial grade jadeite rough from Myanmar.", healing_properties: "Prosperity, harmony, longevity", compatibility: "Green Aventurine, Malachite", care_instructions: "Wipe with damp cloth.", stock: 1 },
  { id: "7", title: "Crystal Quartz Necklace", category_id: "jewelry", category_slug: "jewelry", price: 89, listing_type: "fixed", seller: { full_name: "LunaForged" }, avg_rating: "4.7", review_count: 56, images: [], emoji: "💎", description: "18k gold-filled chain with clear quartz point pendant.", healing_properties: "Amplification, clarity, alignment", compatibility: "All crystals", care_instructions: "Remove before swimming.", stock: 7 },
];

const EMOJIS = { raw: "◈", tumbled: "○", jewelry: "💎", clusters: "🔮", wands: "✨", spheres: "🌊", jadeite: "💚" };

// ─── THEME ───────────────────────────────────────────────────────────────────
const G = {
  bg: "#FAFAF8", surface: "#FFFFFF", gold: "#C9A84C", goldLight: "#E8D5A3",
  goldDark: "#A07830", text: "#1A1A1A", muted: "#8A8A8A", border: "#E8E2D8",
  marble: "linear-gradient(135deg, #FAFAF8 0%, #F0ECE4 50%, #FAFAF8 100%)",
  danger: "#C0392B", success: "#2E7D32",
};

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400&family=Montserrat:wght@300;400;500;600&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Montserrat', sans-serif; background: ${G.bg}; color: ${G.text}; font-size: 14px; line-height: 1.6; }
  .display { font-family: 'Cormorant Garamond', serif; }
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-thumb { background: ${G.goldLight}; border-radius: 2px; }
  input, select, textarea, button { font-family: 'Montserrat', sans-serif; }
  @keyframes fadeUp { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
  @keyframes spin { to { transform: rotate(360deg); } }
  .fade-up { animation: fadeUp 0.4s ease both; }
  .spinner { width:28px; height:28px; border:2px solid ${G.border}; border-top-color:${G.gold}; border-radius:50%; animation:spin 0.8s linear infinite; }
`;

// ─── UI PRIMITIVES ────────────────────────────────────────────────────────────
const fmt = (n) => `$${Number(n || 0).toFixed(2)}`;
const countdown = (end) => {
  const diff = new Date(end) - Date.now();
  if (diff <= 0) return "Ended";
  const h = Math.floor(diff / 3600000), m = Math.floor((diff % 3600000) / 60000);
  return `${h}h ${m}m`;
};

const Btn = ({ children, variant = "primary", onClick, style = {}, disabled = false, small = false }) => {
  const styles = {
    primary: { background: G.gold, color: "#FFF" },
    outline: { background: "transparent", color: G.gold, border: `1px solid ${G.gold}` },
    ghost: { background: "transparent", color: G.muted, border: `1px solid ${G.border}` },
    danger: { background: G.danger, color: "#FFF" },
    success: { background: G.success, color: "#FFF" },
  };
  return (
    <button disabled={disabled} onClick={onClick} style={{
      border: "none", borderRadius: 0, fontWeight: 500, letterSpacing: "0.1em",
      textTransform: "uppercase", cursor: disabled ? "not-allowed" : "pointer",
      transition: "all 0.2s", padding: small ? "8px 18px" : "12px 28px",
      fontSize: small ? "11px" : "12px", opacity: disabled ? 0.5 : 1,
      ...styles[variant], ...style,
    }}>{children}</button>
  );
};

const Badge = ({ children, color = G.gold }) => (
  <span style={{ display: "inline-block", padding: "2px 10px", fontSize: "10px", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", border: `1px solid ${color}`, color, borderRadius: 0 }}>{children}</span>
);

const Divider = ({ label }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 16, margin: "24px 0" }}>
    <div style={{ flex: 1, height: 1, background: G.border }} />
    {label && <span style={{ color: G.muted, fontSize: 11, letterSpacing: "0.15em", textTransform: "uppercase" }}>{label}</span>}
    <div style={{ flex: 1, height: 1, background: G.border }} />
  </div>
);

const Input = ({ label, type = "text", value, onChange, placeholder, style = {} }) => (
  <div style={{ marginBottom: 16 }}>
    {label && <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: G.muted, marginBottom: 6 }}>{label}</div>}
    <input type={type} value={value} onChange={onChange} placeholder={placeholder}
      style={{ width: "100%", padding: "10px 14px", border: `1px solid ${G.border}`, background: G.surface, color: G.text, outline: "none", borderRadius: 0, ...style }}
      onFocus={e => e.target.style.borderColor = G.gold} onBlur={e => e.target.style.borderColor = G.border} />
  </div>
);

const Select = ({ label, value, onChange, options }) => (
  <div style={{ marginBottom: 16 }}>
    {label && <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: G.muted, marginBottom: 6 }}>{label}</div>}
    <select value={value} onChange={onChange} style={{ width: "100%", padding: "10px 14px", border: `1px solid ${G.border}`, background: G.surface, color: G.text, outline: "none", borderRadius: 0, appearance: "none" }}>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </div>
);

const Spinner = ({ center = false }) => (
  <div style={center ? { display: "flex", justifyContent: "center", padding: "60px 0" } : {}}>
    <div className="spinner" />
  </div>
);

const ErrorBox = ({ message }) => (
  <div style={{ background: "#FEF2F2", border: `1px solid ${G.danger}`, color: G.danger, padding: "10px 14px", fontSize: 12, marginBottom: 16 }}>
    ⚠ {message}
  </div>
);

// ─── NAVBAR ───────────────────────────────────────────────────────────────────
const Navbar = ({ page, setPage, cartCount, wishlistCount, user, onSignOut }) => (
  <nav style={{ position: "sticky", top: 0, zIndex: 100, background: "rgba(250,250,248,0.96)", backdropFilter: "blur(12px)", borderBottom: `1px solid ${G.border}` }}>
    <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0 32px", display: "flex", alignItems: "center", height: 68, gap: 32 }}>
      <div onClick={() => setPage("home")} style={{ cursor: "pointer", flex: "0 0 auto" }}>
        <div className="display" style={{ fontSize: 22, fontWeight: 600, color: G.text }}>Jewel<span style={{ color: G.gold }}>Marketplace</span></div>
        <div style={{ fontSize: 9, letterSpacing: "0.2em", color: G.muted, textTransform: "uppercase", marginTop: -2 }}>.shop</div>
      </div>
      <div style={{ display: "flex", gap: 28, flex: 1, justifyContent: "center" }}>
        {[["home", "Shop"], ["auctions", "Auctions"], ["ai", "Crystal AI"], ["subscription", "Subscribe"]].map(([p, l]) => (
          <span key={p} onClick={() => setPage(p)} style={{ fontSize: 11, fontWeight: 500, letterSpacing: "0.12em", textTransform: "uppercase", color: page === p ? G.gold : G.muted, cursor: "pointer", borderBottom: page === p ? `1px solid ${G.gold}` : "1px solid transparent", paddingBottom: 2 }}>{l}</span>
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <span onClick={() => setPage("wishlist")} style={{ cursor: "pointer", fontSize: 18 }}>♡{wishlistCount > 0 && <sup style={{ fontSize: 9, color: G.gold, fontWeight: 700 }}>{wishlistCount}</sup>}</span>
        <span onClick={() => setPage("cart")} style={{ cursor: "pointer", fontSize: 18 }}>◻{cartCount > 0 && <sup style={{ fontSize: 9, color: G.gold, fontWeight: 700 }}>{cartCount}</sup>}</span>
        {user ? (
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <Btn small variant="outline" onClick={() => setPage(user.role === "admin" ? "admin" : user.role === "seller" ? "seller" : "buyer")}>
              {user.role === "admin" ? "Admin" : "Dashboard"}
            </Btn>
            <Btn small variant="ghost" onClick={onSignOut}>Sign Out</Btn>
          </div>
        ) : (
          <Btn small onClick={() => setPage("auth")}>Sign In</Btn>
        )}
      </div>
    </div>
  </nav>
);

// ─── AUTH PAGE ────────────────────────────────────────────────────────────────
const AuthPage = ({ setPage, onAuth }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGoogle = async () => {
    setLoading(true);
    setError("");
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin },
      });
      if (error) throw error;
    } catch (e) {
      setError(e.message);
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 440, margin: "80px auto", padding: "0 32px" }}>
      <div style={{ background: G.surface, padding: 48, border: `1px solid ${G.border}` }} className="fade-up">
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div className="display" style={{ fontSize: 30, fontWeight: 500, marginBottom: 8 }}>Welcome</div>
          <p style={{ color: G.muted, fontSize: 13 }}>Sign in to JewelMarketplace.shop</p>
        </div>

        {error && <ErrorBox message={error} />}

        <button onClick={handleGoogle} disabled={loading} style={{
          display: "flex", alignItems: "center", justifyContent: "center", gap: 14,
          width: "100%", padding: "14px", border: `1px solid ${G.border}`,
          background: G.surface, cursor: loading ? "not-allowed" : "pointer",
          fontSize: 13, fontWeight: 500, marginBottom: 16, opacity: loading ? 0.6 : 1,
        }}>
          {loading ? <div className="spinner" style={{ width: 20, height: 20 }} /> : (
            <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
          )}
          Continue with Google
        </button>

        <Divider label="Secure OAuth — No password needed" />

        <p style={{ fontSize: 11, color: G.muted, textAlign: "center", lineHeight: 1.7 }}>
          By signing in you agree to our Terms of Service and Privacy Policy. New accounts are created as buyers automatically.
        </p>

        <button onClick={() => setPage("home")} style={{ display: "block", margin: "20px auto 0", background: "none", border: "none", color: G.muted, fontSize: 12, cursor: "pointer" }}>← Back to shop</button>
      </div>
    </div>
  );
};

// ─── PRODUCT CARD ─────────────────────────────────────────────────────────────
const ProductCard = ({ listing, onView, onCart, wishlistIds, onWishlist, onBid, user }) => {
  const isWishlisted = wishlistIds.includes(listing.id);
  const emoji = listing.emoji || EMOJIS[listing.category_id] || "◈";
  const imgUrl = listing.images?.[0];

  return (
    <div className="fade-up" style={{ background: G.surface, border: `1px solid ${G.border}`, display: "flex", flexDirection: "column", transition: "box-shadow 0.3s" }}
      onMouseEnter={e => e.currentTarget.style.boxShadow = `0 8px 32px rgba(201,168,76,0.12)`}
      onMouseLeave={e => e.currentTarget.style.boxShadow = "none"}>
      <div onClick={() => onView(listing)} style={{ height: 200, background: G.marble, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", position: "relative", overflow: "hidden" }}>
        {imgUrl ? <img src={imgUrl} alt={listing.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <span style={{ fontSize: 72 }}>{emoji}</span>}
        <div style={{ position: "absolute", top: 12, left: 12, display: "flex", gap: 6, flexDirection: "column" }}>
          {listing.listing_type === "auction" && <Badge color={G.goldDark}>Auction</Badge>}
          {listing.stock === 1 && <Badge color={G.danger}>Last One</Badge>}
        </div>
        <button onClick={e => { e.stopPropagation(); onWishlist(listing.id); }} style={{ position: "absolute", top: 12, right: 12, background: "rgba(255,255,255,0.9)", border: `1px solid ${G.border}`, width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, cursor: "pointer" }}>
          {isWishlisted ? "♥" : "♡"}
        </button>
      </div>

      <div style={{ padding: "20px 20px 16px", flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ fontSize: 10, letterSpacing: "0.15em", textTransform: "uppercase", color: G.gold }}>
          {listing.category?.name || CATEGORIES.find(c => c.slug === listing.category_slug)?.label}
        </div>
        <div onClick={() => onView(listing)} className="display" style={{ fontSize: 18, fontWeight: 500, cursor: "pointer", lineHeight: 1.2 }}>{listing.title}</div>
        <div style={{ fontSize: 12, color: G.muted, lineHeight: 1.5 }}>{(listing.description || "").slice(0, 70)}...</div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {listing.avg_rating && <><span style={{ color: G.gold, fontSize: 12 }}>{"★".repeat(Math.round(listing.avg_rating))}</span><span style={{ fontSize: 11, color: G.muted }}>({listing.review_count})</span></>}
          <span style={{ fontSize: 11, color: G.muted, marginLeft: "auto" }}>by {listing.seller?.full_name}</span>
        </div>

        {listing.listing_type === "auction" ? (
          <div style={{ borderTop: `1px solid ${G.border}`, paddingTop: 12, marginTop: 4 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
              <div>
                <div style={{ fontSize: 10, color: G.muted, textTransform: "uppercase", letterSpacing: "0.1em" }}>Current Bid</div>
                <div className="display" style={{ fontSize: 22, color: G.gold, fontWeight: 600 }}>{fmt(listing.current_bid || listing.price)}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 10, color: G.muted }}>Ends in</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: G.danger }}>{countdown(listing.auction_end)}</div>
              </div>
            </div>
            <Btn style={{ width: "100%", marginTop: 10 }} small onClick={() => onBid(listing)}>Place Bid</Btn>
          </div>
        ) : (
          <div style={{ borderTop: `1px solid ${G.border}`, paddingTop: 12, marginTop: 4, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div className="display" style={{ fontSize: 24, fontWeight: 600 }}>{fmt(listing.price)}</div>
            <Btn small onClick={() => onCart(listing)}>Add to Cart</Btn>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── PRODUCT DETAIL MODAL ─────────────────────────────────────────────────────
const ProductModal = ({ listing, onClose, onCart, onBid, user, setPage }) => {
  const [tab, setTab] = useState("details");
  const [flagging, setFlagging] = useState(false);
  const [flagReason, setFlagReason] = useState("");
  const [flagError, setFlagError] = useState("");
  const [flagSuccess, setFlagSuccess] = useState(false);
  const emoji = listing.emoji || EMOJIS[listing.category_id] || "◈";

  const submitFlag = async () => {
    if (!user) { setFlagError("You must be signed in to report a listing."); return; }
    if (!flagReason.trim() || flagReason.length < 10) { setFlagError("Please provide more detail (min 10 characters)."); return; }
    try {
      const { error } = await supabase.from("flags").insert({ listing_id: listing.id, reporter_id: user.id, reason: flagReason });
      if (error) throw error;
      setFlagSuccess(true);
    } catch (e) {
      setFlagError(e.message.includes("unique") ? "You have already reported this listing." : e.message);
    }
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }} onClick={onClose}>
      <div style={{ background: G.surface, maxWidth: 800, width: "100%", maxHeight: "90vh", overflow: "auto", display: "flex", flexDirection: "column" }} onClick={e => e.stopPropagation()} className="fade-up">
        <div style={{ display: "flex" }}>
          <div style={{ width: 340, flexShrink: 0, background: G.marble, display: "flex", alignItems: "center", justifyContent: "center", minHeight: 340, overflow: "hidden" }}>
            {listing.images?.[0] ? <img src={listing.images[0]} alt={listing.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <span style={{ fontSize: 100 }}>{emoji}</span>}
          </div>
          <div style={{ flex: 1, padding: 36, display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: 10, color: G.gold, letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 6 }}>{listing.category?.name || CATEGORIES.find(c => c.slug === listing.category_slug)?.label}</div>
                <h2 className="display" style={{ fontSize: 28, fontWeight: 500 }}>{listing.title}</h2>
              </div>
              <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 20, color: G.muted, cursor: "pointer", alignSelf: "flex-start" }}>✕</button>
            </div>

            <div style={{ fontSize: 12, color: G.muted }}>
              {listing.avg_rating && <><span style={{ color: G.gold }}>{"★".repeat(Math.round(listing.avg_rating))}</span> {listing.avg_rating} ({listing.review_count} reviews) · </>}
              by {listing.seller?.full_name}
            </div>

            <div style={{ display: "flex", gap: 0, borderBottom: `1px solid ${G.border}` }}>
              {["details", "healing", "care", "flag"].map(t => (
                <button key={t} onClick={() => setTab(t)} style={{ padding: "8px 14px", background: "none", border: "none", borderBottom: tab === t ? `2px solid ${G.gold}` : "2px solid transparent", color: tab === t ? G.gold : G.muted, fontSize: 11, fontWeight: 500, letterSpacing: "0.1em", textTransform: "uppercase", cursor: "pointer" }}>{t}</button>
              ))}
            </div>

            <div style={{ fontSize: 13, color: G.muted, lineHeight: 1.8, minHeight: 80 }}>
              {tab === "details" && <><p>{listing.description}</p>{listing.compatibility && <p style={{ marginTop: 8 }}>Compatibility: <strong>{listing.compatibility}</strong></p>}</>}
              {tab === "healing" && <p>✦ {listing.healing_properties || "No healing properties listed."}</p>}
              {tab === "care" && <p>🌙 {listing.care_instructions || "No care instructions listed."}</p>}
              {tab === "flag" && (
                flagSuccess ? <div style={{ color: G.success }}>✓ Report submitted. Our team will review within 24 hours.</div> : (
                  <>
                    {flagError && <ErrorBox message={flagError} />}
                    <textarea value={flagReason} onChange={e => setFlagReason(e.target.value)} placeholder="Describe why you're reporting this listing..." rows={3} style={{ width: "100%", padding: "10px", border: `1px solid ${G.border}`, fontSize: 12, resize: "none", fontFamily: "'Montserrat',sans-serif", marginBottom: 8 }} />
                    <Btn small onClick={submitFlag}>Submit Report</Btn>
                  </>
                )
              )}
            </div>

            <Divider />

            {listing.listing_type === "auction" ? (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontSize: 10, color: G.muted, textTransform: "uppercase" }}>Current Bid</div>
                  <div className="display" style={{ fontSize: 28, color: G.gold }}>{fmt(listing.current_bid || listing.price)}</div>
                </div>
                <Btn onClick={() => { onBid(listing); onClose(); }}>Place Bid</Btn>
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div className="display" style={{ fontSize: 32, fontWeight: 600 }}>{fmt(listing.price)}</div>
                <Btn onClick={() => { onCart(listing); onClose(); }}>Add to Cart</Btn>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── BID MODAL ────────────────────────────────────────────────────────────────
const BidModal = ({ listing, onClose, user, setPage, showToast }) => {
  const [amount, setAmount] = useState((listing.current_bid || listing.price) + 10);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  // Realtime updates
  useEffect(() => {
    const channel = supabase.channel(`bid-modal-${listing.id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "listings", filter: `id=eq.${listing.id}` },
        (payload) => { listing.current_bid = payload.new.current_bid; setAmount(payload.new.current_bid + 10); })
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [listing.id]);

  const handleBid = async () => {
    if (!user) { setError("Please sign in to place a bid."); return; }
    if (amount <= (listing.current_bid || listing.price)) { setError(`Bid must exceed current bid of ${fmt(listing.current_bid || listing.price)}`); return; }
    setLoading(true); setError("");
    try {
      const { error: bidError } = await supabase.from("bids").insert({ auction_id: listing.id, user_id: user.id, bid_amount });
      if (bidError) throw bidError;
      setSuccess(true);
      showToast(`Bid of ${fmt(amount)} placed!`);
      setTimeout(onClose, 1500);
    } catch (e) { setError(e.message); }
    setLoading(false);
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }} onClick={onClose}>
      <div style={{ background: G.surface, maxWidth: 420, width: "100%", padding: 40 }} onClick={e => e.stopPropagation()} className="fade-up">
        <h2 className="display" style={{ fontSize: 24, marginBottom: 6 }}>{listing.title}</h2>
        <div style={{ color: G.muted, fontSize: 13, marginBottom: 24 }}>Ends in <strong style={{ color: G.danger }}>{countdown(listing.auction_end)}</strong></div>

        <div style={{ display: "flex", justifyContent: "space-between", padding: 16, background: G.bg, marginBottom: 24 }}>
          <div><div style={{ fontSize: 10, color: G.muted, textTransform: "uppercase" }}>Current Bid</div><div className="display" style={{ fontSize: 24, color: G.gold }}>{fmt(listing.current_bid || listing.price)}</div></div>
          <div><div style={{ fontSize: 10, color: G.muted, textTransform: "uppercase" }}>Buy Now</div><div className="display" style={{ fontSize: 24 }}>{fmt(listing.price)}</div></div>
        </div>

        {error && <ErrorBox message={error} />}
        {success && <div style={{ background: "#F0FFF4", border: `1px solid ${G.success}`, color: G.success, padding: "10px 14px", fontSize: 12, marginBottom: 16 }}>✓ Bid placed!</div>}

        {!user ? (
          <Btn style={{ width: "100%" }} onClick={() => { onClose(); setPage("auth"); }}>Sign In to Bid</Btn>
        ) : !success && (
          <>
            <Input label="Your Bid ($)" type="number" value={amount} onChange={e => setAmount(Number(e.target.value))} />
            <Btn style={{ width: "100%" }} onClick={handleBid} disabled={loading}>{loading ? "Placing..." : "Place Bid"}</Btn>
          </>
        )}
        <button onClick={onClose} style={{ display: "block", margin: "16px auto 0", background: "none", border: "none", color: G.muted, fontSize: 12, cursor: "pointer" }}>Cancel</button>
      </div>
    </div>
  );
};

// ─── SHOP PAGE ────────────────────────────────────────────────────────────────
const ShopPage = ({ user, wishlistIds, onWishlistToggle, onCart, onBid, setPage, showToast }) => {
  const [listings, setListings] = useState(MOCK_LISTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("featured");
  const [viewListing, setViewListing] = useState(null);

  const fetchListings = useCallback(async () => {
    setLoading(true); setError("");
    try {
      // listings.category = text slug (e.g. 'raw')
      // listings.listing_status = our approval status
      // listings.listing_type = 'fixed' | 'auction'
      let query = supabase
        .from("listings")
        .select("*, seller:profiles!seller_id(full_name), reviews(rating)")
        .eq("listing_status", "approved")
        .eq("listing_type", "fixed");
      if (category !== "all") query = query.eq("category", category);
      if (search) query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`);
      if (sort === "price-asc") query = query.order("price", { ascending: true });
      else if (sort === "price-desc") query = query.order("price", { ascending: false });
      else query = query.order("created_at", { ascending: false });

      const { data, error: fetchError } = await query;
      if (fetchError) throw fetchError;
      if (data && data.length > 0) {
        setListings(data.map(l => ({
          ...l,
          category_slug: l.category, // existing 'category' col stores slug
          avg_rating: l.reviews?.length
            ? (l.reviews.reduce((s, r) => s + r.rating, 0) / l.reviews.length).toFixed(1)
            : null,
          review_count: l.reviews?.length || 0,
        })));
      }
    } catch (e) { setError("Using demo data — " + e.message); }
    setLoading(false);
  }, [category, search, sort]);
      if (search) query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`);
      if (sort === "price-asc") query = query.order("price", { ascending: true });
      else if (sort === "price-desc") query = query.order("price", { ascending: false });
      else query = query.order("created_at", { ascending: false });

      const { data, error: fetchError } = await query;
      if (fetchError) throw fetchError;
      if (data && data.length > 0) {
        setListings(data.map(l => ({ ...l, avg_rating: l.reviews?.length ? (l.reviews.reduce((s, r) => s + r.rating, 0) / l.reviews.length).toFixed(1) : null, review_count: l.reviews?.length || 0 })));
      }
    } catch (e) { setError("Using demo data — " + e.message); }
    setLoading(false);
  }, [category, search, sort]);

  useEffect(() => { fetchListings(); }, [fetchListings]);

  const filtered = listings.filter(l => !search || l.title.toLowerCase().includes(search.toLowerCase())).filter(l => category === "all" || l.category_slug === category || l.category?.slug === category);

  return (
    <div style={{ maxWidth: 1280, margin: "0 auto", padding: "48px 32px" }}>
      <div style={{ display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 200, position: "relative" }}>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search crystals, gems..." style={{ width: "100%", padding: "10px 16px 10px 40px", border: `1px solid ${G.border}`, outline: "none", fontSize: 13, fontFamily: "'Montserrat',sans-serif", background: G.surface }} onFocus={e => e.target.style.borderColor = G.gold} onBlur={e => e.target.style.borderColor = G.border} />
          <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: G.muted }}>⌕</span>
        </div>
        <select value={sort} onChange={e => setSort(e.target.value)} style={{ padding: "10px 16px", border: `1px solid ${G.border}`, background: G.surface, fontSize: 12, fontFamily: "'Montserrat',sans-serif", outline: "none", cursor: "pointer" }}>
          <option value="featured">Featured</option><option value="price-asc">Price: Low to High</option><option value="price-desc">Price: High to Low</option>
        </select>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 32, flexWrap: "wrap" }}>
        {[{ id: "all", slug: "all", label: "All", icon: "✦" }, ...CATEGORIES].map(c => (
          <button key={c.slug} onClick={() => setCategory(c.slug)} style={{ padding: "6px 14px", border: `1px solid ${category === c.slug ? G.gold : G.border}`, background: category === c.slug ? G.gold : "transparent", color: category === c.slug ? "#FFF" : G.muted, fontSize: 11, fontWeight: 500, letterSpacing: "0.1em", textTransform: "uppercase", cursor: "pointer" }}>
            {c.icon} {c.label}
          </button>
        ))}
      </div>

      {error && <div style={{ fontSize: 12, color: G.muted, marginBottom: 16, padding: "8px 12px", background: G.bg, border: `1px solid ${G.border}` }}>ℹ {error}</div>}

      {loading ? <Spinner center /> : (
        filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: "80px 0", color: G.muted }}>
            <div style={{ fontSize: 48 }}>◈</div>
            <p className="display" style={{ fontSize: 20, marginTop: 12 }}>No crystals found</p>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 24 }}>
            {filtered.map(l => <ProductCard key={l.id} listing={l} onView={setViewListing} onCart={onCart} wishlistIds={wishlistIds} onWishlist={onWishlistToggle} onBid={onBid} user={user} />)}
          </div>
        )
      )}

      {viewListing && <ProductModal listing={viewListing} onClose={() => setViewListing(null)} onCart={onCart} onBid={onBid} user={user} setPage={setPage} />}
    </div>
  );
};

// ─── AUCTIONS PAGE ────────────────────────────────────────────────────────────
const AuctionsPage = ({ user, wishlistIds, onWishlistToggle, onBid, setPage }) => {
  const [auctions, setAuctions] = useState(MOCK_LISTINGS.filter(l => l.listing_type === "auction"));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await supabase.from("listings").select("*, seller:profiles!seller_id(full_name)").eq("listing_status", "approved").eq("listing_type", "auction").order("auction_end");
        if (data?.length) setAuctions(data.map(l => ({ ...l, category_slug: l.category })));
      } catch (_) {}
      setLoading(false);
    })();
  }, []);

  return (
    <div style={{ maxWidth: 1280, margin: "0 auto", padding: "48px 32px" }}>
      <div style={{ marginBottom: 40 }}>
        <div style={{ fontSize: 10, color: G.gold, letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: 8 }}>◈ Live Now</div>
        <h1 className="display" style={{ fontSize: 40, fontWeight: 400 }}>Auction House</h1>
        <p style={{ color: G.muted, marginTop: 8 }}>Fixed end-time auctions. Realtime bids. No extensions.</p>
      </div>
      {loading ? <Spinner center /> : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 28 }}>
          {auctions.map(l => <ProductCard key={l.id} listing={l} onView={() => {}} onCart={() => {}} wishlistIds={wishlistIds} onWishlist={onWishlistToggle} onBid={onBid} user={user} />)}
        </div>
      )}
    </div>
  );
};

// ─── AI PAGE ─────────────────────────────────────────────────────────────────
const AIPage = ({ user }) => {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const fileRef = useRef();

  const MOCK_RESULTS = [
    { name: "Amethyst", confidence: 97, healing: "Calming, intuition, spiritual protection.", price: "$35–$280", compatibility: "Rose Quartz, Clear Quartz, Selenite", care: "Avoid direct sunlight. Moonlight cleansing monthly." },
    { name: "Rose Quartz", confidence: 94, healing: "Unconditional love, emotional healing.", price: "$20–$150", compatibility: "Amethyst, Moonstone", care: "Rinse under cool water weekly." },
    { name: "Black Tourmaline", confidence: 91, healing: "Protection, grounding, EMF shielding.", price: "$15–$80", compatibility: "Selenite, Obsidian", care: "Bury in earth overnight. Avoid water." },
  ];

  const handleFile = (f) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) { setError("Please upload a valid image file (JPG, PNG, WEBP)."); return; }
    if (f.size > 10 * 1024 * 1024) { setError("File size must be under 10MB."); return; }
    setError(""); setFile(f); setPreview(URL.createObjectURL(f)); setResult(null);
  };

  const handleIdentify = async () => {
    if (!file) { setError("Please upload an image first."); return; }
    setLoading(true); setResult(null);
    try {
      // Upload to Supabase Storage if user logged in
      if (user) {
        const path = `${user.id}/${Date.now()}.${file.name.split(".").pop()}`;
        await supabase.storage.from("crystal-ai-uploads").upload(path, file);
      }
    } catch (_) {}
    // Simulate AI (replace with real AI endpoint)
    await new Promise(r => setTimeout(r, 2200));
    setResult(MOCK_RESULTS[Math.floor(Math.random() * MOCK_RESULTS.length)]);
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: "48px 32px" }}>
      <div style={{ marginBottom: 40 }}>
        <div style={{ fontSize: 10, color: G.gold, letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: 8 }}>✦ Powered by AI</div>
        <h1 className="display" style={{ fontSize: 40, fontWeight: 400 }}>Crystal Identification</h1>
        <p style={{ color: G.muted, marginTop: 8 }}>Upload a photo of any crystal to identify it and reveal its healing properties.</p>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: result ? "1fr 1fr" : "1fr", gap: 32 }}>
        <div>
          <div onClick={() => fileRef.current.click()}
            style={{ border: `2px dashed ${preview ? G.gold : G.border}`, padding: "48px 32px", textAlign: "center", cursor: "pointer", background: preview ? G.bg : G.surface, transition: "all 0.3s", marginBottom: 16 }}
            onDragOver={e => { e.preventDefault(); e.currentTarget.style.borderColor = G.gold; }}
            onDragLeave={e => e.currentTarget.style.borderColor = preview ? G.gold : G.border}
            onDrop={e => { e.preventDefault(); handleFile(e.dataTransfer.files[0]); }}>
            {preview ? <img src={preview} alt="Crystal" style={{ maxHeight: 220, maxWidth: "100%", objectFit: "contain" }} /> : (
              <><div style={{ fontSize: 48, marginBottom: 12 }}>◈</div><p className="display" style={{ fontSize: 18 }}>Drop crystal photo here</p><p style={{ fontSize: 12, color: G.muted, marginTop: 6 }}>JPG, PNG, WEBP · Max 10MB</p></>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" onChange={e => handleFile(e.target.files[0])} style={{ display: "none" }} />
          {error && <ErrorBox message={error} />}
          <div style={{ display: "flex", gap: 12 }}>
            <Btn style={{ flex: 1 }} onClick={handleIdentify} disabled={!file || loading}>{loading ? "Analysing..." : "Identify Crystal"}</Btn>
            {preview && <Btn variant="ghost" onClick={() => { setFile(null); setPreview(null); setResult(null); setError(""); }}>Clear</Btn>}
          </div>
          {loading && <div style={{ display: "flex", gap: 12, marginTop: 20, padding: 16, background: G.bg, alignItems: "center" }}><div className="spinner" /><div><div style={{ fontSize: 13, fontWeight: 500 }}>Analysing crystal properties...</div><div style={{ fontSize: 11, color: G.muted }}>Checking mineral structure & colour spectrum</div></div></div>}
        </div>
        {result && (
          <div className="fade-up" style={{ background: G.bg, border: `1px solid ${G.border}`, padding: 28 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
              <div><div style={{ fontSize: 10, color: G.gold, letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 4 }}>Identified</div><h2 className="display" style={{ fontSize: 30 }}>{result.name}</h2></div>
              <div style={{ textAlign: "right" }}><div style={{ fontSize: 10, color: G.muted }}>Confidence</div><div style={{ fontSize: 24, fontWeight: 700, color: G.success }}>{result.confidence}%</div></div>
            </div>
            {[["✦ Healing Properties", result.healing], ["💰 Market Value", result.price], ["◇ Compatibility", result.compatibility], ["🌙 Care", result.care]].map(([label, val]) => (
              <div key={label} style={{ marginBottom: 14, paddingBottom: 14, borderBottom: `1px solid ${G.border}` }}>
                <div style={{ fontSize: 10, fontWeight: 600, color: G.gold, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 4 }}>{label}</div>
                <div style={{ fontSize: 13, color: G.text, lineHeight: 1.7 }}>{val}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// ─── SUBSCRIPTION PAGE ────────────────────────────────────────────────────────
const SubscriptionPage = ({ user, setPage, showToast }) => {
  const [sub, setSub] = useState(null);
  const [loading, setLoading] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(true);

  useEffect(() => {
    if (!user) { setCheckingStatus(false); return; }
    (async () => {
      const { data } = await supabase.from("subscriptions").select("*").eq("user_id", user.id).single();
      setSub(data); setCheckingStatus(false);
    })();
  }, [user]);

  const handleSubscribe = async () => {
    if (!user) { setPage("auth"); return; }
    setLoading(true);
    // In production: create Stripe checkout session via your backend
    await new Promise(r => setTimeout(r, 1800));
    const { data } = await supabase.from("subscriptions").insert({ user_id: user.id, tier: "silver", price_per_month: 8, status: "active", current_period_start: new Date().toISOString(), current_period_end: new Date(Date.now() + 30 * 86400000).toISOString() }).select().single();
    setSub(data);
    showToast("Subscribed to Crystal Box! 💎");
    setLoading(false);
  };

  const handleCancel = async () => {
    if (!sub) return;
    await supabase.from("subscriptions").update({ status: "cancelled", cancelled_at: new Date().toISOString() }).eq("id", sub.id);
    setSub({ ...sub, status: "cancelled" });
    showToast("Subscription cancelled.");
  };

  return (
    <div style={{ maxWidth: 860, margin: "0 auto", padding: "64px 32px", textAlign: "center" }}>
      <div style={{ fontSize: 10, color: G.gold, letterSpacing: "0.25em", textTransform: "uppercase", marginBottom: 16 }}>◈ Monthly Curation</div>
      <h1 className="display" style={{ fontSize: 48, fontWeight: 300, marginBottom: 16 }}>The Crystal <em style={{ color: G.gold }}>Box</em></h1>
      <p style={{ color: G.muted, fontSize: 15, lineHeight: 1.8, maxWidth: 520, margin: "0 auto 48px" }}>Hand-picked crystals, sage, and palo santo delivered monthly. Every box curated by our gemologists.</p>

      <div style={{ maxWidth: 380, margin: "0 auto 48px", border: `2px solid ${G.gold}`, padding: "40px 36px", position: "relative", background: G.surface }}>
        <div style={{ position: "absolute", top: -12, left: "50%", transform: "translateX(-50%)", background: G.gold, color: "#FFF", padding: "4px 16px", fontSize: 10, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase" }}>Silver Tier</div>
        <div className="display" style={{ fontSize: 52, fontWeight: 300, marginBottom: 4 }}>$8<span style={{ fontSize: 18, color: G.muted }}>/month</span></div>
        <div style={{ color: G.muted, fontSize: 12, marginBottom: 28 }}>Cancel anytime · Ships on the 1st</div>
        {["3–4 hand-selected crystals", "Crystal properties card", "Exclusive subscriber discounts", "Early access to rare listings", "Monthly cleansing ritual guide", "Free standard shipping"].map(item => (
          <div key={item} style={{ display: "flex", gap: 10, textAlign: "left", marginBottom: 10, fontSize: 13 }}><span style={{ color: G.gold }}>✦</span>{item}</div>
        ))}

        {checkingStatus ? <Spinner /> : sub?.status === "active" ? (
          <div style={{ marginTop: 24 }}>
            <div style={{ padding: 14, background: "#F0FFF4", border: `1px solid ${G.success}`, color: G.success, fontSize: 13, fontWeight: 500, marginBottom: 12 }}>✓ Active — ships {sub.current_period_end ? new Date(sub.current_period_end).toLocaleDateString() : "next month"}</div>
            <Btn variant="ghost" style={{ width: "100%" }} small onClick={handleCancel}>Cancel Subscription</Btn>
          </div>
        ) : (
          <Btn style={{ width: "100%", marginTop: 28 }} onClick={handleSubscribe} disabled={loading}>{loading ? "Processing..." : "Subscribe — $8/mo"}</Btn>
        )}
      </div>
      <p style={{ fontSize: 11, color: G.muted }}>Powered by Stripe. Charged on the 1st of each month. Cancel anytime.</p>
    </div>
  );
};

// ─── CART PAGE ────────────────────────────────────────────────────────────────
const CartPage = ({ cart, setCart, user, setPage, showToast }) => {
  const [promoCode, setPromoCode] = useState("");
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoError, setPromoError] = useState("");
  const [checkingOut, setCheckingOut] = useState(false);
  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const discount = promoApplied ? subtotal * 0.1 : 0;
  const total = subtotal - discount;

  const applyPromo = () => {
    if (promoCode.toUpperCase() === "CRYSTAL10") { setPromoApplied(true); setPromoError(""); }
    else setPromoError("Invalid promo code. Try CRYSTAL10.");
  };

  return (
    <div style={{ maxWidth: 960, margin: "0 auto", padding: "48px 32px" }}>
      <h1 className="display" style={{ fontSize: 36, fontWeight: 400, marginBottom: 32 }}>Shopping Cart</h1>
      {cart.length === 0 ? (
        <div style={{ textAlign: "center", padding: "80px 0", color: G.muted }}>
          <div style={{ fontSize: 48 }}>◻</div>
          <p className="display" style={{ fontSize: 22, marginTop: 12, marginBottom: 8 }}>Your cart is empty</p>
          <p style={{ fontSize: 13, marginBottom: 24 }}>Discover our curated collection</p>
          <Btn onClick={() => setPage("home")}>Explore Collection</Btn>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 40 }}>
          <div>
            {cart.map((item, i) => (
              <div key={i} style={{ display: "flex", gap: 20, padding: "24px 0", borderBottom: `1px solid ${G.border}` }}>
                <div style={{ width: 80, height: 80, background: G.marble, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 36, flexShrink: 0 }}>
                  {item.images?.[0] ? <img src={item.images[0]} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : (EMOJIS[item.category_id] || "◈")}
                </div>
                <div style={{ flex: 1 }}>
                  <div className="display" style={{ fontSize: 18, marginBottom: 4 }}>{item.title}</div>
                  <div style={{ fontSize: 12, color: G.muted, marginBottom: 8 }}>by {item.seller?.full_name}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={{ display: "flex", alignItems: "center", border: `1px solid ${G.border}` }}>
                      <button onClick={() => setCart(cart.map((c, j) => j === i ? { ...c, qty: Math.max(1, c.qty - 1) } : c))} style={{ width: 32, height: 32, background: "none", border: "none", cursor: "pointer", fontSize: 16 }}>−</button>
                      <span style={{ width: 32, textAlign: "center", fontSize: 13 }}>{item.qty}</span>
                      <button onClick={() => setCart(cart.map((c, j) => j === i ? { ...c, qty: c.qty + 1 } : c))} style={{ width: 32, height: 32, background: "none", border: "none", cursor: "pointer", fontSize: 16 }}>+</button>
                    </div>
                    <button onClick={() => setCart(cart.filter((_, j) => j !== i))} style={{ background: "none", border: "none", color: G.danger, fontSize: 12, cursor: "pointer" }}>Remove</button>
                  </div>
                </div>
                <div className="display" style={{ fontSize: 20, fontWeight: 500 }}>{fmt(item.price * item.qty)}</div>
              </div>
            ))}
          </div>
          <div style={{ background: G.bg, padding: 28, border: `1px solid ${G.border}`, height: "fit-content" }}>
            <h3 className="display" style={{ fontSize: 20, marginBottom: 20 }}>Order Summary</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 13 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: G.muted }}>Subtotal</span><span>{fmt(subtotal)}</span></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: G.muted }}>Platform fee (5%)</span><span>{fmt(subtotal * 0.05)}</span></div>
              {promoApplied && <div style={{ display: "flex", justifyContent: "space-between", color: G.success }}><span>CRYSTAL10 discount</span><span>−{fmt(discount)}</span></div>}
              <div style={{ display: "flex", justifyContent: "space-between" }}><span style={{ color: G.muted }}>Shipping</span><span style={{ color: G.muted }}>At checkout</span></div>
            </div>
            <Divider />
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 24 }}>
              <span className="display" style={{ fontSize: 18 }}>Total</span>
              <span className="display" style={{ fontSize: 20, color: G.gold }}>{fmt(total)}</span>
            </div>
            <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
              <input value={promoCode} onChange={e => setPromoCode(e.target.value)} placeholder="Promo code" style={{ flex: 1, padding: "8px 12px", border: `1px solid ${G.border}`, fontSize: 12, fontFamily: "'Montserrat',sans-serif", outline: "none" }} />
              <Btn small onClick={applyPromo}>Apply</Btn>
            </div>
            {promoError && <div style={{ color: G.danger, fontSize: 11, marginBottom: 12 }}>{promoError}</div>}
            <Btn style={{ width: "100%", marginTop: 8 }} onClick={() => { if (!user) { setPage("auth"); } else { showToast("Redirecting to Stripe checkout..."); } }}>
              Proceed to Checkout
            </Btn>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── WISHLIST PAGE ────────────────────────────────────────────────────────────
const WishlistPage = ({ user, wishlistIds, onWishlistToggle, onCart, onBid, setPage }) => {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || wishlistIds.length === 0) { setLoading(false); return; }
    (async () => {
      const { data } = await supabase.from("listings").select("*, seller:profiles!seller_id(full_name)").in("id", wishlistIds);
      if (data) setListings(data);
      setLoading(false);
    })();
  }, [user, wishlistIds]);

  return (
    <div style={{ maxWidth: 1280, margin: "0 auto", padding: "48px 32px" }}>
      <h1 className="display" style={{ fontSize: 36, fontWeight: 400, marginBottom: 32 }}>My Wishlist</h1>
      {!user ? (
        <div style={{ textAlign: "center", padding: "80px 0", color: G.muted }}>
          <p className="display" style={{ fontSize: 22, marginBottom: 20 }}>Sign in to view your wishlist</p>
          <Btn onClick={() => setPage("auth")}>Sign In</Btn>
        </div>
      ) : loading ? <Spinner center /> : listings.length === 0 ? (
        <div style={{ textAlign: "center", padding: "80px 0", color: G.muted }}>
          <div style={{ fontSize: 48 }}>♡</div>
          <p className="display" style={{ fontSize: 22, marginTop: 12, marginBottom: 8 }}>Your wishlist is empty</p>
          <Btn onClick={() => setPage("home")} style={{ marginTop: 16 }}>Explore Collection</Btn>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 24 }}>
          {listings.map(l => <ProductCard key={l.id} listing={l} onView={() => {}} onCart={onCart} wishlistIds={wishlistIds} onWishlist={onWishlistToggle} onBid={onBid} user={user} />)}
        </div>
      )}
    </div>
  );
};

// ─── BUYER DASHBOARD ──────────────────────────────────────────────────────────
const BuyerDashboard = ({ user, setPage }) => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("orders");

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase.from("orders").select("*, listing:listings!listing_id(title)").eq("buyer_id", user.id).order("created_at", { ascending: false });
      if (data) setOrders(data);
      setLoading(false);
    })();
  }, [user]);

  return (
    <div style={{ maxWidth: 960, margin: "0 auto", padding: "48px 32px" }}>
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: 10, color: G.gold, letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: 8 }}>Buyer Dashboard</div>
        <h1 className="display" style={{ fontSize: 36, fontWeight: 400 }}>Welcome, {user.full_name || user.email}</h1>
      </div>

      <div style={{ display: "flex", gap: 0, borderBottom: `1px solid ${G.border}`, marginBottom: 32 }}>
        {["orders", "bids", "subscription"].map(t => (
          <button key={t} onClick={() => setTab(t)} style={{ padding: "12px 24px", background: "none", border: "none", borderBottom: tab === t ? `2px solid ${G.gold}` : "2px solid transparent", color: tab === t ? G.gold : G.muted, fontSize: 11, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", cursor: "pointer" }}>{t}</button>
        ))}
      </div>

      {tab === "orders" && (
        loading ? <Spinner center /> : orders.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 0", color: G.muted }}>
            <p className="display" style={{ fontSize: 20, marginBottom: 16 }}>No orders yet</p>
            <Btn onClick={() => setPage("home")}>Start Shopping</Btn>
          </div>
        ) : orders.map(o => (
          <div key={o.id} style={{ display: "flex", alignItems: "center", padding: "16px 20px", border: `1px solid ${G.border}`, marginBottom: 10, gap: 20 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 500, marginBottom: 2 }}>{o.listing?.title || "Unknown listing"}</div>
              <div style={{ fontSize: 11, color: G.muted }}>{o.id.slice(0, 8).toUpperCase()} · {new Date(o.created_at).toLocaleDateString()}</div>
            </div>
            <div style={{ fontWeight: 600 }}>{fmt(o.final_price)}</div>
            <Badge color={o.shipping_status?.toString() === "delivered" ? G.success : o.shipping_status?.toString() === "shipped" ? G.gold : G.muted}>{o.shipping_status}</Badge>
          </div>
        ))
      )}

      {tab === "bids" && (
        <div style={{ textAlign: "center", padding: "60px 0", color: G.muted }}>
          <div style={{ fontSize: 36 }}>◇</div>
          <p className="display" style={{ fontSize: 20, marginTop: 12, marginBottom: 16 }}>No active bids</p>
          <Btn onClick={() => setPage("auctions")}>View Auctions</Btn>
        </div>
      )}

      {tab === "subscription" && <SubscriptionPage user={user} setPage={setPage} showToast={() => {}} />}

      {user?.role === "buyer" && (
        <div style={{ marginTop: 40, padding: "32px", background: G.bg, border: `1px solid ${G.border}`, textAlign: "center" }}>
          <div className="display" style={{ fontSize: 22, marginBottom: 8 }}>Want to sell on JewelMarketplace?</div>
          <p style={{ color: G.muted, fontSize: 13, marginBottom: 20 }}>Apply to become a verified seller. Admin approval required.</p>
          <Btn onClick={() => setPage("sellerApply")}>Apply as Seller</Btn>
        </div>
      )}
    </div>
  );
};

// ─── SELLER APPLY PAGE ────────────────────────────────────────────────────────
const SellerApplyPage = ({ user, setPage, showToast }) => {
  const [form, setForm] = useState({ storeName: "", bio: "", experience: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.storeName.trim() || form.storeName.length < 3) e.storeName = "Store name must be at least 3 characters";
    if (!form.bio.trim() || form.bio.length < 30) e.bio = "Please write at least 30 characters about your shop";
    setErrors(e); return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const { error } = await supabase.from("seller_applications").insert({ user_id: user.id, store_name: form.storeName, bio: form.bio, experience: form.experience });
      if (error) throw error;
      setSubmitted(true);
      showToast("Application submitted!");
    } catch (e) {
      setErrors({ submit: e.message.includes("unique") ? "You already have a pending application." : e.message });
    }
    setLoading(false);
  };

  if (submitted) return (
    <div style={{ maxWidth: 480, margin: "80px auto", padding: "0 32px", textAlign: "center" }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>◈</div>
      <h2 className="display" style={{ fontSize: 28, marginBottom: 8 }}>Application Submitted</h2>
      <p style={{ color: G.muted, fontSize: 14, lineHeight: 1.7, marginBottom: 24 }}>Our team reviews applications within 1–3 business days. You'll receive an email once approved.</p>
      <Btn onClick={() => setPage("buyer")}>Back to Dashboard</Btn>
    </div>
  );

  return (
    <div style={{ maxWidth: 520, margin: "60px auto", padding: "0 32px" }}>
      <div style={{ background: G.surface, padding: 48, border: `1px solid ${G.border}` }} className="fade-up">
        <h2 className="display" style={{ fontSize: 28, marginBottom: 6 }}>Become a Seller</h2>
        <p style={{ fontSize: 12, color: G.muted, marginBottom: 28 }}>All sellers are vetted to ensure authenticity and trust on our platform.</p>
        {errors.submit && <ErrorBox message={errors.submit} />}
        <Input label="Store Name" value={form.storeName} onChange={e => setForm({ ...form, storeName: e.target.value })} placeholder="e.g. MoonCrystal Co." />
        {errors.storeName && <div style={{ color: G.danger, fontSize: 11, marginTop: -12, marginBottom: 12 }}>{errors.storeName}</div>}
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: G.muted, marginBottom: 6 }}>About Your Shop</div>
          <textarea value={form.bio} onChange={e => setForm({ ...form, bio: e.target.value })} placeholder="Tell us about your crystals, sourcing, and experience..." rows={4} style={{ width: "100%", padding: "10px 14px", border: `1px solid ${G.border}`, background: G.surface, outline: "none", resize: "vertical", fontFamily: "'Montserrat',sans-serif", fontSize: 13 }} onFocus={e => e.target.style.borderColor = G.gold} onBlur={e => e.target.style.borderColor = G.border} />
        </div>
        {errors.bio && <div style={{ color: G.danger, fontSize: 11, marginTop: -12, marginBottom: 12 }}>{errors.bio}</div>}
        <Select label="Years of Experience" value={form.experience} onChange={e => setForm({ ...form, experience: e.target.value })} options={[{ value: "", label: "Select..." }, { value: "new", label: "New to crystals" }, { value: "1-3", label: "1–3 years" }, { value: "3-5", label: "3–5 years" }, { value: "5+", label: "5+ years" }]} />
        <div style={{ background: G.bg, border: `1px solid ${G.border}`, padding: "12px 16px", fontSize: 12, color: G.muted, marginBottom: 20, lineHeight: 1.6 }}>
          By applying you agree to our 5% commission per sale and authenticity standards.
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <Btn style={{ flex: 1 }} onClick={handleSubmit} disabled={loading}>{loading ? "Submitting..." : "Submit Application"}</Btn>
          <Btn variant="ghost" onClick={() => setPage("buyer")}>Cancel</Btn>
        </div>
      </div>
    </div>
  );
};

// ─── SELLER DASHBOARD ─────────────────────────────────────────────────────────
const SellerDashboard = ({ user, showToast }) => {
  const [tab, setTab] = useState("listings");
  const [listings, setListings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newListing, setNewListing] = useState({ title: "", price: "", category_slug: "raw", description: "", listing_type: "fixed", stock: 1 });
  const [listingErrors, setListingErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [l, o] = await Promise.all([
        supabase.from("listings").select("*, category:categories!category_id(label, icon)").eq("seller_id", user.id).order("created_at", { ascending: false }),
        supabase.from("orders").select("*, listing:listings!listing_id(title), buyer:profiles!buyer_id(full_name)").eq("seller_id", user.id).order("created_at", { ascending: false }),
      ]);
      if (l.data) setListings(l.data);
      if (o.data) setOrders(o.data);
      setLoading(false);
    })();
  }, [user]);

  const validateListing = () => {
    const e = {};
    if (!newListing.title.trim()) e.title = "Title is required";
    if (!newListing.price || isNaN(newListing.price) || Number(newListing.price) <= 0) e.price = "Valid price required";
    if (!newListing.description.trim() || newListing.description.length < 20) e.description = "Description must be at least 20 characters";
    setListingErrors(e); return Object.keys(e).length === 0;
  };

  const submitListing = async () => {
    if (!validateListing()) return;
    setSubmitting(true);
    try {
      // Resolve category uuid from slug
      const { data: catRow } = await supabase
        .from("categories")
        .select("id")
        .eq("slug", newListing.category_slug)
        .single();

      const { data, error } = await supabase.from("listings").insert({
        title: newListing.title,
        description: newListing.description,
        category_id: catRow?.id || null,
        price: Number(newListing.price),
        stock: Number(newListing.stock),
        listing_type: newListing.listing_type,
        healing_properties: newListing.healing_properties,
        compatibility: newListing.compatibility,
        care_instructions: newListing.care_instructions,
        seller_id: user.id,
        listing_status: "pending",
      }).select().single();
      if (error) throw error;
      setListings([data, ...listings]);
      setShowAdd(false);
      setNewListing({ title: "", price: "", category_slug: "raw", description: "", listing_type: "fixed", stock: 1 });
      showToast("Listing submitted for admin review!");
    } catch (e) { setListingErrors({ submit: e.message }); }
    setSubmitting(false);
  };

  const removeListing = async (id) => {
    await supabase.from("listings").delete().eq("id", id).eq("seller_id", user.id);
    setListings(listings.filter(l => l.id !== id));
    showToast("Listing removed.");
  };

  const totalRevenue = orders.filter(o => o.shipping_status?.toString() !== "cancelled").reduce((s, o) => s + Number(o.net_payout_to_seller || 0), 0);

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "48px 32px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 32 }}>
        <div>
          <div style={{ fontSize: 10, color: G.gold, letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: 8 }}>Seller Dashboard</div>
          <h1 className="display" style={{ fontSize: 36, fontWeight: 400 }}>{user.full_name || "My Shop"}</h1>
        </div>
        <Btn onClick={() => setShowAdd(true)}>+ New Listing</Btn>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 40 }}>
        {[["Active Listings", listings.filter(l => l.listing_status === "approved").length, "Live now"], ["Total Orders", orders.length, "All time"], ["Net Revenue", `$${totalRevenue.toFixed(2)}`, "After 5% commission"], ["Pending Review", listings.filter(l => l.listing_status === "pending").length, "Awaiting approval"]].map(([label, val, sub]) => (
          <div key={label} style={{ background: G.surface, border: `1px solid ${G.border}`, padding: "24px 20px" }}>
            <div style={{ fontSize: 10, color: G.muted, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 8 }}>{label}</div>
            <div className="display" style={{ fontSize: 26, color: G.gold, marginBottom: 4 }}>{val}</div>
            <div style={{ fontSize: 11, color: G.muted }}>{sub}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 0, borderBottom: `1px solid ${G.border}`, marginBottom: 28 }}>
        {["listings", "orders", "earnings"].map(t => (
          <button key={t} onClick={() => setTab(t)} style={{ padding: "10px 24px", background: "none", border: "none", borderBottom: tab === t ? `2px solid ${G.gold}` : "2px solid transparent", color: tab === t ? G.gold : G.muted, fontSize: 11, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", cursor: "pointer" }}>{t}</button>
        ))}
      </div>

      {loading ? <Spinner center /> : (
        <>
          {tab === "listings" && (
            listings.length === 0 ? (
              <div style={{ textAlign: "center", padding: "60px", color: G.muted, border: `1px dashed ${G.border}` }}>
                <p className="display" style={{ fontSize: 20, marginBottom: 8 }}>No listings yet</p>
                <Btn onClick={() => setShowAdd(true)} style={{ marginTop: 12 }}>Create First Listing</Btn>
              </div>
            ) : listings.map(l => (
              <div key={l.id} style={{ display: "flex", gap: 16, padding: "14px 20px", border: `1px solid ${G.border}`, marginBottom: 10, alignItems: "center" }}>
                <span style={{ fontSize: 24 }}>{l.category?.icon || "◈"}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 500 }}>{l.title}</div>
                  <div style={{ fontSize: 11, color: G.muted }}>{l.category?.label} · Stock: {l.stock}</div>
                </div>
                <div className="display" style={{ fontSize: 18 }}>{fmt(l.price)}</div>
                <Badge color={l.listing_status === "approved" ? G.success : l.listing_status === "rejected" ? G.danger : G.gold}>{l.status}</Badge>
                <Btn small variant="danger" onClick={() => removeListing(l.id)}>Remove</Btn>
              </div>
            ))
          )}

          {tab === "orders" && (
            orders.length === 0 ? <div style={{ textAlign: "center", padding: "60px", color: G.muted }}><p className="display" style={{ fontSize: 20 }}>No orders yet</p></div> :
              orders.map(o => (
                <div key={o.id} style={{ display: "flex", gap: 20, padding: "14px 20px", border: `1px solid ${G.border}`, marginBottom: 10, alignItems: "center" }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500 }}>{o.listing?.title}</div>
                    <div style={{ fontSize: 11, color: G.muted }}>by {o.buyer?.full_name} · {new Date(o.created_at).toLocaleDateString()}</div>
                  </div>
                  <div style={{ fontWeight: 600 }}>{fmt(o.final_price)}</div>
                  <div style={{ fontSize: 11, color: G.muted }}>Earn: {fmt(Number(o.net_payout_to_seller || 0))}</div>
                  <Badge color={o.shipping_status?.toString() === "delivered" ? G.success : G.gold}>{o.shipping_status}</Badge>
                </div>
              ))
          )}

          {tab === "earnings" && (
            <div style={{ padding: 32, background: G.bg, border: `1px solid ${G.border}` }}>
              <h3 className="display" style={{ fontSize: 22, marginBottom: 20 }}>Earnings Breakdown</h3>
              {[
                ["Gross Sales", fmt(orders.reduce((s, o) => s + Number(o.final_price || 0), 0))],
                ["Platform Commission (5%)", `−${fmt(orders.reduce((s, o) => s + Number(o.listing_fee_amount || 0), 0))}`],
                ["Net Earnings", fmt(totalRevenue)],
              ].map(([label, val], i) => (
                <div key={label} style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: `1px solid ${G.border}` }}>
                  <span style={{ color: G.muted }}>{label}</span>
                  <span style={{ fontWeight: i === 2 ? 700 : 400, color: i === 2 ? G.gold : G.text, fontFamily: i === 2 ? "'Cormorant Garamond',serif" : "inherit", fontSize: i === 2 ? 20 : 14 }}>{val}</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Add Listing Drawer */}
      {showAdd && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <div style={{ background: G.surface, maxWidth: 520, width: "100%", padding: 40, maxHeight: "90vh", overflow: "auto" }} className="fade-up">
            <h2 className="display" style={{ fontSize: 26, marginBottom: 24 }}>New Listing</h2>
            {listingErrors.submit && <ErrorBox message={listingErrors.submit} />}
            <Input label="Title" value={newListing.title} onChange={e => setNewListing({ ...newListing, title: e.target.value })} placeholder="e.g. Natural Amethyst Cluster" />
            {listingErrors.title && <div style={{ color: G.danger, fontSize: 11, marginTop: -12, marginBottom: 12 }}>{listingErrors.title}</div>}
            <Select label="Category" value={newListing.category_slug} onChange={e => setNewListing({ ...newListing, category_slug: e.target.value })} options={CATEGORIES.map(c => ({ value: c.slug, label: c.label }))} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div>
                <Input label="Price ($)" type="number" value={newListing.price} onChange={e => setNewListing({ ...newListing, price: e.target.value })} placeholder="0.00" />
                {listingErrors.price && <div style={{ color: G.danger, fontSize: 11, marginTop: -12, marginBottom: 12 }}>{listingErrors.price}</div>}
              </div>
              <Input label="Stock" type="number" value={newListing.stock} onChange={e => setNewListing({ ...newListing, stock: e.target.value })} placeholder="1" />
            </div>
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: G.muted, marginBottom: 6 }}>Description</div>
              <textarea value={newListing.description} onChange={e => setNewListing({ ...newListing, description: e.target.value })} placeholder="Describe your crystal in detail..." rows={4} style={{ width: "100%", padding: "10px 14px", border: `1px solid ${G.border}`, background: G.surface, outline: "none", resize: "vertical", fontFamily: "'Montserrat',sans-serif", fontSize: 13 }} onFocus={e => e.target.style.borderColor = G.gold} onBlur={e => e.target.style.borderColor = G.border} />
            </div>
            {listingErrors.description && <div style={{ color: G.danger, fontSize: 11, marginTop: -12, marginBottom: 12 }}>{listingErrors.description}</div>}
            <Input label="Healing Properties" value={newListing.healing_properties || ""} onChange={e => setNewListing({ ...newListing, healing_properties: e.target.value })} placeholder="e.g. Calming, protection..." />
            <Input label="Crystal Compatibility" value={newListing.compatibility || ""} onChange={e => setNewListing({ ...newListing, compatibility: e.target.value })} placeholder="e.g. Rose Quartz, Selenite" />
            <Input label="Care Instructions" value={newListing.care_instructions || ""} onChange={e => setNewListing({ ...newListing, care_instructions: e.target.value })} placeholder="e.g. Avoid sunlight..." />
            <Select label="Listing Type" value={newListing.listing_type} onChange={e => setNewListing({ ...newListing, listing_type: e.target.value })} options={[{ value: "fixed", label: "Fixed Price" }, { value: "auction", label: "Auction (fixed end-time)" }]} />
            <p style={{ fontSize: 11, color: G.muted, marginBottom: 20 }}>Listings require admin approval before going live.</p>
            <div style={{ display: "flex", gap: 12 }}>
              <Btn style={{ flex: 1 }} onClick={submitListing} disabled={submitting}>{submitting ? "Submitting..." : "Submit for Review"}</Btn>
              <Btn variant="ghost" onClick={() => { setShowAdd(false); setListingErrors({}); }}>Cancel</Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── ADMIN DASHBOARD ──────────────────────────────────────────────────────────
const AdminDashboard = () => {
  const [tab, setTab] = useState("overview");
  const [listings, setListings] = useState([]);
  const [applications, setApplications] = useState([]);
  const [flags, setFlags] = useState([]);
  const [stats, setStats] = useState({ totalListings: 0, pendingSellers: 0, pendingFlags: 0, platformRevenue: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [l, a, f, o] = await Promise.all([
        supabase.from("listings").select("*, seller:profiles!seller_id(full_name), category:categories!category_id(label)").order("created_at", { ascending: false }),
        supabase.from("seller_applications").select("*, user:profiles!user_id(full_name, email)").order("created_at", { ascending: false }),
        supabase.from("flags").select("*, listing:listings!listing_id(title), reporter:profiles!reporter_id(full_name)").order("created_at", { ascending: false }),
        supabase.from("orders").select("listing_fee_amount"),
      ]);
      if (l.data) setListings(l.data);
      if (a.data) setApplications(a.data);
      if (f.data) setFlags(f.data);
      const rev = (o.data || []).reduce((s, x) => s + Number(x.listing_fee_amount || 0), 0);
      setStats({ totalListings: (l.data || []).filter(x => x.listing_status === "approved").length, pendingSellers: (a.data || []).filter(x => x.listing_status === "pending").length, pendingFlags: (f.data || []).filter(x => x.listing_status === "pending").length, platformRevenue: rev });
      setLoading(false);
    })();
  }, []);

  const approveListing = async (id) => {
    await supabase.from("listings").update({ listing_status: "approved" }).eq("id", id);
    setListings(listings.map(l => l.id === id ? { ...l, status: "approved" } : l));
  };
  const rejectListing = async (id) => {
    await supabase.from("listings").update({ listing_status: "rejected" }).eq("id", id);
    setListings(listings.map(l => l.id === id ? { ...l, status: "rejected" } : l));
  };
  const approveApplication = async (app) => {
    await supabase.from("seller_applications").update({ status: "approved", reviewed_at: new Date().toISOString() }).eq("id", app.id);
    await supabase.from("profiles").update({ role: "seller" }).eq("id", app.user_id);
    setApplications(applications.map(a => a.id === app.id ? { ...a, status: "approved" } : a));
  };
  const rejectApplication = async (id) => {
    await supabase.from("seller_applications").update({ status: "rejected", reviewed_at: new Date().toISOString() }).eq("id", id);
    setApplications(applications.map(a => a.id === id ? { ...a, status: "rejected" } : a));
  };
  const resolveFlag = async (id) => {
    await supabase.from("flags").update({ status: "resolved", resolved_at: new Date().toISOString() }).eq("id", id);
    setFlags(flags.map(f => f.id === id ? { ...f, status: "resolved" } : f));
  };

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "48px 32px" }}>
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: 10, color: G.gold, letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: 8 }}>Admin Panel</div>
        <h1 className="display" style={{ fontSize: 36, fontWeight: 400 }}>JewelMarketplace Admin</h1>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 36 }}>
        {[["Approved Listings", stats.totalListings, G.gold], ["Pending Sellers", stats.pendingSellers, stats.pendingSellers > 0 ? G.danger : G.success], ["Open Flags", stats.pendingFlags, stats.pendingFlags > 0 ? G.danger : G.success], ["Platform Revenue", fmt(stats.platformRevenue), G.gold]].map(([label, val, color]) => (
          <div key={label} style={{ background: G.surface, border: `1px solid ${G.border}`, padding: "20px" }}>
            <div style={{ fontSize: 10, color: G.muted, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>{label}</div>
            <div className="display" style={{ fontSize: 28, color }}>{val}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 0, borderBottom: `1px solid ${G.border}`, marginBottom: 28 }}>
        {["sellers", "listings", "flags"].map(t => (
          <button key={t} onClick={() => setTab(t)} style={{ padding: "10px 24px", background: "none", border: "none", borderBottom: tab === t ? `2px solid ${G.gold}` : "2px solid transparent", color: tab === t ? G.gold : G.muted, fontSize: 11, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", cursor: "pointer" }}>{t}</button>
        ))}
      </div>

      {loading ? <Spinner center /> : (
        <>
          {tab === "sellers" && applications.map(a => (
            <div key={a.id} style={{ display: "flex", alignItems: "center", gap: 16, padding: "16px 20px", border: `1px solid ${G.border}`, marginBottom: 10 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 500 }}>{a.store_name}</div>
                <div style={{ fontSize: 11, color: G.muted }}>{a.user?.full_name} · {a.user?.email} · {new Date(a.created_at).toLocaleDateString()}</div>
                <div style={{ fontSize: 12, color: G.muted, marginTop: 4, maxWidth: 400 }}>{a.bio?.slice(0, 80)}...</div>
              </div>
              <Badge color={a.listing_status === "approved" ? G.success : a.listing_status === "rejected" ? G.danger : G.gold}>{a.status}</Badge>
              {a.listing_status === "pending" && (
                <div style={{ display: "flex", gap: 8 }}>
                  <Btn small variant="success" onClick={() => approveApplication(a)}>Approve</Btn>
                  <Btn small variant="danger" onClick={() => rejectApplication(a.id)}>Reject</Btn>
                </div>
              )}
            </div>
          ))}

          {tab === "listings" && listings.map(l => (
            <div key={l.id} style={{ display: "flex", alignItems: "center", gap: 16, padding: "14px 20px", border: `1px solid ${G.border}`, marginBottom: 10 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 500 }}>{l.title}</div>
                <div style={{ fontSize: 11, color: G.muted }}>by {l.seller?.full_name} · {l.category?.label} · {fmt(l.price)}</div>
              </div>
              <Badge color={l.listing_status === "approved" ? G.success : l.listing_status === "rejected" ? G.danger : G.gold}>{l.status}</Badge>
              {l.listing_status === "pending" && (
                <div style={{ display: "flex", gap: 8 }}>
                  <Btn small variant="success" onClick={() => approveListing(l.id)}>Approve</Btn>
                  <Btn small variant="danger" onClick={() => rejectListing(l.id)}>Reject</Btn>
                </div>
              )}
            </div>
          ))}

          {tab === "flags" && (
            flags.length === 0 ? <div style={{ textAlign: "center", padding: "60px", color: G.muted }}><p className="display" style={{ fontSize: 20 }}>No reports</p></div> :
              flags.map(f => (
                <div key={f.id} style={{ display: "flex", alignItems: "center", gap: 16, padding: "16px 20px", border: `1px solid ${G.border}`, marginBottom: 10 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500 }}>{f.listing?.title}</div>
                    <div style={{ fontSize: 11, color: G.muted }}>Reported by {f.reporter?.full_name} · {f.reason}</div>
                  </div>
                  <Badge color={f.status === "resolved" ? G.success : G.danger}>{f.status}</Badge>
                  {f.listing_status === "pending" && <Btn small variant="success" onClick={() => resolveFlag(f.id)}>Resolve</Btn>}
                </div>
              ))
          )}
        </>
      )}
    </div>
  );
};

// ─── TOAST ────────────────────────────────────────────────────────────────────
const Toast = ({ message, onClose }) => {
  useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, []);
  return (
    <div style={{ position: "fixed", bottom: 32, right: 32, zIndex: 300, background: G.text, color: "#FFF", padding: "14px 20px", fontSize: 13, fontWeight: 500, boxShadow: "0 8px 32px rgba(0,0,0,0.2)", display: "flex", alignItems: "center", gap: 12 }} className="fade-up">
      <span style={{ color: G.gold }}>✦</span>{message}
      <button onClick={onClose} style={{ background: "none", border: "none", color: G.muted, cursor: "pointer", marginLeft: 8 }}>✕</button>
    </div>
  );
};

// ─── HERO ─────────────────────────────────────────────────────────────────────
const Hero = ({ setPage }) => (
  <div style={{ background: "linear-gradient(135deg, #FAFAF8 0%, #F0ECE4 50%, #FAFAF8 100%)", borderBottom: `1px solid ${G.border}`, padding: "100px 32px", textAlign: "center", position: "relative", overflow: "hidden" }}>
    <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(circle at 30% 50%, rgba(201,168,76,0.06) 0%, transparent 60%), radial-gradient(circle at 70% 50%, rgba(201,168,76,0.04) 0%, transparent 60%)" }} />
    <div style={{ position: "relative", maxWidth: 720, margin: "0 auto" }} className="fade-up">
      <div style={{ fontSize: 11, letterSpacing: "0.25em", textTransform: "uppercase", color: G.gold, marginBottom: 20, fontWeight: 500 }}>◈ &nbsp; The world's finest crystal marketplace &nbsp; ◈</div>
      <h1 className="display" style={{ fontSize: 64, fontWeight: 300, lineHeight: 1.1, marginBottom: 24 }}>Rare Gems.<br /><em style={{ color: G.gold }}>Curated.</em> Authentic.</h1>
      <p style={{ fontSize: 15, color: G.muted, fontWeight: 300, marginBottom: 40, lineHeight: 1.8 }}>A luxury C2C marketplace connecting crystal collectors worldwide. Every seller vetted. Every gem authentic.</p>
      <div style={{ display: "flex", gap: 16, justifyContent: "center" }}>
        <Btn onClick={() => setPage("home")}>Explore Collection</Btn>
        <Btn variant="outline" onClick={() => setPage("auctions")}>Live Auctions</Btn>
      </div>
    </div>
  </div>
);

// ─── FOOTER ───────────────────────────────────────────────────────────────────
const Footer = ({ setPage }) => (
  <footer style={{ borderTop: `1px solid ${G.border}`, padding: "48px 32px 32px", marginTop: 80, background: G.surface }}>
    <div style={{ maxWidth: 1280, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 20 }}>
        <div className="display" style={{ fontSize: 20, fontWeight: 600 }}>Jewel<span style={{ color: G.gold }}>Marketplace</span><span style={{ fontSize: 12, color: G.muted }}>.shop</span></div>
        <div style={{ display: "flex", gap: 28 }}>
          {[["home", "Shop"], ["auctions", "Auctions"], ["ai", "Crystal AI"], ["subscription", "Subscribe"]].map(([p, l]) => (
            <span key={p} onClick={() => setPage(p)} style={{ fontSize: 12, color: G.muted, cursor: "pointer" }}>{l}</span>
          ))}
        </div>
        <div style={{ fontSize: 11, color: G.muted }}>© 2026 JewelMarketplace.shop</div>
      </div>
    </div>
  </footer>
);

// ─── ROOT APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [page, setPage] = useState("home");
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [bidProduct, setBidProduct] = useState(null);
  const [toast, setToast] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const showToast = (msg) => setToast(msg);

  // Auth listener
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        const { data: profile } = await supabase.from("profiles").select("*").eq("id", session.user.id).single();
        setUser(profile || { ...session.user, role: "buyer" });
        // Load wishlist
        const { data: wl } = await supabase.from("wishlist").select("listing_id").eq("user_id", session.user.id);
        if (wl) setWishlistIds(wl.map(w => w.listing_id));
      }
      setAuthLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_IN" && session?.user) {
        await new Promise(r => setTimeout(r, 500));
        const { data: profile } = await supabase.from("profiles").select("*").eq("id", session.user.id).single();
        setUser(profile || { ...session.user, role: "buyer" });
        showToast(`Welcome, ${profile?.full_name || session.user.email}!`);
        setPage("home");
      }
      if (event === "SIGNED_OUT") { setUser(null); setWishlistIds([]); }
    });

    return () => subscription.unsubscribe();
  }, []);

  const onSignOut = async () => {
    await supabase.auth.signOut();
    setUser(null); setWishlistIds([]); setPage("home");
    showToast("Signed out successfully.");
  };

  const onCart = (listing) => {
    setCart(prev => {
      const exists = prev.find(i => i.id === listing.id);
      if (exists) return prev.map(i => i.id === listing.id ? { ...i, qty: i.qty + 1 } : i);
      return [...prev, { ...listing, qty: 1 }];
    });
    showToast(`${listing.title} added to cart`);
  };

  const onWishlistToggle = async (listingId) => {
    if (!user) { setPage("auth"); return; }
    const isIn = wishlistIds.includes(listingId);
    if (isIn) {
      await supabase.from("wishlist").delete().eq("user_id", user.id).eq("listing_id", listingId);
      setWishlistIds(prev => prev.filter(id => id !== listingId));
      showToast("Removed from wishlist");
    } else {
      await supabase.from("wishlist").insert({ user_id: user.id, listing_id: listingId });
      setWishlistIds(prev => [...prev, listingId]);
      showToast("Added to wishlist");
    }
  };

  if (authLoading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 16, background: G.bg }}>
      <style>{css}</style>
      <div className="display" style={{ fontSize: 24, color: G.gold }}>JewelMarketplace</div>
      <div className="spinner" />
    </div>
  );

  return (
    <>
      <style>{css}</style>
      <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
        <Navbar page={page} setPage={setPage} cartCount={cart.length} wishlistCount={wishlistIds.length} user={user} onSignOut={onSignOut} />

        <main style={{ flex: 1 }}>
          {page === "home" && <><Hero setPage={setPage} /><ShopPage user={user} wishlistIds={wishlistIds} onWishlistToggle={onWishlistToggle} onCart={onCart} onBid={setBidProduct} setPage={setPage} showToast={showToast} /></>}
          {page === "auctions" && <AuctionsPage user={user} wishlistIds={wishlistIds} onWishlistToggle={onWishlistToggle} onBid={setBidProduct} setPage={setPage} />}
          {page === "ai" && <AIPage user={user} />}
          {page === "subscription" && <SubscriptionPage user={user} setPage={setPage} showToast={showToast} />}
          {page === "cart" && <CartPage cart={cart} setCart={setCart} user={user} setPage={setPage} showToast={showToast} />}
          {page === "wishlist" && <WishlistPage user={user} wishlistIds={wishlistIds} onWishlistToggle={onWishlistToggle} onCart={onCart} onBid={setBidProduct} setPage={setPage} />}
          {page === "auth" && <AuthPage setPage={setPage} onAuth={setUser} />}
          {page === "buyer" && user && <BuyerDashboard user={user} setPage={setPage} />}
          {page === "sellerApply" && user && <SellerApplyPage user={user} setPage={setPage} showToast={showToast} />}
          {page === "seller" && user && <SellerDashboard user={user} showToast={showToast} />}
          {page === "admin" && user?.role === "admin" && <AdminDashboard />}
        </main>

        <Footer setPage={setPage} />
      </div>

      {bidProduct && <BidModal listing={bidProduct} onClose={() => setBidProduct(null)} user={user} setPage={setPage} showToast={showToast} />}
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </>
  );
}
