const fs = require('fs');
const path = require('path');

const dataFilePath = path.join(__dirname, 'data', 'beeline_store.json');
const store = JSON.parse(fs.readFileSync(dataFilePath, 'utf8'));

const now = new Date();

function futureDate(minutes) {
  return new Date(now.getTime() + minutes * 60 * 1000).toISOString();
}

const newTenPools = [
  // 1. National College Metro (Fast Departing 3 mins)
  {
    _id: '672200000000000000000011',
    routeId: '672100000000000000000001', // National College
    creatorId: '672000000000000000000002', // Aisha
    participants: [
      {
        userId: '672000000000000000000002',
        name: 'Aisha Khan',
        joinedAt: new Date(now.getTime() - 4 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Pillar 46', appearanceTags: ['Red Bag', 'Black Glasses'], customDescription: 'Standing near the ticket counter' }
      },
      {
        userId: '672000000000000000000001',
        name: 'Dhanush Pai',
        joinedAt: new Date(now.getTime() - 2 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Pillar 46', appearanceTags: ['Blue Backpack'], customDescription: 'Beside the stairs' }
      },
      {
        userId: '672000000000000000000004',
        name: 'Rahul Verma',
        joinedAt: new Date(now.getTime() - 1 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Pillar 46', appearanceTags: ['Grey Hoodie'], customDescription: '' }
      }
    ],
    pickupLocation: 'National College Metro (Pillar 46)',
    departureTime: futureDate(3),
    capacity: 4,
    womenOnly: false,
    estimatedTotalFare: 120,
    estimatedFarePerPerson: 40,
    status: 'waiting',
    expiresAt: futureDate(23),
    createdAt: new Date().toISOString()
  },

  // 2. National College Metro (Women-Only 8 mins)
  {
    _id: '672200000000000000000012',
    routeId: '672100000000000000000001',
    creatorId: '672000000000000000000003', // Sneha
    participants: [
      {
        userId: '672000000000000000000003',
        name: 'Sneha Rao',
        joinedAt: new Date(now.getTime() - 3 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Pillar 43', appearanceTags: ['White Kurti', 'Red Umbrella'], customDescription: 'Waiting at Exit A' }
      },
      {
        userId: '672000000000000000000006',
        name: 'Meera Krishnan',
        joinedAt: new Date(now.getTime() - 1 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Pillar 43', appearanceTags: ['Yellow Bag'], customDescription: 'Near smart card recharge counter' }
      }
    ],
    pickupLocation: 'National College Metro (Pillar 43)',
    departureTime: futureDate(8),
    capacity: 4,
    womenOnly: true,
    estimatedTotalFare: 120,
    estimatedFarePerPerson: 60,
    status: 'waiting',
    expiresAt: futureDate(28),
    createdAt: new Date().toISOString()
  },

  // 3. Majestic → BMSCE Campus (Bus Bay 4)
  {
    _id: '672200000000000000000013',
    routeId: '672100000000000000000002',
    creatorId: '672000000000000000000005', // Arjun
    participants: [
      {
        userId: '672000000000000000000005',
        name: 'Arjun Nair',
        joinedAt: new Date(now.getTime() - 6 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Bus Bay 4', appearanceTags: ['Black Hoodie', 'Black Backpack'], customDescription: 'Near BMTC pass counter' }
      },
      {
        userId: '672000000000000000000004',
        name: 'Rahul Verma',
        joinedAt: new Date(now.getTime() - 2 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Bus Bay 4', appearanceTags: ['Blue Jacket'], customDescription: '' }
      }
    ],
    pickupLocation: 'Majestic Metro Station (Bus Bay 4)',
    departureTime: futureDate(6),
    capacity: 4,
    womenOnly: false,
    estimatedTotalFare: 160,
    estimatedFarePerPerson: 80,
    status: 'waiting',
    expiresAt: futureDate(26),
    createdAt: new Date().toISOString()
  },

  // 4. Majestic → BMSCE Campus (Near Gate 2)
  {
    _id: '672200000000000000000014',
    routeId: '672100000000000000000002',
    creatorId: '672000000000000000000002',
    participants: [
      {
        userId: '672000000000000000000002',
        name: 'Aisha Khan',
        joinedAt: new Date(now.getTime() - 5 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Metro Gate 2', appearanceTags: ['Navy Blue Jacket'], customDescription: 'Under the metro skywalk' }
      },
      {
        userId: '672000000000000000000001',
        name: 'Dhanush Pai',
        joinedAt: new Date(now.getTime() - 3 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Metro Gate 2', appearanceTags: ['Black Backpack'], customDescription: 'At the auto stand line' }
      },
      {
        userId: '672000000000000000000006',
        name: 'Meera Krishnan',
        joinedAt: new Date(now.getTime() - 1 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Metro Gate 2', appearanceTags: ['Spectacles'], customDescription: '' }
      }
    ],
    pickupLocation: 'Majestic Station (Gate 2 Auto Line)',
    departureTime: futureDate(4),
    capacity: 4,
    womenOnly: false,
    estimatedTotalFare: 160,
    estimatedFarePerPerson: 53,
    status: 'waiting',
    expiresAt: futureDate(24),
    createdAt: new Date().toISOString()
  },

  // 5. Shivajinagar → BMSCE Campus (Russell Market Stand)
  {
    _id: '672200000000000000000015',
    routeId: '672100000000000000000003',
    creatorId: '672000000000000000000005',
    participants: [
      {
        userId: '672000000000000000000005',
        name: 'Arjun Nair',
        joinedAt: new Date(now.getTime() - 3 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Russell Market Auto Stand', appearanceTags: ['Grey Polo', 'Spectacles'], customDescription: 'Near the flower stall' }
      }
    ],
    pickupLocation: 'Shivajinagar (Russell Market Stand)',
    departureTime: futureDate(10),
    capacity: 4,
    womenOnly: false,
    estimatedTotalFare: 150,
    estimatedFarePerPerson: 150,
    status: 'waiting',
    expiresAt: futureDate(30),
    createdAt: new Date().toISOString()
  },

  // 6. Shivajinagar → BMSCE Campus (Women-Only)
  {
    _id: '672200000000000000000016',
    routeId: '672100000000000000000003',
    creatorId: '672000000000000000000003',
    participants: [
      {
        userId: '672000000000000000000003',
        name: 'Sneha Rao',
        joinedAt: new Date(now.getTime() - 7 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Shivajinagar Bus Station Gate 1', appearanceTags: ['Yellow Scarf', 'White Bag'], customDescription: 'Opposite traffic kiosk' }
      },
      {
        userId: '672000000000000000000006',
        name: 'Meera Krishnan',
        joinedAt: new Date(now.getTime() - 2 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Shivajinagar Bus Station Gate 1', appearanceTags: ['Blue Denim'], customDescription: '' }
      }
    ],
    pickupLocation: 'Shivajinagar Bus Station (Gate 1)',
    departureTime: futureDate(12),
    capacity: 4,
    womenOnly: true,
    estimatedTotalFare: 150,
    estimatedFarePerPerson: 75,
    status: 'waiting',
    expiresAt: futureDate(32),
    createdAt: new Date().toISOString()
  },

  // 7. Silk Board Metro → BMSCE Campus
  {
    _id: '672200000000000000000017',
    routeId: '672100000000000000000004',
    creatorId: '672000000000000000000004',
    participants: [
      {
        userId: '672000000000000000000004',
        name: 'Rahul Verma',
        joinedAt: new Date(now.getTime() - 5 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Pillar 18 (Silk Board Junction)', appearanceTags: ['Black Cap', 'Laptop Bag'], customDescription: 'Under the flyover pillar' }
      },
      {
        userId: '672000000000000000000002',
        name: 'Aisha Khan',
        joinedAt: new Date(now.getTime() - 3 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Pillar 18 (Silk Board Junction)', appearanceTags: ['Red Bag'], customDescription: '' }
      },
      {
        userId: '672000000000000000000001',
        name: 'Dhanush Pai',
        joinedAt: new Date(now.getTime() - 1 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Pillar 18 (Silk Board Junction)', appearanceTags: ['White Shirt'], customDescription: 'Next to Chai point' }
      }
    ],
    pickupLocation: 'Silk Board Junction (Pillar 18)',
    departureTime: futureDate(5),
    capacity: 4,
    womenOnly: false,
    estimatedTotalFare: 180,
    estimatedFarePerPerson: 60,
    status: 'waiting',
    expiresAt: futureDate(25),
    createdAt: new Date().toISOString()
  },

  // 8. Silk Board Metro → BMSCE Campus
  {
    _id: '672200000000000000000018',
    routeId: '672100000000000000000004',
    creatorId: '672000000000000000000005',
    participants: [
      {
        userId: '672000000000000000000005',
        name: 'Arjun Nair',
        joinedAt: new Date(now.getTime() - 2 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Silk Board Metro Gate 2', appearanceTags: ['Grey Polo'], customDescription: 'Near tea stall' }
      },
      {
        userId: '672000000000000000000006',
        name: 'Meera Krishnan',
        joinedAt: new Date(now.getTime() - 1 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Silk Board Metro Gate 2', appearanceTags: ['Green Backpack'], customDescription: '' }
      }
    ],
    pickupLocation: 'Silk Board Metro Station (Gate 2)',
    departureTime: futureDate(9),
    capacity: 4,
    womenOnly: false,
    estimatedTotalFare: 180,
    estimatedFarePerPerson: 90,
    status: 'waiting',
    expiresAt: futureDate(29),
    createdAt: new Date().toISOString()
  },

  // 9. JP Nagar Metro → BMSCE Campus (Pillar 102)
  {
    _id: '672200000000000000000019',
    routeId: '672100000000000000000005',
    creatorId: '672000000000000000000003',
    participants: [
      {
        userId: '672000000000000000000003',
        name: 'Sneha Rao',
        joinedAt: new Date(now.getTime() - 4 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Pillar 102 (JP Nagar)', appearanceTags: ['Maroon Backpack', 'White Hoodie'], customDescription: 'Near elevator exit' }
      },
      {
        userId: '672000000000000000000004',
        name: 'Rahul Verma',
        joinedAt: new Date(now.getTime() - 2 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Pillar 102 (JP Nagar)', appearanceTags: ['Blue Jacket'], customDescription: '' }
      }
    ],
    pickupLocation: 'JP Nagar Metro (Pillar 102)',
    departureTime: futureDate(7),
    capacity: 4,
    womenOnly: false,
    estimatedTotalFare: 130,
    estimatedFarePerPerson: 65,
    status: 'waiting',
    expiresAt: futureDate(27),
    createdAt: new Date().toISOString()
  },

  // 10. JP Nagar Metro → BMSCE Campus (Sarakki Signal)
  {
    _id: '672200000000000000000020',
    routeId: '672100000000000000000005',
    creatorId: '672000000000000000000001',
    participants: [
      {
        userId: '672000000000000000000001',
        name: 'Dhanush Pai',
        joinedAt: new Date(now.getTime() - 6 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Sarakki Signal Auto Stand', appearanceTags: ['Black Backpack', 'Denim Jacket'], customDescription: 'Near Nandhini milk parlor' }
      },
      {
        userId: '672000000000000000000005',
        name: 'Arjun Nair',
        joinedAt: new Date(now.getTime() - 4 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Sarakki Signal Auto Stand', appearanceTags: ['Black Hoodie'], customDescription: '' }
      },
      {
        userId: '672000000000000000000002',
        name: 'Aisha Khan',
        joinedAt: new Date(now.getTime() - 1 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Sarakki Signal Auto Stand', appearanceTags: ['Red Bag'], customDescription: 'Just arrived at the curb' }
      }
    ],
    pickupLocation: 'Sarakki Signal Auto Stand',
    departureTime: futureDate(3),
    capacity: 4,
    womenOnly: false,
    estimatedTotalFare: 130,
    estimatedFarePerPerson: 43,
    status: 'waiting',
    expiresAt: futureDate(23),
    createdAt: new Date().toISOString()
  },

  // 11. Yelachenahalli Metro → BMSCE Campus (Women-Only Kanakapura)
  {
    _id: '672200000000000000000021',
    routeId: '672100000000000000000006',
    creatorId: '672000000000000000000006',
    participants: [
      {
        userId: '672000000000000000000006',
        name: 'Meera Krishnan',
        joinedAt: new Date(now.getTime() - 8 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Yelachenahalli Metro Exit B', appearanceTags: ['Green Hoodie', 'Yellow Umbrella'], customDescription: 'Near prepaid auto kiosk' }
      },
      {
        userId: '672000000000000000000003',
        name: 'Sneha Rao',
        joinedAt: new Date(now.getTime() - 3 * 60 * 1000).toISOString(),
        status: 'joined',
        findMe: { meetingLocation: 'Yelachenahalli Metro Exit B', appearanceTags: ['White Kurti'], customDescription: '' }
      }
    ],
    pickupLocation: 'Yelachenahalli Metro (Exit B)',
    departureTime: futureDate(11),
    capacity: 4,
    womenOnly: true,
    estimatedTotalFare: 140,
    estimatedFarePerPerson: 70,
    status: 'waiting',
    expiresAt: futureDate(31),
    createdAt: new Date().toISOString()
  }
];

// Add each pool and create corresponding chat
newTenPools.forEach(p => {
  store.pools.push(p);
  const chatId = 'c_' + p._id;
  store.chats.push({
    _id: chatId,
    poolId: p._id,
    participants: p.participants.map(m => m.userId),
    status: 'active',
    expiresAt: p.expiresAt,
    createdAt: p.createdAt
  });

  store.messages.push({
    _id: 'm_' + p._id,
    chatId: chatId,
    senderName: 'Beeline System',
    content: `Active pool formed for ${p.pickupLocation}. Departure in ${Math.round((new Date(p.departureTime) - now) / 60000)} mins. Coordinate meeting spot here!`,
    messageType: 'system',
    timestamp: p.createdAt
  });
});

fs.writeFileSync(dataFilePath, JSON.stringify(store, null, 2), 'utf8');
console.log(`✅ Added ${newTenPools.length} demonstration pools! Total pools in database: ${store.pools.length}`);
