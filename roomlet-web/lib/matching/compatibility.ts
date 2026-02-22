/**
 * ROOMLET COMPATIBILITY ALGORITHM
 * Calculates a 0-100 compatibility score between user and listing
 */

export interface LifestyleVector {
  cleanlinessScore: number; // 1-5
  noiseLevel: number; // 1-5
  guestOpenness: number; // 1-5
  socialnessScore: number; // 1-5
  partyHosting: number; // 1-5
  sleepTime: 'early' | 'normal' | 'night-owl' | 'late-night' | 'varies';
  hangoutFrequency?: number; // 1-5
  sharedMeals?: number; // 1-5
  guestFrequency?: number; // 1-5
  overnightGuests?: number; // 1-5
  temperaturePreference?: number; // 1-5
  flexibilityScore?: number; // 1-10
  hasPets: boolean;
  smoking: 'i-smoke' | 'ok-with-smoking' | 'no-smoking';
  roommateRelationship: 'best-friends' | 'friendly-social' | 'friendly-independent' | 'cordial' | 'private';
  workSchedule?: string; // e.g., "9-5", "home", "Hybrid"
}

export interface HousingNeeds {
  budget: { min: number; max: number };
  locations: {
    neighborhoods: string[];
    maxCommute?: number; // minutes
  };
  roomRequirements: {
    roomType: 'private' | 'shared' | 'either';
    bathroomType: 'must-private' | 'nice-to-have-private' | 'shared-fine';
    furnished: 'must-furnished' | 'prefer-furnished' | 'prefer-unfurnished' | 'either';
  };
}

export interface UserProfile {
  lifestyleVector: LifestyleVector;
  housingNeeds: HousingNeeds;
  preferences: {
    dealbreakers: string[];
    topPriorities: string[];
  };
}

export interface RoomDetails {
  rent: number;
  estimatedUtilities?: number;
  neighborhood: string;
  roomType: 'private' | 'shared';
  bathroomType: 'private' | 'shared';
  furnished: boolean;
}

export interface IdealRoommate {
  ageRange: [number, number];
  genderPreference: string[];
  mustHaves: string[];
  dealbreakers: string[];
  preferredLifestyle: Partial<LifestyleVector>;
}

export interface RoomListing {
  roomDetails: RoomDetails;
  currentRoommates?: Array<{
    lifestyleVector: LifestyleVector;
  }>;
  idealRoommate: IdealRoommate;
}

export interface CompatibilityResult {
  overallScore: number; // 0-100
  breakdown: {
    dealbreakersPassed: boolean;
    lifestyleScore: number; // 0-35
    housingFitScore: number; // 0-15
    socialScore: number; // 0-10
  };
  matchReasons: string[];
  potentialFriction: string[];
  tier: 'exceptional' | 'great' | 'good' | 'decent' | 'possible';
}

/**
 * Main compatibility function
 */
export function calculateCompatibility(
  userProfile: UserProfile,
  listing: RoomListing
): CompatibilityResult {
  // STEP 1: Check dealbreakers (BINARY - must pass)
  const dealbreakersPassed = checkDealbreakers(userProfile, listing);
  if (!dealbreakersPassed) {
    return {
      overallScore: 0,
      breakdown: {
        dealbreakersPassed: false,
        lifestyleScore: 0,
        housingFitScore: 0,
        socialScore: 0,
      },
      matchReasons: [],
      potentialFriction: ['Dealbreaker conflict detected'],
      tier: 'possible',
    };
  }

  // STEP 2: Calculate lifestyle compatibility (35 points max)
  const roommateVector = listing.currentRoommates?.[0]?.lifestyleVector || listing.idealRoommate.preferredLifestyle;
  const lifestyleScore = calculateLifestyleScore(
    userProfile.lifestyleVector,
    roommateVector as LifestyleVector
  );

  // STEP 3: Calculate housing fit (15 points max)
  const housingFitScore = calculateHousingFit(
    userProfile.housingNeeds,
    listing.roomDetails
  );

  // STEP 4: Calculate social compatibility (10 points max)
  const socialScore = calculateSocialCompatibility(
    userProfile.lifestyleVector,
    roommateVector as LifestyleVector
  );

  // STEP 5: Sum scores (dealbreakers already passed, so add 40)
  const overallScore = 40 + lifestyleScore + housingFitScore + socialScore;

  // STEP 6: Generate match reasons and friction points
  const matchReasons = generateMatchReasons(userProfile, listing, {
    lifestyleScore,
    housingFitScore,
    socialScore,
  });

  const potentialFriction = generateFrictionPoints(userProfile, listing);

  // STEP 7: Determine tier
  const tier = determineMatchTier(overallScore);

  return {
    overallScore: Math.round(overallScore),
    breakdown: {
      dealbreakersPassed: true,
      lifestyleScore,
      housingFitScore,
      socialScore,
    },
    matchReasons,
    potentialFriction,
    tier,
  };
}

