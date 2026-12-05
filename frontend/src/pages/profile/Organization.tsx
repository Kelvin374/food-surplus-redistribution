
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Building2, FileUp, Loader2, Save } from 'lucide-react';

import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';

import {
  organizationService,
  type Organization,
  type OrganizationData,
  type OrganizationType,
} from '../../services/organization.service';

const organizationTypes: { value: OrganizationType; label: string }[] = [
  { value: 'RESTAURANT', label: 'Restaurant' },
  { value: 'BAKERY', label: 'Bakery' },
  { value: 'SUPERMARKET', label: 'Supermarket' },
  { value: 'CATERER', label: 'Caterer' },
  { value: 'GROCERY', label: 'Grocery store' },
  { value: 'FOOD_BANK', label: 'Food bank' },
  { value: 'SHELTER', label: 'Shelter' },
  { value: 'COMMUNITY_FRIDGE', label: 'Community fridge' },
  { value: 'INDIVIDUAL', label: 'Individual' },
  { value: 'OTHER', label: 'Other' },
];

export default function OrganizationPage() {
  const navigate = useNavigate();

  const [organization, setOrganization] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);

  const [form, setForm] = useState({
    name: '',
    type: 'RESTAURANT' as OrganizationType,
    registrationNumber: '',
    description: '',
    address: '',
    contactEmail: '',
    contactPhone: '',
    website: '',
  });

  useEffect(() => {
    async function loadOrganization() {
      try {
        const data = await organizationService.getMine();

        setOrganization(data);
        setForm({
          name: data.name || '',
          type: data.type,
          registrationNumber: data.registrationNumber || '',
          description: data.description || '',
          address: data.address || '',
          contactEmail: data.contactEmail || '',
          contactPhone: data.contactPhone || '',
          website: data.website || '',
        });
      } catch (err) {
        if (
          axios.isAxiosError(err) &&
          err.response?.status !== 404
        ) {
          setError(
            err.response?.data?.message ||
              'Unable to load your organization details.',
          );
        }
      } finally {
        setLoading(false);
      }
    }

    loadOrganization();
  }, []);

  const updateField = (
    field: keyof typeof form,
    value: string,
  ) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (form.name.trim().length < 2) {
      setError('Organization name must contain at least 2 characters.');
      return;
    }

    if (!organization?.documentUrl && !proofFile) {
      setError('Please upload an organization verification document.');
      return;
    }

    setSaving(true);

    try {
      let documentUrl = organization?.documentUrl || '';

      if (proofFile) {
        documentUrl = await organizationService.uploadProof(proofFile);
      }

      const data: OrganizationData = {
        name: form.name.trim(),
        type: form.type,
        documentUrl,
        registrationNumber: form.registrationNumber.trim() || undefined,
        description: form.description.trim() || undefined,
        address: form.address.trim() || undefined,
        contactEmail: form.contactEmail.trim() || undefined,
        contactPhone: form.contactPhone.trim() || undefined,
        website: form.website.trim() || undefined,
      };

      const savedOrganization = organization
        ? await organizationService.update(data)
        : await organizationService.create(data);

      setOrganization(savedOrganization);
      setProofFile(null);
      setSuccess('Organization details saved successfully.');

      if (savedOrganization.status === 'APPROVED') {
        setTimeout(() => navigate('/listings/new'), 1000);
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const message = err.response?.data?.message;

        setError(
          Array.isArray(message)
            ? message.join(', ')
            : message || 'Unable to save organization details.',
        );
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="organization-loading">
        <Loader2 className="spinner" size={24} />
        Loading organization details...
      </div>
    );
  }

  return (
    <div className="organization-page">
      <Link to="/dashboard" className="create-listing-back">
        <ArrowLeft size={18} /> Back to dashboard
      </Link>

      <PageHeader
        title="Organization Verification"
        description="Register your organization and submit a document for verification before publishing food listings."
      />

      {organization && (
        <div className="organization-status">
          <span>Verification status</span>
          <StatusBadge status={organization.status} />
          {organization.reviewNote && (
            <p>{organization.reviewNote}</p>
          )}
        </div>
      )}

      {error && <div className="create-listing-alert error">{error}</div>}
      {success && <div className="create-listing-alert success">{success}</div>}

      <form className="organization-form" onSubmit={handleSubmit}>
        <section className="create-listing-section">
          <div className="create-section-heading">
            <div className="create-section-icon">
              <Building2 size={20} />
            </div>
            <div>
              <h2>Organization details</h2>
              <p>Provide accurate information about your organization.</p>
            </div>
          </div>

          <div className="organization-grid">
            <div className="create-field">
              <label>Organization name *</label>
              <input
                className="create-input"
                value={form.name}
                onChange={(event) => updateField('name', event.target.value)}
                minLength={2}
                maxLength={180}
                required
              />
            </div>

            <div className="create-field">
              <label>Organization type *</label>
              <select
                className="create-input"
                value={form.type}
                onChange={(event) =>
                  updateField('type', event.target.value)
                }
                required
              >
                {organizationTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="create-field">
              <label>Registration number</label>
              <input
                className="create-input"
                value={form.registrationNumber}
                onChange={(event) =>
                  updateField('registrationNumber', event.target.value)
                }
                maxLength={80}
              />
            </div>

            <div className="create-field">
              <label>Contact email</label>
              <input
                className="create-input"
                type="email"
                value={form.contactEmail}
                onChange={(event) =>
                  updateField('contactEmail', event.target.value)
                }
              />
            </div>

            <div className="create-field">
              <label>Contact phone</label>
              <input
                className="create-input"
                value={form.contactPhone}
                onChange={(event) =>
                  updateField('contactPhone', event.target.value)
                }
              />
            </div>

            <div className="create-field">
              <label>Website</label>
              <input
                className="create-input"
                type="url"
                value={form.website}
                onChange={(event) => updateField('website', event.target.value)}
                placeholder="https://example.com"
              />
            </div>

            <div className="create-field organization-full">
              <label>Address</label>
              <input
                className="create-input"
                value={form.address}
                onChange={(event) => updateField('address', event.target.value)}
                maxLength={300}
              />
            </div>

            <div className="create-field organization-full">
              <label>Description</label>
              <textarea
                className="create-input create-textarea"
                value={form.description}
                onChange={(event) =>
                  updateField('description', event.target.value)
                }
                rows={4}
                maxLength={2000}
                placeholder="Briefly describe your organization."
              />
            </div>
          </div>
        </section>

        <section className="create-listing-section">
          <div className="create-section-heading">
            <div className="create-section-icon">
              <FileUp size={20} />
            </div>
            <div>
              <h2>Verification document</h2>
              <p>
                Upload a document that supports your organization's registration.
              </p>
            </div>
          </div>

          {organization?.documentUrl && (
            <p className="organization-existing-document">
              Existing document:{' '}
              <a
                href={organization.documentUrl}
                target="_blank"
                rel="noreferrer"
              >
                View uploaded document
              </a>
            </p>
          )}

          <div className="create-field">
            <label>Upload document {organization ? '' : '*'}</label>
            <input
              className="create-input"
              type="file"
              onChange={(event) =>
                setProofFile(event.target.files?.[0] || null)
              }
            />
            {proofFile && (
              <small>Selected: {proofFile.name}</small>
            )}
            <small>
              Select a suitable verification document. Leave this empty to keep
              your existing document.
            </small>
          </div>
        </section>

        <div className="organization-actions">
          <Button type="submit" loading={saving} disabled={saving}>
            <Save size={17} />
            {organization ? 'Save organization details' : 'Submit for verification'}
          </Button>
        </div>
      </form>
    </div>
  );
}
