const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const { connectDB } = require('./config/db');
const User = require('./models/User');
const Route = require('./models/Route');
const Pool = require('./models/Pool');
const Chat = require('./models/Chat');
const Message = require('./models/Message');
const RideHistory = require('./models/RideHistory');
const KarmaTransaction = require('./models/KarmaTransaction');
const EmergencyAlert = require('./models/EmergencyAlert');
const Notification = require('./models/Notification');
const { writeStore } = require('./utils/storage');

async function seedData(options = {}) {
  const { disconnectOnFinish = false } = options;
  if (mongoose.connection.readyState !== 1) { try { await connectDB(); } catch(e){} }
  console.log('Seeding Beeline BMSCE Demo Data (14 Pools, 6 Corridors, 6 Students)...');

  const salt = await bcrypt.genSalt(10);
  const commonPasswordHash = await bcrypt.hash('password123', salt);

  const demoStudents = [
    {
      _id: '672000000000000000000001',
      name: 'Dhanush Pai',
      email: 'dhanush@bmsce.ac.in',
      passwordHash: commonPasswordHash,
      college: 'BMS College of Engineering',
      isVerified: true,
      verificationStatus: 'verified',
      gender: 'male',
      profileImage: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      karmaScore: 5.0,
      totalSavings: 420,
      totalRides: 7,
      trustedContacts: [
        { name: 'Dr. Pai (Father)', phone: '+91 98450 12345', relationship: 'Father' },
        { name: 'Rohan (BMSCE Hostel)', phone: '+91 97410 56789', relationship: 'Roommate' }
      ]
    },
    {
      _id: '672000000000000000000002',
      name: 'Aisha Khan',
      email: 'aisha@bmsce.ac.in',
      passwordHash: commonPasswordHash,
      college: 'BMS College of Engineering',
      isVerified: true,
      verificationStatus: 'verified',
      gender: 'female',
      profileImage: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150',
      karmaScore: 5.0,
      totalSavings: 580,
      totalRides: 11,
      trustedContacts: [
        { name: 'Nasreen Khan (Mother)', phone: '+91 98800 23456', relationship: 'Mother' }
      ]
    },
    {
      _id: '672000000000000000000003',
      name: 'Sneha Rao',
      email: 'sneha@bmsce.ac.in',
      passwordHash: commonPasswordHash,
      college: 'BMS College of Engineering',
      isVerified: true,
      verificationStatus: 'verified',
      gender: 'female',
      profileImage: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150',
      karmaScore: 5.0,
      totalSavings: 310,
      totalRides: 5,
      trustedContacts: [
        { name: 'Suresh Rao', phone: '+91 94480 34567', relationship: 'Father' }
      ]
    },
    {
      _id: '672000000000000000000004',
      name: 'Rahul Verma',
      email: 'rahul@bmsce.ac.in',
      passwordHash: commonPasswordHash,
      college: 'BMS College of Engineering',
      isVerified: true,
      verificationStatus: 'verified',
      gender: 'male',
      profileImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      karmaScore: 4.9,
      totalSavings: 650,
      totalRides: 14,
      trustedContacts: []
    },
    {
      _id: '672000000000000000000005',
      name: 'Arjun Nair',
      email: 'arjun@bmsce.ac.in',
      passwordHash: commonPasswordHash,
      college: 'BMS College of Engineering',
      isVerified: true,
      verificationStatus: 'verified',
      gender: 'male',
      profileImage: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
      karmaScore: 4.8,
      totalSavings: 280,
      totalRides: 6,
      trustedContacts: []
    },
    {
      _id: '672000000000000000000006',
      name: 'Meera Krishnan',
      email: 'meera@bmsce.ac.in',
      passwordHash: commonPasswordHash,
      college: 'BMS College of Engineering',
      isVerified: true,
      verificationStatus: 'verified',
      gender: 'female',
      profileImage: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
      karmaScore: 5.0,
      totalSavings: 440,
      totalRides: 8,
      trustedContacts: []
    },
    {
      _id: '672000000000000000000007',
      name: 'Varun Sharma',
      email: 'varun@bmsce.ac.in',
      passwordHash: commonPasswordHash,
      college: 'BMS College of Engineering',
      isVerified: true,
      verificationStatus: 'verified',
      gender: 'male',
      profileImage: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150',
      karmaScore: 4.9,
      totalSavings: 350,
      totalRides: 9,
      trustedContacts: []
    },
    {
      _id: '672000000000000000000099',
      name: 'Campus Admin',
      email: 'admin@bmsce.ac.in',
      passwordHash: commonPasswordHash,
      college: 'BMS College of Engineering',
      isVerified: true,
      verificationStatus: 'verified',
      gender: 'male',
      role: 'admin',
      isBanned: false,
      profileImage: '',
      karmaScore: 5.0,
      totalSavings: 0,
      totalRides: 0,
      trustedContacts: []
    }
  ];

  const demoRoutes = [
    {
      _id: '672100000000000000000001',
      routeName: 'National College Metro → BMSCE Campus',
      startingPoint: 'National College Metro',
      destination: 'BMSCE Campus',
      estimatedFare: 120,
      isActive: true,
      isTemporary: false
    },
    {
      _id: '672100000000000000000002',
      routeName: 'Majestic → BMSCE Campus',
      startingPoint: 'Majestic',
      destination: 'BMSCE Campus',
      estimatedFare: 160,
      isActive: true,
      isTemporary: false
    },
    {
      _id: '672100000000000000000003',
      routeName: 'Shivajinagar → BMSCE Campus',
      startingPoint: 'Shivajinagar',
      destination: 'BMSCE Campus',
      estimatedFare: 150,
      isActive: true,
      isTemporary: false
    },
    {
      _id: '672100000000000000000004',
      routeName: 'Silk Board Metro → BMSCE Campus',
      startingPoint: 'Silk Board Metro',
      destination: 'BMSCE Campus',
      estimatedFare: 180,
      isActive: true,
      isTemporary: false
    },
    {
      _id: '672100000000000000000005',
      routeName: 'JP Nagar Metro → BMSCE Campus',
      startingPoint: 'JP Nagar Metro',
      destination: 'BMSCE Campus',
      estimatedFare: 130,
      isActive: true,
      isTemporary: false
    },
    {
      _id: '672100000000000000000006',
      routeName: 'Yelachenahalli Metro → BMSCE Campus',
      startingPoint: 'Yelachenahalli Metro',
      destination: 'BMSCE Campus',
      estimatedFare: 140,
      isActive: true,
      isTemporary: false
    }
  ];

  const now = new Date();
  const future = (mins) => new Date(now.getTime() + mins * 60 * 1000);

  // 14 Demonstration Pools (Active across all 6 campus corridors)
  const demoPools = [
    // Pool 1: National College Metro
    {
      _id: '672200000000000000000001',
      routeId: '672100000000000000000001',
      creatorId: '672000000000000000000002',
      participants: [
        {
          userId: '672000000000000000000002',
          name: 'Aisha Khan',
          profileImage: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150',
          joinedAt: new Date(now.getTime() - 5 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Pillar 45', appearanceTags: ['Red Bag', 'Black Glasses'], customDescription: 'Standing next to ticket machine' }
        },
        {
          userId: '672000000000000000000004',
          name: 'Rahul Verma',
          profileImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
          joinedAt: new Date(now.getTime() - 2 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Pillar 45', appearanceTags: ['Blue Jacket', 'Black Backpack'], customDescription: 'Near the escalator entrance' }
        }
      ],
      pickupLocation: 'National College Metro (Pillar 45)',
      departureTime: future(7),
      capacity: 4,
      maxCapacity: 4,
      womenOnly: false,
      estimatedTotalFare: 120,
      estimatedFarePerPerson: 60,
      status: 'open',
      expiresAt: future(27),
      feedbacks: []
    },

    // Pool 2: National College Metro (Women-Only)
    {
      _id: '672200000000000000000002',
      routeId: '672100000000000000000001',
      creatorId: '672000000000000000000003',
      participants: [
        {
          userId: '672000000000000000000003',
          name: 'Sneha Rao',
          profileImage: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150',
          joinedAt: new Date(now.getTime() - 8 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Pillar 44', appearanceTags: ['White Hoodie', 'Yellow Umbrella'], customDescription: 'Near exit stairs' }
        }
      ],
      pickupLocation: 'National College Metro (Pillar 44)',
      departureTime: future(12),
      capacity: 4,
      maxCapacity: 4,
      womenOnly: true,
      estimatedTotalFare: 120,
      estimatedFarePerPerson: 120,
      status: 'open',
      expiresAt: future(32),
      feedbacks: []
    },

    // Pool 3: Majestic
    {
      _id: '672200000000000000000003',
      routeId: '672100000000000000000002',
      creatorId: '672000000000000000000005',
      participants: [
        {
          userId: '672000000000000000000005',
          name: 'Arjun Nair',
          profileImage: '',
          joinedAt: new Date(now.getTime() - 10 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Bus Bay 3', appearanceTags: ['Grey Polo', 'Blue Cap'], customDescription: 'Opposite BMTC pass counter' }
        },
        {
          userId: '672000000000000000000004',
          name: 'Rahul Verma',
          profileImage: '',
          joinedAt: new Date(now.getTime() - 4 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Bus Bay 3', appearanceTags: ['Blue Jacket'], customDescription: '' }
        },
        {
          userId: '672000000000000000000007',
          name: 'Varun Sharma',
          profileImage: '',
          joinedAt: new Date(now.getTime() - 1 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Bus Bay 3', appearanceTags: ['Black Backpack'], customDescription: 'Waiting at the pillar' }
        }
      ],
      pickupLocation: 'Majestic Metro Station (Gate 1)',
      departureTime: future(4),
      capacity: 4,
      maxCapacity: 4,
      womenOnly: false,
      estimatedTotalFare: 160,
      estimatedFarePerPerson: 53,
      status: 'open',
      expiresAt: future(24),
      feedbacks: []
    },

    // Pool 4: National College Metro (Fast Departing)
    {
      _id: '672200000000000000000011',
      routeId: '672100000000000000000001',
      creatorId: '672000000000000000000002',
      participants: [
        {
          userId: '672000000000000000000002',
          name: 'Aisha Khan',
          joinedAt: new Date(now.getTime() - 4 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Pillar 46', appearanceTags: ['Red Bag', 'Black Glasses'], customDescription: 'Standing near the ticket counter' }
        },
        {
          userId: '672000000000000000000007',
          name: 'Varun Sharma',
          joinedAt: new Date(now.getTime() - 2 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Pillar 46', appearanceTags: ['Blue Backpack'], customDescription: 'Beside the stairs' }
        },
        {
          userId: '672000000000000000000004',
          name: 'Rahul Verma',
          joinedAt: new Date(now.getTime() - 1 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Pillar 46', appearanceTags: ['Grey Hoodie'], customDescription: '' }
        }
      ],
      pickupLocation: 'National College Metro (Pillar 46)',
      departureTime: future(3),
      capacity: 4,
      maxCapacity: 4,
      womenOnly: false,
      estimatedTotalFare: 120,
      estimatedFarePerPerson: 40,
      status: 'open',
      expiresAt: future(23),
      feedbacks: []
    },

    // Pool 5: National College Metro (Women-Only 8 mins)
    {
      _id: '672200000000000000000012',
      routeId: '672100000000000000000001',
      creatorId: '672000000000000000000003',
      participants: [
        {
          userId: '672000000000000000000003',
          name: 'Sneha Rao',
          joinedAt: new Date(now.getTime() - 3 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Pillar 43', appearanceTags: ['White Kurti', 'Red Umbrella'], customDescription: 'Waiting at Exit A' }
        },
        {
          userId: '672000000000000000000006',
          name: 'Meera Krishnan',
          joinedAt: new Date(now.getTime() - 1 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Pillar 43', appearanceTags: ['Yellow Bag'], customDescription: 'Near smart card recharge counter' }
        }
      ],
      pickupLocation: 'National College Metro (Pillar 43)',
      departureTime: future(8),
      capacity: 4,
      maxCapacity: 4,
      womenOnly: true,
      estimatedTotalFare: 120,
      estimatedFarePerPerson: 60,
      status: 'open',
      expiresAt: future(28),
      feedbacks: []
    },

    // Pool 6: Majestic Metro Station (Bus Bay 4)
    {
      _id: '672200000000000000000013',
      routeId: '672100000000000000000002',
      creatorId: '672000000000000000000005',
      participants: [
        {
          userId: '672000000000000000000005',
          name: 'Arjun Nair',
          joinedAt: new Date(now.getTime() - 6 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Bus Bay 4', appearanceTags: ['Black Hoodie', 'Black Backpack'], customDescription: 'Near BMTC pass counter' }
        },
        {
          userId: '672000000000000000000004',
          name: 'Rahul Verma',
          joinedAt: new Date(now.getTime() - 2 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Bus Bay 4', appearanceTags: ['Blue Jacket'], customDescription: '' }
        }
      ],
      pickupLocation: 'Majestic Metro Station (Bus Bay 4)',
      departureTime: future(6),
      capacity: 4,
      maxCapacity: 4,
      womenOnly: false,
      estimatedTotalFare: 160,
      estimatedFarePerPerson: 80,
      status: 'open',
      expiresAt: future(26),
      feedbacks: []
    },

    // Pool 7: Majestic Metro (Gate 2)
    {
      _id: '672200000000000000000014',
      routeId: '672100000000000000000002',
      creatorId: '672000000000000000000002',
      participants: [
        {
          userId: '672000000000000000000002',
          name: 'Aisha Khan',
          joinedAt: new Date(now.getTime() - 5 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Metro Gate 2', appearanceTags: ['Navy Blue Jacket'], customDescription: 'Under the metro skywalk' }
        },
        {
          userId: '672000000000000000000007',
          name: 'Varun Sharma',
          joinedAt: new Date(now.getTime() - 3 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Metro Gate 2', appearanceTags: ['Black Backpack'], customDescription: 'Beside security gate' }
        }
      ],
      pickupLocation: 'Majestic Metro (Gate 2 Skywalk)',
      departureTime: future(10),
      capacity: 4,
      maxCapacity: 4,
      womenOnly: false,
      estimatedTotalFare: 160,
      estimatedFarePerPerson: 80,
      status: 'open',
      expiresAt: future(30),
      feedbacks: []
    },

    // Pool 8: Shivajinagar Bus Terminus
    {
      _id: '672200000000000000000015',
      routeId: '672100000000000000000003',
      creatorId: '672000000000000000000007',
      participants: [
        {
          userId: '672000000000000000000007',
          name: 'Varun Sharma',
          joinedAt: new Date(now.getTime() - 5 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Shivajinagar Bus Stand Clock Tower', appearanceTags: ['Black Backpack', 'White Shirt'], customDescription: 'Under the clock tower' }
        },
        {
          userId: '672000000000000000000005',
          name: 'Arjun Nair',
          joinedAt: new Date(now.getTime() - 2 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Shivajinagar Bus Stand Clock Tower', appearanceTags: ['Blue Cap'], customDescription: 'Next to newspaper stand' }
        }
      ],
      pickupLocation: 'Shivajinagar Bus Stand (Clock Tower)',
      departureTime: future(5),
      capacity: 4,
      maxCapacity: 4,
      womenOnly: false,
      estimatedTotalFare: 150,
      estimatedFarePerPerson: 75,
      status: 'open',
      expiresAt: future(25),
      feedbacks: []
    },

    // Pool 9: Shivajinagar Russell Market (Women-Only)
    {
      _id: '672200000000000000000016',
      routeId: '672100000000000000000003',
      creatorId: '672000000000000000000003',
      participants: [
        {
          userId: '672000000000000000000003',
          name: 'Sneha Rao',
          joinedAt: new Date(now.getTime() - 4 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Russell Market Auto Stand', appearanceTags: ['Pink Tote Bag', 'White Kurti'], customDescription: 'Standing beside main entrance' }
        },
        {
          userId: '672000000000000000000002',
          name: 'Aisha Khan',
          joinedAt: new Date(now.getTime() - 1 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Russell Market Auto Stand', appearanceTags: ['Red Bag'], customDescription: 'Holding umbrella' }
        }
      ],
      pickupLocation: 'Russell Market Auto Stand',
      departureTime: future(8),
      capacity: 4,
      maxCapacity: 4,
      womenOnly: true,
      estimatedTotalFare: 150,
      estimatedFarePerPerson: 75,
      status: 'open',
      expiresAt: future(28),
      feedbacks: []
    },

    // Pool 10: Silk Board Central Silk Board
    {
      _id: '672200000000000000000017',
      routeId: '672100000000000000000004',
      creatorId: '672000000000000000000004',
      participants: [
        {
          userId: '672000000000000000000004',
          name: 'Rahul Verma',
          joinedAt: new Date(now.getTime() - 5 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Central Silk Board Flyover Pillar 12', appearanceTags: ['Grey Hoodie'], customDescription: 'Under the flyover bus shelter' }
        },
        {
          userId: '672000000000000000000005',
          name: 'Arjun Nair',
          joinedAt: new Date(now.getTime() - 2 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Central Silk Board Flyover Pillar 12', appearanceTags: ['Black Backpack'], customDescription: 'Near tea stall' }
        }
      ],
      pickupLocation: 'Central Silk Board Junction (Pillar 12)',
      departureTime: future(5),
      capacity: 4,
      maxCapacity: 4,
      womenOnly: false,
      estimatedTotalFare: 180,
      estimatedFarePerPerson: 90,
      status: 'open',
      expiresAt: future(25),
      feedbacks: []
    },

    // Pool 11: Silk Board Madiwala Lake Road
    {
      _id: '672200000000000000000018',
      routeId: '672100000000000000000004',
      creatorId: '672000000000000000000007',
      participants: [
        {
          userId: '672000000000000000000007',
          name: 'Varun Sharma',
          joinedAt: new Date(now.getTime() - 7 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Madiwala Lake Road Auto Point', appearanceTags: ['Black Backpack'], customDescription: 'Opposite Total Mall gate' }
        },
        {
          userId: '672000000000000000000004',
          name: 'Rahul Verma',
          joinedAt: new Date(now.getTime() - 3 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Madiwala Lake Road Auto Point', appearanceTags: ['Blue Jacket'], customDescription: '' }
        }
      ],
      pickupLocation: 'Madiwala Lake Road Auto Stand',
      departureTime: future(9),
      capacity: 4,
      maxCapacity: 4,
      womenOnly: false,
      estimatedTotalFare: 180,
      estimatedFarePerPerson: 90,
      status: 'open',
      expiresAt: future(29),
      feedbacks: []
    },

    // Pool 12: JP Nagar Metro (Pillar 102)
    {
      _id: '672200000000000000000019',
      routeId: '672100000000000000000005',
      creatorId: '672000000000000000000003',
      participants: [
        {
          userId: '672000000000000000000003',
          name: 'Sneha Rao',
          joinedAt: new Date(now.getTime() - 4 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Pillar 102 (JP Nagar)', appearanceTags: ['Maroon Backpack', 'White Hoodie'], customDescription: 'Near elevator exit' }
        },
        {
          userId: '672000000000000000000004',
          name: 'Rahul Verma',
          joinedAt: new Date(now.getTime() - 2 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Pillar 102 (JP Nagar)', appearanceTags: ['Blue Jacket'], customDescription: '' }
        }
      ],
      pickupLocation: 'JP Nagar Metro (Pillar 102)',
      departureTime: future(7),
      capacity: 4,
      maxCapacity: 4,
      womenOnly: false,
      estimatedTotalFare: 130,
      estimatedFarePerPerson: 65,
      status: 'open',
      expiresAt: future(27),
      feedbacks: []
    },

    // Pool 13: JP Nagar Sarakki Signal
    {
      _id: '672200000000000000000020',
      routeId: '672100000000000000000005',
      creatorId: '672000000000000000000007',
      participants: [
        {
          userId: '672000000000000000000007',
          name: 'Varun Sharma',
          joinedAt: new Date(now.getTime() - 6 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Sarakki Signal Auto Stand', appearanceTags: ['Black Backpack', 'Denim Jacket'], customDescription: 'Near Nandhini milk parlor' }
        },
        {
          userId: '672000000000000000000005',
          name: 'Arjun Nair',
          joinedAt: new Date(now.getTime() - 4 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Sarakki Signal Auto Stand', appearanceTags: ['Black Hoodie'], customDescription: '' }
        },
        {
          userId: '672000000000000000000002',
          name: 'Aisha Khan',
          joinedAt: new Date(now.getTime() - 1 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Sarakki Signal Auto Stand', appearanceTags: ['Red Bag'], customDescription: 'Just arrived at the curb' }
        }
      ],
      pickupLocation: 'Sarakki Signal Auto Stand',
      departureTime: future(3),
      capacity: 4,
      maxCapacity: 4,
      womenOnly: false,
      estimatedTotalFare: 130,
      estimatedFarePerPerson: 43,
      status: 'open',
      expiresAt: future(23),
      feedbacks: []
    },

    // Pool 14: Yelachenahalli Metro (Women-Only Kanakapura)
    {
      _id: '672200000000000000000021',
      routeId: '672100000000000000000006',
      creatorId: '672000000000000000000006',
      participants: [
        {
          userId: '672000000000000000000006',
          name: 'Meera Krishnan',
          joinedAt: new Date(now.getTime() - 8 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Yelachenahalli Metro Exit B', appearanceTags: ['Green Hoodie', 'Yellow Umbrella'], customDescription: 'Near prepaid auto kiosk' }
        },
        {
          userId: '672000000000000000000003',
          name: 'Sneha Rao',
          joinedAt: new Date(now.getTime() - 3 * 60 * 1000),
          status: 'joined',
          findMe: { meetingLocation: 'Yelachenahalli Metro Exit B', appearanceTags: ['White Kurti'], customDescription: '' }
        }
      ],
      pickupLocation: 'Yelachenahalli Metro (Exit B)',
      departureTime: future(11),
      capacity: 4,
      maxCapacity: 4,
      womenOnly: true,
      estimatedTotalFare: 140,
      estimatedFarePerPerson: 70,
      status: 'open',
      expiresAt: future(31),
      feedbacks: []
    }
  ];

  // Chats and Messages for each pool
  const demoChats = [];
  const demoMessages = [];

  demoPools.forEach((p, idx) => {
    const chatId = `6723000000000000000000${String(idx + 1).padStart(2, '0')}`;
    demoChats.push({
      _id: chatId,
      poolId: p._id,
      participants: p.participants.map(m => m.userId),
      status: 'active',
      expiresAt: p.expiresAt,
      createdAt: new Date(now.getTime() - 5 * 60 * 1000)
    });

    demoMessages.push({
      _id: `6724000000000000000000${String(idx + 1).padStart(2, '0')}`,
      chatId: chatId,
      senderName: 'Beeline System',
      content: `Active pool formed for ${p.pickupLocation}. Coordinate meeting spot here!`,
      messageType: 'system',
      timestamp: new Date(now.getTime() - 4 * 60 * 1000)
    });
  });

  const demoRideHistories = [
    {
      _id: '672500000000000000000001',
      userId: '672000000000000000000001',
      routeId: '672100000000000000000001',
      routeName: 'National College Metro → BMSCE Campus',
      poolId: '672200000000000000000001',
      participants: [
        { name: 'Dhanush Pai' },
        { name: 'Rahul Verma' },
        { name: 'Arjun Nair' },
        { name: 'Aisha Khan' }
      ],
      estimatedTotalFare: 120,
      estimatedIndividualFare: 30,
      estimatedIndividualSaving: 90,
      status: 'completed',
      completedAt: new Date(now.getTime() - 26 * 60 * 60 * 1000)
    },
    {
      _id: '672500000000000000000002',
      userId: '672000000000000000000001',
      routeId: '672100000000000000000002',
      routeName: 'Majestic → BMSCE Campus',
      poolId: '672200000000000000000003',
      participants: [
        { name: 'Dhanush Pai' },
        { name: 'Aisha Khan' },
        { name: 'Sneha Rao' }
      ],
      estimatedTotalFare: 160,
      estimatedIndividualFare: 53,
      estimatedIndividualSaving: 107,
      status: 'completed',
      completedAt: new Date(now.getTime() - 50 * 60 * 60 * 1000)
    }
  ];

  const demoKarmaTransactions = [
    {
      _id: '672600000000000000000001',
      userId: '672000000000000000000001',
      transactionType: 'initial_grant',
      pointsChange: 5.0,
      reason: 'Welcome bonus on BMSCE email verification',
      status: 'approved',
      createdAt: new Date(now.getTime() - 72 * 60 * 60 * 1000)
    },
    {
      _id: '672600000000000000000002',
      userId: '672000000000000000000001',
      transactionType: 'ride_completed',
      pointsChange: 0.2,
      reason: 'Completed shared ride on National College Metro route',
      status: 'approved',
      createdAt: new Date(now.getTime() - 26 * 60 * 60 * 1000)
    }
  ];

  // Write to local persistence store file
  const fullStore = {
    users: demoStudents,
    routes: demoRoutes,
    pools: demoPools,
    chats: demoChats,
    messages: demoMessages,
    rideHistories: demoRideHistories,
    karmaTransactions: demoKarmaTransactions,
    notifications: [],
    emergencyAlerts: []
  };

  writeStore(fullStore);
  console.log(`✓ 14 demo pools & store written to data/beeline_store.json`);

  // If MongoDB is connected, also seed Mongoose database
  if (mongoose.connection.readyState === 1) {
    try {
      await User.deleteMany({});
      await Route.deleteMany({});
      await Pool.deleteMany({});
      await Chat.deleteMany({});
      await Message.deleteMany({});
      await RideHistory.deleteMany({});
      await KarmaTransaction.deleteMany({});
      await EmergencyAlert.deleteMany({});
      await Notification.deleteMany({});

      await User.insertMany(demoStudents);
      await Route.insertMany(demoRoutes);
      await Pool.insertMany(demoPools);
      await Chat.insertMany(demoChats);
      await Message.insertMany(demoMessages);
      await RideHistory.insertMany(demoRideHistories);
      await KarmaTransaction.insertMany(demoKarmaTransactions);

      console.log('✓ MongoDB collections populated successfully with 14 demo pools.');
      if (disconnectOnFinish) {
        await mongoose.disconnect();
      }
    } catch (e) {
      console.warn('MongoDB seed warning:', e.message);
    }
  }

  console.log('Seed completed successfully.');
}

if (require.main === module) {
  seedData({ disconnectOnFinish: true }).then(() => process.exit(0)).catch(err => {
    console.error('Seed error:', err);
    process.exit(1);
  });
}

module.exports = seedData;