/**
 * DEALBREAKER CHECKER
 */
function checkDealbreakers(user: UserProfile, listing: RoomListing): boolean {
  const userDealbreakers = user.preferences.dealbreakers;
  const roommateVector = listing.currentRoommates?.[0]?.lifestyleVector || listing.idealRoommate.preferredLifestyle;
  const listingDealbreakers = listing.idealRoommate.dealbreakers;

  // Check user's dealbreakers against listing
  for (const dealbreaker of userDealbreakers) {
    switch (dealbreaker) {
      case 'smoking-indoors':
        if (roommateVector?.smoking === 'i-smoke') return false;
        break;
      case 'loud-parties':
        if ((roommateVector?.partyHosting || 0) >= 4) return false;
        break;
      case 'pets':
        if (roommateVector?.hasPets) return false;
        break;
      case 'messy':
        if ((roommateVector?.cleanlinessScore || 0) <= 2) return false;
        break;
      case 'opposite-schedule':
        const userSleep = getSleepScheduleValue(user.lifestyleVector.sleepTime);
        const roommateSleep = getSleepScheduleValue(roommateVector?.sleepTime || 'normal');
        if (Math.abs(userSleep - roommateSleep) >= 3) return false;
        break;
    }
  }

  // Check listing's dealbreakers against user
  for (const dealbreaker of listingDealbreakers) {
    switch (dealbreaker) {
      case 'smoking-indoors':
        if (user.lifestyleVector.smoking === 'i-smoke') return false;
        break;
      case 'pets':
        if (user.lifestyleVector.hasPets) return false;
        break;
    }
  }

  // Check gender preferences
  if (
    listing.idealRoommate.genderPreference.length > 0 &&
    !listing.idealRoommate.genderPreference.includes('no-preference') &&
    !listing.idealRoommate.genderPreference.includes('any')
  ) {
    // Note: We'd need user's gender in the profile to check this
    // For now, we'll skip this check if gender is not available
  }

  return true;
}

/**
 * LIFESTYLE COMPATIBILITY (35 points max)
 */
function calculateLifestyleScore(
  userVector: LifestyleVector,
  roommateVector: Partial<LifestyleVector>
): number {
  const dimensions = [
    {
      key: 'cleanlinessScore' as keyof LifestyleVector,
      weight: 0.25,
      tolerance: 1,
      maxDiff: 5,
    },
    {
      key: 'noiseLevel' as keyof LifestyleVector,
      weight: 0.2,
      tolerance: 1,
      maxDiff: 5,
    },
    {
      key: 'guestOpenness' as keyof LifestyleVector,
      weight: 0.15,
      tolerance: 1.5,
      maxDiff: 5,
    },
    {
      key: 'socialnessScore' as keyof LifestyleVector,
      weight: 0.15,
      tolerance: 2,
      maxDiff: 5,
    },
    {
      key: 'partyHosting' as keyof LifestyleVector,
      weight: 0.1,
      tolerance: 0.5,
      maxDiff: 5,
    },
  ];

  let totalScore = 0;

  for (const dim of dimensions) {
    const userValue = userVector[dim.key] as number;
    const roommateValue = roommateVector[dim.key] as number;

    if (roommateValue === undefined) continue;

    const diff = Math.abs(userValue - roommateValue);
    const normalizedDiff = diff / dim.maxDiff;

    let dimScore: number;
    if (diff <= dim.tolerance) {
      dimScore = 1.0;
    } else {
      const excessDiff = diff - dim.tolerance;
      const maxExcessDiff = dim.maxDiff - dim.tolerance;
      dimScore = Math.max(0, 1 - excessDiff / maxExcessDiff);
    }

    totalScore += dimScore * dim.weight;
  }

  // Sleep schedule compatibility (15% of lifestyle score)
  const sleepCompatibility = calculateSleepCompatibility(
    userVector.sleepTime,
    roommateVector.sleepTime || 'normal'
  );
  totalScore += sleepCompatibility * 0.15;

  return totalScore * 35;
}

