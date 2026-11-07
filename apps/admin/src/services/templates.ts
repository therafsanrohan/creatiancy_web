import { DocumentType, DocumentSection } from '@/types/docs'

export interface DocumentTypeTemplate {
  name: string
  description: string
  defaultSections: DocumentSection[]
  hasLineItems: boolean
  hasPaymentMilestones: boolean
  defaultTerms: string[]
}

export const DOCUMENT_TEMPLATES: Record<DocumentType, DocumentTypeTemplate> = {
  proposal: {
    name: 'Commercial & Technical Proposal',
    description: 'Presents recommended approach, technical scope, deliverables, timeline, assumptions, and investment.',
    hasLineItems: true,
    hasPaymentMilestones: true,
    defaultSections: [
      {
        id: 'executive_summary',
        type: 'rich_text',
        title: 'Executive Summary',
        content: 'Creatiancy is pleased to submit this comprehensive proposal. Our focus is delivering measurable brand authority and engineering excellence with an uncompromised commitment to performance over decoration.',
        order: 1,
      },
      {
        id: 'scope_and_deliverables',
        type: 'scope_list',
        title: 'Scope of Work & Deliverables',
        content: '• Phase 1: Brand Architecture & Discovery\n• Phase 2: Design System & Interactive Prototypes\n• Phase 3: Production Engineering & System Integration\n• Phase 4: Quality Assurance & Production Handover',
        order: 2,
      },
      {
        id: 'timeline_and_milestones',
        type: 'rich_text',
        title: 'Project Timeline & Delivery Schedule',
        content: 'The anticipated engagement spans 6 to 8 weeks from initial kickoff, divided into structured sprints with designated review intervals.',
        order: 3,
      },
      {
        id: 'assumptions',
        type: 'rich_text',
        title: 'Assumptions & Client Responsibilities',
        content: 'Timely feedback within 48 business hours on delivered milestones. Brand assets, photography, and copy provided in high-resolution vector and raw formats.',
        order: 4,
      },
    ],
    defaultTerms: [
      'This proposal remains valid for 30 calendar days from the date of issuance.',
      'Pricing is exclusive of third-party SaaS subscriptions, web hosting infrastructure, and specialized font licenses.',
      'Milestone sign-off constitutes acceptance of completed deliverables for that phase.',
    ],
  },

  quotation: {
    name: 'Priced Quotation & Scope of Investment',
    description: 'Presents detailed line-item rates, quantities, discounts, taxes, and formal payment milestones.',
    hasLineItems: true,
    hasPaymentMilestones: true,
    defaultSections: [
      {
        id: 'quotation_overview',
        type: 'rich_text',
        title: 'Investment Summary & Commercial Offer',
        content: 'This quotation specifies individual line items, applicable discounts, and binding milestones for the outlined engagement.',
        order: 1,
      },
    ],
    defaultTerms: [
      'Quotation validity is 15 calendar days from issuance.',
      'Payment terms: 50% advance deposit upon acceptance; remaining balance per agreed milestone schedule.',
      'Late settlements past 14 days will incur a standard administrative charge.',
      'All payments to be routed directly to the verified corporate bank account indicated in this document.',
    ],
  },

  nda: {
    name: 'Mutual Non-Disclosure Agreement (NDA)',
    description: 'Confidentiality agreement protecting proprietary business assets, technical code, and commercial negotiations.',
    hasLineItems: false,
    hasPaymentMilestones: false,
    defaultSections: [
      {
        id: 'confidentiality_purpose',
        type: 'rich_text',
        title: '1. Purpose of Disclosure',
        content: 'The parties wish to explore a mutually beneficial business and technical collaboration, during which Confidential Information will be exchanged.',
        order: 1,
      },
      {
        id: 'confidential_info_def',
        type: 'rich_text',
        title: '2. Definition of Confidential Information',
        content: 'All proprietary software, algorithms, designs, customer lists, pricing structures, strategic roadmaps, and business communications marked or understood to be confidential.',
        order: 2,
      },
      {
        id: 'obligations',
        type: 'rich_text',
        title: '3. Non-Disclosure Obligations',
        content: 'The Receiving Party agrees to protect disclosed information with the same degree of care as its own confidential assets, and shall not disclose such data to third parties without prior written consent.',
        order: 3,
      },
      {
        id: 'term_and_termination',
        type: 'rich_text',
        title: '4. Duration & Governing Law',
        content: 'The confidentiality obligations herein shall remain in effect for a period of two (2) years from the date of final signature.',
        order: 4,
      },
    ],
    defaultTerms: [
      'This agreement is mutually binding upon execution by authorized company officers.',
      'Governing law corresponds to the jurisdiction specified in the issuing business profile snapshot.',
    ],
  },

  agreement: {
    name: 'Master Client Services Agreement',
    description: 'Formal comprehensive contract outlining intellectual property rights, warranties, liability, and terms of service.',
    hasLineItems: true,
    hasPaymentMilestones: true,
    defaultSections: [
      {
        id: 'engagement_terms',
        type: 'rich_text',
        title: '1. Scope of Engagement & Authority',
        content: 'Creatiancy agrees to perform professional creative, design, and engineering services described in the statement of work in a diligent, workmanlike manner.',
        order: 1,
      },
      {
        id: 'ip_rights',
        type: 'rich_text',
        title: '2. Intellectual Property & Ownership',
        content: 'Upon full and final payment of all fees due under this Agreement, Creatiancy assigns to Client all right, title, and interest in the custom deliverables created specifically for Client.',
        order: 2,
      },
      {
        id: 'warranties',
        type: 'rich_text',
        title: '3. Warranties & Limitation of Liability',
        content: 'Creatiancy warrants that deliverables will perform in material conformity with the specifications for thirty (30) days following final handover. Liability is limited to total fees paid.',
        order: 3,
      },
      {
        id: 'termination',
        type: 'rich_text',
        title: '4. Termination & Dispute Resolution',
        content: 'Either party may terminate this agreement with fourteen (14) days written notice for cause. Any dispute shall be settled by amicable negotiation or binding arbitration.',
        order: 4,
      },
    ],
    defaultTerms: [
      'This agreement supersedes all prior verbal or written understandings between the parties.',
      'Amendments or modifications must be executed in writing and digitally signed by authorized representatives.',
    ],
  },
}

