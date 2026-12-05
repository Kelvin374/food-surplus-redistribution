
import { useEffect, useState, type FormEvent } from 'react';

import {
  UserRound,
  MapPin,
  Building2,
  Bell,
  ShieldCheck,
  Pencil,
  X,
} from 'lucide-react';

import axios from 'axios';

import PageHeader from '../../components/common/PageHeader';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';

import { useAuth } from '../../context/AuthContext';

interface ProfileFormData {
  name: string;
  phone: string;
  latitude: string;
  longitude: string;
  radiusKm: string;
  emailNotifs: boolean;
  inAppNotifs: boolean;
}

const initialFormData: ProfileFormData = {
  name: '',
  phone: '',
  latitude: '',
  longitude: '',
  radiusKm: '10',
  emailNotifs: true,
  inAppNotifs: true,
};

export default function Profile() {
  const { user, updateProfile } = useAuth();

  const [formData, setFormData] =
    useState<ProfileFormData>(initialFormData);

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!user) return;

    setFormData({
      name: user.name ?? '',
      phone: user.phone ?? '',
      latitude:
        user.latitude !== null && user.latitude !== undefined
          ? String(user.latitude)
          : '',
      longitude:
        user.longitude !== null && user.longitude !== undefined
          ? String(user.longitude)
          : '',
      radiusKm: String(user.radiusKm ?? 10),
      emailNotifs: user.emailNotifs,
      inAppNotifs: user.inAppNotifs,
    });
  }, [user]);

  if (!user) {
    return (
      <div className="app-loading">
        Loading profile...
      </div>
    );
  }

  const updateField = (
    field: keyof ProfileFormData,
    value: string | boolean,
  ) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const startEditing = () => {
    setError('');
    setSuccess('');
    setEditing(true);
  };

  const cancelEditing = () => {
    setFormData({
      name: user.name ?? '',
      phone: user.phone ?? '',
      latitude:
        user.latitude !== null && user.latitude !== undefined
          ? String(user.latitude)
          : '',
      longitude:
        user.longitude !== null && user.longitude !== undefined
          ? String(user.longitude)
          : '',
      radiusKm: String(user.radiusKm ?? 10),
      emailNotifs: user.emailNotifs,
      inAppNotifs: user.inAppNotifs,
    });

    setEditing(false);
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError('');
    setSuccess('');

    const trimmedName = formData.name.trim();

    if (trimmedName.length < 2) {
      setError('Name must contain at least 2 characters.');
      return;
    }

    const radius = Number(formData.radiusKm);

    if (
      !Number.isFinite(radius) ||
      radius < 0.1 ||
      radius > 100
    ) {
      setError('Pickup radius must be between 0.1 and 100 km.');
      return;
    }

    const hasLatitude = formData.latitude.trim() !== '';
    const hasLongitude = formData.longitude.trim() !== '';

    if (hasLatitude !== hasLongitude) {
      setError('Enter both latitude and longitude, or leave both empty.');
      return;
    }

    let latitude: number | undefined;
    let longitude: number | undefined;

    if (hasLatitude && hasLongitude) {
      latitude = Number(formData.latitude);
      longitude = Number(formData.longitude);

      if (
        !Number.isFinite(latitude) ||
        latitude < -90 ||
        latitude > 90
      ) {
        setError('Latitude must be between -90 and 90.');
        return;
      }

      if (
        !Number.isFinite(longitude) ||
        longitude < -180 ||
        longitude > 180
      ) {
        setError('Longitude must be between -180 and 180.');
        return;
      }
    }

    const updateData = {
      name: trimmedName,
      phone: formData.phone.trim() || null,
      radiusKm: radius,
      emailNotifs: formData.emailNotifs,
      inAppNotifs: formData.inAppNotifs,
      ...(latitude !== undefined && longitude !== undefined
        ? { latitude, longitude }
        : {}),
    };

    try {
      setSaving(true);

      await updateProfile(updateData);

      setEditing(false);
      setSuccess('Your profile has been updated successfully.');
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const message = err.response?.data?.message;

        setError(
          Array.isArray(message)
            ? message.join(', ')
            : message || 'Unable to update your profile. Please try again.',
        );
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  const formattedDate = new Date(user.createdAt).toLocaleDateString(
    'en-KE',
    {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    },
  );

  return (
    <div className="dashboard-page profile-page">
      <PageHeader
        title="My Profile"
        description="Manage your personal information and account preferences."
        action={
          !editing ? (
            <Button
              variant="outline"
              onClick={startEditing}
            >
              <Pencil size={16} />
              Edit Profile
            </Button>
          ) : undefined
        }
      />

      {error && (
        <div className="profile-alert profile-alert-error">
          {error}
        </div>
      )}

      {success && (
        <div className="profile-alert profile-alert-success">
          {success}
        </div>
      )}

      <div className="profile-grid">
        <aside className="profile-card profile-overview">
          <div className="profile-avatar">
            {initials || <UserRound size={30} />}
          </div>

          <h2>{user.name}</h2>

          <p className="profile-email">
            {user.email}
          </p>

          <StatusBadge status={user.role} />

          <div className="profile-overview-divider" />

          <div className="profile-overview-item">
            <span>Account status</span>
            <StatusBadge
              status={user.isSuspended ? 'suspended' : 'active'}
            />
          </div>

          <div className="profile-overview-item">
            <span>Member since</span>
            <strong>{formattedDate}</strong>
          </div>

          <div className="profile-overview-item">
            <span>No-show count</span>
            <strong>{user.noShowCount}</strong>
          </div>
        </aside>

        <div className="profile-main">
          <form onSubmit={handleSubmit}>
            <section className="profile-card">
              <div className="profile-section-heading">
                <div className="profile-section-icon">
                  <UserRound size={19} />
                </div>

                <div>
                  <h2>Personal Information</h2>
                  <p>Your basic account details.</p>
                </div>
              </div>

              <div className="profile-form-grid">
                <Input
                  label="Full Name"
                  type="text"
                  value={formData.name}
                  onChange={(event) =>
                    updateField('name', event.target.value)
                  }
                  disabled={!editing}
                  required
                />

                <Input
                  label="Email Address"
                  type="email"
                  value={user.email}
                  disabled
                />

                <Input
                  label="Phone Number"
                  type="tel"
                  value={formData.phone}
                  onChange={(event) =>
                    updateField('phone', event.target.value)
                  }
                  disabled={!editing}
                  placeholder="+254 7XX XXX XXX"
                />
              </div>
            </section>

            <section className="profile-card">
              <div className="profile-section-heading">
                <div className="profile-section-icon">
                  <MapPin size={19} />
                </div>

                <div>
                  <h2>Location Preferences</h2>
                  <p>Set your location and preferred pickup radius.</p>
                </div>
              </div>

              <div className="profile-form-grid">
                <Input
                  label="Latitude"
                  type="number"
                  value={formData.latitude}
                  onChange={(event) =>
                    updateField('latitude', event.target.value)
                  }
                  disabled={!editing}
                  placeholder="-1.286389"
                />

                <Input
                  label="Longitude"
                  type="number"
                  value={formData.longitude}
                  onChange={(event) =>
                    updateField('longitude', event.target.value)
                  }
                  disabled={!editing}
                  placeholder="36.817223"
                />

                <Input
                  label="Pickup Radius (km)"
                  type="number"
                  min="0.1"
                  max="100"
                  step="0.1"
                  value={formData.radiusKm}
                  onChange={(event) =>
                    updateField('radiusKm', event.target.value)
                  }
                  disabled={!editing}
                  hint="Maximum distance for nearby food listings."
                />
              </div>
            </section>

            <section className="profile-card">
              <div className="profile-section-heading">
                <div className="profile-section-icon">
                  <Bell size={19} />
                </div>

                <div>
                  <h2>Notification Preferences</h2>
                  <p>Choose how you receive account notifications.</p>
                </div>
              </div>

              <div className="profile-toggle-list">
                <label className="profile-toggle">
                  <div>
                    <strong>Email Notifications</strong>
                    <span>
                      Receive important updates through email.
                    </span>
                  </div>

                  <input
                    type="checkbox"
                    checked={formData.emailNotifs}
                    onChange={(event) =>
                      updateField('emailNotifs', event.target.checked)
                    }
                    disabled={!editing}
                  />
                </label>

                <label className="profile-toggle">
                  <div>
                    <strong>In-App Notifications</strong>
                    <span>
                      Receive updates while using HarvestBridge.
                    </span>
                  </div>

                  <input
                    type="checkbox"
                    checked={formData.inAppNotifs}
                    onChange={(event) =>
                      updateField('inAppNotifs', event.target.checked)
                    }
                    disabled={!editing}
                  />
                </label>
              </div>
            </section>

            <section className="profile-card">
              <div className="profile-section-heading">
                <div className="profile-section-icon">
                  <Building2 size={19} />
                </div>

                <div>
                  <h2>Organization</h2>
                  <p>Your registered organization details.</p>
                </div>
              </div>

              {user.organization ? (
                <div className="profile-organization">
                  <div>
                    <strong>{user.organization.name}</strong>
                    <p>
                      {user.organization.type.replaceAll('_', ' ')}
                    </p>
                  </div>

                  <StatusBadge
                    status={user.organization.status}
                  />
                </div>
              ) : (
                <div className="profile-empty-organization">
                  <Building2 size={23} />

                  <div>
                    <strong>No organization linked</strong>
                    <p>
                      Your account is not currently linked to an organization.
                    </p>
                  </div>
                </div>
              )}
            </section>

            <section className="profile-card">
              <div className="profile-section-heading">
                <div className="profile-section-icon">
                  <ShieldCheck size={19} />
                </div>

                <div>
                  <h2>Account Information</h2>
                  <p>Additional details about your account.</p>
                </div>
              </div>

              <div className="profile-account-details">
                <div>
                  <span>Account ID</span>
                  <strong>{user.id}</strong>
                </div>

                <div>
                  <span>Account role</span>
                  <strong>{user.role}</strong>
                </div>

                <div>
                  <span>Created on</span>
                  <strong>{formattedDate}</strong>
                </div>
              </div>
            </section>

            {editing && (
              <div className="profile-save-actions">
                <Button
                  type="button"
                  variant="outline"
                  onClick={cancelEditing}
                  disabled={saving}
                >
                  <X size={16} />
                  Cancel
                </Button>

                <Button
                  type="submit"
                  loading={saving}
                  disabled={saving}
                >
                  Save Changes
                </Button>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
