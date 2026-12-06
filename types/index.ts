export type MediaType = 'image' | 'video' | 'voice' | 'text';
export type FriendshipStatus = 'pending' | 'accepted' | 'blocked';
export type EffortBgTheme = 'minimal' | 'warm' | 'rose' | 'sage' | 'charcoal';

export interface MediaItem {
  url: string;
  mediaType: 'image' | 'video';
  thumbnailUrl?: string;
  order: number;
}

export interface RegionInfo {
  country?: string;
  state?: string;
  city?: string;
  area?: string;
}

export interface UserProfile {
  id: string;
  email?: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  bannerUrl?: string;
  bannerText?: string;
  bannerPositionY?: number; // 0 (top) to 1 (bottom), default 0.5
  bio: string;
  isPrivate: boolean;
  missYouNotificationsEnabled: boolean;
  streakNotificationsEnabled: boolean;
  isVerified: boolean;
  followersCount: number;
  followingCount: number;
  missYouSentCount: number;
  missYouReceivedCount: number;
  dailyMissYouSentCount?: number;
  dailyMissYouReceivedCount?: number;
  pinnedPersonId?: string | null;
  regionCountry?: string;
  regionState?: string;
  regionCity?: string;
  regionArea?: string;
  locationSharingEnabled?: boolean;
  effortBgTheme?: EffortBgTheme;
  createdAt: string;
}

export interface Post {
  id: string;
  userId: string;
  user: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string;
    isVerified?: boolean;
  };
  mediaUrl: string;
  mediaType: 'image' | 'video';
  mediaItems?: MediaItem[];
  thumbnailUrl?: string;
  caption: string;
  filterName?: string;
  isCloseFriendsOnly: boolean;
  isShortVideo?: boolean;
  likesCount: number;
  effortCount?: number;
  myEffortCount?: number;
  commentsCount: number;
  sharesCount: number;
  isLikedByMe?: boolean;
  regionCountry?: string;
  regionState?: string;
  regionCity?: string;
  regionArea?: string;
  createdAt: string;
}

export interface PostEffortContributor {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  points: number;
  updatedAt: string;
}

export interface PostComment {
  id: string;
  postId: string;
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  comment: string;
  createdAt: string;
}

export interface Story {
  id: string;
  userId: string;
  user: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string;
  };
  mediaUrl: string;
  mediaType: 'image' | 'video';
  caption?: string;
  isCloseFriendsOnly: boolean;
  durationSeconds: number;
  viewsCount: number;
  isViewedByMe?: boolean;
  expiresAt: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  isGroup: boolean;
  name?: string;
  avatarUrl?: string;
  otherUser?: UserProfile;
  lastMessage?: string;
  lastMessageAt: string;
  unreadCount: number;
  isOnline?: boolean;
  lastSeenText?: string;
  streakDays?: number;
  missYouCount: number;
  dailyMissYouCount?: number;
  isMutualMissYou?: boolean;
  milestone?: FriendshipMilestone;
  isMuted?: boolean;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  mediaUrl?: string;
  mediaType: MediaType;
  isRead: boolean;
  createdAt: string;
}

export interface MissYouEvent {
  id: string;
  senderId: string;
  recipientId: string;
  conversationId?: string;
  intensityLevel: number;
  createdAt: string;
  sender?: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string;
  };
  recipient?: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string;
  };
  isToday?: boolean;
}

export interface FriendshipMilestone {
  days: 7 | 30 | 50 | 100;
  title: string;
  badge: string;
  tier: 'bronze' | 'silver' | 'gold' | 'diamond';
  description: string;
  unlockedAt?: string;
}

export interface OnThisDayMemory {
  id: string;
  originalPostId?: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  caption: string;
  yearsAgo: number;
  originalDate: string;
  location?: string;
  isCloseFriendsOnly: boolean;
  user: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string;
  };
}

export interface ConnectionQuestion {
  id: string;
  questionText: string;
  category: 'friendship' | 'couples' | 'deep' | 'fun';
  activeDate: string;
  answeredByMe?: boolean;
  myAnswer?: string;
  partnerAnswer?: string;
  partnerUser?: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string;
  };
  isPrivate: boolean;
  createdAt?: string;
}

export interface Streak {
  id: string;
  user1Id: string;
  user2Id: string;
  currentStreak: number;
  highestStreak: number;
  lastInteractionAt: string;
  expiresAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  actor: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string;
  };
  type: 'miss_you' | 'like' | 'comment' | 'follow' | 'streak_warning' | 'message';
  title: string;
  body: string;
  data?: any;
  isRead: boolean;
  createdAt: string;
}

export interface DailyPrompt {
  id: string;
  promptText: string;
  activeDate: string;
  category: string;
  myResponse?: string;
  friendsResponsesCount: number;
}