function calculateSleepCompatibility(
  userSleep: string,
  roommateSleep: string
): number {
  const sleepValues: Record<string, number> = {
    early: 1,
    normal: 2,
    'night-owl': 3,
    'late-night': 4,
    varies: 2.5,
  };

  const userValue = sleepValues[userSleep] || 2.5;
  const roommateValue = sleepValues[roommateSleep] || 2.5;

  const diff = Math.abs(userValue - roommateValue);

  if (diff <= 1) return 1.0;
  if (diff <= 2) return 0.7;
  if (diff <= 3) return 0.4;
  return 0.2;
}

/**
 * HOUSING FIT SCORE (15 points max)
 */
function calculateHousingFit(
  userNeeds: HousingNeeds,
  roomDetails: RoomDetails
): number {
  let score = 0;

  // Budget fit (40% of housing score = 6 points)
  const budgetFit = calculateBudgetFit(
    userNeeds.budget,
    roomDetails.rent + (roomDetails.estimatedUtilities || 0)
  );
  score += budgetFit * 6;

  // Location fit (30% = 4.5 points)
  const locationFit = userNeeds.locations.neighborhoods.includes(roomDetails.neighborhood) ? 1.0 : 0.5;
  score += locationFit * 4.5;

  // Room requirements fit (30% = 4.5 points)
  let reqScore = 0;

  if (
    userNeeds.roomRequirements.roomType === roomDetails.roomType ||
    userNeeds.roomRequirements.roomType === 'either'
  ) {
    reqScore += 0.4;
  }

  const bathroomMatch = checkBathroomMatch(
    userNeeds.roomRequirements.bathroomType,
    roomDetails.bathroomType
  );
  reqScore += bathroomMatch * 0.3;

  const furnishedMatch = checkFurnishedMatch(
    userNeeds.roomRequirements.furnished,
    roomDetails.furnished
  );
  reqScore += furnishedMatch * 0.3;

  score += reqScore * 4.5;

  return Math.min(score, 15);
}

function calculateBudgetFit(
  userBudget: { min: number; max: number },
  totalCost: number
): number {
  if (totalCost >= userBudget.min && totalCost <= userBudget.max) {
    return 1.0;
  }

  if (totalCost < userBudget.min) {
    const percentBelow = (userBudget.min - totalCost) / userBudget.min;
    return Math.max(0.8, 1 - percentBelow * 0.5);
  }

  const percentOver = (totalCost - userBudget.max) / userBudget.max;
  if (percentOver <= 0.1) return 0.7;
  if (percentOver <= 0.2) return 0.4;
  return 0;
}

function checkBathroomMatch(userPref: string, listingType: string): number {
  if (userPref === 'must-private' && listingType === 'private') return 1.0;
  if (userPref === 'must-private' && listingType !== 'private') return 0.0;
  if (userPref === 'nice-to-have-private' && listingType === 'private') return 1.0;
  if (userPref === 'nice-to-have-private' && listingType !== 'private') return 0.6;
  if (userPref === 'shared-fine') return 1.0;
  return 0.5;
}

