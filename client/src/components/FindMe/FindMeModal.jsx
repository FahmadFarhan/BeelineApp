import React, { useState } from 'react';
import { Eye, MapPin, Tag, X, Check } from 'lucide-react';

const PREDEFINED_LOCATIONS = [
  'Pillar 43',
  'Pillar 44',
  'Pillar 45',
  'Pillar 46',
  'Pillar 47',
  'Metro Exit',
  'College Main Gate',
  'Bus Stop',
  'Other'
];

const PREDEFINED_TAGS = [
  'Red Bag',
  'Blue Jacket',
  'Black Bag',
  'White Hoodie',
  'Black Backpack',
  'White shirt and blue pants',
  'Spectacles',
  'Yellow Umbrella'
];

export default function FindMeModal({ isOpen, onClose, initialData = {}, onSave }) {
  const [meetingLocation, setMeetingLocation] = useState(initialData.meetingLocation || 'Pillar 45');
  const [selectedTags, setSelectedTags] = useState(initialData.appearanceTags || ['Black Backpack']);
  const [customDescription, setCustomDescription] = useState(initialData.customDescription || '');

  if (!isOpen) return null;

  const toggleTag = (tag) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter(t => t !== tag));
    } else {
      if (selectedTags.length < 4) {
        setSelectedTags([...selectedTags, tag]);
      }
    }
  };

  const handleSave = () => {
    onSave({
      meetingLocation,
      appearanceTags: selectedTags,
      customDescription: customDescription.trim()
    });
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              backgroundColor: 'var(--blue-light)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--blue)'
            }}>
              <Eye size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>Find Me Details</h3>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: 0 }}>Help pool members spot you</p>
            </div>
          </div>
          <button onClick={onClose} className="back-button" style={{ width: '32px', height: '32px' }}>
            <X size={18} />
          </button>
        </div>

        {/* Meeting Location */}
        <div style={{ marginBottom: '18px' }}>
          <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '8px' }}>
            Meeting Landmark / Pillar
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {PREDEFINED_LOCATIONS.map(loc => (
              <button
                key={loc}
                type="button"
                onClick={() => setMeetingLocation(loc)}
                style={{
                  padding: '7px 12px',
                  borderRadius: 'var(--radius-full)',
                  border: meetingLocation === loc ? '2px solid var(--blue)' : '1px solid var(--border)',
                  backgroundColor: meetingLocation === loc ? 'var(--blue-light)' : 'var(--surface)',
                  color: meetingLocation === loc ? 'var(--blue)' : 'var(--text-primary)',
                  fontSize: '13px',
                  fontWeight: meetingLocation === loc ? 600 : 500,
                  cursor: 'pointer'
                }}
              >
                {loc}
              </button>
            ))}
          </div>
        </div>

        {/* Appearance Tags */}
        <div style={{ marginBottom: '18px' }}>
          <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '8px' }}>
            Appearance Tags (select up to 4)
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {PREDEFINED_TAGS.map(tag => {
              const isSelected = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 'var(--radius-full)',
                    border: isSelected ? '2px solid var(--blue)' : '1px solid var(--border)',
                    backgroundColor: isSelected ? 'var(--blue-light)' : 'var(--surface)',
                    color: isSelected ? 'var(--blue)' : 'var(--text-secondary)',
                    fontSize: '12px',
                    fontWeight: isSelected ? 600 : 500,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  {isSelected && <Check size={12} strokeWidth={3} />}
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom description */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
            Additional details (optional)
          </label>
          <input
            type="text"
            className="input-field"
            placeholder="e.g. Standing beside the ticket counter"
            value={customDescription}
            onChange={(e) => setCustomDescription(e.target.value)}
          />
        </div>

        {/* Privacy Note */}
        <div
          style={{
            padding: '10px 12px',
            backgroundColor: 'var(--surface)',
            borderRadius: 'var(--radius-sm)',
            fontSize: '12px',
            color: 'var(--text-secondary)',
            marginBottom: '20px',
            lineHeight: 1.4
          }}
        >
          🔒 <strong>Privacy-First:</strong> Full appearance notes are exclusively visible to passengers inside your accepted pool and vanish once the ride is completed.
        </div>

        <button className="btn-primary" onClick={handleSave}>
          Save Find Me Details
        </button>
      </div>
    </div>
  );
}
