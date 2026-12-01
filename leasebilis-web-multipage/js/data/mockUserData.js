export const initialUserData = {
  currentUser: {
    name: 'Alex Rivera',
    email: 'alex.rivera@leasebilis.ph',
    role: 'tenant',
    isAuthenticated: true
  },
  favorites: ['prop-101', 'prop-104'],
  leases: [
    {
      id: 'lease-2026-01',
      propertyId: 'prop-101',
      propertyTitle: 'Greenbelt Parkview 1BR Suite',
      landlordName: 'Elena Santos',
      monthlyRent: 28000,
      startDate: '2026-06-01',
      endDate: '2027-05-31',
      nextDueDate: '2026-12-01',
      status: 'Active'
    }
  ],
  applications: [
    {
      id: 'app-901',
      propertyId: 'prop-102',
      propertyTitle: 'High Street South Modern Studio',
      applicantName: 'Alex Rivera',
      moveInDate: '2026-12-15',
      termMonths: 12,
      monthlyRent: 23500,
      status: 'Under Review',
      submittedAt: '2026-11-22'
    },
    {
      id: 'app-902',
      propertyId: 'prop-105',
      propertyTitle: 'Ortigas Center Executive Loft',
      applicantName: 'Patricia Lim',
      moveInDate: '2027-01-05',
      termMonths: 12,
      monthlyRent: 31000,
      status: 'Pending',
      submittedAt: '2026-11-24'
    }
  ],
  payments: [
    {
      id: 'pay-501',
      leaseId: 'lease-2026-01',
      propertyTitle: 'Greenbelt Parkview 1BR Suite',
      period: 'December 2026 Rent',
      dueDate: '2026-12-01',
      amount: 28000,
      method: '—',
      status: 'Upcoming'
    },
    {
      id: 'pay-500',
      leaseId: 'lease-2026-01',
      propertyTitle: 'Greenbelt Parkview 1BR Suite',
      period: 'November 2026 Rent',
      dueDate: '2026-11-01',
      amount: 28000,
      method: 'GCash',
      status: 'Paid'
    },
    {
      id: 'pay-499',
      leaseId: 'lease-2026-01',
      propertyTitle: 'Greenbelt Parkview 1BR Suite',
      period: 'October 2026 Rent',
      dueDate: '2026-10-01',
      amount: 28000,
      method: 'BPI Online',
      status: 'Paid'
    }
  ],
  threads: [
    {
      id: 'thread-1',
      participant: 'Elena Santos',
      roleLabel: 'Verified Landlord',
      propertyId: 'prop-101',
      propertyTitle: 'Greenbelt Parkview 1BR Suite',
      unread: 1,
      messages: [
        { sender: 'them', text: 'Hi Alex! Just checking in—let me know if the AC cleaning schedule works for Saturday morning.', time: '10:15 AM' },
        { sender: 'me', text: 'Hi Ms. Elena! Saturday at 10 AM works great for me.', time: '10:22 AM' },
        { sender: 'them', text: 'Perfect, I have booked the technician and notified building admin.', time: '10:25 AM' }
      ]
    },
    {
      id: 'thread-2',
      participant: 'Marco Reyes',
      roleLabel: 'Verified Landlord',
      propertyId: 'prop-102',
      propertyTitle: 'High Street South Modern Studio',
      unread: 0,
      messages: [
        { sender: 'me', text: 'Hello! Is the studio still available for a December 15 move-in?', time: 'Yesterday' },
        { sender: 'them', text: 'Yes it is! I received your application on LeaseBilis and am reviewing your documents now.', time: 'Yesterday' }
      ]
    }
  ]
};
