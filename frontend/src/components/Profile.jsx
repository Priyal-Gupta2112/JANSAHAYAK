import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  UserRound,
  GraduationCap,
  Wallet,
  MapPin,
  ShieldCheck,
} from 'lucide-react'

const profileSteps = [
  {
    title: 'Personal information',
    subtitle: 'Basic details help us personalise your scheme discovery.',
    icon: UserRound,
    fields: [
      { key: 'name', label: 'Full name', type: 'text', placeholder: 'Enter your name' },
      { key: 'age', label: 'Age', type: 'number', placeholder: 'Enter your age' },
      { key: 'gender', label: 'Gender', type: 'select', options: ['Prefer not to say', 'Male', 'Female', 'Other'] },
      { key: 'occupation', label: 'Occupation', type: 'select', options: ['Student', 'Employed', 'Self-employed', 'Farmer', 'Unemployed', 'Homemaker', 'Other'] },
    ],
  },
  {
    title: 'Education details',
    subtitle: 'Education details help us discover scholarships and student benefits.',
    icon: GraduationCap,
    fields: [
      { key: 'education', label: 'Highest qualification', type: 'select', options: ['No formal education', 'Class 10', 'Class 12', 'Diploma', 'Graduate', 'Postgraduate', 'Doctorate', 'Other'] },
      { key: 'educationStatus', label: 'Current education status', type: 'select', options: ['Currently studying', 'Completed education', 'Not currently studying'] },
      { key: 'stream', label: 'Course or stream', type: 'text', placeholder: 'e.g. Engineering, Arts, Commerce' },
    ],
  },
  {
    title: 'Family income',
    subtitle: 'Income information can help identify financial assistance.',
    icon: Wallet,
    fields: [
      { key: 'income', label: 'Annual family income', type: 'select', options: ['Below ₹1 lakh', '₹1 lakh – ₹2.5 lakh', '₹2.5 lakh – ₹5 lakh', '₹5 lakh – ₹8 lakh', '₹8 lakh – ₹10 lakh', 'Above ₹10 lakh', 'Prefer not to say'] },
      { key: 'bpl', label: 'Do you have a BPL card?', type: 'select', options: ['Yes', 'No', 'Not sure'] },
      { key: 'familySize', label: 'Number of family members', type: 'number', placeholder: 'Enter family size' },
    ],
  },
  {
    title: 'Location details',
    subtitle: 'Government benefits can differ by state and district.',
    icon: MapPin,
    fields: [
      { key: 'state', label: 'State / Union Territory', type: 'text', placeholder: 'Enter your state' },
      { key: 'district', label: 'District', type: 'text', placeholder: 'Enter your district' },
      { key: 'pincode', label: 'PIN code', type: 'text', placeholder: '6-digit PIN code' },
      { key: 'area', label: 'Area type', type: 'select', options: ['Urban', 'Rural'] },
    ],
  },
  {
    title: 'Additional details',
    subtitle: 'These optional details may help find more specific schemes.',
    icon: ShieldCheck,
    fields: [
      { key: 'category', label: 'Social category', type: 'select', options: ['Prefer not to say', 'General', 'OBC', 'SC', 'ST', 'Other'] },
      { key: 'disability', label: 'Do you have a disability?', type: 'select', options: ['Prefer not to say', 'Yes', 'No'] },
      { key: 'minority', label: 'Minority community benefit relevant?', type: 'select', options: ['Prefer not to say', 'Yes', 'No'] },
    ],
  },
]

function readProfile() {
  try {
    return JSON.parse(localStorage.getItem('jansahayak-profile') || '{}')
  } catch {
    return {}
  }
}

export default function Profile({ onClose, onSave }) {
  const [step, setStep] = useState(0)
  const [profile, setProfile] = useState(readProfile)
  const currentStep = profileSteps[step]
  const StepIcon = currentStep.icon

  function update(field, value) {
    setProfile((previous) => ({ ...previous, [field]: value }))
  }

  function save() {
    localStorage.setItem('jansahayak-profile', JSON.stringify(profile))

    const history = JSON.parse(
      localStorage.getItem('jansahayak-activity') || '[]'
    )

    history.unshift({
      id: crypto.randomUUID(),
      action: 'Profile updated',
      date: new Date().toISOString(),
    })

    localStorage.setItem(
      'jansahayak-activity',
      JSON.stringify(history.slice(0, 100))
    )

    onSave?.(profile)
    onClose?.()
  }

  return (
    <section className="profile-container">
      <button type="button" className="back-link" onClick={onClose}>
        <ArrowLeft size={17} /> Back to homepage
      </button>

      <div className="profile-heading">
        <span className="profile-kicker">YOUR CITIZEN PROFILE</span>
        <h1>
          {profile.name ? `Hello, ${profile.name}` : "Let's get to know you"}
          <span>.</span>
        </h1>
        <p>
          Share only what you are comfortable sharing. You can skip optional
          details and update your profile anytime.
        </p>
      </div>

      <div className="progress-track">
        <div
          className="progress-fill"
          style={{ width: `${((step + 1) / profileSteps.length) * 100}%` }}
        />
      </div>

      <div className="progress-caption">
        <span>STEP {step + 1} OF {profileSteps.length}</span>
        <span>{Math.round(((step + 1) / profileSteps.length) * 100)}% COMPLETED</span>
      </div>

      <div className="profile-card">
        <div className="profile-step-heading">
          <div className="profile-step-icon">
            <StepIcon size={23} />
          </div>
          <div>
            <h2>{currentStep.title}</h2>
            <p>{currentStep.subtitle}</p>
          </div>
        </div>

        <div className="profile-fields">
          {currentStep.fields.map((field) => (
            <label className="profile-field" key={field.key}>
              <span>{field.label}</span>

              {field.type === 'select' ? (
                <select
                  value={profile[field.key] || ''}
                  onChange={(event) => update(field.key, event.target.value)}
                >
                  <option value="">Select an option</option>
                  {field.options.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              ) : (
                <input
                  type={field.type}
                  inputMode={field.type === 'number' ? 'numeric' : 'text'}
                  placeholder={field.placeholder}
                  value={profile[field.key] || ''}
                  maxLength={field.key === 'pincode' ? 6 : undefined}
                  onChange={(event) => update(field.key, event.target.value)}
                />
              )}
            </label>
          ))}
        </div>

        <div className="profile-actions">
          <button type="button" className="save-later-button" onClick={save}>
            Save & Continue Later
          </button>

          <div className="step-navigation">
            {step > 0 && (
              <button
                type="button"
                className="previous-button"
                onClick={() => setStep((value) => value - 1)}
              >
                <ArrowLeft size={16} /> Back
              </button>
            )}

            {step < profileSteps.length - 1 ? (
              <button
                type="button"
                className="next-button"
                onClick={() => setStep((value) => value + 1)}
              >
                Next Step <ArrowRight size={17} />
              </button>
            ) : (
              <button type="button" className="next-button" onClick={save}>
                Save Profile <Check size={17} />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="privacy-note">
        <ShieldCheck size={18} />
        <span>
          This prototype stores your profile in this browser. Do not enter
          Aadhaar numbers, passwords, OTPs or bank account numbers.
        </span>
      </div>
    </section>
  )
}