function checkFurnishedMatch(userPref: string, isFurnished: boolean): number {
  if (userPref === 'must-furnished' && isFurnished) return 1.0;
  if (userPref === 'must-furnished' && !isFurnished) return 0.0;
  if (userPref === 'prefer-furnished' && isFurnished) return 1.0;
  if (userPref === 'prefer-furnished' && !isFurnished) return 0.7;
  if (userPref === 'prefer-unfurnished' && !isFurnished) return 1.0;
  if (userPref === 'prefer-unfurnished' && isFurnished) return 0.7;
  if (userPref === 'either') return 1.0;
  return 0.5;
}

/**
 * SOCIAL COMPATIBILITY (10 points max)
 */
function calculateSocialCompatibility(
  userVector: LifestyleVector,
  roommateVector: Partial<LifestyleVector>
): number {
  let score = 0;

  // Roommate relationship expectation alignment (50% = 5 points)
  const relationshipScore = calculateRelationshipAlignment(
    userVector.roommateRelationship,
    roommateVector.roommateRelationship || 'friendly-independent'
  );
  score += relationshipScore * 5;

  // Hangout frequency alignment (30% = 3 points)
  const hangoutDiff = Math.abs(
    (userVector.hangoutFrequency || 0) - (roommateVector.hangoutFrequency || 0)
  );
  const hangoutScore = Math.max(0, 1 - hangoutDiff / 5);
  score += hangoutScore * 3;

  // Shared meals alignment (20% = 2 points)
  const mealDiff = Math.abs(
    (userVector.sharedMeals || 0) - (roommateVector.sharedMeals || 0)
  );
  const mealScore = Math.max(0, 1 - mealDiff / 5);
  score += mealScore * 2;

  return Math.min(score, 10);
}

function calculateRelationshipAlignment(
  userPref: string,
  roommatePref: string
): number {
  const relationshipValues: Record<string, number> = {
    'best-friends': 5,
    'friendly-social': 4,
    'friendly-independent': 3,
    cordial: 2,
    private: 1,
  };

  const userValue = relationshipValues[userPref] || 3;
  const roommateValue = relationshipValues[roommatePref] || 3;

  const diff = Math.abs(userValue - roommateValue);

  if (diff === 0) return 1.0;
  if (diff === 1) return 0.8;
  if (diff === 2) return 0.5;
  return 0.2;
}

/**
 * MATCH REASONS GENERATOR
 */
function generateMatchReasons(
  user: UserProfile,
  listing: RoomListing,
  scores: { lifestyleScore: number; housingFitScore: number; socialScore: number }
): string[] {
  const reasons: string[] = [];
  const roommateVector = listing.currentRoommates?.[0]?.lifestyleVector || listing.idealRoommate.preferredLifestyle;

  if (!roommateVector) {
    reasons.push('Great housing match for your needs');
    return reasons;
  }

  // Cleanliness alignment
  const cleanlinessDiff = Math.abs(
    user.lifestyleVector.cleanlinessScore - (roommateVector.cleanlinessScore || 0)
  );
  if (cleanlinessDiff <= 1) {
    if (user.lifestyleVector.cleanlinessScore >= 4) {
      reasons.push('Both value a very clean space');
    } else if (user.lifestyleVector.cleanlinessScore >= 3) {
      reasons.push('Similar cleanliness standards');
    } else {
      reasons.push('Both comfortable with a relaxed cleaning style');
    }
  }

  // Sleep schedule
  if (user.lifestyleVector.sleepTime === roommateVector.sleepTime) {
    const scheduleLabels: Record<string, string> = {
      early: 'early birds',
      normal: 'normal sleepers',
      'night-owl': 'night owls',
      'late-night': 'late-night people',
    };
    reasons.push(`Both are ${scheduleLabels[user.lifestyleVector.sleepTime] || 'similar sleepers'}`);
  }

  // Social compatibility
  if (user.lifestyleVector.roommateRelationship === roommateVector.roommateRelationship) {
    const socialLabels: Record<string, string> = {
      'best-friends': 'want to be close friends',
      'friendly-social': 'want a friendly, social vibe',
      'friendly-independent': 'prefer friendly but independent',
      cordial: 'prefer cordial coexistence',
      private: 'value privacy and space',
    };
    reasons.push(`Both ${socialLabels[user.lifestyleVector.roommateRelationship] || 'have similar expectations'}`);
  }

  // Budget fit
  const totalCost = listing.roomDetails.rent + (listing.roomDetails.estimatedUtilities || 0);
  if (totalCost <= user.housingNeeds.budget.max * 0.9) {
    reasons.push('Well within your budget');
  }

  // Location
  if (user.housingNeeds.locations.neighborhoods.includes(listing.roomDetails.neighborhood)) {
    reasons.push(`In your preferred neighborhood (${listing.roomDetails.neighborhood})`);
  }

  return reasons.slice(0, 5);
}

