import test from 'node:test';
import assert from 'node:assert/strict';

test('Document Lifecycle State Transition Validation', () => {
  const VALID_TRANSITIONS = {
    draft: ['published', 'archived'],
    published: ['viewed', 'revision_requested', 'accepted', 'declined', 'expired', 'revoked', 'archived'],
    viewed: ['revision_requested', 'accepted', 'declined', 'expired', 'revoked', 'archived'],
    revision_requested: ['draft', 'published', 'archived'],
    accepted: ['signed', 'archived'],
    signed: ['archived'],
    declined: ['archived'],
    expired: ['archived', 'published'],
    revoked: ['archived', 'published'],
  };

  function canTransition(current, next) {
    return VALID_TRANSITIONS[current]?.includes(next) || false;
  }

  // Valid paths
  assert.equal(canTransition('draft', 'published'), true);
  assert.equal(canTransition('published', 'viewed'), true);
  assert.equal(canTransition('viewed', 'accepted'), true);
  assert.equal(canTransition('accepted', 'signed'), true);

  // Invalid paths
  assert.equal(canTransition('signed', 'draft'), false);
  assert.equal(canTransition('declined', 'signed'), false);
  assert.equal(canTransition('draft', 'signed'), false);
});

test('Document Section & Rich-Text Persistence Invariant', () => {
  const sections = [
    { id: 'scope', title: 'Scope of Work', content: 'Design brand guidelines and scalable design system.' },
    { id: 'deliverables', title: 'Deliverables', content: 'Vector SVGs, design tokens, typography specifications.' },
    { id: 'confidentiality', title: 'Confidentiality', content: 'Both parties agree to strict non-disclosure.' }
  ];

  const contentJson = {
    sections,
    notes: 'Payment net 15 days upon milestone verification.',
    terms: 'Creatiancy Standard Terms of Service apply.'
  };

  // Test round-trip serialization
  const serialized = JSON.stringify(contentJson);
  const parsed = JSON.parse(serialized);

  assert.equal(parsed.sections.length, 3);
  assert.equal(parsed.sections[0].title, 'Scope of Work');
  assert.equal(parsed.sections[2].title, 'Confidentiality');
  assert.equal(parsed.notes, 'Payment net 15 days upon milestone verification.');
});

test('Document Number Sequence Generator Format Validation', () => {
  function formatDocNumber(profileKey, docType, year, seq) {
    const prefix = profileKey === 'bd' ? 'BD' : 'INT';
    const typeAbbrMap = {
      proposal: 'PROP',
      quotation: 'QT',
      nda: 'NDA',
      agreement: 'AGR',
    };
    const abbr = typeAbbrMap[docType] || 'DOC';
    const seqPadded = seq.toString().padStart(4, '0');
    return `${prefix}-${abbr}-${year}-${seqPadded}`;
  }

  assert.equal(formatDocNumber('bd', 'quotation', 2026, 1), 'BD-QT-2026-0001');
  assert.equal(formatDocNumber('bd', 'proposal', 2026, 42), 'BD-PROP-2026-0042');
  assert.equal(formatDocNumber('international', 'nda', 2026, 5), 'INT-NDA-2026-0005');
  assert.equal(formatDocNumber('international', 'agreement', 2026, 128), 'INT-AGR-2026-0128');
});

