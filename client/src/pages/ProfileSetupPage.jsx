import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Plus,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthAlert, AuthInput } from '../components/auth/index.js';
import { BrandLogo, Button, Card, StatusBadge } from '../components/common/index.js';
import {
  ExperienceSelector,
  ProfileCompletionBar,
  SkillProficiencyList,
  SkillsSelector,
  ToolsSelector,
} from '../components/profile/index.js';
import {
  calculateProfileCompletion,
  PROJECT_TYPES,
  SUGGESTED_INTERESTS,
  TOOL_OPTIONS,
} from '../data/profileOptions.js';
import { useAuth } from '../hooks/useAuth.js';
import { profileService } from '../services/profileService.js';
import { extractFieldErrors } from '../utils/passwordStrength.js';

function SectionCard({ step, title, description, optional = false, children }) {
  return (
    <Card className="p-6 sm:p-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3 border-b border-border-subtle pb-4">
        <div className="flex items-start gap-3.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-forest-900 font-display text-xs font-bold text-emerald-border">
            {step}
          </span>
          <div>
            <h2 className="font-display text-lg font-semibold text-forest-900">{title}</h2>
            {description && <p className="mt-1 text-xs leading-relaxed text-ink-secondary sm:text-sm">{description}</p>}
          </div>
        </div>
        {optional && <StatusBadge tone="neutral">Optional</StatusBadge>}
      </div>
      {children}
    </Card>
  );
}