/**
 * FRICTION POINTS GENERATOR
 */
function generateFrictionPoints(
  user: UserProfile,
  listing: RoomListing
): string[] {
  const friction: string[] = [];
  const roommateVector = listing.currentRoommates?.[0]?.lifestyleVector || listing.idealRoommate.preferredLifestyle;

  if (!roommateVector) return [];

  // Cleanliness mismatch
  const cleanlinessDiff = Math.abs(
    user.lifestyleVector.cleanlinessScore - (roommateVector.cleanlinessScore || 0)
  );
  if (cleanlinessDiff >= 2) {
    if (user.lifestyleVector.cleanlinessScore > (roommateVector.cleanlinessScore || 0)) {
      friction.push('You prefer a cleaner space - discuss cleaning schedules upfront');
    } else {
      friction.push('Roommate prefers tidier space - make sure expectations align');
    }
  }

  // Noise sensitivity mismatch
  const noiseDiff = user.lifestyleVector.noiseLevel - (roommateVector.noiseLevel || 0);
  if (Math.abs(noiseDiff) >= 2) {
    if (noiseDiff < 0) {
      friction.push("You're more noise-sensitive - discuss quiet hours");
    } else {
      friction.push('Roommate is more noise-sensitive - consider noise boundaries');
    }
  }

  return friction;
}

/**
 * MATCH TIER DETERMINATION
 */
function determineMatchTier(
  score: number
): 'exceptional' | 'great' | 'good' | 'decent' | 'possible' {
  if (score >= 95) return 'exceptional';
  if (score >= 85) return 'great';
  if (score >= 75) return 'good';
  if (score >= 65) return 'decent';
  return 'possible';
}

/**
 * Helper functions
 */
function getSleepScheduleValue(schedule: string): number {
  const values: Record<string, number> = {
    early: 1,
    normal: 2,
    'night-owl': 3,
    'late-night': 4,
    varies: 2.5,
  };
  return values[schedule] || 2.5;
}

/**
 * Generate compatibility vector for similarity search
 */
export function generateCompatibilityVector(profile: UserProfile): number[] {
  return [
    profile.lifestyleVector.cleanlinessScore / 5,
    profile.lifestyleVector.noiseLevel / 5,
    profile.lifestyleVector.guestOpenness / 5,
    profile.lifestyleVector.socialnessScore / 5,
    profile.lifestyleVector.partyHosting / 5,
    getSleepScheduleValue(profile.lifestyleVector.sleepTime) / 4,
    (profile.lifestyleVector.hangoutFrequency || 0) / 5,
    (profile.lifestyleVector.sharedMeals || 0) / 5,
    (profile.lifestyleVector.guestFrequency || 0) / 5,
    (profile.lifestyleVector.overnightGuests || 0) / 5,
    (profile.lifestyleVector.temperaturePreference || 0) / 5,
    (profile.lifestyleVector.flexibilityScore || 0) / 10,
    profile.lifestyleVector.hasPets ? 1 : 0,
    getWorkFromHomeScore(profile.lifestyleVector.workSchedule || ''),
    getRelationshipValue(profile.lifestyleVector.roommateRelationship) / 5,
  ];
}

function getWorkFromHomeScore(schedule: string): number {
  if (schedule.includes('home')) return 1;
  if (schedule.includes('Hybrid')) return 0.5;
  return 0;
}

function getRelationshipValue(relationship: string): number {
  const values: Record<string, number> = {
    'best-friends': 5,
    'friendly-social': 4,
    'friendly-independent': 3,
    cordial: 2,
    private: 1,
  };
  return values[relationship] || 3;
}

