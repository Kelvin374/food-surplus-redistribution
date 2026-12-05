
import { Link } from 'react-router-dom';
import {
  Package,
  CheckCircle2,
  Heart,
  Plus,
  ArrowRight,
  Clock,
  Leaf,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';

const stats = [
  { label: 'Active Listings', value: '0', icon: Package, color: 'green' },
  { label: 'Completed Donations', value: '0', icon: CheckCircle2, color: 'blue' },
  { label: 'Food Shared', value: '0', icon: Heart, color: 'orange' },
];

export default function DonorDashboard() {
  return (
    <div className="dashboard-page">
      <PageHeader
        title="Welcome to your dashboard"
        description="Manage your food donations and make a difference in your community."
        action={
          <Link to="/listings/new" className="btn btn-primary">
            <Plus size={18} /> Create Listing
          </Link>
        }
      />

      <section className="welcome-banner">
        <div>
          <span className="banner-tag"><Leaf size={14} /> MAKE A DIFFERENCE</span>
          <h2>Good food deserves a good destination.</h2>
          <p>Share your surplus food with people and organizations that need it.</p>
          <Link to="/listings/new" className="banner-link">
            Share food today <ArrowRight size={17} />
          </Link>
        </div>
        <div className="banner-illustration">
          <Heart size={76} strokeWidth={1.2} />
          <Leaf size={36} />
        </div>
      </section>

      <section className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <article className="stat-card" key={stat.label}>
              <div className={`stat-icon ${stat.color}`}>
                <Icon size={22} />
              </div>
              <div>
                <p>{stat.label}</p>
                <h3>{stat.value}</h3>
              </div>
            </article>
          );
        })}
      </section>

      <section className="dashboard-content">
        <div className="content-card listings-card">
          <div className="section-heading">
            <div>
              <h2>Recent Listings</h2>
              <p>Your latest food donations</p>
            </div>
            <Link to="/listings" className="text-link">
              View all <ArrowRight size={16} />
            </Link>
          </div>

          <div className="empty-state">
            <div className="empty-icon"><Package size={32} /></div>
            <h3>No food listings yet</h3>
            <p>Your food donations will appear here once you create your first listing.</p>
            <Link to="/listings/new" className="btn btn-primary">
              <Plus size={17} /> Create your first listing
            </Link>
          </div>
        </div>

        <div className="content-card activity-card">
          <div className="section-heading">
            <div>
              <h2>Getting Started</h2>
              <p>Your donor journey</p>
            </div>
            <Clock size={20} className="muted-icon" />
          </div>

          <div className="getting-started">
            <div className="step-icon"><CheckCircle2 size={19} /></div>
            <div>
              <h4>Create your account</h4>
              <p>You're ready to start your donation journey.</p>
            </div>
          </div>

          <div className="getting-started">
            <div className="step-icon"><UserRoundIcon /></div>
            <div>
              <h4>Complete your organization profile</h4>
              <p>Provide your organization details for verification.</p>
              <Link to="/profile" className="text-link">View profile <ArrowRight size={15} /></Link>
            </div>
          </div>

          <div className="getting-started">
            <div className="step-icon"><Package size={19} /></div>
            <div>
              <h4>Share your surplus food</h4>
              <p>Create listings once your donor organization is approved.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function UserRoundIcon() {
  return <Heart size={19} />;
}
