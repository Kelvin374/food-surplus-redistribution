
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  UserRound,
  HeartHandshake,
  Leaf,
  Building2,
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    isActive ? 'nav-link active' : 'nav-link';

  return (
    <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
      <div className="brand">
        <div className="brand-icon"><Leaf size={24} /></div>
        <span>HarvestBridge</span>
      </div>

      <p className="nav-label">WORKSPACE</p>

      <nav className="side-nav">
        <NavLink to="/dashboard" className={linkClass} onClick={onClose}>
          <LayoutDashboard size={19} /> Dashboard
        </NavLink>

        <NavLink to="/listings" className={linkClass} onClick={onClose}>
          <Package size={19} /> My Listings
        </NavLink>

        <NavLink to="/listings/new" className={linkClass} onClick={onClose}>
          <PlusCircle size={19} /> Create Listing
        </NavLink>
      </nav>

      <p className="nav-label account-label">ACCOUNT</p>

      <nav className="side-nav">
        <NavLink to="/organization" className={linkClass} onClick={onClose}>
          <Building2 size={19} /> Organization
        </NavLink>

        <NavLink to="/profile" className={linkClass} onClick={onClose}>
          <UserRound size={19} /> My Profile
        </NavLink>
      </nav>

      <div className="sidebar-bottom">
        <HeartHandshake size={23} />
        <p>Every meal shared makes a difference.</p>
        <span>Fighting food waste together.</span>
      </div>
    </aside>
  );
}
