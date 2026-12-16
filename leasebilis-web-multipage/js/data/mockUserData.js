export const initialUserData = {
  currentUser: {
    name: 'Alex Rivera',
    email: 'alex.rivera@leasebilis.ph',
    role: 'tenant',
    isAuthenticated: true
  },
  favorites: ['prop-107', 'prop-108'],
  leases: [
    {
      id: 'lease-2026-01',
      propertyId: 'prop-107',
      propertyTitle: 'Francia Riverside 1BR Apartment',
      landlordName: 'Lourdes Mendoza',
      monthlyRent: 11500,
      startDate: '2026-06-01',
      endDate: '2027-05-31',
      nextDueDate: '2026-12-01',
      status: 'Active'
    }
  ],
  applications: [
    {
      id: 'app-901',
      propertyId: 'prop-108',
      propertyTitle: 'Liboton Modern Cozy Studio',
      applicantName: 'Alex Rivera',
      moveInDate: '2026-12-15',
      termMonths: 6,
      monthlyRent: 5500,
      status: 'Under Review',
      submittedAt: '2026-11-22'
    },
    {
      id: 'app-902',
      propertyId: 'prop-109',
      propertyTitle: 'Magsaysay Avenue 2BR Boardinghouse',
      applicantName: 'Patricia Lim',
      moveInDate: '2027-01-05',
      termMonths: 12,
      monthlyRent: 10000,
      status: 'Pending',
      submittedAt: '2026-11-24'
    }
  ],
  payments: [
    {
      id: 'pay-501',
      leaseId: 'lease-2026-01',
      propertyTitle: 'Francia Riverside 1BR Apartment',
      period: 'December 2026 Rent',
      dueDate: '2026-12-01',
      amount: 11500,
      method: '-',
      status: 'Upcoming'
    },
    {
      id: 'pay-500',
      leaseId: 'lease-2026-01',
      propertyTitle: 'Francia Riverside 1BR Apartment',
      period: 'November 2026 Rent',
      dueDate: '2026-11-01',
      amount: 11500,
      method: 'GCash',
      status: 'Paid'
    },
    {
      id: 'pay-499',
      leaseId: 'lease-2026-01',
      propertyTitle: 'Francia Riverside 1BR Apartment',
      period: 'October 2026 Rent',
      dueDate: '2026-10-01',
      amount: 11500,
      method: 'BPI Online',
      status: 'Paid'
    }
  ],
  threads: [
    {
      id: 'thread-1',
      participant: 'Lourdes Mendoza',
      roleLabel: 'Verified Landlord',
      propertyId: 'prop-107',
      propertyTitle: 'Francia Riverside 1BR Apartment',
      unread: 1,
      messages: [
        { sender: 'them', text: 'Hi Alex! Just checking in, let me know if the AC cleaning schedule works for Saturday morning.', time: '10:15 AM' },
        { sender: 'me', text: 'Hi Ms. Lourdes! Saturday at 10 AM works great for me.', time: '10:22 AM' },
        { sender: 'them', text: 'Perfect, I have booked the technician for the Francia unit.', time: '10:25 AM' }
      ]
    },
    {
      id: 'thread-2',
      participant: 'Ramon Alcala',
      roleLabel: 'Verified Landlord',
      propertyId: 'prop-108',
      propertyTitle: 'Liboton Modern Cozy Studio',
      unread: 0,
      messages: [
        { sender: 'me', text: 'Hello! Is the Liboton studio still available for a December 15 move-in?', time: 'Yesterday' },
        { sender: 'them', text: 'Yes it is! I received your application on LeaseBilis and am reviewing your documents now.', time: 'Yesterday' }
      ]
    }
  ]
};