export function ProfileSetupPage() {
  const navigate = useNavigate();
  const { user, logout, updateUser } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasExistingProfile, setHasExistingProfile] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [interestInput, setInterestInput] = useState('');

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [skills, setSkills] = useState([]);
  const [tools, setTools] = useState([]);
  const [experienceLevel, setExperienceLevel] = useState('');
  const [bio, setBio] = useState('');
  const [interests, setInterests] = useState([]);
  const [preferredProjectType, setPreferredProjectType] = useState('');

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setLoading(true);
      setLoadError('');
      try {
        const response = await profileService.getMyProfile();
        if (!active) return;

        const fetchedUser = response.data?.user;
        const fetchedProfile = response.data?.profile;

        if (fetchedUser) {
          setName(fetchedUser.name || '');
          setEmail(fetchedUser.email || '');
          updateUser(fetchedUser);
        }

        if (fetchedProfile) {
          setHasExistingProfile(true);
          setSkills(
            Array.isArray(fetchedProfile.skills)
              ? fetchedProfile.skills.map((s) => ({
                  name: s.name,
                  category: s.category || 'Custom',
                  proficiency: s.proficiency || '',
                  isCustom: Boolean(s.isCustom),
                }))
              : []
          );
          setTools(
            Array.isArray(fetchedProfile.tools)
              ? fetchedProfile.tools.map((t) => ({
                  name: t.name,
                  isCustom: Boolean(t.isCustom),
                }))
              : []
          );
          setExperienceLevel(fetchedProfile.experienceLevel || '');
          setBio(fetchedProfile.bio || '');
          setInterests(Array.isArray(fetchedProfile.interests) ? fetchedProfile.interests : []);
          setPreferredProjectType(fetchedProfile.preferredProjectType || '');
        }
      } catch (err) {
        if (!active) return;
        setLoadError(err.message || 'Could not load your saved profile.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, [updateUser]);

  const completionPercentage = useMemo(
    () =>
      calculateProfileCompletion({
        name,
        skills,
        tools,
        experienceLevel,
        bio,
        interests,
        preferredProjectType,
      }),
    [name, skills, tools, experienceLevel, bio, interests, preferredProjectType]
  );

  const missingItems = useMemo(() => {
    const items = [];
    if (name.trim().length < 2) items.push('Full name');
    if (skills.length === 0) items.push('Select skills');
    else if (skills.some((s) => !s.proficiency)) items.push('Set skill proficiency');
    if (!experienceLevel) items.push('Experience level');
    if (tools.length === 0) items.push('Tools (optional)');
    if (!bio.trim()) items.push('Intro (optional)');
    return items.slice(0, 3);
  }, [name, skills, experienceLevel, tools, bio]);

  const handleToggleSkill = (skillName, category) => {
    setSkills((prev) => {
      const exists = prev.some((s) => s.name.toLowerCase() === skillName.toLowerCase());
      if (exists) {
        return prev.filter((s) => s.name.toLowerCase() !== skillName.toLowerCase());
      }
      // Do NOT assume proficiency — user explicitly chooses their real level.
      return [...prev, { name: skillName, category: category || 'Other', proficiency: '', isCustom: false }];
    });
    setFieldErrors((prev) => ({ ...prev, skills: '', proficiency: '' }));
    if (formError) setFormError('');
    if (successMessage) setSuccessMessage('');
  };

  const handleAddCustomSkill = (customName) => {
    setSkills((prev) => [
      ...prev,
      { name: customName, category: 'Custom', proficiency: '', isCustom: true },
    ]);
    setFieldErrors((prev) => ({ ...prev, skills: '', proficiency: '' }));
    if (formError) setFormError('');
  };

  const handleChangeProficiency = (skillName, proficiency) => {
    setSkills((prev) =>
      prev.map((s) => (s.name.toLowerCase() === skillName.toLowerCase() ? { ...s, proficiency } : s))
    );
    setFieldErrors((prev) => ({ ...prev, proficiency: '' }));
    if (formError) setFormError('');
  };

  const handleToggleTool = (toolName) => {
    const isBuiltIn = TOOL_OPTIONS.some((t) => t.toLowerCase() === toolName.toLowerCase());
    setTools((prev) => {
      const exists = prev.some((t) => t.name.toLowerCase() === toolName.toLowerCase());
      if (exists) {
        return prev.filter((t) => t.name.toLowerCase() !== toolName.toLowerCase());
      }
      return [...prev, { name: toolName, isCustom: !isBuiltIn }];
    });
    if (successMessage) setSuccessMessage('');
  };

  const handleAddCustomTool = (customName) => {
    setTools((prev) => [...prev, { name: customName, isCustom: true }]);
    if (successMessage) setSuccessMessage('');
  };

  const handleToggleInterest = (interest) => {
    setInterests((prev) => {
      const exists = prev.some((i) => i.toLowerCase() === interest.toLowerCase());
      if (exists) return prev.filter((i) => i.toLowerCase() !== interest.toLowerCase());
      if (prev.length >= 15) return prev;
      return [...prev, interest];
    });
  };

  const handleAddCustomInterest = () => {
    const cleaned = interestInput.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
    if (!cleaned || cleaned.length > 50) return;
    if (interests.some((i) => i.toLowerCase() === cleaned.toLowerCase())) {
      setInterestInput('');
      return;
    }
    if (interests.length < 15) {
      setInterests((prev) => [...prev, cleaned]);
    }
    setInterestInput('');
  };

  const validateForm = () => {
    const errors = {};
    if (name.trim().length < 2) {
      errors.name = 'Please enter your full name (at least 2 characters).';
    }
    if (skills.length === 0) {
      errors.skills = 'Please select at least one skill.';
    } else if (skills.some((s) => !s.proficiency)) {
      errors.proficiency = 'Please choose a proficiency level for every selected skill.';
    }
    if (!experienceLevel) {
      errors.experienceLevel = 'Please select your experience level.';
    }
    if (bio.trim().length > 500) {
      errors.bio = 'Introduction cannot exceed 500 characters.';
    }
    return errors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError('Please complete all required fields highlighted below before continuing.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSaving(true);
    setFormError('');
    setSuccessMessage('');
    setFieldErrors({});

    try {
      const response = await profileService.saveMyProfile({
        name: name.trim(),
        skills: skills.map((s) => ({
          name: s.name,
          category: s.category,
          proficiency: s.proficiency,
          isCustom: Boolean(s.isCustom),
        })),
        tools: tools.map((t) => ({
          name: t.name,
          isCustom: Boolean(t.isCustom),
        })),
        experienceLevel,
        bio: bio.trim(),
        interests,
        preferredProjectType,
      });

      if (response.data?.user) {
        updateUser(response.data.user);
      }
      setHasExistingProfile(true);
      setSuccessMessage('Profile saved successfully! Redirecting to your dashboard...');

      window.setTimeout(() => {
        navigate('/dashboard', {
          replace: true,
          state: { profileSaved: true },
        });
      }, 650);
    } catch (err) {
      const serverFields = extractFieldErrors(err);
      if (Object.keys(serverFields).length > 0) {
        setFieldErrors(serverFields);
      }
      setFormError(err.message || 'Could not save your profile. Please try again.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-border-subtle bg-surface/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link to="/" className="rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-brand/40">
            <BrandLogo size="sm" />
          </Link>

          <div className="flex items-center gap-2.5">
            {hasExistingProfile && (
              <Button to="/dashboard" variant="ghost" size="sm" className="hidden sm:inline-flex">
                Dashboard
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={handleLogout}>
              <LogOut className="h-3.5 w-3.5" />
              Log Out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10 sm:px-8 sm:py-12">
        {/* Heading + Completion Indicator */}
        <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <StatusBadge tone="emerald">
              {hasExistingProfile ? 'Editing Profile' : 'Profile Setup'}
            </StatusBadge>
            <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-forest-900 sm:text-4xl">
              Let&rsquo;s Set Up Your Profile
            </h1>
            <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-ink-secondary sm:text-base">
              Tell us about your skills so we can match you with the right projects.
            </p>
          </div>
          <div className="lg:col-span-5">
            <ProfileCompletionBar percentage={completionPercentage} missingItems={missingItems} />
          </div>
        </div>

        {loading ? (
          <Card className="flex flex-col items-center justify-center p-14 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-brand" />
            <p className="mt-3 text-sm font-medium text-ink-secondary">Loading your profile...</p>
          </Card>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            {user?.isDemo && (
              <AuthAlert tone="info" title="Demo Mode Active">
                Changes made here update only your temporary demo session and will not affect real
                user accounts.
              </AuthAlert>
            )}
            {loadError && (
              <AuthAlert tone="warning" title="Could not load existing profile">
                {loadError}
              </AuthAlert>
            )}
            {formError && <AuthAlert tone="error">{formError}</AuthAlert>}
            {successMessage && <AuthAlert tone="success">{successMessage}</AuthAlert>}

            {/* 1. Personal Information */}
            <SectionCard
              step="01"
              title="Personal Information"
              description="Review your account details. You can update your display name anytime; your verified email stays locked."
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <AuthInput
                  id="profile-name"
                  name="name"
                  label="Full Name"
                  icon={User}
                  placeholder="Your full name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, name: '' }));
                  }}
                  error={fieldErrors.name}
                  required
                />

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="profile-email" className="block text-sm font-medium text-forest-900">
                      Email Address
                    </label>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-border bg-emerald-soft px-2 py-0.5 text-[10px] font-semibold text-emerald-hover">
                      <CheckCircle2 className="h-3 w-3" /> Verified
                    </span>
                  </div>
                  <div className="relative mt-1.5">
                    <Mail
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
                      aria-hidden="true"
                    />
                    <input
                      id="profile-email"
                      type="email"
                      value={email}
                      readOnly
                      disabled
                      className="w-full cursor-not-allowed rounded-xl border border-border-subtle bg-surface-muted/75 py-2.5 pr-10 pl-10 text-sm text-ink-secondary"
                    />
                    <Lock
                      className="pointer-events-none absolute top-1/2 right-3.5 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-ink-muted">
                    Verified email address cannot be changed here.
                  </p>
                </div>
              </div>
            </SectionCard>

            {/* 2. Skills Selection */}
            <SectionCard
              step="02"
              title="Skills Selection"
              description="Choose every skill you can deliver, or add custom skills not listed below."
            >
              <SkillsSelector
                selectedSkills={skills}
                onToggleSkill={handleToggleSkill}
                onAddCustomSkill={handleAddCustomSkill}
                error={fieldErrors.skills}
              />
            </SectionCard>

            {/* 3. Experience and Proficiency */}
            <SectionCard
              step="03"
              title="Experience and Proficiency"
              description="Select your actual comfort level for each chosen skill and your overall experience."
            >
              <div className="space-y-8">
                <div>
                  <h3 className="mb-3 text-sm font-semibold text-forest-900">
                    Skill Proficiency Levels
                  </h3>
                  <SkillProficiencyList
                    selectedSkills={skills}
                    onChangeProficiency={handleChangeProficiency}
                    missingProficiency={Boolean(fieldErrors.proficiency)}
                  />
                  {fieldErrors.proficiency && (
                    <p className="mt-2 text-xs font-medium text-status-red-text">
                      {fieldErrors.proficiency}
                    </p>
                  )}
                </div>

                <div className="border-t border-border-subtle pt-7">
                  <h3 className="mb-3 text-sm font-semibold text-forest-900">
                    Overall Experience Level
                  </h3>
                  <ExperienceSelector
                    value={experienceLevel}
                    onChange={(level) => {
                      setExperienceLevel(level);
                      setFieldErrors((prev) => ({ ...prev, experienceLevel: '' }));
                    }}
                    error={fieldErrors.experienceLevel}
                  />
                </div>
              </div>
            </SectionCard>

            {/* 4. Tools and Technologies */}
            <SectionCard
              step="04"
              title="Tools and Technologies"
              description="Pick the editors, platforms, and environments you use regularly."
              optional
            >
              <div className="mb-3 flex items-center gap-2 text-xs font-medium text-ink-muted">
                <Wrench className="h-3.5 w-3.5 text-forest-800" />
                <span>{tools.length} tool{tools.length === 1 ? '' : 's'} selected</span>
              </div>
              <ToolsSelector
                selectedTools={tools}
                onToggleTool={handleToggleTool}
                onAddCustomTool={handleAddCustomTool}
              />
            </SectionCard>

            {/* 5. Additional Information */}
            <SectionCard
              step="05"
              title="Additional Information"
              description="Share a little extra context to personalize future project recommendations."
              optional
            >
              <div className="space-y-6">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="profile-bio" className="block text-sm font-medium text-forest-900">
                      Short Professional Introduction
                    </label>
                    <span className="text-xs tabular-nums text-ink-muted">{bio.length} / 500</span>
                  </div>
                  <textarea
                    id="profile-bio"
                    rows={3}
                    maxLength={500}
                    placeholder="Briefly describe what you enjoy building, the clients you help, or your strongest specialty..."
                    value={bio}
                    onChange={(e) => {
                      setBio(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, bio: '' }));
                    }}
                    className="mt-1.5 w-full rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-muted/75 focus:border-emerald-brand focus:outline-none focus:ring-2 focus:ring-emerald-brand/20"
                  />
                  {fieldErrors.bio && (
                    <p className="mt-1 text-xs font-medium text-status-red-text">{fieldErrors.bio}</p>
                  )}
                </div>

                <div>
                  <p className="text-sm font-medium text-forest-900">Areas of Interest</p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {SUGGESTED_INTERESTS.map((item) => {
                      const active = interests.some((i) => i.toLowerCase() === item.toLowerCase());
                      return (
                        <button
                          key={item}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleToggleInterest(item)}
                          className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                            active
                              ? 'border-emerald-brand bg-emerald-soft text-emerald-hover'
                              : 'border-border-strong bg-surface text-ink-secondary hover:border-emerald-brand/45 hover:text-forest-900'
                          }`}
                        >
                          {item}
                        </button>
                      );
                    })}
                    {interests
                      .filter(
                        (i) => !SUGGESTED_INTERESTS.some((s) => s.toLowerCase() === i.toLowerCase())
                      )
                      .map((custom) => (
                        <span
                          key={custom}
                          className="inline-flex items-center gap-1 rounded-full border border-emerald-border bg-emerald-soft px-3 py-1 text-xs font-medium text-forest-900"
                        >
                          {custom}
                          <button
                            type="button"
                            onClick={() => handleToggleInterest(custom)}
                            aria-label={`Remove ${custom}`}
                            className="text-emerald-hover hover:text-forest-900 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                  </div>

                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      placeholder="Add another area of interest"
                      value={interestInput}
                      onChange={(e) => setInterestInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomInterest();
                        }
                      }}
                      className="flex-1 rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/75 focus:border-emerald-brand focus:outline-none focus:ring-2 focus:ring-emerald-brand/20"
                    />
                    <Button type="button" variant="secondary" size="md" onClick={handleAddCustomInterest}>
                      <Plus className="h-4 w-4" />
                      Add
                    </Button>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium text-forest-900">Preferred Project Type</p>
                  <div
                    className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-3"
                    role="radiogroup"
                    aria-label="Preferred project type"
                  >
                    {PROJECT_TYPES.map((type) => {
                      const active = preferredProjectType === type.value;
                      return (
                        <button
                          key={type.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() =>
                            setPreferredProjectType((prev) => (prev === type.value ? '' : type.value))
                          }
                          className={`rounded-xl border p-4 text-left transition-all cursor-pointer ${
                            active
                              ? 'border-emerald-brand bg-emerald-tint ring-1 ring-emerald-brand/30'
                              : 'border-border-subtle bg-canvas/70 hover:border-emerald-brand/40 hover:bg-surface'
                          }`}
                        >
                          <p className="font-display text-sm font-semibold text-forest-900">
                            {type.label}
                          </p>
                          <p className="mt-0.5 text-xs text-ink-muted">{type.hint}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </SectionCard>

            {/* Bottom Action Bar */}
            <div className="flex flex-col-reverse items-stretch justify-between gap-3 rounded-2xl border border-border-subtle bg-surface p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center">
              <p className="text-xs text-ink-muted">
                You can update your skills, tools, and experience anytime from your dashboard.
              </p>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                {hasExistingProfile && (
                  <Button to="/dashboard" variant="secondary" size="lg">
                    Cancel
                  </Button>
                )}
                <Button type="submit" variant="primary" size="lg" disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving profile...
                    </>
                  ) : (
                    <>
                      Save and Continue
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
