export interface RegionPreset {
  country: string;
  states: {
    name: string;
    cities: {
      name: string;
      areas: string[];
    }[];
  }[];
}

export const REGION_PRESETS: RegionPreset[] = [
  {
    country: 'India',
    states: [
      {
        name: 'Telangana',
        cities: [
          {
            name: 'Hyderabad',
            areas: ['Kukatpally', 'Madhapur', 'Gachibowli', 'Banjara Hills', 'Jubilee Hills', 'Secunderabad', 'Kondapur'],
          },
          {
            name: 'Warangal',
            areas: ['Hanamkonda', 'Kazipet', 'Subedari'],
          },
        ],
      },
      {
        name: 'Andhra Pradesh',
        cities: [
          {
            name: 'Visakhapatnam',
            areas: ['MVP Colony', 'Madhurawada', 'Beach Road'],
          },
          {
            name: 'Vijayawada',
            areas: ['Benz Circle', 'MG Road', 'Patamata'],
          },
        ],
      },
      {
        name: 'Karnataka',
        cities: [
          {
            name: 'Bengaluru',
            areas: ['Indiranagar', 'Koramangala', 'HSR Layout', 'Whitefield', 'Jayanagar'],
          },
        ],
      },
      {
        name: 'Maharashtra',
        cities: [
          {
            name: 'Mumbai',
            areas: ['Bandra', 'Andheri', 'Juhu', 'Colaba', 'Powai'],
          },
          {
            name: 'Pune',
            areas: ['Koregaon Park', 'Baner', 'Hinjewadi'],
          },
        ],
      },
      {
        name: 'Delhi NCR',
        cities: [
          {
            name: 'New Delhi',
            areas: ['Hauz Khas', 'Connaught Place', 'Saket', 'Vasant Kunj'],
          },
          {
            name: 'Gurugram',
            areas: ['Cyber Hub', 'DLF Phase 4', 'Golf Course Road'],
          },
        ],
      },
      {
        name: 'Tamil Nadu',
        cities: [
          {
            name: 'Chennai',
            areas: ['Adyar', 'Anna Nagar', 'Besant Nagar', 'T. Nagar'],
          },
        ],
      },
    ],
  },
  {
    country: 'United States',
    states: [
      {
        name: 'California',
        cities: [
          { name: 'San Francisco', areas: ['Mission', 'SoMa', 'Marina'] },
          { name: 'Los Angeles', areas: ['Santa Monica', 'Silver Lake', 'Venice'] },
        ],
      },
      {
        name: 'New York',
        cities: [
          { name: 'New York City', areas: ['Brooklyn', 'Manhattan', 'Queens'] },
        ],
      },
    ],
  },
  {
    country: 'United Kingdom',
    states: [
      {
        name: 'England',
        cities: [
          { name: 'London', areas: ['Soho', 'Shoreditch', 'Camden'] },
        ],
      },
    ],
  },
];

/**
 * Computes a fair trending velocity score blending recent effort received,
 * engagement velocity, freshness decay, and multi-media richness.
 */
export function computeTrendingScore(post: {
  effortCount?: number;
  likesCount?: number;
  commentsCount?: number;
  sharesCount?: number;
  createdAt: string;
}): number {
  const effort = post.effortCount ?? post.likesCount ?? 0;
  const engagement = effort + (post.commentsCount || 0) * 3 + (post.sharesCount || 0) * 4;
  const ageMs = Math.max(60000, Date.now() - new Date(post.createdAt).getTime());
  const ageHours = ageMs / 3600000;
  // Freshness velocity formula: weighted engagement decayed gently by (ageHours + 2)^1.15
  return (engagement + 1) / Math.pow(ageHours + 2, 1.15);
}
