

import type { CinemaExposureRecord, CinemaProjectMarker, CinemaSavedState } from './services/boxOffice/boxOfficeTypes';

// Enums & Basic Types
export enum Page {
  HOME = 'HOME',
  CAREER = 'CAREER',
  IMPROVE = 'IMPROVE',
  SOCIAL = 'SOCIAL',
  LIFESTYLE = 'LIFESTYLE',
  MOBILE = 'MOBILE',
  SETTINGS = 'SETTINGS',
  STORE = 'STORE'
}

export type Gender = 'MALE' | 'FEMALE' | 'NON_BINARY' | 'ALL';
export type PregnancyCarrier = 'PLAYER' | 'PARTNER' | 'NONE';
export type Genre = 'ACTION' | 'DRAMA' | 'COMEDY' | 'ROMANCE' | 'THRILLER' | 'MYSTERY' | 'HORROR' | 'SCI_FI' | 'ADVENTURE' | 'SUPERHERO' | 'MUSICAL' | 'BIOPIC' | 'SPORTS' | 'ANIMATION' | 'FANTASY' | 'CRIME' | 'DOCUMENTARY';
export type RoleType = 'MINOR' | 'CAMEO' | 'SUPPORTING' | 'ENSEMBLE' | 'LEAD';
export type CharacterStoryRole = 'HERO' | 'ANTI_HERO' | 'VILLAIN' | 'ALLY' | 'CIVILIAN' | 'OTHER';
export type CharacterAbilityType = 'NONE' | 'TRAINED' | 'TECH' | 'MAGIC' | 'SUPERNATURAL' | 'SUPERPOWERED';
export type CharacterStoryFunction = 'PROTAGONIST' | 'ANTAGONIST' | 'DEUTERAGONIST' | 'RIVAL' | 'MENTOR' | 'ALLY' | 'COMIC_RELIEF' | 'CIVILIAN' | 'OTHER';
export type CharacterNature = 'HUMAN' | 'ROBOT' | 'ALIEN' | 'CREATURE' | 'SPIRIT' | 'OTHER';
export type CharacterIdentitySource = 'AUTO' | 'PLAYER' | 'CANON' | 'AUTHOR_INTENT';
export type StoryPerspective = 'PROTAGONIST_LED' | 'VILLAIN_LED' | 'DUAL' | 'ENSEMBLE';
export type StoryConflictSource = 'ANTAGONIST' | 'RIVAL' | 'INTERNAL' | 'SOCIETY' | 'NATURE' | 'MYSTERY';
export type StoryWorldRule = 'GROUNDED' | 'TECHNOLOGY' | 'MAGIC' | 'SUPERNATURAL' | 'SUPERPOWERED' | 'MIXED';
export type StoryTone = 'HEROIC' | 'MORALLY_GREY' | 'DARK' | 'TRAGIC' | 'COMEDIC';
export type StoryCastShape = 'INTIMATE' | 'BALANCED' | 'ENSEMBLE';

export interface StoryCompass {
    perspective: StoryPerspective;
    conflictSource: StoryConflictSource;
    worldRule: StoryWorldRule;
    tone: StoryTone;
    castShape: StoryCastShape;
    flexibility: 'OPEN' | 'ADAPTABLE' | 'PROTECTED';
    source: 'SCRIPT_DNA' | 'AUTHOR_INTENT' | 'MARKET_INFERENCE' | 'CANON';
    confidence: number;
}

export interface CharacterIdentityProfile {
    storyFunction: CharacterStoryFunction;
    storyRole: CharacterStoryRole;
    abilityType: CharacterAbilityType;
    nature: CharacterNature;
    identitySource: CharacterIdentitySource;
}

export type CharacterStoryFitLabel = 'NATURAL_FIT' | 'BOLD_INTERPRETATION' | 'STORY_CONFLICT';

export interface CharacterStoryFit {
    score: number;
    label: CharacterStoryFitLabel;
    qualityAdjustment: number;
    summary: string;
    strengths: string[];
    warnings: string[];
}

export type CastStoryArchetype =
    | 'HERO_TEAM_VS_VILLAIN'
    | 'HERO_VS_VILLAIN'
    | 'VILLAIN_LED'
    | 'RIVALS'
    | 'DUAL_LEADS'
    | 'ENSEMBLE'
    | 'CHARACTER_DRIVEN'
    | 'OPEN_CONFLICT';

export interface CastStoryRead {
    archetype: CastStoryArchetype;
    headline: string;
    summary: string;
    balanceScore: number;
    protagonistCount: number;
    antagonistCount: number;
    heroCount: number;
    villainCount: number;
    allyCount: number;
    warnings: string[];
    strengths: string[];
}

export type BackgroundEnsembleScale = 'LEAN' | 'STORY_FIT' | 'FULL_WORLD' | 'EPIC';
export type BackgroundCastingSource = 'AGENCY' | 'LOCAL' | 'OPEN_CALL' | 'COMMUNITY' | 'SPECIALIST';
export type BackgroundPayStandard = 'COMPLIANT' | 'FAIR_PAY' | 'PREMIUM' | 'COMMUNITY_SUPPORTED';
export type BackgroundCastingControl = 'DEPARTMENT' | 'REVIEW' | 'CUSTOM';

export interface BackgroundCastingPlan {
    version: 1;
    scale: BackgroundEnsembleScale;
    source: BackgroundCastingSource;
    payStandard: BackgroundPayStandard;
    control: BackgroundCastingControl;
    performerCount: number;
    recurringDayPlayers: number;
    specialistRoles: string[];
    estimatedCost: number;
    authenticity: number;
    reliability: number;
    setCare: number;
    localGoodwill: number;
    discoveryPotential: number;
}

export type EnsembleCareerStage =
    | 'UNCREDITED_EXTRA'
    | 'FEATURED_EXTRA'
    | 'DAY_PLAYER'
    | 'MINOR_SPEAKING'
    | 'SUPPORTING'
    | 'ESTABLISHED';

export type EnsembleOriginRole =
    | 'CROWD_PERFORMER'
    | 'TAXI_DRIVER'
    | 'DANCER'
    | 'STUNT_PERFORMER'
    | 'SOLDIER'
    | 'MEDICAL_WORKER'
    | 'REPORTER'
    | 'CREW_ASSISTANT'
    | 'LOCAL_PERFORMER';

export type EnsembleCareerRoute =
    | 'WORKHORSE'
    | 'BREAKOUT'
    | 'PRESTIGE'
    | 'ACTION'
    | 'MUSIC_CROSSOVER'
    | 'CREATOR'
    | 'ADVOCATE';

export interface LivingEnsembleCareerSeed {
    id: string;
    projectId: string;
    projectTitle: string;
    projectGenre: Genre;
    originRole: EnsembleOriginRole;
    originRoleLabel: string;
    originWeek: number;
    originYear: number;
    originAbsoluteWeek: number;
    name: string;
    gender: Gender;
    talent: number;
    ambition: number;
    professionalism: number;
    potential: number;
    treatmentScore: number;
    relationshipWarmth: number;
    route: EnsembleCareerRoute;
    currentStage: EnsembleCareerStage;
    progress: number;
    nextReviewAbsoluteWeek: number;
    breakoutEligible: boolean;
    promotedNpcId?: string;
    storyBeatCount: number;
    lastStoryAbsoluteWeek?: number;
    retired?: boolean;
}

export interface LivingEnsembleStoryRecord {
    id: string;
    seedId: string;
    projectId: string;
    npcId?: string;
    combinationKey: string;
    headline: string;
    subtext: string;
    absoluteWeek: number;
    year: number;
    week: number;
}

export interface LivingEnsembleState {
    version: 1;
    seeds: LivingEnsembleCareerSeed[];
    stories: LivingEnsembleStoryRecord[];
    registeredProjectIds: string[];
    recentCombinationKeys: string[];
    lastProcessedQuarter: number;
}
export type BudgetTier = 'LOW' | 'MID' | 'HIGH' | 'BLOCKBUSTER';
export type TargetAudience = 'G' | 'PG' | 'PG-13' | 'R' | 'NC-17';
export type ProjectType = 'MOVIE' | 'SERIES';
export type ProjectFormat = 'LIVE_ACTION' | 'ANIMATED' | 'ANIME';
export type ScriptSubjectType = 'REAL_PERSON' | 'PUBLIC_FIGURE' | 'ATHLETE' | 'MUSICIAN' | 'CRIMINAL_CASE' | 'HISTORICAL_EVENT' | 'COMPANY' | 'TEAM' | 'FANDOM' | 'UNKNOWN';
export type StudioId = 'PARAMOUNT' | 'HBO' | 'WARNER_BROS' | 'UNIVERSAL' | 'ARTISAN_PICTURES' | 'NETFLIX' | 'APPLE_TV' | 'DISNEY_PLUS' | 'HULU' | 'YOUTUBE' | 'MARVEL_STUDIOS' | 'DC_STUDIOS' | 'LUCASFILM' | string;
export type UniverseId = 'MCU' | 'DCU' | 'SW' | string;
export type AwardType = 'OSCAR' | 'GOLDEN_GLOBE' | 'EMMY' | 'BAFTA';
export type ClothingCategory = 'OUTFIT' | 'TOP' | 'BOTTOM' | 'SHOES' | 'ACCESSORY';
export type SettableClothingStyle = 'Casual' | 'Premium' | 'Luxury';
export type TransactionCategory = 'SALARY' | 'EXPENSE' | 'ASSET' | 'BUSINESS' | 'DIVIDEND' | 'ROYALTY' | 'SPONSORSHIP' | 'OTHER' | 'AD_REVENUE' | 'LOAN';
export type NewsCategory = 'TOP_STORY' | 'INDUSTRY' | 'YOU' | 'UNIVERSE';
export type SponsorshipCategory = 'FASHION' | 'FITNESS' | 'TECH' | 'BEVERAGE' | 'LUXURY' | 'AUTOMOTIVE';
export type SponsorshipActionType = 'POST' | 'SHOOT';
export type SponsorshipFrequency = 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY';
export type InstaPostType = 'ANNOUNCEMENT' | 'BTS' | 'CELEBRATION' | 'LIFESTYLE' | 'SELFIE' | 'INDUSTRY_NEWS' | 'REEL' | 'CAROUSEL' | 'RED_CARPET' | 'COUPLE_POST' | 'BRAND_FIT' | 'CONTROVERSIAL';
export type InteractionType = 'GREET' | 'COMPLIMENT' | 'COFFEE' | 'COLLAB' | 'BEFRIEND';
export type YoutubeVideoType = 'VLOG' | 'SKIT' | 'Q_AND_A' | 'TRAILER' | 'COVER' | 'STORYTIME' | 'MUSIC_VIDEO';
export type YoutubeMessageType = 'OFFER_YOUTUBE_COLLAB' | 'OFFER_YOUTUBE_BRAND' | 'OFFER_MUSIC_VIDEO_FEATURE';
export type YoutubeUploadPlan = 'SAFE' | 'VIRAL_BAIT' | 'BTS' | 'PROJECT_PROMO' | 'SPONSOR_HEAVY';
export type YoutubeMerchTier = 'BASIC' | 'PREMIUM' | 'LUXURY';
export type YoutubeMerchResult = 'SOLD_OUT' | 'PROFIT' | 'UNDERPERFORMED';
export type YoutubeCreatorIdentity = 'ACTOR_VLOGGER' | 'CHAOS_CREATOR' | 'PRESTIGE_FILMMAKER' | 'LIFESTYLE_ICON' | 'CONTROVERSY_MAGNET';
export type BusinessType = 'RESTAURANT' | 'CAFE' | 'FASHION' | 'FITNESS' | 'MERCH' | 'PRODUCTION_HOUSE';
export type BusinessSubtype = 'FAST_FOOD' | 'CASUAL_DINING' | 'FINE_DINING' | 'COFFEE_SHOP' | 'ARTISAN_BAKERY' | 'STREETWEAR' | 'LUXURY_BRAND' | 'LOCAL_GYM' | 'WELLNESS_STUDIO' | 'ONLINE_STORE' | 'INDIE_STUDIO' | 'MAJOR_STUDIO';
export type StudioArchetype = 'LEGACY' | 'PRESTIGE' | 'PLATFORM' | 'UNIVERSE_ARCHITECT';
export type ScriptStatus = 'CONCEPT' | 'IN_DEVELOPMENT' | 'READY' | 'PRODUCED';
export type PlatformId = 'NETFLIX' | 'APPLE_TV' | 'DISNEY_PLUS' | 'HULU' | 'YOUTUBE';
export type StreamingEcosystemOperatorKind = 'CORE_GLOBAL' | 'GLOBAL_REAL' | 'REGIONAL_REAL' | 'DYNAMIC_FICTIONAL';
export type StreamingEcosystemOrigin = 'BOOTSTRAPPED' | 'VENTURE_BACKED' | 'TELECOM_BACKED' | 'BROADCASTER_BACKED' | 'STUDIO_SPINOFF' | 'TECH_BACKED' | 'CONGLOMERATE_BACKED' | 'CELEBRITY_FOUNDED';
export type StreamingEcosystemLifecycle = 'ACTIVE' | 'DISTRESSED' | 'ACQUIRED' | 'CLOSED';
export type StreamingEcosystemStartingClass = 'LOCAL_STARTUP' | 'REGIONAL_CHALLENGER' | 'CORPORATE_ENTRANT' | 'GLOBAL_ENTRANT';

export type StreamingPlatformBrandMarkKind = 'LOCAL_ASSET' | 'VECTOR_MARK' | 'WORDMARK' | 'MONOGRAM';

export interface StreamingGeneratedBrandIdentity {
    schemaVersion: 1;
    primaryColor: string;
    secondaryColor: string;
    surfaceColor: string;
    onPrimaryColor: string;
    markId: string;
    typefaceId: StreamingTypefaceId;
    lockupId: StreamingWordmarkStyleId;
}

export type StreamingOperatorBrand =
    | { source: 'REAL_REGISTRY'; registryKey: string }
    | { source: 'GENERATED'; identity: StreamingGeneratedBrandIdentity };

export interface StreamingPlatformBrandPresentation {
    platformId: string;
    displayName: string;
    primaryColor: string;
    secondaryColor: string;
    accentColors: string[];
    surfaceColor: string;
    onPrimaryColor: string;
    onSurfaceColor: string;
    markKind: StreamingPlatformBrandMarkKind;
    markKey: string;
    typefaceId: StreamingTypefaceId;
    lockupId: StreamingWordmarkStyleId;
}

export interface StreamingEcosystemLanguageCapability {
    languageId: string;
    subtitleLevel: 0 | 1 | 2 | 3;
    dubbingLevel: 0 | 1 | 2 | 3;
}

export interface StreamingEcosystemOperator {
    id: string;
    name: string;
    kind: StreamingEcosystemOperatorKind;
    corePlatformId: PlatformId | null;
    brand: StreamingOperatorBrand;
    origin: StreamingEcosystemOrigin;
    startingClass: StreamingEcosystemStartingClass;
    homeCountryId: string;
    lifecycle: StreamingEcosystemLifecycle;
    foundedAtAbsoluteWeek: number;
    cashMillions: number;
    valuationBillions: number;
    subscriberMillions: number;
    technology: number;
    cataloguePower: number;
    localization: number;
    brandPower: number;
    prestige: number;
    efficiency: number;
    risk: number;
    preferredGenres: Genre[];
    languageCapabilities: StreamingEcosystemLanguageCapability[];
    activeCountryIds: string[];
    marketMomentum: Record<string, number>;
    visibilityQualifyingWeeks: Record<string, number>;
    belowVisibilityWeeks: Record<string, number>;
    consecutiveStressWeeks: number;
    lastMaterialChangeAtAbsoluteWeek: number;
    /** Optional only at legacy-save and fixture boundaries; normalization materializes it. */
    lastProcessedAbsoluteWeek?: number;
    /** Private B2/B3 decision memory; never a canonical rights registry. */
    intelligence?: IndustryIntelligenceState;
}

export interface StreamingEcosystemMarketShare {
    operatorId: string;
    sharePercent: number;
}

export interface StreamingEcosystemMarket {
    countryId: string;
    shares: StreamingEcosystemMarketShare[];
    othersSharePercent: number;
    visibleOperatorIds: string[];
    lastRebalancedAtAbsoluteWeek: number;
}

export interface StreamingEcosystemEvent {
    id: string;
    absoluteWeek: number;
    operatorId: string;
    type: 'LAUNCH' | 'PROMOTED' | 'EXPANSION' | 'DISTRESS' | 'RECOVERY' | 'ACQUIRED' | 'CLOSED';
    headline: string;
    detail: string;
    countryId: string | null;
}

export type IndustryEventImportance = 'LOW' | 'MEDIUM' | 'HIGH';

export type IndustryEventType =
    | 'COMPANY_LAUNCHED'
    | 'COMPANY_PROMOTED'
    | 'COMPANY_EXPANDED'
    | 'COMPANY_DISTRESS'
    | 'COMPANY_RECOVERED'
    | 'COMPANY_FUNDED'
    | 'COMPANY_RESTRUCTURED'
    | 'COMPANY_ACQUIRED'
    | 'COMPANY_CLOSED'
    | 'PROJECT_GREENLIT'
    | 'PROJECT_CAST'
    | 'PROJECT_DELAYED'
    | 'PROJECT_OVERRUN'
    | 'PROJECT_HELD'
    | 'PROJECT_SOLD'
    | 'PROJECT_CANCELLED'
    | 'PROJECT_RELEASE_PLANNED'
    | 'PROJECT_RELEASED'
    | 'PROJECT_HIT'
    | 'PROJECT_FLOP'
    | 'PROJECT_SLEEPER'
    | 'RIGHTS_DEAL'
    | 'RIGHTS_TRANSFER'
    | 'RIGHTS_SALE_ANNOUNCED'
    | 'FRANCHISE_DECISION'
    | 'AWARD_NOMINATED'
    | 'AWARD_WON'
    | 'PARTNERSHIP_REPEATED'
    /** a streaming service launches a tech: a new picture, HDR, a feature (Phase 5, #66) */
    | 'PLATFORM_TECH_LAUNCHED'
    /** a streaming service goes down or breaks where viewers notice, and is fixed (#67) */
    | 'PLATFORM_OUTAGE'
    | 'PLATFORM_RESTORED'
    /** a streaming service raises a price, puts ads on a paid plan, or gets cheaper (#68) */
    | 'PLATFORM_PRICE_RAISED'
    | 'PLATFORM_ADS_ADDED'
    | 'PLATFORM_PRICE_CUT'
    /** a rival's picture goes past the best the player's plans stream (#70) */
    | 'PLATFORM_QUALITY_GAP'
    /** #117 (plan §18.7): a new look or ident, a new front page */
    | 'PLATFORM_REBRANDED'
    | 'PLATFORM_APP_REDESIGNED'
    /** 2026-12-03: the service takes a new name, and how it lands: loved, split, or panned */
    | 'PLATFORM_RENAME_PRAISED'
    | 'PLATFORM_RENAMED'
    | 'PLATFORM_RENAME_PANNED'
    /** #117: a free tier opened (not "a price cut"), and the offer's other moves: the main offer switched, a free tier
        closed, subscriptions turned off, the store opened, ads taken off a plan */
    | 'PLATFORM_FREE_TIER'
    | 'PLATFORM_OFFER_CHANGED'
    /** #117: a plan clearly better value than the rivals', or clearly worse */
    | 'PLATFORM_VALUE_PRAISED'
    | 'PLATFORM_VALUE_CRITICISED'
    /** #143: the weekly Top 10's notable weeks: your title the world's #1, a fourth week at #1, your titles entering
        the world's ten, a rival holding six of them */
    | 'PLATFORM_CHART_MOMENT'
    /** #149: a campaign's big moment, famous screen or big result */
    | 'PLATFORM_CAMPAIGN_MOMENT'
    /** #200: a chief leaves, or joins */
    | 'PLATFORM_EXECUTIVE_LEFT'
    | 'PLATFORM_EXECUTIVE_HIRED';

export type IndustryEventEvidenceKind =
    | 'COMPANY'
    | 'PROJECT'
    | 'PRODUCTION'
    | 'PLATFORM'
    | 'RIGHTS_CONTRACT'
    | 'TRANSACTION'
    | 'AWARD'
    | 'TALENT'
    | 'UNIVERSE'
    | 'COUNTRY';

export interface IndustryEventEvidence {
    kind: IndustryEventEvidenceKind;
    id: string;
    metric?: string;
    value?: number | string;
}

export interface IndustryEventFact {
    schemaVersion: 1;
    id: string;
    idempotencyKey: string;
    absoluteWeek: number;
    type: IndustryEventType;
    importance: IndustryEventImportance;
    companyId?: string;
    companyName?: string;
    projectId?: string;
    productionId?: string;
    platformId?: string;
    rightsContractId?: string;
    transactionId?: string;
    awardEventId?: string;
    headline: string;
    detail: string;
    evidence: IndustryEventEvidence[];
    /** #149: a picture in the media store its news and posts show (a campaign's scene) */
    imageMediaId?: string;
}

export interface IndustryEventLedgerState {
    schemaVersion: 1;
    lastProcessedAbsoluteWeek: number;
    lastProjectedAbsoluteWeek: number;
    events: IndustryEventFact[];
    publishedEventKeys: string[];
}

export type IndustryMediaStoryStage =
    | 'EMERGING'
    | 'DEVELOPING'
    | 'CONFIRMED'
    | 'RESOLVED'
    | 'FADED'
    | 'SUPERSEDED';

export type IndustryMediaStoryCategory =
    | 'COMPANY'
    | 'PROJECT_DEVELOPMENT'
    | 'PROJECT_PRODUCTION'
    | 'PROJECT_RELEASE'
    | 'PROJECT_OUTCOME'
    | 'RIGHTS'
    | 'FRANCHISE'
    | 'AWARDS'
    | 'PARTNERSHIP';

export type IndustryMediaChannel = 'NEWS' | 'X' | 'INSTAGRAM' | 'YOUTUBE';

export type IndustryMediaInstitutionKind =
    | 'TRADE'
    | 'BUSINESS'
    | 'PRESTIGE'
    | 'TABLOID'
    | 'STREAMING'
    | 'REGIONAL'
    | 'FANDOM';

export type IndustryMediaPersonalityRole =
    | 'REPORTER'
    | 'INVESTIGATOR'
    | 'BUSINESS_ANALYST'
    | 'CRITIC'
    | 'COLUMNIST'
    | 'COMMENTATOR'
    | 'THEORY_CREATOR';

export type IndustryMediaSignatureRole = 'ANTAGONIST' | 'SUPPORTER';

export type IndustryMediaVoiceArchetype =
    | 'MEASURED'
    | 'INSIDER'
    | 'NUMBERS_FIRST'
    | 'AUTEUR'
    | 'PROVOCATEUR'
    | 'POPULIST'
    | 'FAN_SCHOLAR';

export type IndustryMediaClaimMode = 'FACT' | 'ANALYSIS' | 'OPINION' | 'SPECULATION';

export interface IndustryMediaInstitution {
    schemaVersion: 1;
    id: string;
    name: string;
    shortName: string;
    kind: IndustryMediaInstitutionKind;
    handles: Partial<Record<IndustryMediaChannel, string>>;
    channels: IndustryMediaChannel[];
    homeRegionId: string;
    coveredRegionIds: string[];
    languageIds: string[];
    focusCategories: IndustryMediaStoryCategory[];
    primaryColor: string;
    secondaryColor: string;
    avatar: string;
    credibility: number;
    reach: number;
    access: number;
    sensationalism: number;
    prestige: number;
    isAnchor: boolean;
    isActive: boolean;
}

export interface IndustryMediaPersonality {
    schemaVersion: 1;
    id: string;
    name: string;
    handle: string;
    avatar: string;
    gender: Gender;
    institutionId?: string;
    role: IndustryMediaPersonalityRole;
    voiceArchetype: IndustryMediaVoiceArchetype;
    channels: IndustryMediaChannel[];
    homeRegionId: string;
    languageIds: string[];
    focusCategories: IndustryMediaStoryCategory[];
    preferredGenreIds: string[];
    credibility: number;
    reach: number;
    aggression: number;
    optimism: number;
    humour: number;
    sensationalism: number;
    independence: number;
    baselinePlayerAffinity: number;
    stanceFloor: number;
    stanceCeiling: number;
    signatureRole?: IndustryMediaSignatureRole;
    isAnchor: boolean;
    isActive: boolean;
    verified: boolean;
    lastAppearanceAbsoluteWeek: number;
    recentStoryIds: string[];
}

export interface IndustryMediaSubjectStance {
    id: string;
    personalityId: string;
    subjectKey: string;
    affinity: number;
    lastUpdatedAbsoluteWeek: number;
    lastIndustryEventId?: string;
}

export interface IndustryMediaStoryAssignment {
    id: string;
    storyId: string;
    industryEventId: string;
    channel: IndustryMediaChannel;
    institutionId: string;
    personalityId?: string;
    angle: IndustryMediaClaimMode;
    assignedAbsoluteWeek: number;
    lastUsedAbsoluteWeek: number;
}

export type IndustryMediaDiscussionStatus = 'OPEN' | 'RESPONDED' | 'RESOLVED' | 'CLOSED';
export type IndustryMediaDiscussionTurnKind = 'SOURCE' | 'MEDIA' | 'PLAYER' | 'REACTION';
export type IndustryMediaResponseTone =
    | 'CLARIFY'
    | 'ACKNOWLEDGE'
    | 'DEFEND'
    | 'CHALLENGE'
    | 'HUMOUR'
    | 'APPRECIATION';
export type IndustryMediaResponseFormat = 'REPLY' | 'QUOTE' | 'STATEMENT';
export type IndustryMediaResponseSpeaker = 'PERSONAL' | 'STUDIO';
export type IndustryMediaResponseStatus = 'PENDING' | 'RESOLVED';
export type IndustryMediaResponseOutcome = 'LANDED' | 'MIXED' | 'BACKFIRED' | 'IGNORED';

export interface IndustryMediaDiscussionTurn {
    schemaVersion: 1;
    id: string;
    discussionId: string;
    kind: IndustryMediaDiscussionTurnKind;
    industryEventId: string;
    mediaStoryId: string;
    absoluteWeek: number;
    content: string;
    claimMode: IndustryMediaClaimMode;
    mediaInstitutionId?: string;
    mediaPersonalityId?: string;
    responseId?: string;
    parentTurnId?: string;
}

export interface IndustryMediaDiscussion {
    schemaVersion: 1;
    id: string;
    industryEventId: string;
    mediaStoryId: string;
    sourcePostId: string;
    openedAbsoluteWeek: number;
    lastActivityAbsoluteWeek: number;
    responseClosesAbsoluteWeek: number;
    status: IndustryMediaDiscussionStatus;
    isPlayerRelated: boolean;
    heat: number;
    turns: IndustryMediaDiscussionTurn[];
    playerResponseId?: string;
    /** C6 rumour/leak/prediction discussed by this thread. */
    mediaClaimId?: string;
}

export interface IndustryMediaResponseEffects {
    reputation: number;
    controversy: number;
    followers: number;
    mediaStance: number;
    discussionHeat: number;
}

export interface IndustryMediaPlayerResponse {
    schemaVersion: 1;
    id: string;
    discussionId: string;
    industryEventId: string;
    mediaStoryId: string;
    sourcePostId: string;
    publishedPostId: string;
    tone: IndustryMediaResponseTone;
    format: IndustryMediaResponseFormat;
    speaker: IndustryMediaResponseSpeaker;
    content: string;
    submittedAbsoluteWeek: number;
    resolvesAbsoluteWeek: number;
    status: IndustryMediaResponseStatus;
    outcome?: IndustryMediaResponseOutcome;
    effects?: IndustryMediaResponseEffects;
    resolvedAbsoluteWeek?: number;
    /** C6 claim that prompted the optional response. */
    mediaClaimId?: string;
}

export type IndustryMediaYoutubeFormat =
    | 'THEORY'
    | 'EXPLAINED'
    | 'BUSINESS_BREAKDOWN'
    | 'REVIEW_AFTERMATH'
    | 'RESPONSE_ANALYSIS'
    | 'CREATOR_REACTION';

export type IndustryMediaYoutubeOutcome = 'BREAKOUT' | 'HIT' | 'NORMAL' | 'FLOP';

export interface IndustryMediaYoutubeThumbnail {
    primaryColor: string;
    secondaryColor: string;
    label: string;
    motif: string;
}

export interface IndustryMediaCreatorChannel {
    schemaVersion: 1;
    id: string;
    personalityId: string;
    subscribers: number;
    totalViews: number;
    credibility: number;
    momentum: number;
    sponsorAppeal: number;
    estimatedLifetimeRevenue: number;
    uploadCount: number;
    hitCount: number;
    flopCount: number;
    lastUploadAbsoluteWeek: number;
    recentVideoIds: string[];
}

export interface IndustryMediaYoutubeVideo {
    schemaVersion: 1;
    id: string;
    publicationKey: string;
    industryEventId: string;
    mediaStoryId: string;
    evidenceEventIds: string[];
    personalityId: string;
    institutionId?: string;
    format: IndustryMediaYoutubeFormat;
    claimMode: IndustryMediaClaimMode;
    title: string;
    summary: string;
    confirmedFacts: string;
    interpretation?: string;
    thumbnail: IndustryMediaYoutubeThumbnail;
    subjectKey: string;
    companyId?: string;
    projectId?: string;
    importance: IndustryEventImportance;
    publishedAbsoluteWeek: number;
    lastPerformanceAbsoluteWeek: number;
    views: number;
    likes: number;
    comments: string[];
    outcome: IndustryMediaYoutubeOutcome;
    subscriberDelta: number;
    estimatedRevenue: number;
    responseId?: string;
    responseOutcome?: IndustryMediaResponseOutcome;
    /** C6 rumour/leak/prediction examined by this video. */
    mediaClaimId?: string;
}

export type IndustryMediaFandomArchetype =
    | 'DEVOTED'
    | 'CREATIVE'
    | 'EVENT'
    | 'PROTECTIVE'
    | 'ANALYTICAL'
    | 'VOLATILE';

export type IndustryMediaCampaignType =
    | 'COUNTDOWN'
    | 'WATCH_PARTY'
    | 'FAN_EDIT'
    | 'AWARD_DRIVE'
    | 'SAVE_THE_PROJECT'
    | 'CONTINUE_THE_UNIVERSE'
    | 'DEFEND_SUBJECT'
    | 'CELEBRATE'
    | 'CASTING_WISH'
    | 'HASHTAG_CLASH';

export type IndustryMediaCampaignStage = 'SPARK' | 'RALLY' | 'PEAK' | 'AFTERMATH' | 'CLOSED';
export type IndustryMediaCampaignOutcome = 'BREAKOUT' | 'STRONG' | 'MODEST' | 'FIZZLED' | 'MESSY';
export type IndustryMediaCampaignParticipationMode = 'JOIN' | 'THANK';

export interface IndustryMediaCampaignMoment {
    schemaVersion: 1;
    id: string;
    campaignId: string;
    absoluteWeek: number;
    stage: IndustryMediaCampaignStage;
    caption: string;
    reach: number;
    participation: number;
    sentiment: number;
    heat: number;
    instagramPostId?: string;
    xPostId?: string;
}

export interface IndustryMediaCampaignParticipation {
    mode: IndustryMediaCampaignParticipationMode;
    absoluteWeek: number;
    playerPostId?: string;
    followerDelta: number;
    fanLoyaltyDelta: number;
    controversyDelta: number;
}

export interface IndustryMediaFandom {
    schemaVersion: 1;
    id: string;
    name: string;
    handle: string;
    bio: string;
    primaryColor: string;
    secondaryColor: string;
    avatar: string;
    motif: string;
    subjectKey: string;
    subjectName: string;
    companyId?: string;
    projectId?: string;
    universeId?: string;
    platformId?: string;
    talentId?: string;
    archetype: IndustryMediaFandomArchetype;
    homeRegionId: string;
    languageId: string;
    size: number;
    loyalty: number;
    activity: number;
    coordination: number;
    optimism: number;
    volatility: number;
    formedAbsoluteWeek: number;
    lastActiveAbsoluteWeek: number;
    friendlySubjectKeys: string[];
    rivalSubjectKeys: string[];
    recentCampaignIds: string[];
}

export interface IndustryMediaCampaign {
    schemaVersion: 1;
    id: string;
    campaignKey: string;
    fandomId: string;
    industryEventId: string;
    mediaStoryId: string;
    evidenceEventIds: string[];
    youtubeVideoId?: string;
    responseId?: string;
    subjectKey: string;
    type: IndustryMediaCampaignType;
    hashtag: string;
    headline: string;
    purpose: string;
    context: string;
    stage: IndustryMediaCampaignStage;
    startedAbsoluteWeek: number;
    lastAdvancedAbsoluteWeek: number;
    nextEligibleAbsoluteWeek: number;
    terminalAbsoluteWeek?: number;
    reach: number;
    participation: number;
    coordination: number;
    sentiment: number;
    heat: number;
    performanceRoll: number;
    outcome?: IndustryMediaCampaignOutcome;
    playerRelated: boolean;
    moments: IndustryMediaCampaignMoment[];
    playerParticipation?: IndustryMediaCampaignParticipation;
    /** C6 rumour/leak/prediction lineage when a campaign reacts to a claim. */
    mediaClaimId?: string;
}

export type IndustryMediaClaimKind = 'RUMOUR' | 'LEAK' | 'PREDICTION';
export type IndustryMediaClaimStatus =
    | 'OPEN'
    | 'CONFIRMED'
    | 'PARTLY_CONFIRMED'
    | 'REFUTED'
    | 'EXPIRED_UNVERIFIED'
    | 'SUPERSEDED';
export type IndustryMediaClaimCategory =
    | 'CASTING'
    | 'PROJECT_STATUS'
    | 'PLATFORM_DESTINATION'
    | 'RELEASE_WINDOW'
    | 'FRANCHISE_DIRECTION'
    | 'AWARDS'
    | 'COMPANY_MOVE'
    | 'PROJECT_OUTCOME';
export type IndustryMediaClaimConfidence = 'TENTATIVE' | 'CREDIBLE_CHATTER' | 'STRONG_SOURCING';

export interface IndustryMediaClaimTarget {
    expectedEventTypes: IndustryEventType[];
    companyId?: string;
    projectId?: string;
    platformId?: string;
    rightsContractId?: string;
    universeId?: string;
    talentId?: string;
    awardEventId?: string;
    expectedCountryIds?: string[];
    expectedAbsoluteWeek?: number;
    toleranceWeeks?: number;
    expectedOutcome?: string;
}

export interface IndustryMediaLeakIntentSnapshot {
    sourceSystem: 'PLATFORM_AI' | 'STUDIO_AI' | 'INDUSTRY_INTELLIGENCE';
    intentionId: string;
    intentionType: 'COMMISSION' | 'FRANCHISE' | 'RELEASE_WINDOW' | 'RIGHTS_TARGET' | 'CASTING_DIRECTION';
    companyId: string;
    subjectId: string;
    targetId?: string;
    targetAbsoluteWeek?: number;
    capturedAbsoluteWeek: number;
}

export interface IndustryMediaClaimResolution {
    status: Exclude<IndustryMediaClaimStatus, 'OPEN'>;
    absoluteWeek: number;
    eventIds: string[];
    explanation: string;
    sourceReliabilityDelta: number;
    playerCredibilityApplied?: boolean;
}

export interface IndustryMediaClaim {
    schemaVersion: 1;
    id: string;
    claimKey: string;
    kind: IndustryMediaClaimKind;
    status: IndustryMediaClaimStatus;
    category: IndustryMediaClaimCategory;
    confidence: IndustryMediaClaimConfidence;
    subjectKey: string;
    subjectName: string;
    anchorIndustryEventId: string;
    anchorStoryId: string;
    evidenceEventIds: string[];
    institutionId: string;
    personalityId?: string;
    publicationChannel: IndustryMediaChannel;
    importance: IndustryEventImportance;
    headline: string;
    summary: string;
    knownEvidence: string;
    interpretation?: string;
    target: IndustryMediaClaimTarget;
    createdAbsoluteWeek: number;
    earliestResolutionAbsoluteWeek: number;
    expiryAbsoluteWeek: number;
    lastEvaluatedAbsoluteWeek: number;
    playerRelated: boolean;
    leakIntentSnapshot?: IndustryMediaLeakIntentSnapshot;
    resolution?: IndustryMediaClaimResolution;
    discussionId?: string;
    responseId?: string;
    youtubeVideoId?: string;
    fandomId?: string;
    campaignId?: string;
}

export interface IndustryMediaSourceRecord {
    schemaVersion: 1;
    id: string;
    sourceId: string;
    institutionId: string;
    personalityId?: string;
    category: IndustryMediaClaimCategory;
    calls: number;
    confirmed: number;
    partlyConfirmed: number;
    refuted: number;
    expired: number;
    reliability: number;
    currentStreak: number;
    lastResolvedAbsoluteWeek: number;
    recentClaimIds: string[];
}

export type IndustryMediaNarrativeTheme =
    | 'AMBITIOUS_RISK_TAKER'
    | 'RECKLESS_SPENDER'
    | 'AWARDS_POWERHOUSE'
    | 'FRANCHISE_ARCHITECT'
    | 'OVERHYPED_STAR'
    | 'RELIABLE_HITMAKER'
    | 'COMEBACK'
    | 'DECLINE'
    | 'GLOBAL_EXPANSION'
    | 'FADING_DOMINANCE'
    | 'DIFFICULT_COLLABORATOR'
    | 'UNDERDOG';
export type IndustryMediaNarrativePolarity = 'POSITIVE' | 'NEGATIVE' | 'MIXED';
export type IndustryMediaNarrativeStage = 'EMERGING' | 'ESTABLISHED' | 'DEFINING' | 'FADING' | 'RESOLVED';
export type IndustryMediaNarrativeLandmarkKind =
    | 'ORIGIN'
    | 'SUPPORT'
    | 'CONTRADICTION'
    | 'PLAYER_CONFRONTATION'
    | 'CLAIM_RESOLUTION'
    | 'TURNING_POINT'
    | 'LATEST';

export interface IndustryMediaNarrativeLandmark {
    id: string;
    kind: IndustryMediaNarrativeLandmarkKind;
    industryEventIds: string[];
    absoluteWeek: number;
    summary: string;
    impact: number;
    mediaClaimId?: string;
    mediaResponseId?: string;
}

export interface IndustryMediaNarrative {
    schemaVersion: 1;
    id: string;
    narrativeKey: string;
    subjectKey: string;
    subjectName: string;
    theme: IndustryMediaNarrativeTheme;
    polarity: IndustryMediaNarrativePolarity;
    stage: IndustryMediaNarrativeStage;
    strength: number;
    confidence: number;
    supportingEvidence: number;
    contradictingEvidence: number;
    primaryStoryId: string;
    primaryIndustryEventId: string;
    firstAbsoluteWeek: number;
    lastAdvancedAbsoluteWeek: number;
    nextEligiblePublicationAbsoluteWeek: number;
    lastPublishedAbsoluteWeek?: number;
    resolvedAbsoluteWeek?: number;
    landmarks: IndustryMediaNarrativeLandmark[];
    playerRelated: boolean;
}

export type IndustryMediaRelationshipDirection = 'IMPROVING' | 'WORSENING' | 'STABLE';
export type IndustryMediaFeudState = 'NONE' | 'BUILDING' | 'ACTIVE' | 'COOLING' | 'RESOLVED';

export interface IndustryMediaRelationship {
    schemaVersion: 1;
    id: string;
    relationshipKey: string;
    personalityId: string;
    subjectKey: string;
    subjectName: string;
    counterpartPersonalityId?: string;
    affinity: number;
    respect: number;
    trust: number;
    tension: number;
    familiarity: number;
    direction: IndustryMediaRelationshipDirection;
    feudState: IndustryMediaFeudState;
    conflictEventIds: string[];
    /** Distinct entered weeks carrying feud-qualifying evidence. */
    conflictAbsoluteWeeks: number[];
    landmarkInteractionIds: string[];
    firstInteractionAbsoluteWeek: number;
    lastMeaningfulInteractionAbsoluteWeek: number;
    lastIndustryEventId?: string;
    playerRelated: boolean;
}

export interface IndustryMediaPrEffectVector {
    reputation: number;
    controversy: number;
    followers: number;
    projectBuzz: number;
    mediaStance: number;
    discussionHeat: number;
    relationshipTension: number;
    narrativeMomentum: number;
}

export interface IndustryMediaPrIntervention {
    schemaVersion: 1;
    id: string;
    interventionKey: string;
    absoluteWeek: number;
    tier: TeamMember['tier'];
    importance: IndustryEventImportance;
    rawEffects: IndustryMediaPrEffectVector;
    appliedEffects: IndustryMediaPrEffectVector;
    outcomeLabel?: string;
    summary: string;
    sourceId?: string;
    projectId?: string;
}

export type ProjectPromotionChannel = 'X' | 'INSTAGRAM' | 'YOUTUBE' | 'PRESS' | 'RED_CARPET';
export type ProjectPromotionType = 'PROJECT_PROMO' | 'ANNOUNCEMENT' | 'BTS' | 'REEL' | 'CELEBRATION' | 'INTERVIEW' | 'PREMIERE';

export interface ProjectPromotionAttribution {
    schemaVersion: 1;
    id: string;
    attributionKey: string;
    publicationId: string;
    projectId: string;
    projectName: string;
    channel: ProjectPromotionChannel;
    promotionType: ProjectPromotionType;
    absoluteWeek: number;
    baseBuzzDelta: number;
    fatigueMultiplier: number;
    prMultiplier: number;
    appliedBuzzDelta: number;
    prInterventionId?: string;
}

export interface IndustryMediaStory {
    schemaVersion: 1;
    id: string;
    subjectKey: string;
    category: IndustryMediaStoryCategory;
    stage: IndustryMediaStoryStage;
    importance: IndustryEventImportance;
    primaryIndustryEventId: string;
    industryEventIds: string[];
    firstAbsoluteWeek: number;
    lastAdvancedAbsoluteWeek: number;
    nextEligiblePublicationWeek?: number;
    headline: string;
    detail: string;
    channelEligibility: IndustryMediaChannel[];
    publishedChannels: IndustryMediaChannel[];
    companyId?: string;
    companyName?: string;
    platformId?: string;
    projectId?: string;
    productionId?: string;
    rightsContractId?: string;
    transactionId?: string;
    awardEventId?: string;
    resolutionIndustryEventId?: string;
    resolutionAbsoluteWeek?: number;
}

export interface IndustryMediaWorldState {
    schemaVersion: 7;
    lastProcessedAbsoluteWeek: number;
    stories: IndustryMediaStory[];
    eventStoryIndex: Record<string, string>;
    publishedBeatKeys: string[];
    institutions: IndustryMediaInstitution[];
    personalities: IndustryMediaPersonality[];
    subjectStances: IndustryMediaSubjectStance[];
    storyAssignments: IndustryMediaStoryAssignment[];
    discussions: IndustryMediaDiscussion[];
    playerResponses: IndustryMediaPlayerResponse[];
    processedDiscussionKeys: string[];
    processedResponseKeys: string[];
    creatorChannels: IndustryMediaCreatorChannel[];
    youtubeVideos: IndustryMediaYoutubeVideo[];
    processedYoutubeKeys: string[];
    fandoms: IndustryMediaFandom[];
    campaigns: IndustryMediaCampaign[];
    processedFandomKeys: string[];
    claims: IndustryMediaClaim[];
    sourceRecords: IndustryMediaSourceRecord[];
    processedClaimKeys: string[];
    narratives: IndustryMediaNarrative[];
    mediaRelationships: IndustryMediaRelationship[];
    prInterventions: IndustryMediaPrIntervention[];
    promotionAttributions: ProjectPromotionAttribution[];
    processedC7Keys: string[];
}

export interface StreamingPlatformEcosystemState {
    schemaVersion: number;
    lastProcessedAbsoluteWeek: number;
    launchSequence: number;
    operators: Record<string, StreamingEcosystemOperator>;
    markets: Record<string, StreamingEcosystemMarket>;
    eventHistory: StreamingEcosystemEvent[];
}

export interface StreamingCompanySummary {
    id: string;
    name: string;
    kind: 'CORE' | 'GLOBAL' | 'REGIONAL' | 'DYNAMIC' | 'OTHERS' | 'PLAYER';
    brand: StreamingPlatformBrandPresentation;
    homeCountryId?: string;
    countryId?: string;
    sharePercent?: number;
    subscribersMillions?: number;
    valuationBillions?: number;
    momentum?: number;
    lifecycle?: StreamingEcosystemLifecycle;
    corePlatformId?: PlatformId;
    cashMillions?: number;
    technology?: number;
    cataloguePower?: number;
    localization?: number;
    prestige?: number;
    activeCountryIds?: string[];
    activeProjectCount?: number;
    activeResearchProgramCount?: number;
    lastProcessedAbsoluteWeek?: number;
}
export type ReleaseScale = 'GLOBAL' | 'MASS' | 'LIMITED';
export type ReleaseStrategy = 'THEATRICAL' | 'STREAMING_ONLY';
export type ScreeningStrategy = 'REGIONAL' | 'NATIONAL' | 'INTERNATIONAL';
export type BoxOfficeRegionId =
    | 'NORTH_AMERICA'
    | 'SOUTH_AMERICA'
    | 'EUROPE'
    | 'ASIA'
    | 'AFRICA'
    | 'OCEANIA';
export type CinemaChainId =
    | 'EMPIRE_CINEMAS'
    | 'Z_CINEMAS'
    | 'NOVA_CIRCUIT'
    | 'PRISM_HALLS'
    | 'ARCLIGHT_GRID'
    | 'CROWNSCREEN';
export type CinemaChainAudienceStrength = 'MASS' | 'PREMIUM' | 'FAMILY' | 'STAR_DRIVEN' | 'PRESTIGE' | 'FRANCHISE' | 'YOUTH' | 'URBAN';
export type MusicArtistFameTier = 'EMERGING' | 'KNOWN' | 'STAR' | 'SUPERSTAR' | 'LEGEND';
export type MusicArtistAvailability = 'COMMON' | 'SELECTIVE' | 'RARE';
export type MusicArtistScandalRisk = 'LOW' | 'MEDIUM' | 'HIGH';
export type MusicArtistGender = 'MALE' | 'FEMALE' | 'GROUP' | 'UNKNOWN';
export type MusicCreditRole = 'LEAD_SINGLE' | 'END_CREDIT_SONG' | 'SOUNDTRACK_EP' | 'PROMO_ALBUM' | 'TRAILER_ANTHEM' | 'MUSIC_VIDEO_TIE_IN';
export type ProjectMusicStrategy = 'COMPOSER_ONLY' | 'LEAD_SINGLE' | 'SOUNDTRACK_EP' | 'PROMO_ALBUM' | 'MUSIC_VIDEO_TIE_IN';
export type CampaignPositioning = 'MASS_EVENT' | 'PRESTIGE_PUSH' | 'FANBASE_MOBILIZATION' | 'VIRAL_HEAT' | 'SLEEPER_BUILD';
export type CampaignTimeline = 'FRONT_LOADED_OPENING' | 'BALANCED_ROLLOUT' | 'SLOW_BURN_WOM' | 'LAST_WEEK_BLITZ';
export type CampaignRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'SEVERE';
export type CampaignRealityOutcome =
    | 'CAMPAIGN_DELIVERED'
    | 'OVERHYPED'
    | 'HIDDEN_GEM'
    | 'MISPOSITIONED'
    | 'PRESTIGE_REJECTED'
    | 'VIRAL_BACKLASH'
    | 'WORD_OF_MOUTH_BREAKOUT'
    | 'EVENT_DROP_OFF';
export type MarketingChannelId =
    | 'TRAILER_LAUNCH'
    | 'SOCIAL_DIGITAL'
    | 'TV_OUTDOOR'
    | 'RED_CARPET'
    | 'CRITIC_SCREENINGS'
    | 'INFLUENCER_PUSH'
    | 'INTERNATIONAL'
    | 'FAN_EVENTS';
export type MarketingChannelAllocations = Partial<Record<MarketingChannelId, number>>;

export interface BoxOfficeRegion {
    id: BoxOfficeRegionId;
    label: string;
    shortLabel: string;
    marketWeight: number;
}

export interface CinemaChainRegionalTerms {
    screens: number;
    exhibitorCut: number;
    bookingCost: number;
    footfallPower: number;
    prestigeSupport: number;
    volatility: number;
    note: string;
}

export interface CinemaChain {
    id: CinemaChainId;
    name: string;
    logoMark: string;
    brandColor: string;
    personality: string;
    globalReputation: number;
    audienceStrengths: CinemaChainAudienceStrength[];
    regionalTerms: Record<BoxOfficeRegionId, CinemaChainRegionalTerms>;
}

export interface TheatricalChainReceipt {
    chainId: CinemaChainId;
    chainName: string;
    gross: number;
    studioReceipts: number;
    exhibitorReceipts: number;
    screens: number;
    expectedFootfall: number;
    exhibitorCut: number;
    /** On a rolled-up finished film: the cut of the last week this chain sold tickets. */
    lastActiveExhibitorCut?: number;
}

export interface TheatricalRegionReceipt {
    regionId: BoxOfficeRegionId;
    regionLabel: string;
    regionShortLabel: string;
    gross: number;
    studioReceipts: number;
    exhibitorReceipts: number;
    screens: number;
    expectedFootfall: number;
    averageExhibitorCut: number;
    holdModifier: number;
    chainReceipts: TheatricalChainReceipt[];
}

export interface TheatricalDistributionBreakdown {
    distributionDeductions?:number;
    week: number;
    gross: number;
    studioReceipts: number;
    exhibitorReceipts: number;
    totalScreens: number;
    expectedFootfall: number;
    averageExhibitorCut: number;
    studioShare: number;
    distributionModifier: number;
    overscreeningPenalty: number;
    underReleasePenalty: number;
    regionReceipts: TheatricalRegionReceipt[];
    /** First entry of a finished film: the region detail of this many weeks is summed here. */
    rolledUpWeeks?: number;
}

export interface StreamingRegionBreakdown {
    regionId: BoxOfficeRegionId;
    regionLabel: string;
    regionShortLabel: string;
    views: number;
    revenue: number;
    audienceShare: number;
    retentionModifier: number;
}

export interface StreamingDistributionBreakdown {
    week: number;
    platformId: PlatformId;
    views: number;
    revenue: number;
    primaryRegionId: BoxOfficeRegionId;
    globalReachScore: number;
    regionBreakdowns: StreamingRegionBreakdown[];
    /** First entry of a finished title: the region detail of this many weeks is summed here. */
    rolledUpWeeks?: number;
}

export interface CampaignFitSnapshot {
    positioning: CampaignPositioning;
    fitScore: number;
    falseMarketingRisk: CampaignRiskLevel;
    overspendRisk: CampaignRiskLevel;
    audienceMatch: number;
    criticMatch: number;
    recommendedSpendCap: number;
    warning: string;
    strengths: string[];
    risks: string[];
}

export interface CampaignForecastSnapshot {
    timeline: CampaignTimeline;
    openingWeekendLow: number;
    openingWeekendHigh: number;
    totalRevenueLow: number;
    totalRevenueHigh: number;
    breakEvenChance: number;
    weekTwoDropRisk: number;
    streamingBidBoost: number;
    awardsVisibility: number;
    franchiseValueImpact: number;
    confidenceLabel: 'Early Estimate' | 'Volatile Estimate' | 'Market Read';
}

export interface CampaignRealitySnapshot {
    outcome: CampaignRealityOutcome;
    label: string;
    tone: 'POSITIVE' | 'MIXED' | 'NEGATIVE';
    promised: string;
    audienceRead: string;
    criticRead: string;
    summary: string;
    forecastShift: string;
    audienceScore: number;
    criticScore: number;
    buzzDelta: number;
    reputationDelta: number;
    franchiseValueDelta: number;
    newsworthy: boolean;
    checkedWeek: number;
    checkedYear: number;
}

export interface CampaignItem {
    id: string;
    name: string;
    cost: number;
    buzzImpact: number;
    description: string;
    type: 'SOCIAL' | 'TV' | 'EVENT' | 'PREMIERE' | 'OTHER';
}
export type OutcomeTier = 'MASSIVE_SUCCESS' | 'SUCCESS' | 'NEUTRAL' | 'FAILURE' | 'MAJOR_FAILURE';
export type ProjectSubtype = 'STANDALONE' | 'SEQUEL' | 'SPINOFF' | 'REBOOT' | 'UNIVERSE_ENTRY' | 'UNIVERSE_EVENT' | 'UNIVERSE_CROSSOVER';
export type GreenlightPacingId = 'SLOW' | 'MODERATE' | 'FAST' | 'FRENETIC';
export type UniversePhase = 'PHASE_1_ORIGINS' | 'PHASE_2_EXPANSION' | 'PHASE_3_WAR' | 'PHASE_4_MULTIVERSE';
export type SeriesStatus = 'N/A' | 'RUNNING' | 'CANCELLED' | 'ENDED';
export type PlayerReturnStatus = 'RETURNING' | 'WRITTEN_OFF' | 'KILLED_OFF';
export type NPCTier = 'A_LIST' | 'ESTABLISHED' | 'RISING' | 'INDIE' | 'ICON' | 'UNKNOWN';
export type NPCPrestige = 'COMMERCIAL' | 'PRESTIGE' | 'MIXED';
export type CrewOccupation = 'CINEMATOGRAPHER' | 'COMPOSER' | 'LINE_PRODUCER' | 'VFX_SUPERVISOR';
export type CrewMarketTier = 'LEGEND' | 'PROFESSIONAL' | 'INDIE';
export type ActorTrait = 'DIVA' | 'METHOD' | 'WORKAHOLIC' | 'UNRELIABLE' | 'EASY_GOING' | 'BOX_OFFICE_POISON' | 'PROFESSIONAL' | 'AMBITIOUS';
export type ContractType = 'MOVIE_DEAL';
export type PaymentMode = 'UPFRONT' | 'WEEKLY_INSTALLMENTS';
export type ProjectMemoryTag = string;
export type AdType = 'INTERSTITIAL' | 'REWARDED_CASH' | 'REWARDED_ENERGY' | 'REWARDED_STATS' | 'REWARDED_SKILL' | 'REWARDED_GENRE' | 'REWARDED_BAILOUT';

// Interfaces

export interface ActorSkills {
    delivery: number;
    memorization: number;
    expression: number;
    improvisation: number;
    discipline: number;
    presence: number;
    charisma: number;
    writing: number;
}

export interface Stats {
    health: number;
    happiness: number;
    looks: number;
    body: number;
    fame: number;
    reputation: number;
    experience: number;
    talent: number;
    followers: number;
    skills: ActorSkills;
    directorSkills?: DirectorStats;
    genreXP: Record<string, number>;
}

export interface BusinessConfig {
    quality: 'BUDGET' | 'STANDARD' | 'PREMIUM' | 'LUXURY';
    pricing: 'LOW' | 'MARKET' | 'HIGH' | 'EXORBITANT';
    marketing: 'LOW' | 'MEDIUM' | 'HIGH'; // Legacy setting, can be ignored or used for auto-preset
    marketingBudget?: {
        social: number;
        influencer: number;
        billboard: number;
        tv: number;
    };
    theme?: string;
    productionType?: string;
    amenities?: string[];
    headOfProductionId?: string; // New: For Production House
}

export interface BusinessStats {
    weeklyRevenue: number;
    weeklyExpenses: number;
    weeklyProfit: number;
    lifetimeRevenue: number;
    valuation: number;
    brandHealth: number;
    customerSatisfaction: number;
    riskLevel: number;
    hype: number;
    studioMomentum?: number;
    investorConfidence?: number;
    recentHitStreak?: number;
    recentFlopStreak?: number;
    recentReleaseOutcomes?: string[];
    processedReleaseOutcomeIds?: string[];
    capacity?: number;
    inventory?: number;
    locations?: number;
}

export interface BusinessStaff {
    id: string;
    name: string;
    role: string;
    skill: number;
    salary: number;
    morale: number;
}

export interface BusinessProduct {
    id: string;
    name: string;
    catalogId: string;
    quality: number;
    productionCost: number;
    sellingPrice: number;
    appeal: number;
    unitsSold: number;
    active: boolean;
    inventory: number;
}

export interface EmployeeCandidate {
    id: string;
    name: string;
    role: 'MANAGER' | 'STAFF' | 'SALESPERSON';
    skill: number;
    salary: number;
}

export interface WriterStats {
    creativity: number;
    dialogue: number;
    structure: number;
    pacing: number;
}

export interface DirectorStats {
    vision: number;
    technical: number;
    leadership: number;
    style: number;
}

export interface ScriptOption {
    questionId: string;
    choiceId: string;
}

export interface ScriptAttributes {
    plot: number;
    characters: number;
    pacing: number;
    dialogue: number;
    action?: number;
    originality?: number;
}

export interface Script {
    id: string;
    title: string;
    genres: Genre[];
    status: ScriptStatus;
    quality: number;
    options: ScriptOption[];
    writerId: string | null;
    assignedSkill?: number;
    assignedSpeed?: number;
    weeksInDevelopment: number;
    totalDevelopmentWeeks: number;
    isOriginal: boolean;
    projectType: ProjectType;
    format?: ProjectFormat;
    targetAudience?: TargetAudience;
    episodes?: number;
    baseQuality?: number;
    logline?: string;
    attributes?: ScriptAttributes;
    /** Flexible creative intent. It guides casting without fixing cast size. */
    storyCompass?: StoryCompass;
    sourceMaterial?: 'ORIGINAL' | 'ADAPTATION' | 'SEQUEL' | 'SPINOFF';
    sourceMaterialType?: 'BOOK' | 'ARTICLE' | 'SCREENPLAY' | 'GAME' | 'GRAPHIC_NOVEL' | 'SPEC_SCRIPT' | 'LIFE_RIGHTS' | 'DOCUMENTARY_SUBJECT';
    subjectName?: string;
    subjectType?: ScriptSubjectType;
    connectedProjectIntent?: 'AUTO' | 'SOLO' | 'CROSSOVER' | 'EVENT' | 'REBOOT';
    author?: string;
    hype?: number;
    tags?: string[];
    franchiseId?: string;
    universeId?: UniverseId;
    universeSagaName?: string;
    universePhaseName?: string;
    installmentNumber?: number;
    customPoster?: CustomPoster;
    /** #301: what the last season's finale built, for a next season */
    previousSeasonHype?: number;
    lockedStreamingFunding?: LockedStreamingFunding;
    developmentCost?: number;
    /** Recorded only when this studio actually pays new development/acquisition
     * cash. Missing legacy evidence receives no retrospective cash credit. */
    developmentPayment?: { studioId: string; cashPaid: number; allocatedProjectId?: string };
    purchaseCost?: number;
    createdAtWeek?: number;
    producedAtWeek?: number;
    returningTalent?: {
        role: 'DIRECTOR' | 'LEAD_ACTOR' | 'SUPPORTING_ACTOR' | 'CINEMATOGRAPHER' | 'COMPOSER' | 'LINE_PRODUCER' | 'VFX_SUPERVISOR';
        id: string;
        originalSalary: number;
        newDemand: number;
        negotiated: boolean;
        accepted: boolean;
        attemptsLeft?: number;
        /** Optional sequel leverage; absent on old scripts means zero. */
        backendDemandPoints?: number;
        acceptedBackendPoints?: number;
    }[];
}

export type WriterTier = 'ASPIRING' | 'COMMON' | 'A_LIST';

export interface Writer {
    id: string;
    name: string;
    skill: number;
    fee: number;
    speed: number;
    tier: WriterTier;
    stats: WriterStats;
}

export interface ProjectConcept {
    id: string;
    scriptId: string;
    /** #301: the season's money, while the wizard is still open */
    episodeBudgetShares?: number[];
    /** 21 Nov 2026: the player's episode count for a series nobody ordered (absent = the script's own count) */
    episodeCount?: number;
    /** Optional saved Greenlight choices; absent on old drafts means no backend promises. */
    talentBackendDraft?: Record<string, number>;
    lastUpdated: number;
    crewModes: Record<string, 'HIRE' | 'SELF' | 'IN_HOUSE'>;
    selectedCrew: Record<string, string | null>;
    castList: {
        id: string,
        role: string,
        actorId: string | null,
        actorName?: string,
        roleType?: RoleType,
        salary?: number,
        characterId?: string,
        characterName?: string,
        sourceUniverseId?: UniverseId,
        storyFunction?: CharacterStoryFunction,
        storyRole?: CharacterStoryRole,
        abilityType?: CharacterAbilityType,
        nature?: CharacterNature,
        identitySource?: CharacterIdentitySource
    }[];
    backgroundCastingPlan?: BackgroundCastingPlan;
    selectedLocations: string[]; // Changed from selectedLocation: string | null
    tone: number;
    reservedMarketingBudget?: number;
    marketingBudgetSpent?: number;
    marketingBudgetRemaining?: number;
    equipmentChoices?: Record<string, string>;
    musicStrategy?: ProjectMusicStrategy;
    selectedMusicArtistTargetCount?: number;
    selectedMusicCreditRoles?: MusicCreditRole[];
    selectedMusicArtistIds?: string[];
    musicPlan?: ProjectMusicPlan;
    investorRaiseAmount?: number;
    investorFundingMode?: ProjectInvestorFundingMode;
    selectedInvestorIds?: string[];
    investorPlan?: ProjectInvestorPlan;
    lastStep?: 'SELECT_SCRIPT' | 'DIRECTOR' | 'CAST' | 'CREW' | 'EQUIPMENT' | 'LOCATION' | 'SETUP' | 'TONE' | 'CONFIRM';
    customPoster?: CustomPoster;
    lockedStreamingFunding?: LockedStreamingFunding;
    /** #273: names chosen while setting the project up */
    episodeNameSet?: number;
    customEpisodeNames?: Record<string, string>;
    format?: ProjectFormat;
    subjectName?: string;
    subjectType?: ScriptSubjectType;
    /** Shared story intent used by scripts, Greenlight, offers, and reactions. */
    storyCompass?: StoryCompass;
    connectedProjectIntent?: 'AUTO' | 'SOLO' | 'CROSSOVER' | 'EVENT' | 'REBOOT';
    universeId?: UniverseId;
    franchiseId?: string;
    installmentNumber?: number;
}

export interface StudioDepartments {
    writing: number;
    directing: number;
    casting: number;
    production: number;
    postProduction: number;
}

export interface StudioEquipment {
    cameras: number;
    lighting: number;
    sound: number;
    practicalEffects: number;
}

export interface StudioLegacyCatalogItem {
    id: string;
    title: string;
    year: number;
    week: number;
    revenue: number;
    quality: number;
    outcome: string;
    genre: Genre;
    projectType: ProjectType;
    source: 'WORLD_CATALOG' | 'VENTURE_HISTORY' | 'ACQUISITION_SUMMARY';
    universeId?: UniverseId;
    franchiseId?: string;
}

export interface StudioLegacyFranchise {
    id: string;
    name: string;
    catalogItemIds: string[];
    universeId?: UniverseId;
    estimated: boolean;
}

export interface StudioAcquisitionPortfolio {
    version: 1;
    sourceStudioId: StudioId;
    importedWeek: number;
    importedYear: number;
    assetDataSource: 'SAVE_DATA' | 'MIXED' | 'FORBES_ESTIMATE';
    catalog: StudioLegacyCatalogItem[];
    franchises: StudioLegacyFranchise[];
    declaredFranchiseCount: number;
    universeIds: UniverseId[];
    universeNames: string[];
    facilityLabels: string[];
    facilitiesEstimated: boolean;
}

export type RightsPropertyType = 'CHARACTER' | 'FRANCHISE' | 'CATALOG' | 'STORY_WORLD';

export type RightsArchetype =
    | 'DORMANT_HERO'
    | 'CULT_HORROR'
    | 'FAILED_BLOCKBUSTER'
    | 'VIRAL_STORY'
    | 'STREAMING_CATALOG'
    | 'PRESTIGE_PROPERTY';

export type RightsRarity = 'COMMON' | 'UNCOMMON' | 'RARE' | 'LEGENDARY';
export type RightsSignal = 'LOW' | 'MEDIUM' | 'HIGH' | 'EXTREME';
export type RightsMarketStatus = 'AVAILABLE' | 'EXPIRED';
export type RightsInvestigationStatus =
    | 'NONE'
    | 'INVESTIGATING'
    | 'REPORT_READY'
    | 'PURSUIT_READY'
    | 'DISMISSED';
export type RightsRecommendedFormat =
    | 'FEATURE_FILM'
    | 'LIMITED_SERIES'
    | 'ONGOING_SERIES'
    | 'ANIMATED_FILM'
    | 'FRANCHISE_REBOOT';

export interface RightsInsideReport {
    estimatedValueLow: number;
    estimatedValueHigh: number;
    audienceLoyalty: RightsSignal;
    commercialPotential: RightsSignal;
    ownershipRisk: RightsSignal;
    rivalActivity: RightsSignal;
    recommendedFormat: RightsRecommendedFormat;
    hiddenAdvantage: string;
    hiddenDanger: string;
}

export interface RightsOpportunity {
    id: string;
    title: string;
    archetype: RightsArchetype;
    propertyType: RightsPropertyType;
    primaryGenre: Genre;
    shortPitch: string;
    availabilityReason: string;
    sellerName: string;
    askingPrice: number;
    rarity: RightsRarity;
    fanbase: RightsSignal;
    publicRisk: RightsSignal;
    visibleUpside: string;
    publicConcern: string;
    rivalInterest: RightsSignal;
    listedAtWeek: number;
    expiresAtWeek: number;
    marketStatus: RightsMarketStatus;
    isTracked: boolean;
    accent: string;
    emblemKey: 'SHIELD' | 'SKULL' | 'FLAME' | 'BOOK' | 'LIBRARY' | 'AWARD';
    intelligenceSeed: number;
    investigationStatus?: RightsInvestigationStatus;
    investigationStartedWeek?: number;
    investigationCompletesWeek?: number;
    investigationCost?: number;
    insideReport?: RightsInsideReport;
    reportNotifiedAtWeek?: number;
    dismissedCycle?: number;
}

export interface RightsMarketNotice {
    id: string;
    opportunityTitle: string;
    kind: 'FINAL_WEEK' | 'EXPIRED';
    week: number;
}

export type RightsDealType = 'OPTION' | 'LICENSE' | 'BUYOUT' | 'CATALOG_PURCHASE';
export type RightsNegotiationStatus =
    | 'AWAITING_RESPONSE'
    | 'ACCEPTED'
    | 'REJECTED'
    | 'COUNTEROFFER'
    | 'CREATIVE_GUARANTEE'
    | 'RIVAL_OFFER'
    | 'BIDDING_WAR'
    | 'READY_TO_SIGN'
    | 'SIGNED'
    | 'WITHDRAWN';

export interface RightsCreativeGuarantee {
    id: string;
    title: string;
    description: string;
}

export interface RightsNegotiation {
    id: string;
    opportunityId: string;
    opportunityTitle: string;
    sellerName: string;
    dealType: RightsDealType;
    openingOffer: number;
    currentOffer: number;
    askingPrice: number;
    agreedAmount?: number;
    counterAmount?: number;
    rivalAmount?: number;
    round: number;
    maxRounds: number;
    status: RightsNegotiationStatus;
    submittedWeek: number;
    responseDueWeek: number;
    responseSummary?: string;
    creativeGuarantee?: RightsCreativeGuarantee;
    isInvestigated: boolean;
    intelligenceSeed: number;
    responseNotifiedAtWeek?: number;
}

export interface OwnedRight {
    id: string;
    sourceOpportunityId: string;
    title: string;
    sellerName: string;
    propertyType: RightsPropertyType;
    archetype: RightsArchetype;
    primaryGenre: Genre;
    rarity: RightsRarity;
    accent: string;
    emblemKey: RightsOpportunity['emblemKey'];
    dealType: RightsDealType;
    purchasePrice: number;
    acquiredWeek: number;
    acquiredYear: number;
    expiresAtWeek?: number;
    projectsAllowed?: number;
    projectsUsed: number;
    creativeGuarantee?: RightsCreativeGuarantee;
    status: 'ACTIVE' | 'EXPIRED';
    ownershipSource?: 'ACQUIRED' | 'STUDIO_ORIGINAL';
    sourceProjectId?: string;
    franchiseId?: string;
    universeId?: UniverseId;
}

export type OwnedRightDevelopmentStrategy = 'FRESH_ADAPTATION' | 'REBOOT';
export type SubsidiaryOperatingModel = 'INDEPENDENT_LABEL' | 'CONTROLLED_SUBSIDIARY' | 'FULL_MERGER';
export type StudioMandateFocus = 'MOVIES_FIRST' | 'SERIES_FIRST' | 'BALANCED_SLATE' | 'FRANCHISE_EXPANSION' | 'PRESTIGE_AWARDS' | 'COMMERCIAL_HITS';
export type StudioMandateBudgetAppetite = 'LEAN' | 'STANDARD' | 'PREMIUM';
export type StudioMandateReleasePace = 'CAREFUL' | 'STEADY' | 'AGGRESSIVE';
export type StudioMandateIpStrategy = 'ORIGINALS' | 'OWNED_IP' | 'SEQUELS_REBOOTS' | 'MIXED';
export type StudioMandateTalentPolicy = 'IN_HOUSE' | 'RISING_STARS' | 'STAR_POWER' | 'MIXED';
export type StudioMandateObjective = 'PROFIT_FIRST' | 'PRESTIGE_FIRST' | 'COMMERCIAL_FIRST' | 'BALANCED';
export type StudioMandateCreativeAppetite = 'SAFE' | 'CALCULATED' | 'BOLD';
export type StudioMandateAutoProduction = 'PAUSED' | 'BOARD_REVIEW' | 'APPROVED';
export type SubsidiaryProjectProposalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'AUTO_STARTED';
export type SubsidiaryProjectSource = 'ORIGINAL' | 'OWNED_IP' | 'FRANCHISE' | 'UNIVERSE';
export type SubsidiaryPersonality = 'Commercial' | 'Prestige-focused' | 'Franchise-driven' | 'Experimental' | 'Conservative' | 'Aggressive' | 'Streaming-first';
export type SubsidiaryDecisionType = 'RISKY_PRODUCTION' | 'EMERGENCY_CAPITAL' | 'LEADERSHIP_CHANGE' | 'RIGHTS_ACQUISITION' | 'DORMANT_FRANCHISE' | 'PARTNERSHIP' | 'FLOP_RESPONSE' | 'INDEPENDENCE_REQUEST';
export type SubsidiaryDecisionStatus = 'PENDING' | 'RESOLVED' | 'DISMISSED';
export type SubsidiaryDecisionArcStatus = 'ACTIVE' | 'COMPLETED';

export interface StudioOperatingMandate {
    focus: StudioMandateFocus;
    budgetAppetite: StudioMandateBudgetAppetite;
    releasePace: StudioMandateReleasePace;
    ipStrategy: StudioMandateIpStrategy;
    talentPolicy: StudioMandateTalentPolicy;
    objective: StudioMandateObjective;
    creativeAppetite: StudioMandateCreativeAppetite;
    autoProduction: StudioMandateAutoProduction;
    updatedWeek?: number;
    updatedYear?: number;
}

export interface SubsidiaryProjectProposal {
    id: string;
    studioId: string;
    studioName: string;
    title: string;
    projectType: ProjectType;
    genre: Genre;
    budgetTier: BudgetTier;
    estimatedBudget: number;
    source: SubsidiaryProjectSource;
    sourceLabel?: string;
    franchiseId?: string;
    universeId?: UniverseId;
    installmentNumber?: number;
    /** B7 lineage back to the compact B3 idea retained at acquisition. */
    industryContentFingerprintId?: string;
    /** Saved B2 decision score used by the subsidiary mandate adapter. */
    inheritedDecisionScore?: number;
    logline: string;
    mandateSnapshot: StudioOperatingMandate;
    logic: string[];
    status: SubsidiaryProjectProposalStatus;
    createdWeek: number;
    createdYear: number;
    decidedWeek?: number;
    decidedYear?: number;
    startedScriptId?: string;
    startedConceptId?: string;
    startedCommitmentId?: string;
}

export interface SubsidiaryDecisionOption {
    id: 'APPROVE' | 'DECLINE';
    label: string;
    description: string;
    preview: string;
    tone: 'positive' | 'negative' | 'neutral';
}

export interface SubsidiaryDecision {
    id: string;
    studioId: string;
    studioName: string;
    type: SubsidiaryDecisionType;
    status: SubsidiaryDecisionStatus;
    title: string;
    summary: string;
    personality: SubsidiaryPersonality;
    recommendedAmount?: number;
    relatedTitle?: string;
    followUp?: {
        label: string;
        effect: string;
    };
    stakes: string[];
    logic: string[];
    options: SubsidiaryDecisionOption[];
    createdWeek: number;
    createdYear: number;
    dueWeek?: number;
    selectedOptionId?: SubsidiaryDecisionOption['id'];
    resolvedWeek?: number;
    resolvedYear?: number;
    outcomeSummary?: string;
}

export interface SubsidiaryDecisionArcBeat {
    label: string;
    effect: string;
    pulseWeek: number;
    pulseYear: number;
    resolvedWeek?: number;
    resolvedYear?: number;
}

export interface SubsidiaryDecisionArc {
    id: string;
    studioId: string;
    studioName: string;
    sourceDecisionId: string;
    sourceDecisionType: SubsidiaryDecisionType;
    title: string;
    summary: string;
    tone: SubsidiaryDecisionOption['tone'];
    status: SubsidiaryDecisionArcStatus;
    beats: SubsidiaryDecisionArcBeat[];
    beatsResolved: number;
    nextPulseWeek?: number;
    nextPulseYear?: number;
    createdWeek: number;
    createdYear: number;
    completedWeek?: number;
    completedYear?: number;
}

export type StudioSaleDeckStatus = 'DRAFT' | 'LISTED' | 'NEGOTIATING' | 'SIGNING' | 'CLOSED' | 'WITHDRAWN';

export type StudioSaleBuyerType =
    | 'RIVAL_STUDIO'
    | 'FAMOUS_PERSON'
    | 'PRIVATE_EQUITY'
    | 'STREAMING_PLATFORM'
    | 'NPC_PRODUCER';

export type StudioSaleOfferStatus = 'PENDING' | 'COUNTERED' | 'ACCEPTED' | 'REJECTED';

export type StudioSaleNameRights = 'BUYER_KEEPS_NAME' | 'BUYER_REBRANDS' | 'SELLER_RETAINS_NAME';

export type StudioSaleCatalogRights = 'FULL_LIBRARY' | 'FUTURE_SLATE_ONLY' | 'SELLER_RETAINS_BACK_CATALOG';

export interface StudioSaleTransferTerms {
    nameRights: StudioSaleNameRights;
    catalogRights: StudioSaleCatalogRights;
    sellerCredit: boolean;
    staffProtectionWeeks: number;
    royaltyPercent: number;
    royaltyWeeks: number;
}

export interface StudioSaleOffer {
    id: string;
    buyerName: string;
    buyerType: StudioSaleBuyerType;
    headline: string;
    amount: number;
    cashAtClose: number;
    /** Immutable original bid anchors keep repeated negotiations from compounding. */
    originalAmount?: number;
    originalRoyaltyPercent?: number;
    packageCash?: number;
    /** Net company equity before allocating proceeds to the seller ownership. */
    companyCashAtClose?: number;
    sellerOwnershipPercent?: number;
    /** Corporate holders receive their proceeds in their own treasury. */
    corporateCashAtClose?: Array<{ ownerStudioId: string; amount: number }>;
    corporateRoyaltyEstimate?: Array<{ ownerStudioId: string; amount: number }>;
    debtAssumed: number;
    bankerFee: number;
    royaltyPercent: number;
    royaltyWeeks: number;
    royaltyEstimate: number;
    royaltyCompanyEstimate?: number;
    availableWeek: number;
    availableYear: number;
    availableAfterWeeks: number;
    counterAmount?: number;
    counterRoyaltyPercent?: number;
    counterStatus?: 'PENDING' | 'ACCEPTED' | 'REJECTED';
    reputationImpact: number;
    buyerIntent: string;
    conditions: string[];
    status: StudioSaleOfferStatus;
}

export interface StudioSaleDeck {
    id: string;
    studioId: string;
    studioName: string;
    status: StudioSaleDeckStatus;
    askPrice: number;
    minimumPrice: number;
    indicativeValuation: number;
    debtAtListing?: number;
    /** Versioned balance sheet agreed with buyers; stale legacy offers require refresh. */
    saleSnapshot?: {
        version: 1;
        studios: Array<{ id: string; cash: number; debt: number; ownershipPercent: number; materialFingerprint: string }>;
    };
    listedWeek: number;
    listedYear: number;
    offerWindowWeeks: number;
    offersCloseWeek: number;
    offersCloseYear: number;
    transferTerms: StudioSaleTransferTerms;
    offers: StudioSaleOffer[];
    acceptedOfferId?: string;
    signingStartedWeek?: number;
    signingStartedYear?: number;
    closedWeek?: number;
    closedYear?: number;
}

export interface OwnedRightDevelopmentChoice {
    format: Extract<ProjectType, 'MOVIE' | 'SERIES'>;
    strategy: OwnedRightDevelopmentStrategy;
}

export interface StudioState {
    /** Direct corporate equity holder. Beneficial ownership follows this live studio. */
    equityOwnerStudioId?: string;
    /** Absolute target-equity percentages paid for by corporate holders (mixed funding). */
    equityFunding?: Array<{ ownerStudioId: string; percent: number }>;
    /** Cash anchor keeps internal capital movements from inventing asset value. */
    equityCashBasis?: { recordedValuation: number; cashBalance: number };
    scripts: Script[];
    concepts: ProjectConcept[]; // NEW: Drafts
    writers: Writer[];
    ipMarket: Script[];
    lastMarketRefreshWeek: number;
    lastWriterRefreshWeek: number;
    lastMarketRefreshAbsoluteWeek?: number;
    lastWriterRefreshAbsoluteWeek?: number;
    /** Paid script scouting is independent of the scheduled free refresh. */
    paidScoutCycle?: number;
    paidScoutCount?: number;
    lastTalentRefreshWeek?: number;
    departments?: StudioDepartments;
    equipment?: StudioEquipment;
    talentRoster?: StudioContract[];
    purchasedIPTitles?: string[];
    productionFund?: number; // NEW: Funds provided by a streaming platform for the next project
    lockedStreamingFunds?: LockedStreamingFunding[];
    platformRelations?: Record<string, PlatformFundingRelationship>;
    investorRelationships?: ProjectInvestorRelationship[];
    investorLeadershipChanges?: ProjectInvestorLeadershipChange[];
    financeLedger?: StudioFinanceEntry[];
    genreReputation?: Record<string, number>;
    marketTrends?: GenreMarketTrend[];
    rightsMarket?: RightsOpportunity[];
    rightsMarketCycle?: number;
    lastRightsMarketAdvanceWeek?: number;
    lastRightsScoutingCycle?: number;
    rightsMarketNotices?: RightsMarketNotice[];
    rightsNegotiations?: RightsNegotiation[];
    ownedRights?: OwnedRight[];
    acquisitionOrigin?: 'STUDIO_ACQUISITION';
    acquiredWeek?: number;
    acquiredYear?: number;
    acquiredAbsoluteWeek?: number;
    /** Actual completed-week receipts and operating profit; never an annualized forecast. */
    saleEarningsHistory?: Array<{ absoluteWeek: number; revenue: number; profit: number; ledgerEntryIds?: string[] }>;
    acquisitionPortfolio?: StudioAcquisitionPortfolio;
    formerNames?: string[];
    lastRenamedWeek?: number;
    lastRenamedYear?: number;
    brokenAcquisitionCommitments?: Array<'PRESERVE_STUDIO_NAME'>;
    operatingModel?: SubsidiaryOperatingModel;
    operatingModelChangedWeek?: number;
    operatingModelChangedYear?: number;
    operatingMandate?: StudioOperatingMandate;
    subsidiaryProjectProposals?: SubsidiaryProjectProposal[];
    lastSubsidiaryOperationWeek?: number;
    lastSubsidiaryOperationYear?: number;
    subsidiaryPersonality?: SubsidiaryPersonality;
    subsidiaryDecisions?: SubsidiaryDecision[];
    activeDecisionArcs?: SubsidiaryDecisionArc[];
    lastSubsidiaryDecisionWeek?: number;
    lastSubsidiaryDecisionYear?: number;
    mergedIntoStudioId?: StudioId;
    mergerIntegratedWeek?: number;
    mergerIntegratedYear?: number;
    mergerIntegrationCost?: number;
    mergerPreIntegrationBalance?: number;
    mergerPreIntegrationStats?: BusinessStats;
    saleDeck?: StudioSaleDeck;
    /** 21 Nov 2026: the player is waiting for the slate to clear so it can list this studio. While set, the studios in the
     *  sale start no new projects on their own. Cleared when a listing is withdrawn or the player resumes. */
    saleHold?: { startedWeek: number; startedYear: number };
    /** Exact private company state captured when compact AI control becomes player gameplay. */
    industryHandoffSnapshot?: StudioIndustryHandoffSnapshot;
}

export interface StudioIndustryHandoffSnapshot {
    schemaVersion: 1;
    sourceStudioId: StudioId;
    materializedAtAbsoluteWeek: number;
    ai: StudioAiRuntimeState;
    activeIndustryProductionIds: string[];
}

export interface GenreMarketTrend {
    genre: Genre;
    demand: number;
    label: 'Cold' | 'Soft' | 'Stable' | 'Hot' | 'Breakout';
    reason: string;
}

export interface LockedStreamingFunding {
    id: string;
    platformId: string;
    platformName: string;
    amount: number;
    sourceProjectId: string;
    sourceTitle: string;
    franchiseId?: string;
    installmentNumber?: number;
    projectType?: ProjectType;
    createdWeek?: number;
    createdYear?: number;
    usedByProjectId?: string;
    tier?: NextSeasonFundingTier;
    reason?: string;
    warningStage?: 'FIRST' | 'FINAL';
    deadlineExtensionWeeks?: number;
    /** Explicit delivery clock for new funding; missing preserves legacy contracts. */
    deadlineWeeks?: number;
    /** Links a platform commission to the existing studio Greenlight workflow. */
    ownedStreamingCommissionId?: string;
    fundingSource?: 'EXTERNAL_PLATFORM' | 'OWNED_STREAMING_PLATFORM' | 'AI_PLATFORM_COMMISSION';
    /** External Platform AI brief that owns this fixed production cap. */
    playerPlatformCommissionOfferId?: string;
    fixedBudgetCap?: boolean;
}

export type NextSeasonFundingTier = 'CONSERVATIVE' | 'STANDARD' | 'PREMIUM' | 'BREAKOUT' | 'RISKY_BET';

export interface PlatformFundingRelationship {
    trustModifier: number;
    recoveryWeeksRemaining: number;
    lastBreachWeek?: number;
    lastBreachYear?: number;
    completedDeals?: number;
    profitableDeals?: number;
    loyaltyScore?: number;
    realizedPartnerValue?: number;
}

export type PlatformAiPlayerCommissionStatus =
    | 'PENDING'
    | 'ACCEPTED'
    | 'DECLINED'
    | 'EXPIRED'
    | 'GREENLIT'
    | 'IN_PRODUCTION'
    | 'DELIVERED'
    | 'TRANSFERRED'
    | 'CANCELLED';

/** A streaming platform's persisted offer for the player's studio to physically produce an original. */
export interface PlatformAiPlayerCommissionOffer {
    /** #302: the rare one from a rich rival: more money to make it, a bigger fee, a higher bar */
    bigDeal?: boolean;
    /** #242: when the player was told the date */
    premiereAnnouncedAtAbsoluteWeek?: number;
    /** #246: when the platform decided on another season */
    renewalDecidedAtAbsoluteWeek?: number;
    /** 21 Nov 2026: the episodes the platform ordered (whoever orders a show sets its length; Greenlight shows it
        locked). Old offers have none and keep their script's count. */
    orderedEpisodes?: number;
    /** 21 Nov 2026 (renewals): the season this offer continues, the studio that made it, and the next-season script
        prepared there with the season's people coming back. */
    renewalOfOfferId?: string;
    preferredStudioId?: string;
    preparedScriptId?: string;
    /** #241: when the platform wrote about the missed date, and when it sued */
    deadlineNoticeAtAbsoluteWeek?: number;
    lawsuitFiledAtAbsoluteWeek?: number;
    id: string;
    platformId: PlatformId;
    platformName: string;
    platformContentPlanId: string;
    /** Stable contract identity shown until a script supplies the final production title. */
    briefReference: string;
    title: string;
    projectType: ProjectType;
    genre: Genre;
    targetAudience?: TargetAudience;
    status: PlatformAiPlayerCommissionStatus;
    productionBudget: number;
    producerFee: number;
    producerFeePaid: number;
    productionBudgetReturned: number;
    minimumImdbRating: number;
    deliveryAllowanceWeeks: number;
    createdAtAbsoluteWeek: number;
    expiresAtAbsoluteWeek: number;
    acceptedAtAbsoluteWeek: number | null;
    greenlitAtAbsoluteWeek: number | null;
    deliveredAtAbsoluteWeek: number | null;
    deliveryDeadlineAtAbsoluteWeek: number | null;
    cooldownUntilAbsoluteWeek: number | null;
    studioId: string | null;
    scriptId: string | null;
    commitmentId: string | null;
    canonicalProductionId: string | null;
    finalQualityScore: number | null;
    deliveredImdbRating: number | null;
    releasedAtAbsoluteWeek: number | null;
}

export interface StudioFinanceEntry {
    id: string;
    week: number;
    year: number;
    amount: number;
    type: 'INVESTMENT_RETURN' | 'THEATRICAL' | 'STREAMING_DEAL' | 'STREAMING_ROYALTY' | 'SOUNDTRACK' | 'TALENT_BACKEND' | 'UNIVERSE' | 'CAPITAL_INJECTION' | 'CAPITAL_WITHDRAWAL' | 'PRODUCTION_SPEND' | 'FUNDING_SURPLUS' | 'INVESTOR_FUNDING' | 'INVESTOR_PAYOUT' | 'ACQUISITION_MERGER' | 'IP_ACQUISITION' | 'STUDIO_SALE' | 'REBRAND' | 'LEGAL' | 'CINEMA_BOOKING';
    label: string;
    projectId?: string;
}

export interface ProjectHiddenStats {
    /** #314: how the edit moved this title when it was locked. Set once; its presence means the quality is final. */
    finalCutRoll?: number;
    prepaidDevelopmentCash?: number;
    /** Idempotent personal premiere recognition; never a financial payout. */
    careerRecognitionApplied?: boolean;
    /** Player-visible production estimate, distinct from hidden delivered quality. */
    estimatedQualityScore?: number;
    scriptQuality: number;
    directorQuality: number;
    castingStrength: number;
    distributionPower: number;
    rawHype: number;
    qualityScore: number;
    prestigeBonus: number;
    fameMultiplier?: number; // New: Multiplier for box office based on talent fame
    castDepthScore?: number;
    castDepthNote?: string;
    studioPrestigeScore?: number;
    isRecast?: boolean;
    connectedProjectIntent?: 'AUTO' | 'SOLO' | 'CROSSOVER' | 'EVENT' | 'REBOOT';
    linkedUniverseCastCount?: number;
    releaseWeek?: number;
    platformId?: string | null;
    streamingPlatformIds?: string[];
    streamingContractIds?: string[];
    festivalPremiere?: string | null;
    redCarpetHype?: number;
    campaignFitScore?: number;
    falseMarketingRisk?: CampaignRiskLevel;
    campaignOverspendRisk?: CampaignRiskLevel;
    campaignPromise?: CampaignPositioning;
    campaignTimeline?: CampaignTimeline;
    campaignRealityChecked?: boolean;
    campaignRealityOutcome?: CampaignRealityOutcome;
    campaignReachMultiplier?: number;
    campaignReachLabel?: 'LIMITED' | 'TARGETED' | 'WIDE' | 'EVENT';
    backendPct?: number;
    musicBuzz?: number;
    musicRisk?: number;
    musicBudget?: number;
    musicOpeningLiftPct?: number;
    musicAudienceReachLiftPct?: number;
    musicSocialHypeLift?: number;
    musicTrailerStrengthLift?: number;
    musicControversyRisk?: number;
    musicMismatchBacklashRisk?: number;
    musicAwardChanceLift?: number;
    musicStreamingInterestLiftPct?: number;
    musicImpactLabel?: string;
    nextSeasonFundingAmount?: number;
    nextSeasonFundingPlatformId?: string | null;
    nextSeasonFundingSourceProjectId?: string;
    nextSeasonFundingUsedByProjectId?: string;
    nextSeasonFundingTier?: NextSeasonFundingTier;
    nextSeasonFundingReason?: string;
    // Exact current-season financing. Keep this separate from nextSeasonFundingAmount,
    // which is a future renewal cap until a continuation actually uses it.
    platformProductionFundingApplied?: number;
    productionFundApplied?: number;
    studioCashAtRisk?: number;
    investorFundingApplied?: number;
    greenlightPackageBudget?: number;
    platformFundedPremiere?: boolean;
    platformFundedPremiereConfirmed?: boolean;
    ownedStreamingCommissionId?: string;
    ownedStreamingOriginal?: boolean;
    /** #292: what the last season's finale left this one: its first four weeks */
    previousSeasonHype?: number;
    /** #244: it goes on the player's own service: no bids, no fee */
    ownPlatformRelease?: boolean;
    /** #244: in cinemas now; it goes on the player's own service the week after they close */
    ownPlatformAfterCinema?: boolean;
    /** #253: 0: it goes on the shelf when cinemas close, and Content schedules it. Otherwise it goes live by itself this many weeks after they close. */
    ownPlatformAfterCinemaWeeks?: number;
    ownedStreamingCommissionedBy?: string;
    /** #288: an outside studio makes this Original for the player's platform */
    outsideOriginal?: boolean;
    playerPlatformCommissionOfferId?: string;
    playerPlatformCommissionMinimumImdb?: number;
    playerPlatformCommissionDeadlineAbsoluteWeek?: number;
    ownedStreamingPhysicalProducerName?: string;
    ownedStreamingReleaseScope?: StreamingOriginalReleaseScope;
    ownedStreamingReleasePattern?: StreamingOriginalReleasePattern;
    ownedStreamingLocalizationPackage?: StreamingOriginalLocalizationPackage;
    rareChaosResolved?: boolean;
    rareChaosKind?: RareHollywoodChaosKind;
    rareChaosReason?: string;
    rareChaosPlatformId?: string | null;
    rareChaosFundingCap?: number;
    rareChaosResolvedWeek?: number;
    rareChaosResolvedYear?: number;
    forcedRareChaosKind?: RareHollywoodChaosKind;
    boxOfficeCapRoll?: number;
    boxOfficeTotalCap?: number;
    boxOfficeCapLabel?: 'STANDARD' | 'EVENT' | 'BREAKOUT' | 'LIMITED';
    // Marks a streaming deal generated by an autonomous subsidiary rather than the player-facing deal room.
    subsidiaryStreamingContract?: boolean;
    subsidiaryStreamingUpfrontPaid?: boolean;
    selfRunProduction?: boolean;
    selfRunLoad?: number;
    studioSlateFatigueScore?: number;
    studioSlateFatigueLabel?: 'FRESH' | 'CROWDED' | 'FATIGUED';
    /** One bounded story-coherence result. Downstream ratings and reviews read this snapshot; they do not re-penalize it. */
    characterStoryFitScore?: number;
    characterStoryFitLabel?: CharacterStoryFitLabel;
    characterStoryFitAdjustment?: number;
    characterStoryFitSummary?: string;
    characterStoryFitStrengths?: string[];
    characterStoryFitWarnings?: string[];
    /** Compact cast-versus-conflict read reused by canon screens, news, and social reactions. */
    castStoryArchetype?: CastStoryArchetype;
    castStoryHeadline?: string;
    castStorySummary?: string;
    castStoryBalanceScore?: number;
    backgroundAuthenticity?: number;
    backgroundReliability?: number;
    backgroundSetCare?: number;
    backgroundDiscoveryPotential?: number;
}

export type RareHollywoodChaosKind =
    | 'FLOP_SEQUEL_GAMBLE'
    | 'CANCELLED_SHOW_REVIVAL'
    | 'PLATFORM_MOONSHOT'
    | 'STUDIO_REBOOT_GAMBLE';

export type OwnedProductionTrackType = 'ACTING' | 'DIRECTING' | 'PRODUCING';
export type OwnedProductionActionId =
    | 'ACTOR_PREP'
    | 'ACTOR_SCENE'
    | 'ACTOR_BIG_PUSH'
    | 'DIRECTOR_PLAN'
    | 'DIRECTOR_SHOT_DECISION'
    | 'DIRECTOR_MAJOR_PUSH'
    | 'DIRECTOR_RISKY_DECISION'
    | 'DIRECTOR_CUT'
    | 'PRODUCER_SCRIPT_REVIEW'
    | 'PRODUCER_CAST_CREW_PREP'
    | 'PRODUCER_SET_QUALITY'
    | 'PRODUCER_EDIT_NOTES'
    | 'PRODUCER_RELEASE_POSITIONING';

export interface ProductionCalendar {
    preProductionWeeks: number;
    productionWeeks: number;
    postProductionWeeks: number;
    totalWeeks: number;
    focusWindowWeeks: number;
    elapsedWeeks: number;
    startedAbsoluteWeek?: number;
}

export interface PlayerProductionFocus {
    isPlayerActor?: boolean;
    isPlayerDirector?: boolean;
    isPlayerProducer?: boolean;
    actorPrep?: number;
    actorSceneRehearsal?: number;
    actorBigPerformance?: number;
    actorPerformance?: number;
    actorPromotion?: number;
    directorPrep?: number;
    directorShotDecision?: number;
    directorMajorCreativePush?: number;
    directorRiskyDecision?: number;
    directorPerformance?: number;
    directorPost?: number;
    producerScriptPolish?: number;
    producerCastCrewPrep?: number;
    producerSetQuality?: number;
    producerEditNotes?: number;
    producerReleasePositioning?: number;
    producerPrep?: number;
    producerPerformance?: number;
    producerPost?: number;
    qualityLift?: number;
}

export interface CastMember {
    id: string;
    name: string;
    role: string;
    isPlayer: boolean;
    image: string;
    type: 'ACTOR' | 'DIRECTOR';
    npcId?: string;
    isReturning?: boolean;
    salary?: number;
    roleId?: string;
    roleName?: string;
    roleType?: RoleType;
    actorId?: string;
    actorName?: string;
    /** Casting-time fallback for procedural actors absent from a later runtime's catalogue. */
    cinemaRecognition?: { version: 1; personId: string; fame: number; stature: number };
    status?: 'PENDING' | 'CONFIRMED' | 'REJECTED';
    characterId?: string;
    characterName?: string;
    sourceUniverseId?: UniverseId;
    storyFunction?: CharacterStoryFunction;
    storyRole?: CharacterStoryRole;
    abilityType?: CharacterAbilityType;
    nature?: CharacterNature;
    identitySource?: CharacterIdentitySource;
}

export interface Review {
    id: string;
    author: string;
    publication: string;
    text: string;
    sentiment: 'POSITIVE' | 'MIXED' | 'NEGATIVE';
    type: 'CRITIC' | 'AUDIENCE';
    rating: number;
}

export interface AudienceReactionQuote {
    id: string;
    author: string;
    text: string;
    sentiment: 'POSITIVE' | 'MIXED' | 'NEGATIVE';
    rating: number;
    week: number;
    year: number;
}

export interface AudienceReception {
    openingScore: number;
    currentScore: number;
    previousScore?: number;
    trend: 'RISING' | 'STEADY' | 'FALLING';
    label: string;
    summary: string;
    sampleSize: number;
    updatedWeek: number;
    updatedYear: number;
    isFinal: boolean;
    quotes: AudienceReactionQuote[];
}

/** Episode depth (30 Nov 2026): what the script made of an episode */
export type EpisodeKind = 'PILOT' | 'OPENER' | 'BIG' | 'STORY' | 'LIGHT' | 'FINALE';
/** Episode depth: why a notable episode came out as it did, for the one line under it */
export type EpisodeWhy =
    | 'BIG_CHEAP' | 'BIG_DELIVERED' | 'PILOT_SHORT' | 'BOTTLE_HELD' | 'BOTTLE_FLAT'
    | 'FILLER' | 'SAG' | 'FINALE_PAYOFF' | 'FINALE_LETDOWN';

export interface EpisodeRating {
    episode: number;
    rating: number;
    /** episode depth: only seasons that premiered after it began */
    kind?: EpisodeKind;
    why?: EpisodeWhy;
}

export interface SeasonEpisodeRatings {
    season: number;
    episodes: EpisodeRating[];
    averageRating: number;
    verdict: 'AWESOME' | 'GREAT' | 'GOOD' | 'REGULAR' | 'BAD' | 'GARBAGE';
    /** B19: a weekly season still coming out (only the aired episodes are in `episodes`) */
    airing?: { aired: number; total: number };
    /** episode depth: the rating the season's quality gave before its episodes moved it */
    depthBase?: number;
    /** episode depth: two or more money mistakes stacked, and the season was panned */
    depthPanned?: boolean;
}

export interface PosterElement {
    id: string;
    type: 'TEXT' | 'ICON' | 'IMAGE';
    content: string; // text, icon name, or base64 image
    x: number;
    y: number;
    scale: number;
    rotation: number;
    color?: string;
    fontFamily?: string;
    fontWeight?: string;
    zIndex: number;
}

export interface CustomPoster {
    type: 'CONFIG' | 'IMAGE' | 'CANVA';
    bgGradient?: string;
    icon?: string;
    textColor?: string;
    posterMediaId?: string;
    imageData?: string; // base64 compressed image
    layout?: 'CENTER' | 'TOP' | 'BOTTOM' | 'MINIMAL';
    tagline?: string;
    overlay?: 'NONE' | 'VINTAGE' | 'GRITTY' | 'GLOSSY' | 'NEON';
    credits?: string;
    canvasData?: {
        background: string; // hex, gradient class, or base64 image
        elements: PosterElement[];
    };
}

export interface MusicArtist {
    id: string;
    stageName: string;
    realName: string;
    genre: string;
    gender: MusicArtistGender;
    subgenre: string;
    fameTier: MusicArtistFameTier;
    reputation: number;
    audience: string;
    region: string;
    costLow: number;
    costHigh: number;
    socialFollowers: number;
    soundtrackFitTags: string[];
    strengths: string[];
    risks: string[];
    scandalRisk: MusicArtistScandalRisk;
    availability: MusicArtistAvailability;
    personality: string;
    dealPreference: string;
}

export interface ProjectMusicCredit {
    artistId: string;
    artistName: string;
    genre: string;
    role: MusicCreditRole;
    songTitle: string;
    dealType: string;
    estimatedCost: number;
    buzz: number;
    risk: number;
}

export interface ProjectMusicPlan {
    strategy: ProjectMusicStrategy;
    artistTargetCount?: number;
    selectedCreditRoles?: MusicCreditRole[];
    credits: ProjectMusicCredit[];
    musicBudget: number;
    musicBuzz: number;
    musicRisk: number;
    soundtrackTitle?: string;
    generatedWeek?: number;
}

export interface ProjectMusicImpact {
    openingWeekendLiftPct: number;
    audienceReachLiftPct: number;
    socialHypeLift: number;
    trailerStrengthLift: number;
    controversyRisk: number;
    mismatchBacklashRisk: number;
    awardChanceLift: number;
    streamingInterestLiftPct: number;
    score: number;
    label: string;
    headline: string;
    strengths: string[];
    warnings: string[];
}

export interface ProjectSoundtrackRevenueBreakdown {
    albumRevenue: number;
    leadSingleRevenue: number;
    musicVideoRevenue: number;
    streamingBuzzRevenue: number;
    viralSongRevenue: number;
    totalRevenue: number;
}

export type ProjectInvestorKind =
    | 'PRODUCER'
    | 'FILM_FUND'
    | 'PRIVATE_INVESTOR'
    | 'COPRODUCTION_COMPANY'
    | 'REGIONAL_COMPANY'
    | 'STREAMING_FINANCE'
    | 'BRAND_MEDIA';

export type ProjectInvestorFundingMode = 'LEAD' | 'SYNDICATE';

export interface ProjectInvestorRelationship {
    investorId: string;
    trustScore: number;
    totalFunded: number;
    totalPayout: number;
    projectsBacked: number;
    profitableProjects: number;
    failedProjects: number;
    lastProjectTitle?: string;
    lastProjectId?: string;
    lastInteractionWeek?: number;
    lastInteractionYear?: number;
}

export interface ProjectInvestorLeadershipChange {
    investorId: string;
    previousOwnerName?: string;
    newOwnerName: string;
    newOwnerNpcId: string;
    title: string;
    reason: string;
    week: number;
    year: number;
}

export interface ProjectInvestor {
    id: string;
    name: string;
    kind: ProjectInvestorKind;
    source?: 'NPC' | 'COMPANY' | 'FUND';
    sourceNpcId?: string;
    ownerNpcId?: string;
    ownerName?: string;
    ownerTitle?: string;
    headquarters?: string;
    investorTags: string[];
    personality: string;
    profile: string;
    preferredFundingModes?: ProjectInvestorFundingMode[];
    reputation: number;
    cashCapacity: number;
    minInvestment: number;
    maxInvestment: number;
    preferredGenres: Genre[];
    riskTolerance: number;
    relationshipBias?: number;
    description: string;
}

export interface ProjectInvestorOffer {
    investorId: string;
    investorName: string;
    kind: ProjectInvestorKind;
    fundingMode?: ProjectInvestorFundingMode;
    ownerNpcId?: string;
    ownerName?: string;
    ownerTitle?: string;
    headquarters?: string;
    investorTags: string[];
    personality: string;
    relationshipScore?: number;
    relationshipLabel?: string;
    amount: number;
    cleanEquityPercent?: number;
    equityPercent: number;
    equityPremiumPercent?: number;
    confidence: number;
    reputation: number;
    fitLabel?: string;
    note: string;
}

export interface ProjectInvestorCommitment {
    investorId: string;
    investorName: string;
    kind: ProjectInvestorKind;
    ownerNpcId?: string;
    ownerName?: string;
    ownerTitle?: string;
    investorTags?: string[];
    amount: number;
    equityPercent: number;
    cleanEquityPercent?: number;
    offeredAmount?: number;
    targetRole?: 'LEAD' | 'SYNDICATE' | 'EXCESS';
}

export interface ProjectInvestorPlan {
    fundingMode?: ProjectInvestorFundingMode;
    sourceProjectId?: string;
    sourceTitle?: string;
    targetRaise: number;
    totalRaised: number;
    investorEquityPercent: number;
    studioEquityPercent: number;
    commitments: ProjectInvestorCommitment[];
    createdWeek?: number;
    createdYear?: number;
}

export interface ProjectInvestorPayoutSummary {
    lifetimeInvestorPayout: number;
    weeklyInvestorPayouts?: number[];
}

export type OutsideProductionStatus = 'INVITED' | 'FUNDED' | 'RELEASED' | 'STREAMING' | 'FINISHED' | 'CANCELLED';

export interface OutsideProductionScoutReport {
    scriptQuality: number;
    directorQuality: number;
    castQuality: number;
    budgetDiscipline: number;
    marketFit: number;
    buzz: number;
    risk: number;
    roiLowPct: number;
    roiHighPct: number;
}

export interface OutsideProducerInvestmentOffer {
    id: string;
    projectId: string;
    projectTitle: string;
    producerName: string;
    studioName: string;
    producerType?: string;
    ownerName?: string;
    trackRecord?: number;
    genre: Genre;
    logline: string;
    budget: number;
    cashAsk: number;
    offeredStakePercent: number;
    maxStakePercent: number;
    minCashAsk: number;
    maxCashAsk: number;
    flexible: boolean;
    finalTerms: boolean;
    acceptanceChance: number;
    scoutReport: OutsideProductionScoutReport;
    directorName: string;
    castNames: string[];
    expectedReleaseWeeks: number;
    expectedRunWeeks: number;
    releasePath: 'THEATRICAL' | 'STREAMING' | 'FESTIVAL';
    counterUsed?: boolean;
    counterAttempts?: number;
    maxCounterAttempts?: number;
    counterClosed?: boolean;
    counterClosedReason?: string;
    lastCounterFeedback?: {
        accepted: boolean;
        declined: boolean;
        chance: number;
        cashAmount: number;
        stakePercent: number;
        week: number;
        year: number;
        attempt?: number;
        reason?: string;
    };
    fraudRisk?: 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH';
    riskSignals?: Array<'GENEROUS_TERMS' | 'UNVERIFIED_FINANCING' | 'SHELL_COMPANY' | 'RUSHED_CLOSE'>;
    financingStatus?: 'VERIFIED' | 'UNVERIFIED_FINANCING' | 'SHELL_COMPANY';
    legalExposure?: number;
    createdWeek: number;
    createdYear: number;
    expiresInWeeks: number;
}

export interface OutsideProductionInvestment {
    cinema?: CinemaProjectMarker;
    id: string;
    offerId: string;
    projectId: string;
    projectTitle: string;
    producerName: string;
    studioName: string;
    producerType?: string;
    ownerName?: string;
    trackRecord?: number;
    genre: Genre;
    logline: string;
    budget: number;
    investedAmount: number;
    stakePercent: number;
    status: OutsideProductionStatus;
    scoutReport: OutsideProductionScoutReport;
    directorName: string;
    castNames: string[];
    releasePath: 'THEATRICAL' | 'STREAMING' | 'FESTIVAL';
    acceptedWeek: number;
    acceptedYear: number;
    releaseWeek: number;
    releaseYear: number;
    finishWeek?: number;
    finishYear?: number;
    grossRevenue?: number;
    producerReceipts?: number;
    playerPayout?: number;
    profit?: number;
    reputationImpact?: number;
    resultSummary?: string;
    finalOutcome?: 'HIT' | 'PROFIT' | 'BREAK_EVEN' | 'LOSS' | 'CANCELLED' | 'FRAUD_CASE';
    fraudRisk?: 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH';
    riskSignals?: Array<'GENEROUS_TERMS' | 'UNVERIFIED_FINANCING' | 'SHELL_COMPANY' | 'RUSHED_CLOSE'>;
    financingStatus?: 'VERIFIED' | 'UNVERIFIED_FINANCING' | 'SHELL_COMPANY';
    legalExposure?: number;
    fraudFalloutAbsoluteWeek?: number;
    fraudFalloutResolved?: boolean;
    legalFees?: number;
    eventLog?: string[];
}

export interface TalentParticipationContract {
    contractId: string;
    role: 'ACTOR' | 'DIRECTOR' | 'WRITER';
    roleId: string;
    talentId: string;
    talentName: string;
    upfrontFee: number;
    backendPoints: number;
    receiptsBasis: 'STUDIO_COLLECTED_TITLE_RECEIPTS';
}

export interface TalentParticipationPackage {
    schemaVersion: 1;
    contracts: TalentParticipationContract[];
    /** Phase 3 settlement ledger starts empty; phases 1-2 make no backend payment. */
    processedReceiptKeys: string[];
    /** Chronological replay guard once old per-receipt keys are compacted. */
    lastSettledAbsoluteWeek?: number;
}

export interface TalentCareerProfile {
    talentId: string;
    talentName: string;
    income: number;
    upfrontIncome: number;
    backendIncome: number;
    projectIds: string[];
    awardIds: string[];
}

export interface TalentCareerState {
    schemaVersion: 1;
    profiles: Record<string, TalentCareerProfile>;
    processedEventKeys: string[];
    lastProcessedAbsoluteWeek: number;
}

export interface ProjectDetails {
    title: string;
    sourceScriptId?: string;
    // Persist the credited writer when a script is greenlit. The studio roster
    // can change later, but continuations still need to know who wrote the
    // previous installment.
    writerId?: string;
    writerName?: string;
    writerSkill?: number;
    /** Contracts agreed at a new Greenlight; absent on older active projects means zero backend. */
    talentParticipation?: TalentParticipationPackage;
    isOriginal?: boolean;
    type: ProjectType;
    description: string;
    studioId: StudioId;
    subtype: ProjectSubtype;
    genre: Genre;
    originalLanguageId?: string;
    format?: ProjectFormat;
    subjectName?: string;
    subjectType?: ScriptSubjectType;
    /** Shared story intent used by scripts, Greenlight, offers, and reactions. */
    storyCompass?: StoryCompass;
    connectedProjectIntent?: 'AUTO' | 'SOLO' | 'CROSSOVER' | 'EVENT' | 'REBOOT';
    targetAudience?: TargetAudience;
    budgetTier: BudgetTier;
    estimatedBudget: number;
    releaseScale?: ReleaseScale;
    releaseStrategy?: ReleaseStrategy;
    visibleHype: 'LOW' | 'MID' | 'HIGH';
    hiddenStats: ProjectHiddenStats;
    playerProductionFocus?: PlayerProductionFocus;
    directorName: string;
    directorId?: string;
    director?: any;
    visibleDirectorTier: string;
    visibleScriptBuzz: string;
    visibleCastStrength: string;
    universeId?: UniverseId;
    universeSagaName?: string;
    universePhaseName?: string;
    newUniverseName?: string;
    isFamous?: boolean;
    castList?: CastMember[];
    /** Protect authored casting from the legacy offered-package repair. */
    castPackageSource?: 'AUTHORED' | 'OFFER_GENERATED';
    /** Immutable decision at an offered film's first premiere; never backfilled on released saves. */
    offeredCinemaLaunch?: { version: 1; absoluteWeek: number; studioId: StudioId; campaignCostCents: number };
    /** Dated public exposure only; private package previews contain no events. */
    cinemaExposure?: CinemaExposureRecord;
    backgroundCastingPlan?: BackgroundCastingPlan;
    crewList?: CrewMember[]; // NEW: Crew roster
    location?: LocationDetails; // NEW: Filming location
    reviews?: Review[];
    audienceReception?: AudienceReception;
    episodeRatings?: SeasonEpisodeRatings[];
    /** #273: names are built from this; only another set and typed names are saved */
    episodeNameSeed?: string;
    episodeNameSet?: number;
    customEpisodeNames?: Record<string, string>;
    /** #275: pacing is read for viewers on a project made after it began to count */
    pacingLive?: boolean;
    /** #274: this season's money, episode by episode, in any units. Set from the bars in Setup. */
    episodeBudgetShares?: number[];
    /** episode depth: the script's plot, characters, dialogue and pacing, kept from greenlight */
    scriptAttributes?: ScriptAttributes;
    /** episode depth: the season's map as the bars showed it at greenlight (big, light...), so the premiere reads the same one */
    episodeDepthKinds?: EpisodeKind[];
    episodes?: number;
    tone?: number; // 0 = Practical, 100 = CGI
    visualStyle?: 'REALISTIC' | 'STYLISTIC' | 'GRITTY' | 'VIBRANT';
    pacing?: 'SLOW' | 'MODERATE' | 'FAST' | 'FRENETIC';
    reservedMarketingBudget?: number;
    marketingBudgetSpent?: number;
    marketingBudgetRemaining?: number;
    equipmentChoices?: Record<string, string>;
    franchiseId?: string;
    installmentNumber?: number;
    screeningStrategy?: ScreeningStrategy;
    releaseRegionIds?: BoxOfficeRegionId[];
    releaseCountryIds?: string[];
    releaseChainSelections?: Partial<Record<BoxOfficeRegionId, CinemaChainId[]>>;
    campaignPositioning?: CampaignPositioning;
    campaignTimeline?: CampaignTimeline;
    campaignFitSnapshot?: CampaignFitSnapshot;
    campaignForecastSnapshot?: CampaignForecastSnapshot;
    campaignRealitySnapshot?: CampaignRealitySnapshot;
    marketingChannelAllocations?: MarketingChannelAllocations;
    returnedMarketingBudget?: number;
    campaignItems?: string[]; // IDs of selected campaign items
    totalCampaignSpend?: number;
    releaseDate?: number; // Week of release
    streamingRevenue?: number;
    releasePlanningDraft?: ReleasePlanningDraft;
    customPoster?: CustomPoster;
    musicPlan?: ProjectMusicPlan;
    investorPlan?: ProjectInvestorPlan;
    investorPayouts?: ProjectInvestorPayoutSummary;
    /** B7 lineage for an active production inherited through company ownership. */
    industryProductionId?: string;
    canonicalIndustryProjectId?: string;
    inheritedFromStudioAi?: boolean;
    inheritedPaidMillions?: number;
    inheritedProblemIds?: string[];
    inheritedProductionStatus?: IndustryProductionStatus;
    /** Stable private-industry idea lineage when a subsidiary develops inherited strategy. */
    industryContentFingerprintId?: string;
}

export interface ReleasePlanningDraft {
    step: number;
    releaseType: 'THEATRICAL' | 'STREAMING_ONLY' | null;
    screeningStrategy: ScreeningStrategy | null;
    selectedRegionIds: BoxOfficeRegionId[];
    distributionChainSelections: Partial<Record<BoxOfficeRegionId, CinemaChainId[]>>;
    campaignPositioning: CampaignPositioning;
    campaignTimeline: CampaignTimeline;
    channelAllocations: MarketingChannelAllocations;
    selectedPlatform: string | null;
    selectedStreamingPlatformIds?: string[];
    selectedStreamingContractIds?: string[];
    festivalPremiere: string | null;
    releaseWeek: number;
    /** Signing is the real-world commitment boundary for platform rights. */
    commitmentState?: 'DRAFT' | 'SIGNED';
    /** Platform-selected premiere shared by every accepted non-exclusive licence. */
    lockedPremiereAbsoluteWeek?: number | null;
    /** #244: the third choice: the player's own service */
    ownPlatformRoute?: boolean;
    /** #246: the last season's platform had its first word */
    firstNegotiationDone?: boolean;
    updatedAt: number;
}

export interface CrewMember {
    id: string;
    name: string;
    role: 'DIRECTOR' | 'CINEMATOGRAPHER' | 'COMPOSER' | 'LINE_PRODUCER' | 'STUNT_COORDINATOR' | 'VFX_SUPERVISOR';
    stats: {
        vision?: number;
        style?: number;
        temperament?: number;
        lighting?: number;
        composition?: number;
        melody?: number;
        atmosphere?: number;
        logistics?: number;
        thrift?: number;
        safety?: number;
        spectacle?: number;
        technical?: number;
    };
    salary: number;
    status: 'PENDING' | 'SIGNED' | 'REJECTED';
    offerWeek?: number;
    tier: 'INDIE' | 'PROFESSIONAL' | 'AUTEUR' | 'LEGEND';
    isPlayer?: boolean;
}

export interface LocationDetails {
    id: string;
    name: string;
    region: string;
    costModifier: number; // e.g., 0.8 for tax credits, 1.5 for expensive
    qualityBonus: number; // Visual bonus
    genreBonus?: Genre[]; // Genres that get a bonus here
    status: 'PENDING' | 'SECURED' | 'DENIED';
    description: string;
    coordinates: { x: number, y: number }; // For map placement
}

export interface StreamingState {
    platformId: PlatformId;
    /** Reference to the actor-neutral world streaming-rights contract. */
    contractId?: string;
    weekOnPlatform: number;
    totalViews: number;
    weeklyViews: number[];
    isLeaving: boolean;
    startWeek?: number;
    startWeekAbsolute?: number;
}

/** One independently simulated and settled buyer in a shared streaming release. */
export interface StreamingPlatformRun {
    platformId: string;
    contractId: string;
    startWeekAbsolute: number;
    weekOnPlatform: number;
    totalViews: number;
    weeklyViews: number[];
    isLeaving: boolean;
}

/**
 * The player's owned streaming company is intentionally separate from
 * StreamingState, which tracks a single title licensed to a third-party
 * platform. Catalog entries reference existing project IDs so movie and show
 * data continues to have one source of truth.
 */
/** #190: SOLD, the company went to a buyer (a new one can be founded two years later) */
export type OwnedStreamingPlatformLifecycle = 'LOCKED' | 'ELIGIBLE' | 'FOUNDING' | 'ACTIVE' | 'SUSPENDED' | 'SOLD';
export type StreamingInfrastructureStrategy = 'UNDECIDED' | 'CLOUD_FIRST' | 'OWNED_INFRASTRUCTURE' | 'HYBRID';
export type StreamingLogoKey = 'FRAME_PLAY' | 'SIGNAL_RING' | 'SPOTLIGHT' | 'WORDMARK';
export type StreamingWordmarkStyleId = 'WORDMARK' | 'SIDE' | 'STACK' | 'ICON';
export type StreamingTypefaceId = 'GROTESK' | 'GEOMETRIC' | 'SERIF' | 'CONDENSED' | 'MONO' | 'SLAB';
export type StreamingSoundIdentKey =
    | 'PULSE' | 'ASCENT' | 'PREMIERE' | 'SILENT' | 'CHOIR' | 'MACHINE'
    | 'SPARK' | 'IMPACT' | 'ORBIT' | 'BLOOM' | 'PRISM' | 'EMBER'
    | 'SIGNAL' | 'HORIZON' | 'ANALOG';
export type StreamingBrandPromiseId =
    | 'EVENT_HOUSE'
    | 'BINGE_MACHINE'
    | 'FANDOM_FOREVER'
    | 'WORLD_STAGE'
    | 'EVERYONES_SCREEN'
    | 'TECHNOLOGY_FIRST'
    | 'BALANCED';
/** Retained only to migrate founding records created before schema v7. */
export type StreamingLaunchScale = 'FOCUSED' | 'NATIONAL' | 'GLOBAL';
/** Retained only to migrate founding records created before schema v7. */
export type StreamingFundingPlan = 'FOUNDER_FUNDED' | 'GROWTH_LOAN' | 'MINORITY_ROUND';
export type StreamingTechnologyBranch =
    | 'DELIVERY_CAPACITY'
    | 'PLAYBACK_QUALITY'
    | 'RELIABILITY'
    | 'DATA_RECOMMENDATIONS'
    | 'SECURITY'
    | 'CONTENT_OPERATIONS'
    | 'ADVERTISING_COMMERCE'
    | 'PRODUCT_EXPERIENCE';

/* ── Platform tech tree (codex-handoff/plans/platform-tech-plan.md) ──
   A tech is unlocked once with cash (it arrives at version 1), then raised to
   versions 2 and 3 with energy; every unlocked tech carries a weekly upkeep.
   Phase 1 builds the Picture, HDR, Colour and Sound groups. */
export type StreamingTechGroupId = 'PICTURE' | 'HDR' | 'COLOUR' | 'SOUND' | 'OPTIMISATION' | 'STABILIZATION' | 'PLAYBACK' | 'APPS' | 'TRUST' | 'SMART_AI' | 'FAMILY' | 'ADS';
export type StreamingTechId =
    | 'PICTURE_480P' | 'PICTURE_720P' | 'PICTURE_1080P' | 'PICTURE_4K'
    | 'PICTURE_8K' | 'PICTURE_12K' | 'PICTURE_16K' | 'PICTURE_24K'
    | 'HDR_HDR' | 'HDR_PRO' | 'HDR_ULTRA'
    | 'COLOUR_8BIT' | 'COLOUR_10BIT' | 'COLOUR_12BIT' | 'COLOUR_16BIT'
    | 'SOUND_STEREO' | 'SOUND_51' | 'SOUND_71' | 'SOUND_SPATIAL' | 'SOUND_LOSSLESS' | 'SOUND_PERSONAL'
    | 'SOUND_CLEAR_DIALOGUE'
    /* Phase 2: Optimisation (codecs cut the load and the cost of every viewer) */
    | 'OPT_H264' | 'OPT_HEVC' | 'OPT_AV1' | 'OPT_VVC' | 'OPT_NEURAL'
    | 'OPT_SMART_ENCODING' | 'OPT_EDGE_CACHE' | 'OPT_APP'
    /* Phase 2: Stabilization (pays tech debt down and keeps the service up) */
    | 'STAB_MONITORING' | 'STAB_AUTOSCALING' | 'STAB_REDUNDANCY' | 'STAB_CHAOS' | 'STAB_SELF_HEALING'
    | 'STAB_LOAD_TESTING'
    /* Phase 3: Playback (how fast titles start and how smoothly they play) */
    | 'PLAY_FAST_START' | 'PLAY_ADAPTIVE' | 'PLAY_LOW_LATENCY'
    | 'PLAY_DOWNLOADS' | 'PLAY_SKIP_INTRO' | 'PLAY_CONTINUE' | 'PLAY_ACCESSIBILITY'
    /* Phase 3: Apps and devices (every screen the service can be watched on) */
    | 'APPS_PHONE' | 'APPS_TV' | 'APPS_CONSOLE' | 'APPS_CAR' | 'APPS_HOLO'
    /* Phase 3 #54: Trust and safety (Content protection, then Account security, Safe payments, Privacy) */
    | 'TRUST_DRM' | 'TRUST_STUDIO_DRM' | 'TRUST_WATERMARK' | 'TRUST_TAKEDOWN' | 'TRUST_AI_HUNTER'
    | 'TRUST_ACCOUNT' | 'TRUST_PAYMENTS' | 'TRUST_PRIVACY'
    /* Phase 3 #56: Sharing control (Household detection → Device check → Paid extra member) */
    | 'TRUST_HOUSEHOLD' | 'TRUST_DEVICE_CHECK' | 'TRUST_EXTRA_MEMBER'
    /* Phase 4 #59: Smart AI (recommendations, then Autoplay and previews, AI channels, Voice search) */
    | 'AI_TRENDING' | 'AI_BECAUSE' | 'AI_ARTWORK' | 'AI_TASTE'
    | 'AI_AUTOPLAY' | 'AI_CHANNELS' | 'AI_VOICE'
    /* Phase 4 #60: Profiles and family (Profiles and screens, then Kids profiles, Watch party) */
    | 'FAM_SCREENS' | 'FAM_KIDS' | 'FAM_WATCH_PARTY'
    /* Phase 4 #61: Ads tech (Ad targeting, then Smarter ad breaks, New ad formats) */
    | 'ADS_BASIC' | 'ADS_CONTEXTUAL' | 'ADS_AUDIENCE' | 'ADS_PRECISION' | 'ADS_AI'
    | 'ADS_BREAKS' | 'ADS_FORMATS';
export type StreamingTechVersion = 1 | 2 | 3;
export interface OwnedStreamingTechProgress {
    /** the version reached: unlocking gives 1 */
    version: StreamingTechVersion;
    /** energy put toward the next version, kept until it is reached */
    progress: number;
    unlockedAtAbsoluteWeek: number;
    /** when the current version was reached (drives the level-up moment and "Now in" banners) */
    versionReachedAtAbsoluteWeek: number;
    /** given, not bought: converted from an old save's level, or arrived with an acquisition.
        Its running cost is already in what the save pays, so it carries no upkeep. */
    granted?: true;
}
/**
 * Streaming delivery (Phase 2, plan §5): load units and the bandwidth bill. Written at the first
 * weekly close under load units and never changed after.
 */
export interface OwnedStreamingDeliveryEconomics {
    schemaVersion: 1;
    /** A save that ran weeks before load units keeps its peak load: 1 / (its viewers' load × its
        Optimisation) at that close. A service whose first week runs under load units has 1. */
    loadCalibration: number;
    calibratedAtAbsoluteWeek: number;
    /** a save from before Phase 2: the bandwidth bill phases in over 8 weeks from this week */
    costPhaseInFromWeek?: number;
}

export interface OwnedStreamingTechTreeState {
    /** 2 since Optimisation and Stabilization, 3 since Playback and Apps and devices (#52), 4 since
        Trust and safety (#54), 5 since Sharing control (#56), 6 since Smart AI (#59), 7 since Profiles
        and family (#60), 8 since Ads tech (#61): an older tree is given the groups it lacks once,
        from its levels */
    schemaVersion: 8;
    techs: Partial<Record<StreamingTechId, OwnedStreamingTechProgress>>;
    /** true when the tree was built from a pre-tree save's technology levels */
    convertedFromLegacy: boolean;
    /** tech debt from pushing quality up (0–100): every unlock and version adds some, and
        Stabilization pays it down each week. Absent means 0. */
    debt?: number;
    /** the last week whose paydown was applied (the weekly close runs it once) */
    debtPaidAtAbsoluteWeek?: number;
}

export type StreamingProductLineId =
    | 'CORE'
    | 'KIDS'
    | 'FREE'
    | 'LIVE'
    | 'FAN'
    | 'STORE'
    | 'INTERACTIVE';
export type StreamingProductLaunchMode = 'VALIDATED' | 'BALANCED' | 'FIRST_TO_MARKET';
export type StreamingProductLineStatus = 'UNDER_DEVELOPMENT' | 'ACTIVE' | 'PAUSED';
export type StreamingProductRisk = 'LOW' | 'MODERATE' | 'HIGH';

export interface OwnedStreamingProductBenefit {
    acquisitionRateDelta: number;
    churnRateDelta: number;
    engagementRateDelta: number;
    weeklyRevenuePerSubscriber: number;
    productExperienceLevel: number;
    advertisingCommerceLevel: number;
}

export interface OwnedStreamingProductLine {
    id: string;
    idempotencyKey: string;
    lineId: Exclude<StreamingProductLineId, 'CORE'>;
    title: string;
    status: StreamingProductLineStatus;
    launchMode: StreamingProductLaunchMode;
    capitalCost: number;
    weeklyOperatingCost: number;
    staffRequired: number;
    peakLoadPercent: number;
    developmentWeeks: number;
    benefit: OwnedStreamingProductBenefit;
    risk: StreamingProductRisk;
    riskNote: string;
    strategicConsequence: string;
    startedAtAbsoluteWeek: number;
    readyAtAbsoluteWeek: number;
    launchedAtAbsoluteWeek: number | null;
    lastStatusChangedAtAbsoluteWeek: number;
}

export interface OwnedStreamingPlatformIdentity {
    name: string;
    slug: string;
    primaryColor: string;
    secondaryColor: string;
    logoKey: StreamingLogoKey;
    /** Exact visual mark chosen in the brand studio; logoKey remains the compatibility family. */
    visualMarkId?: string;
    customMarkDataUrl?: string | null;
    wordmarkStyleId?: StreamingWordmarkStyleId;
    typefaceId?: StreamingTypefaceId;
    /** Legacy founding choice. New companies configure their ident after incorporation. */
    soundIdentKey?: StreamingSoundIdentKey;
    brandPromiseId: StreamingBrandPromiseId;
    /** Player-authored public copy. Strategy remains driven by brandPromiseId. */
    publicManifesto: string;
    /** Legacy founding choice. New companies choose opening markets after incorporation. */
    dayOneMarketIds?: string[];
    /** Legacy founding choice. New companies choose servers in Build. */
    launchServerCityId?: string | null;
    foundedAtAbsoluteWeek: number;
    /** #116: the week the brand studio last unveiled a new look (logo, colours, typeface, lockup); the next waits 4 weeks */
    lookChangedAtAbsoluteWeek?: number;
    /** #116: the week a new ident was last commissioned after launch; the next waits 4 weeks */
    identChangedAtAbsoluteWeek?: number;
    /** 2026-12-03 (Zeesh): the week the service last took a new name; the next waits a year. The slug (the company's id)
        never changes, so deals and rights keep pointing at it. */
    renamedAtAbsoluteWeek?: number;
    /** the name it had before the last rename, for the news ("FLIX+ is now NOVA") */
    previousName?: string;
    /** how the world took the last rename: its weeks of buzz read this (services/streamingRenameBuzz.ts) */
    renameReaction?: StreamingRenameReaction;
}

/** how viewers and critics take a new name: warmly, split, or badly */
export type StreamingRenameReaction = 'WARM' | 'MIXED' | 'COLD';

export interface OwnedStreamingFoundingDraft {
    currentStep: number;
    name: string;
    logoKey: StreamingLogoKey;
    primaryColor: string;
    secondaryColor: string;
    visualMarkId?: string;
    customMarkDataUrl?: string | null;
    wordmarkStyleId?: StreamingWordmarkStyleId;
    typefaceId?: StreamingTypefaceId;
    /** Legacy resume compatibility only; omitted by simplified founding. */
    soundIdentKey?: StreamingSoundIdentKey;
    brandPromiseId: StreamingBrandPromiseId;
    publicManifesto: string;
    /** Legacy resume compatibility only; omitted by simplified founding. */
    dayOneMarketIds?: string[];
    /** Legacy resume compatibility only; omitted by simplified founding. */
    launchServerCityId?: string | null;
    updatedAtAbsoluteWeek: number;
}

export type OwnedStreamingIncorporationModel =
    | 'FIXED_V8_ZERO_TREASURY'
    | 'FIXED_V7'
    | 'LEGACY_PRE_V7';

export interface OwnedStreamingLegacyFoundingTerms {
    launchScale: StreamingLaunchScale;
    fundingPlan: StreamingFundingPlan;
    launchBudget: number;
    foundingExecutiveIds: string[];
}

export interface OwnedStreamingFoundingProfile {
    incorporationModel: OwnedStreamingIncorporationModel;
    founderCashCharged: number;
    setupCostsConsumed: number;
    openingTreasuryCash: number;
    outsideCapitalRaisedAtIncorporation: number;
    debtPrincipalAtIncorporation: number;
    founderOwnershipPercentAtIncorporation: number;
    founderWasCeoAtIncorporation: true;
    incorporatedAtAbsoluteWeek: number;
    legacyTerms?: OwnedStreamingLegacyFoundingTerms;
}

/**
 * Canonical pre-launch and expansion facts. These records are intentionally
 * presentation-agnostic: screens derive progress, labels and colour from them.
 */
export type StreamingLaunchProgramStatus = 'NOT_STARTED' | 'PLANNING' | 'READY' | 'LAUNCHED';
export type StreamingDefineLaunchStepId =
    | 'FUND'
    | 'MARKETS'
    | 'CLEARANCE'
    | 'IDENTITY'
    | 'STOREFRONT'
    | 'CATALOGUE'
    | 'PRICING'
    | 'BLUEPRINT';
export type StreamingBuildLaunchStepId =
    | 'BLUEPRINT'
    | 'FACILITIES'
    | 'RACKS'
    | 'CAPACITY'
    | 'COMMISSIONING'
    | 'REHEARSAL';
export type StreamingMarketOperationScope = 'COUNTRY' | 'LEGACY_REGION';
export type StreamingMarketEntryKind = 'OPENING' | 'EXPANSION' | 'LEGACY_REGION_ACCESS';
export type StreamingMarketOperationStatus =
    | 'NOT_ENTERED'
    | 'EVALUATING'
    | 'PLANNED'
    | 'AWAITING_FUNDING'
    | 'CLEARANCE'
    | 'INFRASTRUCTURE_PREPARATION'
    | 'READY'
    | 'ACTIVE'
    | 'SUSPENDED'
    | 'EXITED';
export type StreamingMarketOperationSource = 'PLAYER_ACTION' | 'PLATFORM_AI' | 'LEGACY_DAY_ONE' | 'LEGACY_REGIONAL';

/** Free, resumable intent from Define the Launch. It is deliberately separate
 * from paid clearances and commissioned service configuration. */
export interface OwnedStreamingDefineLaunchDraftState {
    selectedCountryIds: string[];
    soundId: string | null;
    packageId: string | null;
    customAudio: OwnedStreamingCustomIdentAudio | null;
    storefrontId: string | null;
    pricing: OwnedStreamingPricingConfiguration;
    updatedAtAbsoluteWeek: number;
}

export interface OwnedStreamingLaunchProgramState {
    status: StreamingLaunchProgramStatus;
    startedAtAbsoluteWeek: number | null;
    configurationRevision: number;
    serviceConfigurationCommittedAtAbsoluteWeek: number | null;
    lastRehearsalSignature: string | null;
    completedAtAbsoluteWeek: number | null;
    defineCurrentStep: StreamingDefineLaunchStepId;
    buildCurrentStep: StreamingBuildLaunchStepId;
    lastBlueprintSignature: string | null;
    blueprintSavedAtAbsoluteWeek: number | null;
    defineDraft: OwnedStreamingDefineLaunchDraftState | null;
}

export type StreamingOpeningProgrammeState =
    | 'DRAFT'
    | 'READY_TO_COMMISSION'
    | 'EXECUTING'
    | 'ACTION_REQUIRED'
    | 'READY_TO_OPEN'
    | 'LIVE';

export type StreamingOpeningProgrammeFocus =
    | 'OVERVIEW'
    | 'INFRASTRUCTURE'
    | 'CLEARANCES'
    | 'MARKETING'
    | 'LAUNCH_PLAN';

/** Immutable evidence captured when editable launch planning becomes execution. */
export interface OwnedStreamingOpeningProgrammeCommission {
    id: string;
    idempotencyKey: string;
    committedAtAbsoluteWeek: number;
    launchDefinitionSignature: string;
    infrastructureConfigurationSignature: string;
    rehearsalSignature: string;
    openingCountryIds: string[];
    marketingForecastSignature: string;
    /** Accepted transaction terms, frozen with the signatures above. */
    infrastructureDueNow: number;
    marketFilingDueNow: number;
    marketingReservation: number;
    /** #112: the ident package paid at launch (missing on commissions from before #112) */
    identDueNow?: number;
    totalCashRequired: number;
    revision: number;
}

export interface OwnedStreamingMarketCostBreakdown {
    rights: number;
    compliance: number;
    localization: number;
    infrastructure: number;
    other: number;
    total: number;
}

export type StreamingMarketLocalizationPreference = 'ORIGINAL_AUDIO' | 'SUBTITLE_FIRST' | 'DUB_FIRST' | 'MIXED';
export type StreamingMarketRightsAvailability = 'OPEN' | 'LIMITED' | 'TIGHT';
export type StreamingMarketPolicyClimate = 'OPEN' | 'BALANCED' | 'PROTECTIVE';
export type StreamingMarketPrivacyComplianceLevel = 'STANDARD' | 'ENHANCED' | 'STRICT';
export type StreamingMarketClearanceStage =
    | 'APPLICATION_FILED'
    | 'RIGHTS_VERIFICATION'
    | 'REGULATORY_REVIEW'
    | 'CONSUMER_DATA_COMPLIANCE'
    | 'FINAL_APPROVAL';
export type StreamingMarketClearanceOutcome =
    | 'PENDING'
    | 'APPROVED'
    | 'APPROVED_WITH_CONDITIONS'
    | 'DELAYED'
    | 'ADDITIONAL_REQUIREMENT'
    | 'TEMPORARILY_REJECTED';

export interface OwnedStreamingCountryLanguageShare {
    language: string;
    audiencePercent: number;
}

export interface OwnedStreamingCountryNetworkFootprint {
    recommendedCityId: string;
    edgeSites: number;
    originCapacitySharePercent: number;
    peakConcurrentStreams: number;
    bandwidthGbps: number;
}

/** Stable game-world country facts copied into the save when a market is first evaluated. */
export interface OwnedStreamingCountryMarketProfile {
    countryId: string;
    country: string;
    regionId: string;
    audienceSize: number;
    annualGrowthPercent: number;
    languageDistribution: OwnedStreamingCountryLanguageShare[];
    localizationPreference: StreamingMarketLocalizationPreference;
    competitors: Array<{ id: string; name: string; watchSharePercent: number }>;
    rightsAvailability: StreamingMarketRightsAvailability;
    entryCosts: OwnedStreamingMarketCostBreakdown;
    approvalPeriodWeeks: { minimum: number; maximum: number };
    taxBaselinePercent: number;
    streamingLevyBaselinePercent: number;
    localContentObligationPercent: number;
    privacyComplianceLevel: StreamingMarketPrivacyComplianceLevel;
    complianceRequirements: string[];
    recommendedNetworkFootprint: OwnedStreamingCountryNetworkFootprint;
}

export interface OwnedStreamingMarketPolicySnapshot {
    effectiveTaxPercent: number;
    streamingLevyPercent: number;
    localContentObligationPercent: number;
    privacyComplianceLevel: StreamingMarketPrivacyComplianceLevel;
    policyClimate: StreamingMarketPolicyClimate;
    revision: number;
    nextElectionAtAbsoluteWeek: number;
    capturedAtAbsoluteWeek: number;
}

export interface OwnedStreamingMarketClearanceHistoryEntry {
    absoluteWeek: number;
    stage: StreamingMarketClearanceStage;
    outcome: StreamingMarketClearanceOutcome;
    summary: string;
}

export interface OwnedStreamingMarketClearanceState {
    stage: StreamingMarketClearanceStage;
    progressPercent: number;
    outcome: StreamingMarketClearanceOutcome;
    condition: string | null;
    additionalPayment: number;
    submittedAtAbsoluteWeek: number;
    stageStartedAtAbsoluteWeek: number;
    nextReviewAtAbsoluteWeek: number;
    resumeAllowedAtAbsoluteWeek: number | null;
    reviewAttempt: number;
    history: OwnedStreamingMarketClearanceHistoryEntry[];
}

export interface OwnedStreamingMarketOperation {
    id: string;
    idempotencyKey: string;
    scope: StreamingMarketOperationScope;
    scopeId: string;
    countryId: string | null;
    regionId: string;
    entryKind: StreamingMarketEntryKind;
    status: StreamingMarketOperationStatus;
    plannedCosts: OwnedStreamingMarketCostBreakdown;
    committedCosts: OwnedStreamingMarketCostBreakdown;
    weeklyOperatingCost: number;
    countryProfile?: OwnedStreamingCountryMarketProfile | null;
    policySnapshot: OwnedStreamingMarketPolicySnapshot | null;
    policyHistory?: OwnedStreamingMarketPolicySnapshot[];
    clearance?: OwnedStreamingMarketClearanceState | null;
    plannedAtAbsoluteWeek: number;
    committedAtAbsoluteWeek: number | null;
    approvalReadyAtAbsoluteWeek: number | null;
    activatedAtAbsoluteWeek: number | null;
    suspendedAtAbsoluteWeek: number | null;
    exitedAtAbsoluteWeek: number | null;
    source: StreamingMarketOperationSource;
    platformAiEfficiencySnapshot?: PlatformAiEfficiencySnapshot | null;
    platformAiPartnership?: {
        partnerId: string;
        weeklyPremium: number;
        performanceCeilingPercent: number;
    } | null;
    /** Per-actor weekly idempotency guard. Phase 7 owns the global turn checkpoint. */
    lastProcessedAbsoluteWeek?: number;
}

export type StreamingServiceConfigurationSource = 'UNCONFIGURED' | 'PLAYER_ACTION' | 'LEGACY_FOUNDING';
export type StreamingIdentPackageId = 'STANDARD' | 'FULL' | 'CINEMATIC' | 'GENRE' | 'ADAPTIVE' | 'LIVING';

export type StreamingRevenueStreamId =
    | 'subs' | 'ads' | 'rentals' | 'premium' | 'daypass' | 'sponsor' | 'metered' | 'patron';

export type StreamingPricingPlanColorId =
    | 'emerald' | 'ocean' | 'teal' | 'rose' | 'magenta' | 'graphite';

/** How many ads a plan carries (plan §6.2, Phase 2). `ads` is true for any level but NONE. */
export type StreamingPlanAdLevel = 'NONE' | 'LIGHT' | 'STANDARD' | 'HEAVY';

/**
 * What a plan offers, from unlocked tech (plan §6.2, Phase 2). Every row is a tech step the
 * service owns: the picture the plan streams, its HDR (or none), colour depth, sound and Clear
 * dialogue, plus screens and downloads. Later phases add rows (AI channels, kids…). A plan
 * without an offer (saved before Phase 2) is read from its features (streamingPlanOffer.ts).
 */
export interface OwnedStreamingPlanOffer {
    picture: StreamingTechId;
    hdr: StreamingTechId | null;
    colour: StreamingTechId;
    sound: StreamingTechId;
    dialogue: boolean;
    /** screens at once; 6 since Profiles and screens (#60) */
    screens: 1 | 2 | 4 | 6;
    downloads: boolean;
    /** #62: Kids profiles, AI channels and Autoplay on this plan; absent means on whenever the tech
        is owned (the plan takes the feature when it arrives), false keeps it off this plan */
    kids?: boolean;
    aiChannels?: boolean;
    autoplay?: boolean;
    /** #106: 'MOBILE' sells the plan on phones and tablets only (Netflix's Mobile plan); absent, every device */
    devices?: 'MOBILE';
}

export interface OwnedStreamingPricingPlan {
    id: string;
    name: string;
    monthly: number;
    featureIds: string[];
    ads: boolean;
    colorId?: StreamingPricingPlanColorId;
    /** Phase 2: the plan's ad load; absent reads as STANDARD with ads and NONE without */
    adLevel?: StreamingPlanAdLevel;
    /** Phase 2: what the plan offers; its features (hd, uhd, spatial, screens, downloads) follow it */
    offer?: OwnedStreamingPlanOffer;
}

export type StreamingCommercialCoreModel = 'SUBSCRIPTION' | 'ADVERTISING' | 'STORE' | 'LEGACY';

export interface StreamingCommercialOfferBenefit {
    premiumAccess: boolean;
    earlyAccessWeeks: number;
}

/** Versioned offer intent. Existing pricing fields remain the sole price authority. */
export interface StreamingCommercialOfferIntent {
    schemaVersion: 1;
    /** False only for a new, untouched setup. Missing in older saves means chosen. */
    coreModelSelected?: boolean;
    /** Dormant ad-tier terms only; active plans remain the price authority. #103: the ad plans that wait while
        subscriptions are off, with their ad level, and come back with them. */
    inactiveAdPlans?: Record<string, { monthly: number; adLevel?: StreamingPlanAdLevel }>;
    coreModel: StreamingCommercialCoreModel;
    freeAdAccess: boolean;
    /** Buyer permission for new store transactions; title rights are checked separately. */
    storeEligibility?: { kind: 'PUBLIC' | 'MEMBERSHIP_PLANS'; planIds: string[] };
    adFreePasses: { oneHourPrice: number | null; dayPrice: number | null };
    benefits: {
        plans: Record<string, StreamingCommercialOfferBenefit>;
        freeAds: StreamingCommercialOfferBenefit;
        store: StreamingCommercialOfferBenefit;
    };
}

export interface OwnedStreamingPricingConfiguration {
    streams: StreamingRevenueStreamId[];
    plans: OwnedStreamingPricingPlan[];
    annualDiscount: number;
    introOffer: number;
    /** The plan carrying the introductory offer. Older saves omitted this and
        therefore retain the legacy all-plan behaviour. */
    introOfferPlanId?: string;
    ads: { minutesPerHour: number; cpm: number };
    rentals: { rent: number; buy: number; windowWeeks: number };
    premium: { price: number };
    daypass: { price: number };
    sponsor: { perTitle: number; titles: number };
    metered: { perHour: number };
    patron: { monthly: number };
    commercialOffers?: StreamingCommercialOfferIntent;
    /** Free with ads: what the free tier streams (Phase 2 #46, plan §6.5), one tech step per row
        like a plan's offer. Absent until the player sets it: free viewers then watch what the plans'
        viewers watch, as before. */
    freeAdOffer?: OwnedStreamingPlanOffer;
    /** Rent or buy: the best quality the store sells (Phase 2 #47, plan §6.5; picture, HDR, colour,
        sound, dialogue). Absent until the player sets it: store buyers then watch what the plans'
        viewers watch, and buy as before. */
    storeQuality?: OwnedStreamingPlanOffer;
    /** Rent or buy's top edition (a picture above 1080p) at its own prices; absent, it sells at the
        HD prices (rentals.rent / rentals.buy). */
    storeTopEdition?: { rent: number; buy: number };
}

export interface OwnedStreamingServiceConfiguration {
    source: StreamingServiceConfigurationSource;
    soundIdentKey: StreamingSoundIdentKey | null;
    identPackageId: StreamingIdentPackageId | null;
    identDurationSeconds: number;
    /** Player-supplied ident audio is stored locally after being shortened,
        downmixed and re-encoded for mobile WebViews. Absent for presets. */
    customIdentAudio?: OwnedStreamingCustomIdentAudio | null;
    storefrontLayoutId: string | null;
    pricingApproach: string | null;
    pricing: OwnedStreamingPricingConfiguration;
    committedCost: number;
    committedAtAbsoluteWeek: number | null;
    revision: number;
}

export interface OwnedStreamingCustomIdentAudio {
    dataUrl: string;
    originalName: string;
    durationSeconds: number;
    sampleRate: number;
    byteLength: number;
    fingerprint: string;
}

export type StreamingInstalledCapabilityStatus = 'OPERATING' | 'LEGACY_GRANT';

export interface OwnedStreamingInstalledCapability {
    capabilityId: string;
    branch: StreamingTechnologyBranch;
    status: StreamingInstalledCapabilityStatus;
    installedAtAbsoluteWeek: number;
    sourceProjectId: string | null;
    legacyLevelFloor: number;
}

export interface OwnedStreamingCapabilityPortfolio {
    installed: OwnedStreamingInstalledCapability[];
    legacyLevelFloors: Record<StreamingTechnologyBranch, number>;
}

export interface OwnedStreamingLocalizationProvider {
    id: string;
    name: string;
    status: 'AVAILABLE' | 'CONTRACTED' | 'SUSPENDED';
    languageIds: string[];
    contractedAtAbsoluteWeek: number | null;
}

export interface OwnedStreamingLocalizationFacility {
    id: string;
    name: string;
    status: 'PLANNED' | 'BUILDING' | 'ACTIVE';
    languageIds: string[];
    readyAtAbsoluteWeek: number | null;
}

export interface OwnedStreamingLocalizationJob {
    id: string;
    titleId: string;
    languageId: string;
    mode: 'SUBTITLE' | 'DUB';
    status: 'PLANNED' | 'IN_PROGRESS' | 'READY';
    providerId: string | null;
    facilityId: string | null;
    cashCost: number;
    readyAtAbsoluteWeek: number | null;
}

export interface OwnedStreamingTitleLanguageAsset {
    id: string;
    titleId: string;
    languageId: string;
    subtitleReady: boolean;
    dubReady: boolean;
    readyAtAbsoluteWeek: number;
}

export interface OwnedStreamingLegacyLocalizationGrant {
    id: string;
    originalCommissionId: string;
    packageId: StreamingOriginalLocalizationPackage;
    subtitleLanguageCount: number;
    dubbedLanguageCount: number;
    readyAtAbsoluteWeek: number;
}

/** Content Desk · Localization: a language region's subtitle or dubbing track. */
export type StreamingLocalizationTrack = 'SUBTITLES' | 'DUBBING';

/**
 * A level a region finished, with the region's figures from the last week
 * processed before it applied. The desk reads "since" deltas against these.
 */
export interface OwnedStreamingLocalizationMilestone {
    track: StreamingLocalizationTrack;
    level: 1 | 2 | 3;
    completedAtAbsoluteWeek: number;
    /** last processed week when the level finished; null before the first week */
    baselineAbsoluteWeek: number | null;
    /** paid accounts in the region's live markets that week */
    baselineSubscribers: number;
    /** that week's viewers who watched in their own language through the region */
    baselineLocalizedViewers: number;
    /** that week's viewers the region's levels added */
    baselineAddedViewers: number;
    /** #170: the executive who reached it, when the team did */
    by?: string;
}

/**
 * Levels for one language region (one `STREAMING_LANGUAGE_PACKAGES` id).
 * Setting a region up is the package capability (cash). Each track then rises
 * a level at a time with energy: level 1 reaches the library, 2 adds new
 * releases, 3 adds premieres on their first day. Every title inherits it in
 * every country that speaks one of the region's languages.
 */
export interface OwnedStreamingLocalizationRegion {
    packageId: string;
    subtitleLevel: 0 | 1 | 2 | 3;
    dubbingLevel: 0 | 1 | 2 | 3;
    /** energy already put toward the next subtitle level; kept until it is reached */
    subtitleProgress: number;
    /** energy already put toward the next dubbing level */
    dubbingProgress: number;
    milestones: OwnedStreamingLocalizationMilestone[];
}

export interface OwnedStreamingLocalizationOperationsState {
    providers: OwnedStreamingLocalizationProvider[];
    facilities: OwnedStreamingLocalizationFacility[];
    jobs: OwnedStreamingLocalizationJob[];
    titleLanguageAssets: OwnedStreamingTitleLanguageAsset[];
    legacyPackageGrants: OwnedStreamingLegacyLocalizationGrant[];
    /** Region levels and progress from the Content Desk; absent on older saves (none). */
    regions?: OwnedStreamingLocalizationRegion[];
}

export type StreamingCostCommitmentCategory =
    | 'MARKET'
    | 'SERVICE'
    | 'TECHNOLOGY'
    | 'LOCALIZATION'
    | 'NETWORK'
    | 'CONTENT'
    | 'MARKETING'
    | 'OTHER';
export type StreamingCostCommitmentStatus = 'PLANNED' | 'COMMITTED' | 'PAID' | 'CANCELLED' | 'REFUNDED' | 'MIGRATED';

export interface OwnedStreamingCostCommitment {
    id: string;
    idempotencyKey: string;
    category: StreamingCostCommitmentCategory;
    label: string;
    status: StreamingCostCommitmentStatus;
    plannedAmount: number;
    committedAmount: number;
    paidAmount: number;
    weeklyAmount: number;
    createdAtAbsoluteWeek: number;
    committedAtAbsoluteWeek: number | null;
    paidAtAbsoluteWeek: number | null;
    sourceReferenceId: string | null;
}

export type StreamingHqSection = 'HOME' | 'CONTENT' | 'TECH' | 'MARKET' | 'COMPANY';
export type StreamingHqTourStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'SKIPPED';

export type StreamingExecutiveRole =
    | 'COO'
    | 'CTO'
    | 'CFO'
    | 'CHIEF_CONTENT_OFFICER'
    | 'PRODUCT_HEAD'
    | 'MARKETING_HEAD'
    | 'ADVERTISING_HEAD'
    | 'INTERNATIONAL_HEAD'
    | 'SECURITY_TRUST_HEAD'
    /** #203: someone from your connections who runs the company, and has no chair at the table */
    | 'CEO';
export type StreamingExecutiveAppointmentStatus = 'ACTIVE' | 'RESIGNED' | 'DISMISSED';
/** #200: why an executive left */
export type StreamingExecutiveExitReason = 'RIVAL_OFFER' | 'UNDERPAID' | 'BURNT_OUT' | 'PERSONAL' | 'RETIRING' | 'HARD_QUARTER' | 'LET_GO' | 'RESIGNED';
export type StreamingExecutiveStrategy =
    | 'GROWTH_FIRST'
    | 'CREATIVE_FIRST'
    | 'TECHNOLOGY_FIRST'
    | 'MARGIN_FIRST'
    | 'TRUST_FIRST'
    | 'GLOBAL_FIRST'
    | 'BALANCED';
export type StreamingExecutiveLevel = 1 | 2 | 3 | 4 | 5;

export interface OwnedStreamingExecutiveAppointment {
    id: string;
    executiveId: string;
    role: StreamingExecutiveRole;
    nameAtAppointment: string;
    status: StreamingExecutiveAppointmentStatus;
    origin: 'PLAYER_HIRED' | 'INTERNAL_PROMOTION' | 'LEGACY_FOUNDING';
    appointedAtAbsoluteWeek: number;
    endedAtAbsoluteWeek: number | null;
    weeklyCompensation: number;
    skill: number;
    loyalty: number;
    ambition: number;
    ethics: number;
    preferredStrategy: StreamingExecutiveStrategy;
    founderRelationship: number;
    internalRelationship: number;
    performance: number;
    level: StreamingExecutiveLevel;
    experience: number;
    /** #180: the options granted on hiring (a % of the company, vesting a sixteenth a quarter over 4 years); when they
     *  leave, the part not vested goes back (settled once) */
    options?: { percent: number; grantedAtAbsoluteWeek: number; settledAtAbsoluteWeek?: number };
    /** #180: the signing bonus paid on hiring */
    signingBonus?: number;
    /** #200: they have given notice, and go on this week */
    notice?: { reason: StreamingExecutiveExitReason; givenAtAbsoluteWeek: number; leavesAtAbsoluteWeek: number };
    /** #200: how they left, and when the market priced it */
    exit?: { reason: StreamingExecutiveExitReason; sudden: boolean; to?: string; pricedAtAbsoluteWeek?: number; wasCeo?: boolean };
}

export type StreamingExecutiveDevelopmentTrack =
    | 'ROLE_MASTERY'
    | 'FOUNDER_ALIGNMENT'
    | 'ETHICS_TRUST'
    | 'PERFORMANCE_COACHING'
    /** #164: the team's Train: one level up */
    | 'LEVEL_UP';

export interface OwnedStreamingExecutiveDevelopment {
    id: string;
    idempotencyKey: string;
    executiveId: string;
    track: StreamingExecutiveDevelopmentTrack;
    status: 'IN_PROGRESS' | 'COMPLETED';
    capitalCost: number;
    developmentWeeks: number;
    startedAtAbsoluteWeek: number;
    readyAtAbsoluteWeek: number;
    completedAtAbsoluteWeek: number | null;
}

export type StreamingIncidentPolicy = 'CONTAIN_FIRST' | 'TRANSPARENT_FIRST' | 'SERVICE_FIRST';

export interface OwnedStreamingDelegationMandate {
    maximumRightsBid: number;
    minimumCapacityHeadroomPercent: number;
    weeklyCampaignLimit: number;
    renewalMinimumMarginPercent: number;
    incidentPolicy: StreamingIncidentPolicy;
    updatedAtAbsoluteWeek: number;
}

export interface OwnedStreamingLeadershipState {
    currentCeo: {
        holderType: 'FOUNDER' | 'EXECUTIVE';
        executiveId: string | null;
        sinceAbsoluteWeek: number;
    };
    appointments: OwnedStreamingExecutiveAppointment[];
    developmentPrograms: OwnedStreamingExecutiveDevelopment[];
    delegation: OwnedStreamingDelegationMandate;
    /** #164 (plan §21.17): the six-seat team that runs jobs for the player. Absent in older saves. */
    team?: OwnedStreamingTeamState;
}

/* ---- #164: "Your team", executives who run things (plan §21.13, §21.17) ---------------------------------------- */

export type StreamingTeamSeatId = 'MARKETING' | 'CONTENT' | 'TECHNOLOGY' | 'INTERNATIONAL' | 'MONEY' | 'TRUST';
/** Do it (inside the limits), Ask me (a card in the tray), Off (the player's own). */
export type StreamingTeamJobMode = 'DO' | 'ASK' | 'OFF';
export type StreamingTeamJobId =
    | 'PREMIERE_PUSH' | 'BRAND_CAMPAIGN' | 'CAMPAIGN_RESULTS'
    | 'RENEWALS' | 'MARKET_BUYS' | 'ORIGINAL_PITCH'
    | 'CAPACITY' | 'INCIDENTS'
    | 'FILINGS' | 'LANGUAGES'
    | 'OFFERS' | 'PRICE_IDEAS' | 'GUIDANCE'
    | 'LEAKS' | 'TRUST_INCIDENTS';

export interface OwnedStreamingTeamSeat {
    seatId: StreamingTeamSeatId;
    jobs: Partial<Record<StreamingTeamJobId, StreamingTeamJobMode>>;
    /** money a week the seat may spend by itself */
    weeklyMoney: number;
    /** the most for one action */
    actionMoney: number;
    /** energy a week (⚡) the seat may spend from the player's energy */
    weeklyEnergy: number;
    /** what was used, in `usageWeek` */
    usageWeek: number;
    moneyUsed: number;
    energyUsed: number;
    actionsUsed: number;
}

/** What a card or a job does when it runs: the same services as the player's own buttons. */
export type StreamingTeamAction =
    | { kind: 'POACH_ANSWER'; moveId: string }
    | { kind: 'CAMPAIGN_START'; draft: Record<string, unknown> }
    | { kind: 'CAMPAIGN_STOP'; campaignId: string }
    | { kind: 'CAMPAIGN_EXTEND'; campaignId: string; weeks: number }
    | { kind: 'RENEWAL'; caseId: string; decision: 'ACCEPT_RENEWAL' | 'LET_EXPIRE' | 'RETURN_TO_MARKET' }
    | { kind: 'CATALOGUE_SIGN'; packageId: string }
    /** #168: one title from the Content Market, never above this price */
    | { kind: 'TITLE_LICENSE'; listingId: string; price: number }
    | { kind: 'NETWORK_ORDER'; input: Record<string, unknown> }
    | { kind: 'INCIDENT_REPAIR'; source: 'CRISIS' | 'INFRASTRUCTURE'; incidentId: string; option: 'ENERGY' | 'FIX' }
    | { kind: 'MARKET_FOLLOW_UP'; operationId: string; step: 'REQUIREMENT' | 'REAPPLY' }
    | { kind: 'LOCALIZATION_LEVEL'; regionId: string; track: string; level: number; energy?: number }
    | { kind: 'GUIDANCE'; posture: string }
    /** #171: the CFO's price idea, approved: the plan's new monthly price through the Offer tab's own save */
    | { kind: 'PRICE_CHANGE'; planId: string; monthly: number }
    | { kind: 'OPEN_ROOM'; room: string; focusId?: string }
    /** #168: taking an Original pitch fills the commissioning desk with this draft */
    | { kind: 'ORIGINAL_PITCH'; pitchId?: string; draft?: Record<string, unknown> }
    /** #181: an ambitious executive asks for a raise */
    | { kind: 'RAISE'; appointmentId: string; percent: number; weekly: number }
    /** #200: an executive has given notice; `wants` is what would keep them (null: nothing would) */
    | { kind: 'NOTICE'; appointmentId: string; weekly: number; wants: number | null };

export interface OwnedStreamingTeamCard {
    id: string;
    /** one card per target (a campaign, a licence, a region…) */
    dedupeKey: string;
    seatId: StreamingTeamSeatId;
    jobId: StreamingTeamJobId | 'RIVAL_CALL' | 'RAISE' | 'NOTICE';
    appointmentId: string;
    createdAtAbsoluteWeek: number;
    expiresAtAbsoluteWeek: number;
    title: string;
    detail: string;
    reason: string;
    cost: number;
    energy: number;
    action: StreamingTeamAction;
    status: 'WAITING' | 'APPROVED' | 'DECLINED' | 'EXPIRED' | 'FAILED';
    resolvedAtAbsoluteWeek: number | null;
}

export interface OwnedStreamingTeamReportEntry {
    id: string;
    absoluteWeek: number;
    seatId: StreamingTeamSeatId | null;
    appointmentId: string | null;
    jobId: StreamingTeamJobId | 'RIVAL_CALL' | 'RAISE' | 'NOTICE' | 'TEAM';
    /** DONE by the executive · ASKED (a card) · HELD (the cash floor) · APPROVED/DECLINED by the player · NOTE */
    kind: 'DONE' | 'ASKED' | 'HELD' | 'APPROVED' | 'DECLINED' | 'NOTE';
    title: string;
    detail: string;
    cost: number;
    energy: number;
    /** #181: how a job the executive carried out turned out: a great move, on plan, or a slip */
    outcome?: 'GREAT' | 'PLAN' | 'SLIP';
}

export interface OwnedStreamingTeamState {
    schemaVersion: 1;
    seats: OwnedStreamingTeamSeat[];
    tray: OwnedStreamingTeamCard[];
    report: OwnedStreamingTeamReportEntry[];
    lastRunAbsoluteWeek: number | null;
    /** the week the old roles without a seat (COO beside an International head, Product, Advertising) moved on */
    reorganizedAtAbsoluteWeek: number | null;
    /** #180: the candidates on offer, a fresh set every 3 weeks */
    market?: OwnedStreamingTeamMarket;
}

/** #180: who each empty chair is shown this set, who it was shown lately (never again for 4 sets), and who turned a
 *  lower offer down (gone for that set) */
export interface OwnedStreamingTeamMarket {
    set: number;
    shown: Partial<Record<StreamingTeamSeatId, string[]>>;
    seen: Partial<Record<StreamingTeamSeatId, string[]>>;
    refused: Record<string, number>;
    /** #198: the counter a person made to your offer this set: take it or walk away */
    counters?: Record<string, { set: number; weekly: number; signing: number; optionsPercent: number }>;
}

export type StreamingBoardSeatType = 'INDEPENDENT' | 'INVESTOR_NOMINEE';
export type StreamingBoardMotionId =
    | 'RIGHTS_AUTHORITY'
    | 'CAPACITY_GUARDRAIL'
    | 'GROWTH_AUTHORITY'
    | 'TRUST_CHARTER';

export interface OwnedStreamingBoardDirector {
    id: string;
    candidateId: string;
    name: string;
    seatType: StreamingBoardSeatType;
    status: 'ACTIVE' | 'DEPARTED';
    preferredStrategy: StreamingExecutiveStrategy;
    independence: number;
    founderRelationship: number;
    weeklyCompensation: number;
    appointedAtAbsoluteWeek: number;
    endedAtAbsoluteWeek: number | null;
    linkedInvestorId: string | null;
    /** #201: an independent director's term */
    termEndsAtAbsoluteWeek?: number;
    /** #201: how they left, and when the market priced it */
    exit?: { reason: 'TERM' | 'PROTEST' | 'REMOVED'; pricedAtAbsoluteWeek?: number };
}

export interface OwnedStreamingBoardVote {
    directorId: string;
    directorName: string;
    vote: 'FOR' | 'AGAINST';
    rationale: string;
}

export interface OwnedStreamingBoardMotion {
    id: string;
    idempotencyKey: string;
    motionId: StreamingBoardMotionId;
    title: string;
    status: 'APPROVED' | 'REJECTED';
    binding: boolean;
    founderVote: 'FOR' | 'AGAINST';
    votes: OwnedStreamingBoardVote[];
    boardConfidenceDelta: number;
    calledAtAbsoluteWeek: number;
    resolvedAtAbsoluteWeek: number;
    consequence: string;
}

/** #228: one vote at the table, kept for the 4-week wait and the minutes */
export interface OwnedStreamingApprovalRecord {
    key: string;
    kind: 'SALE_BID' | 'MONEY_OUT' | 'DIVIDEND' | 'SALARY' | 'BONUS' | 'CEO_RETURN' | 'CEO_REPLACE' | 'REMOVE_DIRECTOR';
    refId?: string;
    amount?: number;
    atAbsoluteWeek: number;
    /** seats on the board, or holders by percent */
    mode: 'BOARD' | 'HOLDERS';
    carried: boolean;
    /** the yes was used */
    spent?: boolean;
    forPercent: number;
    title: string;
}

export interface OwnedStreamingCelebrityInvestor {
    id: string;
    candidateId: string;
    name: string;
    /** #187: BOUGHT_OUT: the company bought their stake back; their seat and their share of profit ended */
    status: 'ACCEPTED' | 'DECLINED' | 'BOUGHT_OUT';
    boughtOutAtAbsoluteWeek?: number;
    buyoutPrice?: number;
    investedCapital: number;
    ownershipPercent: number;
    boardSeatGranted: boolean;
    profitParticipationPercent: number;
    influenceDemand: string;
    decisionAtAbsoluteWeek: number;
}

/** #172: an investor who called as the service grew, with the term sheet the founder signs or declines */
export interface OwnedStreamingInvestorOffer {
    id: string;
    name: string;
    initials: string;
    publicIdentity: string;
    kind: 'CELEBRITY' | 'FUND' | 'FAMILY' | 'SOVEREIGN' | 'FOUNDER';
    investedCapital: number;
    ownershipPercent: number;
    boardSeat: boolean;
    profitParticipationPercent: number;
    preferredStrategy: StreamingExecutiveStrategy;
    influenceDemand: string;
    attentionEffect: string;
    caution: string;
    /** the subscribers step that brought the call (5M, 10M …); #186: the members when the round's offers came */
    milestoneSubscribers: number;
    createdAtAbsoluteWeek: number;
    /** the term sheet stands until this week */
    expiresAtAbsoluteWeek: number;
    /** #186: the round it came in */
    roundId?: string;
}

/** #186: a round the founder calls: Small up to 5%, Growth up to 10%, Big up to 20% */
export type StreamingInvestorRoundSize = 'SMALL' | 'GROWTH' | 'BIG';

export interface OwnedStreamingInvestorRound {
    id: string;
    size: StreamingInvestorRoundSize;
    /** the most of the company the round may sell, in % */
    upToPercent: number;
    calledAtAbsoluteWeek: number;
    /** the bankers bring the offers in this week's close */
    offersAtAbsoluteWeek: number;
    /** the offers stand until this week (set when they come) */
    closesAtAbsoluteWeek: number | null;
    offerCount: number;
    /** how much of the company the round has sold so far, in % */
    soldPercent: number;
}

export interface OwnedStreamingGovernanceState {
    boardConfidence: number;
    directors: OwnedStreamingBoardDirector[];
    motions: OwnedStreamingBoardMotion[];
    celebrityInvestors: OwnedStreamingCelebrityInvestor[];
    /** #172: investors who called as the service grew; absent in older saves */
    investorOffers?: OwnedStreamingInvestorOffer[];
    /** #172: the last subscribers step that brought a call */
    investorOfferMilestone?: number;
    /** #186: the latest round the founder called; absent until the first */
    investorRound?: OwnedStreamingInvestorRound | null;
    /** #202: an investor who said no to your price, and when */
    buyoutRefusals?: Record<string, number>;
    /** #190: the latest sale of the company: the bankers, the bids, the closing; absent until the first */
    sale?: OwnedStreamingCompanySale | null;
    /** #205: since when the board has been under 40 confidence while you run the company under 51% */
    boardLowSinceAbsoluteWeek?: number | null;
    /** #205: selling your own stake, after stepping down */
    stakeSale?: OwnedStreamingStakeSale | null;
    /** #205: you left with no shares and no office */
    departure?: { atAbsoluteWeek: number; proceeds: number } | null;
    /** #207: what the founder's death does to the share price, once */
    founderDeath?: { move: number; pricedAtAbsoluteWeek?: number } | null;
    /** #209: your salary, and what you have had from the company */
    founderMoney?: OwnedStreamingFounderMoney | null;
    /** #209: what a share pays each quarter, once listed */
    dividend?: { perShareQuarter: number; setAtAbsoluteWeek: number; lastPaidAbsoluteWeek?: number } | null;
    /** #209: what moves the share price at the next quote, once */
    pendingPriceMoves?: Array<{ move: number; reason: string }>;
    /** #221: the estate, paid over time */
    estatePlan?: OwnedStreamingEstatePlan | null;
    /** #228: the table's recent votes */
    approvals?: OwnedStreamingApprovalRecord[];
}

/** #221: what the heir still owes the state, and how */
export interface OwnedStreamingEstatePlan {
    tax: number;
    owed: number;
    quarterly: number;
    quartersLeft: number;
    startedAtAbsoluteWeek: number;
    nextDueAbsoluteWeek: number;
    /** the last payment the wallet could not cover */
    lastSold?: { atAbsoluteWeek: number; percent: number; amount: number };
}

/** #209: a founder's own money from the company */
export interface OwnedStreamingFounderMoney {
    weeklySalary: number;
    salaryPaid: number;
    bonusPaid: number;
    takenOut: number;
    dividendsPaid: number;
    /** a bonus the shareholders agreed, paid at the weekly close */
    pendingBonus?: number;
}

/** #205: a founder selling their own stake privately, through bankers */
export interface OwnedStreamingStakeSale {
    status: 'BANKERS' | 'OFFER' | 'DECLINED';
    percent: number;
    startedAtAbsoluteWeek: number;
    offerAtAbsoluteWeek: number;
    standsUntilAbsoluteWeek: number | null;
    buyerName: string | null;
    price: number | null;
}

/** #190 (plan §22.4): a bid for the whole company */
export interface OwnedStreamingSaleBid {
    id: string;
    buyerName: string;
    buyerKind: 'RIVAL' | 'MEDIA' | 'TECH' | 'PRIVATE_EQUITY';
    /** the whole company's price */
    price: number;
    /** over our value when the bid came in (1.10–1.45) */
    premium: number;
    payment: 'CASH' | 'SHARES' | 'MIXED';
    brand: 'KEEP' | 'MERGE';
    team: 'KEEP' | 'REPLACE';
    status: 'OPEN' | 'ACCEPTED' | 'VOTED_DOWN' | 'LAPSED';
}

/** #190: selling the company */
export interface OwnedStreamingCompanySale {
    id: string;
    status: 'BANKERS' | 'BIDS' | 'CLOSING' | 'SOLD' | 'REJECTED';
    startedAtAbsoluteWeek: number;
    bidsAtAbsoluteWeek: number;
    /** the bids stand until this week */
    bidsCloseAtAbsoluteWeek: number | null;
    bids: OwnedStreamingSaleBid[];
    acceptedBidId: string | null;
    closesAtAbsoluteWeek: number | null;
    soldAtAbsoluteWeek: number | null;
    rejectedAtAbsoluteWeek: number | null;
    /** what the founder was paid for their stake, and the stake */
    founderCash: number | null;
    founderPercentAtSale: number | null;
}

export type StreamingRivalStrategy =
    | 'SCALE_DOMINANCE'
    | 'PRESTIGE_FIRST'
    | 'FRANCHISE_FORTRESS'
    | 'AGILE_CURATOR'
    | 'ATTENTION_ECOSYSTEM';

export type StreamingRivalMoveType =
    | 'COUNTER_PROGRAM'
    | 'RIGHTS_OVERBID'
    | 'EXECUTIVE_POACH'
    | 'PRICE_CUT'
    | 'BUNDLE_LAUNCH'
    | 'RESCUE_CANCELLED_SHOW'
    | 'ALLIANCE_SIGNAL'
    | 'REGIONAL_ORIGINAL'
    | 'MARKETING_BLITZ'
    | 'TECH_COPY'
    | 'SABOTAGE_ATTEMPT'
    | 'OUTAGE_EXPLOITATION'
    | 'REGION_EXPANSION'
    | 'REGION_WITHDRAWAL';

export type StreamingWarBattlefront =
    | 'PRICE'
    | 'CONTENT'
    | 'RIGHTS'
    | 'DISTRIBUTION'
    | 'MARKETING'
    | 'TECHNOLOGY'
    | 'OPERATIONS'
    | 'TALENT'
    | 'TERRITORY';

export type StreamingRivalMoveStatus =
    | 'OPEN'
    | 'MISFIRED'
    | 'DEFENDED'
    | 'ACCEPTED_PRESSURE'
    | 'EXPIRED';

export type StreamingRivalResponseId =
    | 'STAY_COURSE'
    | 'DEFEND_POSITION'
    | 'COUNTER_PROGRAM'
    | 'BACKCHANNEL'
    | 'MATCH_PACKAGE'
    | 'EXPAND_MANDATE'
    | 'LET_DEPART';

export interface OwnedStreamingRivalMemory {
    respect: number;
    resentment: number;
    encounters: number;
    rivalWins: number;
    playerDefences: number;
    lastMoveType: StreamingRivalMoveType | null;
}

export interface OwnedStreamingRivalProfile {
    platformId: PlatformId;
    platformName: string;
    ceoName: string;
    ceoPersonality: string;
    strategy: StreamingRivalStrategy;
    cashReserveMillions: number;
    subscribersMillions: number;
    /** Canonical Phase 7 projection; optional only for legacy saved rival rows. */
    standaloneValuationBillions?: number;
    technology: number;
    catalogPower: number;
    prestige: number;
    aggression: number;
    baseMonthlyPrice: number;
    perceivedValue: number;
    activeRegionIds: StreamingRegionId[];
    copiedTechnologyBranches: StreamingTechnologyBranch[];
    preferredGenres: string[];
    preferredRegions: StreamingRegionId[];
    cooldownUntilAbsoluteWeek: number;
    lastMoveAbsoluteWeek: number | null;
    mistakes: number;
    memory: OwnedStreamingRivalMemory;
}

export interface OwnedStreamingRivalMove {
    id: string;
    idempotencyKey: string;
    platformId: PlatformId;
    platformName: string;
    ceoName: string;
    type: StreamingRivalMoveType;
    battlefront: StreamingWarBattlefront;
    targetRegionId: StreamingRegionId | null;
    targetTechnologyBranch: StreamingTechnologyBranch | null;
    strategyReason: string;
    playerImpact: string;
    rivalPriceBefore: number | null;
    rivalPriceAfter: number | null;
    title: string;
    detail: string;
    status: StreamingRivalMoveStatus;
    /** Tariff table that priced this action. Legacy moves default to version 1. */
    pricingVersion?: number;
    cashCostMillions: number;
    rivalCashBeforeMillions: number;
    rivalCashAfterMillions: number;
    createdAtAbsoluteWeek: number;
    pressureStartsAbsoluteWeek: number;
    expiresAtAbsoluteWeek: number;
    acquisitionRateDelta: number;
    churnRateDelta: number;
    prestigeDelta: number;
    targetExecutiveId: string | null;
    targetExecutiveName: string | null;
    responseId: StreamingRivalResponseId | null;
    responseCost: number;
    responseAtAbsoluteWeek: number | null;
    outcomeNote: string;
}

export interface OwnedStreamingRivalWeeklySnapshot {
    id: string;
    absoluteWeek: number;
    platformId: PlatformId;
    platformName: string;
    subscribersBeforeMillions: number;
    subscribersAfterMillions: number;
    netMovementMillions: number;
    driver: string;
}

export type StreamingRegionId =
    | 'HOME_MARKET'
    | 'NORTH_AMERICA'
    | 'LATIN_AMERICA'
    | 'EUROPE'
    | 'SOUTH_ASIA'
    | 'EAST_ASIA'
    | 'MIDDLE_EAST_AFRICA';

export type StreamingRegionalLaunchApproach =
    | 'LOCAL_PARTNERSHIP'
    | 'PREMIUM_ENTRY'
    | 'MASS_MARKET';

export interface OwnedStreamingRegionalLaunch {
    id: string;
    idempotencyKey: string;
    regionId: StreamingRegionId;
    regionName: string;
    approach: StreamingRegionalLaunchApproach;
    status: 'ACTIVE' | 'IN_PROGRESS';
    capitalCost: number;
    weeklyOperatingCost: number;
    addressableAudienceMillions: number;
    acquisitionRateDelta: number;
    peakLoadPercent: number;
    localizationDepth: number;
    startedAtAbsoluteWeek: number;
    readyAtAbsoluteWeek: number;
    launchedAtAbsoluteWeek: number | null;
}

export interface OwnedStreamingMarketShareEntry {
    id: PlatformId | 'PLAYER';
    name: string;
    subscribersMillions: number;
    sharePercent: number;
}

export interface OwnedStreamingMarketShareSnapshot {
    id: string;
    absoluteWeek: number;
    entries: OwnedStreamingMarketShareEntry[];
}

export type StreamingAwardCategoryId =
    | 'PLATFORM_OF_THE_YEAR'
    | 'ORIGINAL_OF_THE_YEAR'
    | 'AUDIENCE_CHOICE'
    | 'TECHNICAL_EXCELLENCE'
    | 'GLOBAL_BREAKTHROUGH';

export interface OwnedStreamingAwardNominee {
    id: PlatformId | 'PLAYER';
    name: string;
    score: number;
    evidence: string;
}

export interface OwnedStreamingAwardResult {
    categoryId: StreamingAwardCategoryId;
    categoryName: string;
    nominees: OwnedStreamingAwardNominee[];
    winnerId: PlatformId | 'PLAYER';
    winnerName: string;
    playerNominated: boolean;
    playerWon: boolean;
}

export interface OwnedStreamingAwardSeason {
    id: string;
    idempotencyKey: string;
    seasonNumber: number;
    absoluteWeek: number;
    results: OwnedStreamingAwardResult[];
    playerNominations: number;
    playerWins: number;
}

export interface OwnedStreamingCompetitiveWorldState {
    initializedAtAbsoluteWeek: number | null;
    lastSimulatedAbsoluteWeek: number | null;
    rivalryHeat: number;
    globalPrestige: number;
    rivals: OwnedStreamingRivalProfile[];
    moves: OwnedStreamingRivalMove[];
    weeklyRivalHistory: OwnedStreamingRivalWeeklySnapshot[];
    regionalLaunches: OwnedStreamingRegionalLaunch[];
    marketShareHistory: OwnedStreamingMarketShareSnapshot[];
    awardSeasons: OwnedStreamingAwardSeason[];
}

export type StreamingAcquisitionDealStructure = 'FULL_ACQUISITION' | 'STRATEGIC_MERGER';

export type StreamingAcquisitionStatus =
    | 'SCOUTED'
    | 'VALUED'
    | 'OFFER_COUNTERED'
    | 'DILIGENCE'
    | 'COUNTERBID'
    | 'APPROVALS'
    | 'APPROVAL_BLOCKED'
    | 'REGULATORY_REVIEW'
    | 'REGULATORY_BLOCKED'
    | 'FINANCING'
    | 'READY_TO_SIGN'
    | 'SIGNED'
    | 'WITHDRAWN';

export type StreamingAcquisitionCommitmentId =
    | 'SERVICE_CONTINUITY'
    | 'EMPLOYEE_PROTECTION'
    | 'CREATOR_GUARANTEE'
    | 'DATA_SEPARATION';

export type StreamingRegulatoryStrategy = 'CLEAN_COMMITMENTS' | 'ASSET_CARVEOUT' | 'CONTEST_REVIEW';

export type StreamingAcquisitionFundingSource = 'TREASURY' | 'ACQUISITION_DEBT' | 'HYBRID';

export type StreamingIntegrationMode =
    | 'PRESERVE_BRAND'
    | 'SUB_PLATFORM'
    | 'MERGE_CATALOGS'
    | 'BUNDLE'
    | 'FULL_ABSORPTION'
    | 'TECH_ONLY'
    | 'CATALOG_ONLY'
    | 'SUNSET_MIGRATE';

export interface OwnedStreamingAcquisitionValuation {
    standaloneValue: number;
    subscriberValue: number;
    catalogValue: number;
    technologyValue: number;
    brandValue: number;
    strategicPremium: number;
    debtAndLiabilities: number;
    fairValue: number;
    sellerFloor: number;
    valuationCost: number;
    valuedAtAbsoluteWeek: number;
}

export interface OwnedStreamingAcquisitionOffer {
    dealStructure: StreamingAcquisitionDealStructure;
    offeredPrice: number;
    commitments: StreamingAcquisitionCommitmentId[];
    sellerResponse: 'COUNTERED' | 'ACCEPTED';
    sellerCounterPrice: number | null;
    submittedAtAbsoluteWeek: number;
    revision: number;
}

export interface OwnedStreamingDiligenceIssue {
    id: string;
    title: string;
    detail: string;
    severity: 'WATCH' | 'MATERIAL' | 'SEVERE';
    valueImpact: number;
    integrationRisk: number;
}

export interface OwnedStreamingDueDiligence {
    commissionedCost: number;
    issues: OwnedStreamingDiligenceIssue[];
    adjustedFairValue: number;
    verifiedDebt: number;
    contentLiability: number;
    technicalDebt: number;
    churnExposure: number;
    completedAtAbsoluteWeek: number;
}

export interface OwnedStreamingAcquisitionCounterbid {
    bidderPlatformId: PlatformId;
    bidderName: string;
    bidderCeoName: string;
    amount: number;
    pursuitCostMillions: number;
    playerRequiredBid: number;
    status: 'OPEN' | 'BEATEN' | 'WON_BY_RIVAL';
    createdAtAbsoluteWeek: number;
    resolvedAtAbsoluteWeek: number | null;
}

export interface OwnedStreamingAcquisitionApproval {
    binding: boolean;
    status: 'APPROVED' | 'REJECTED';
    founderVote: 'FOR';
    votes: OwnedStreamingBoardVote[];
    confidenceDelta: number;
    commitments: StreamingAcquisitionCommitmentId[];
    resolvedAtAbsoluteWeek: number;
}

export interface OwnedStreamingRegulatoryReview {
    scrutinyScore: number;
    strategy: StreamingRegulatoryStrategy;
    status: 'CLEARED' | 'CLEARED_WITH_REMEDIES' | 'BLOCKED';
    remedyCost: number;
    subscriberRetentionPercent: number;
    catalogRetentionPercent: number;
    technologyRetentionPercent: number;
    rationale: string;
    resolvedAtAbsoluteWeek: number;
}

export interface OwnedStreamingAcquisitionFinancing {
    source: StreamingAcquisitionFundingSource;
    totalConsideration: number;
    treasuryContribution: number;
    debtPrincipal: number;
    equityConsideration: number;
    weeklyInterestRate: number;
    lenderName: string | null;
    founderOwnershipBefore: number;
    founderOwnershipAfter: number;
    lockedAtAbsoluteWeek: number;
}

export interface OwnedStreamingAcquisitionCase {
    id: string;
    idempotencyKey: string;
    targetPlatformId: PlatformId;
    targetPlatformName: string;
    targetCeoName: string;
    status: StreamingAcquisitionStatus;
    openedAtAbsoluteWeek: number;
    updatedAtAbsoluteWeek: number;
    valuation: OwnedStreamingAcquisitionValuation | null;
    offer: OwnedStreamingAcquisitionOffer | null;
    diligence: OwnedStreamingDueDiligence | null;
    counterbid: OwnedStreamingAcquisitionCounterbid | null;
    approval: OwnedStreamingAcquisitionApproval | null;
    regulatoryReview: OwnedStreamingRegulatoryReview | null;
    financing: OwnedStreamingAcquisitionFinancing | null;
    integrationMode: StreamingIntegrationMode | null;
    finalPurchasePrice: number | null;
    signedAtAbsoluteWeek: number | null;
    acquiredSubscriberCount: number;
    outcomeNote: string | null;
}

export interface OwnedStreamingAcquisitionIntegration {
    id: string;
    idempotencyKey: string;
    acquisitionCaseId: string;
    targetPlatformId: PlatformId;
    targetPlatformName: string;
    mode: StreamingIntegrationMode;
    status: 'IN_PROGRESS' | 'INTEGRATED';
    capitalReserve: number;
    weeklyOperatingCost: number;
    integrationWeeks: number;
    subscriberRetentionPercent: number;
    acquiredSubscriberCount: number;
    catalogAssetCount: number;
    technologyLevelDelta: number;
    acquisitionRateDelta: number;
    churnRateDelta: number;
    reliabilityRisk: number;
    startedAtAbsoluteWeek: number;
    readyAtAbsoluteWeek: number;
    completedAtAbsoluteWeek: number | null;
}

export interface OwnedStreamingCorporateDevelopmentState {
    acquisitionCases: OwnedStreamingAcquisitionCase[];
    integrations: OwnedStreamingAcquisitionIntegration[];
    acquiredPlatformIds: PlatformId[];
}

export type StreamingPublicCompanyLifecycle = 'PRIVATE' | 'IPO_PREPARATION' | 'ROADSHOW' | 'PUBLIC';
export type StreamingIpoNarrative = 'AUDIENCE_SCALE' | 'PROFITABLE_GROWTH' | 'TECHNOLOGY_NETWORK' | 'GLOBAL_ORIGINALS';
export type StreamingGuidanceTone = 'CONSERVATIVE' | 'BALANCED' | 'AMBITIOUS';

export interface OwnedStreamingIpoPlan {
    ticker: string;
    venueName: string;
    narrative: StreamingIpoNarrative;
    offerPercent: number;
    targetCapital: number;
    lowPrice: number;
    highPrice: number;
    institutionalDemandScore: number;
    retailDemandScore: number;
    roadshowStops: string[];
    startedAtAbsoluteWeek: number;
}

export interface OwnedStreamingIpoJourney {
    id: string;
    idempotencyKey: string;
    status: 'ACTIVE' | 'COMPLETED';
    startedAtAbsoluteWeek: number;
    updatedAtAbsoluteWeek: number;
    lastProcessedAbsoluteWeek: number;
    scene: string;
    ask: number;
    shares: number;
    revision: number;
    bankId: string | null;
    marks: Array<{ id: string; label: string; short: string; bookCost: number }>;
    omit: Record<string, boolean>;
    answers: Record<string, 'FULL' | 'BRIEF' | 'RESTATE'>;
    attempt: number;
    diligenceWeeks: number;
    cut: number;
    lowPrice: number;
    highPrice: number;
    anchorDiscountAccepted: boolean | null;
    employeeQuotaPercent: number;
    interviewMove: number;
    book: { cover: number; buckets: number[]; price: number; extended: boolean } | null;
    closePrice: number;
    ticker: string;
}

export interface OwnedStreamingListingRecord {
    listedAtAbsoluteWeek: number;
    ticker: string;
    venueName: string;
    offerPercent: number;
    sharesOutstanding: number;
    publicShares: number;
    offerPrice: number;
    capitalRaised: number;
    founderOwnershipBefore: number;
    founderOwnershipAfter: number;
    preIpoShares: number;
    newShares: number;
    employeeQuotaPercent: number;
    underwriterId: string;
    underwriterName: string;
    firmBook: boolean;
    bookCoverage: number;
    anchorDiscountAccepted: boolean;
    governanceMarks: string[];
    diligenceWeeks: number;
    regulatorAttempts: number;
}

export interface OwnedStreamingMarketQuote {
    id: string;
    absoluteWeek: number;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
    marketCap: number;
    changePercent: number;
    drivers: string[];
}

export interface OwnedStreamingPublicGuidance {
    id: string;
    cycleNumber: number;
    tone: StreamingGuidanceTone;
    issuedAtAbsoluteWeek: number;
    subscriberTarget: number;
    revenueTarget: number;
    cashContributionTarget: number;
    playbackTarget: number;
    status: 'ACTIVE' | 'RESOLVED';
}

export interface OwnedStreamingEarningsRecord {
    id: string;
    cycleNumber: number;
    reportedAtAbsoluteWeek: number;
    guidanceId: string | null;
    outcome: 'BEAT' | 'MIXED' | 'MISS';
    score: number;
    subscriberActual: number;
    revenueActual: number;
    cashContributionActual: number;
    playbackActual: number;
    stockReactionPercent: number;
    headline: string;
    /** #173: an earnings call the founder held on it (10⚡): the week, and what it moved the price */
    callHeldAtAbsoluteWeek?: number | null;
    callEffectPercent?: number;
    /** #173: the week a call's move reached the share price */
    callAppliedAtAbsoluteWeek?: number | null;
}

export type StreamingShareholderVoteType = 'DIRECTOR_MANDATE' | 'EXECUTIVE_PAY' | 'CAPITAL_AUTHORITY' | 'STRATEGIC_REVIEW';

export interface OwnedStreamingShareholderVote {
    id: string;
    cycleNumber: number;
    type: StreamingShareholderVoteType;
    title: string;
    summary: string;
    status: 'OPEN' | 'APPROVED' | 'REJECTED';
    createdAtAbsoluteWeek: number;
    dueAtAbsoluteWeek: number;
    institutionalSupport: number;
    founderVote: 'FOR' | 'AGAINST' | null;
    finalSupport: number | null;
    consequence: string | null;
    /** #173: who decided it: the founder's vote, or the public when it went unanswered by its due week */
    decidedBy?: 'FOUNDER' | 'PUBLIC';
    /** #173: what the result moves the share price (percent), and the week it reached it */
    priceEffectPercent?: number;
    priceAppliedAtAbsoluteWeek?: number | null;
    /** #209: a vote on the founder's own pay */
    founderPayWeekly?: number;
    founderBonus?: number;
}

export type StreamingActivistDemand = 'MARGIN_DISCIPLINE' | 'SLATE_REFRESH' | 'BOARD_SEAT' | 'ASSET_REVIEW';

export interface OwnedStreamingActivistCampaign {
    id: string;
    investorName: string;
    ownershipPercent: number;
    demand: StreamingActivistDemand;
    status: 'ACTIVE' | 'NEGOTIATED' | 'DEFEATED' | 'ACCEPTED';
    pressure: number;
    openedAtAbsoluteWeek: number;
    resolvedAtAbsoluteWeek: number | null;
    response: 'ENGAGE' | 'REFUSE' | 'ACCEPT' | null;
    consequence: string | null;
}

export type StreamingTakeoverDefence = 'INDEPENDENCE_CAMPAIGN' | 'WHITE_KNIGHT' | 'RIGHTS_PLAN' | 'NEGOTIATE';

export interface OwnedStreamingHostileTakeover {
    id: string;
    bidderPlatformId: PlatformId;
    bidderName: string;
    offerPrice: number;
    premiumPercent: number;
    bidderSupportPercent: number;
    status: 'ACTIVE' | 'DEFENDED' | 'SETTLED' | 'BIDDER_WITHDREW';
    openedAtAbsoluteWeek: number;
    resolvedAtAbsoluteWeek: number | null;
    defence: StreamingTakeoverDefence | null;
    consequence: string | null;
}

export interface OwnedStreamingPublicCompanyState {
    lifecycle: StreamingPublicCompanyLifecycle;
    ipoPlan: OwnedStreamingIpoPlan | null;
    ipoJourney: OwnedStreamingIpoJourney | null;
    listing: OwnedStreamingListingRecord | null;
    quoteHistory: OwnedStreamingMarketQuote[];
    guidance: OwnedStreamingPublicGuidance[];
    earnings: OwnedStreamingEarningsRecord[];
    shareholderVotes: OwnedStreamingShareholderVote[];
    activistCampaigns: OwnedStreamingActivistCampaign[];
    hostileTakeovers: OwnedStreamingHostileTakeover[];
    /** #187: the company's buyback programmes, the latest last; absent until the first */
    buybacks?: OwnedStreamingBuybackProgram[];
    /** #215: the symbol you chose on MARKETS, before the listing begins */
    proposedTicker?: string;
}

/** #187: a listed company buying back its shares over 4 weeks */
export interface OwnedStreamingBuybackProgram {
    id: string;
    startedAtAbsoluteWeek: number;
    /** % of the shares to buy back */
    percent: number;
    weeksLeft: number;
    boughtPercent: number;
    spent: number;
    /** HELD: stopped at the cash floor */
    status: 'RUNNING' | 'DONE' | 'HELD';
}

export type StreamingCrisisType =
    | 'PLATFORM_OUTAGE'
    | 'ACCOUNT_BREACH'
    | 'CONTENT_LEAK'
    | 'RECOMMENDATION_BACKLASH'
    | 'RIGHTS_COMPLIANCE'
    | 'EMPLOYEE_ALLEGATION'
    /* Phase 3 #53: what Playback and Apps and devices can break */
    | 'APP_CRASH'
    | 'FEATURE_BROKEN'
    | 'SLOW_STREAMING';

export type StreamingCrisisSeverity = 'MINOR' | 'SERIOUS' | 'MAJOR' | 'CRITICAL';
export type StreamingCrisisStage = 'DETECTED' | 'RECOVERING' | 'RESOLVED';
export type StreamingCrisisCompensation = 'NONE' | 'TARGETED' | 'FULL';
export type StreamingCrisisCommunication = 'HOLDING_STATEMENT' | 'FACTUAL_UPDATE' | 'FULL_DISCLOSURE';

/**
 * How STATUS answered an incident (codex-handoff/plans/platform-tech-plan.md §7, Phase 3 #50):
 * an energy repair (fixed the week it was taken), a cash fix (fixed after 3 or 5 weeks, the price
 * all in), or waiting it out (6 or 10 weeks of damage from when it opened). Absent: not answered on
 * STATUS (Incident Command's responses, or nobody yet).
 */
export interface StreamingIncidentStatusRepair {
    path: 'ENERGY' | 'FIX' | 'WAIT';
    atAbsoluteWeek: number;
    cash: number;
    energy: number;
    /** #75: repaired now for an ad, the week's popup's golden answer: no energy, no cash */
    paidBy?: 'AD';
    /** #169: the executive who answered it ("Fixed by Marcus"), when the team did */
    by?: string;
}

export interface OwnedStreamingCrisis {
    id: string;
    idempotencyKey: string;
    type: StreamingCrisisType;
    severity: StreamingCrisisSeverity;
    stage: StreamingCrisisStage;
    title: string;
    detail: string;
    cause: string;
    detectedAtAbsoluteWeek: number;
    affectedSubscribers: number;
    estimatedRevenueAtRisk: number;
    responseDoctrine: StreamingIncidentPolicy | null;
    compensation: StreamingCrisisCompensation | null;
    communication: StreamingCrisisCommunication | null;
    responseCost: number;
    weeklyRecoveryCost: number;
    recoveryReadyAtAbsoluteWeek: number | null;
    resolvedAtAbsoluteWeek: number | null;
    outcomeNote: string | null;
    /** how STATUS answered it (#50) */
    statusRepair?: StreamingIncidentStatusRepair;
    /** the app or Playback feature that broke (#53: APP_CRASH, FEATURE_BROKEN) */
    techId?: StreamingTechId;
    /** the title on pirate sites (#55: CONTENT_LEAK) */
    projectId?: string;
}

export type StreamingShadowOperationType =
    | 'INTELLIGENCE_PURCHASE'
    | 'WHISPER_CAMPAIGN'
    | 'CONTRACT_PRESSURE'
    | 'COVERT_CONTENT_LEAK'
    | 'CORPORATE_ESPIONAGE'
    | 'SERVICE_DISRUPTION_ATTEMPT';

export type StreamingShadowOperationStatus =
    | 'EVIDENCE_PENDING'
    | 'EXPOSED'
    | 'CLEARED';

export interface OwnedStreamingShadowOperation {
    id: string;
    idempotencyKey: string;
    type: StreamingShadowOperationType;
    targetPlatformId: PlatformId;
    targetPlatformName: string;
    status: StreamingShadowOperationStatus;
    cashCost: number;
    successEstimatePercent: number;
    exposureRiskPercent: number;
    expectedImpact: string;
    committedAtAbsoluteWeek: number;
    evidenceDueAtAbsoluteWeek: number;
    succeeded: boolean;
    outcomeNote: string;
    exposureConsequence: string | null;
}

export type StreamingTrustInitiativeType =
    | 'SECURITY_DRILL'
    | 'WHISTLEBLOWER_CHANNEL'
    | 'TRANSPARENCY_REPORT'
    | 'INDEPENDENT_AUDIT';

export interface OwnedStreamingTrustInitiative {
    id: string;
    idempotencyKey: string;
    type: StreamingTrustInitiativeType;
    title: string;
    cashCost: number;
    completedAtAbsoluteWeek: number;
    outcomeNote: string;
}

export interface OwnedStreamingRegulatoryCase {
    id: string;
    idempotencyKey: string;
    title: string;
    status: 'OPEN' | 'CLOSED';
    scrutinyAtOpening: number;
    openedAtAbsoluteWeek: number;
    response: 'COOPERATE' | 'CONTEST' | 'REMEDIATE' | null;
    responseCost: number;
    resolvedAtAbsoluteWeek: number | null;
    outcomeNote: string | null;
}

export interface OwnedStreamingWhistleblowerReport {
    id: string;
    idempotencyKey: string;
    title: string;
    allegation: string;
    status: 'OPEN' | 'RESOLVED';
    sourceConfidence: number;
    openedAtAbsoluteWeek: number;
    response: 'PROTECT_AND_INVESTIGATE' | 'DISCREDIT' | 'DISCLOSE' | null;
    responseCost: number;
    resolvedAtAbsoluteWeek: number | null;
    outcomeNote: string | null;
}

export type StreamingInfrastructureIncidentType =
    | 'POWER_FAILURE'
    | 'COOLING_INCIDENT'
    | 'FIBRE_CUT'
    | 'TRAFFIC_SPIKE'
    | 'REGIONAL_OUTAGE'
    | 'CYBERATTACK'
    | 'DDOS_ATTACK'
    | 'RIVAL_SABOTAGE';
export type StreamingInfrastructureResponseAction =
    | 'FAILOVER_BACKUP'
    | 'REROUTE_TRAFFIC'
    | 'ISOLATE_AND_REPAIR'
    | 'EMERGENCY_CAPACITY';
export type StreamingInfrastructureInsuranceTier = 'NONE' | 'STANDARD' | 'PREMIUM';
export type StreamingMaintenanceCadence = 'REACTIVE' | 'BALANCED' | 'PREVENTIVE';
export type StreamingInfrastructureProgressionTier =
    | 'RENTED_CABINET'
    | 'PRIVATE_CAGE'
    | 'DEDICATED_HALL'
    | 'OWNED_DATA_CENTRE'
    | 'GLOBAL_HYPERSCALE_CAMPUS';
export type StreamingInfrastructureAwardCategory =
    | 'RELIABILITY_LEADERSHIP'
    | 'RECOVERY_EXCELLENCE'
    | 'SUSTAINABLE_SCALE'
    | 'GLOBAL_BACKBONE';

export interface OwnedStreamingInfrastructurePerformancePoint {
    absoluteWeek: number;
    tier: StreamingInfrastructureProgressionTier;
    facilityCount: number;
    installedRacks: number;
    averageConditionPercent: number;
    reliabilityPercent: number;
    playbackSuccessRate: number;
    capacityUtilizationPercent: number;
    energyKwhWeekly: number;
    waterLitresWeekly: number;
    weeklyOperatingCost: number;
    activeIncidentCount: number;
}

export interface OwnedStreamingInfrastructureAward {
    id: string;
    idempotencyKey: string;
    category: StreamingInfrastructureAwardCategory;
    title: string;
    evidence: string;
    score: number;
    awardedAtAbsoluteWeek: number;
    factId: string;
}

export interface OwnedStreamingInfrastructureIncident {
    id: string;
    idempotencyKey: string;
    type: StreamingInfrastructureIncidentType;
    severity: StreamingCrisisSeverity;
    stage: StreamingCrisisStage;
    title: string;
    detail: string;
    cause: string;
    facilityId: string;
    cityId: string;
    detectedAtAbsoluteWeek: number;
    affectedSubscribers: number;
    capacityLossPercent: number;
    conditionLossPercent: number;
    responseAction: StreamingInfrastructureResponseAction | null;
    rerouteFacilityId: string | null;
    compensation: StreamingCrisisCompensation | null;
    insuranceClaimed: boolean;
    responseCost: number;
    insuranceRecovery: number;
    recoveryReadyAtAbsoluteWeek: number | null;
    resolvedAtAbsoluteWeek: number | null;
    assistedHandled: boolean;
    publicReaction: string;
    subscriberReaction: string;
    outcomeNote: string | null;
    /** how STATUS answered it (#50) */
    statusRepair?: StreamingIncidentStatusRepair;
}

export interface OwnedStreamingInfrastructureOperationsState {
    maintenanceCadence: StreamingMaintenanceCadence;
    insuranceTier: StreamingInfrastructureInsuranceTier;
    lastProcessedAbsoluteWeek: number | null;
    incidents: OwnedStreamingInfrastructureIncident[];
    totalMaintenanceSpend: number;
    totalCompensationPaid: number;
    totalInsuranceRecovered: number;
    assistedResponseCount: number;
    reliabilityStreakWeeks: number;
    lastProgressionTier: StreamingInfrastructureProgressionTier;
    performanceHistory: OwnedStreamingInfrastructurePerformancePoint[];
    awards: OwnedStreamingInfrastructureAward[];
    orchestratedFactIds: string[];
}

export interface OwnedStreamingCrisisSecurityState {
    publicTrust: number;
    regulatoryScrutiny: number;
    employeeLoyalty: number;
    evidenceTrail: number;
    securityPressure: number;
    lastEvaluatedAbsoluteWeek: number | null;
    crises: OwnedStreamingCrisis[];
    shadowOperations: OwnedStreamingShadowOperation[];
    trustInitiatives: OwnedStreamingTrustInitiative[];
    regulatoryCases: OwnedStreamingRegulatoryCase[];
    whistleblowerReports: OwnedStreamingWhistleblowerReport[];
    infrastructureOperations: OwnedStreamingInfrastructureOperationsState;
}

export type StreamingCapitalActionType =
    | 'INCORPORATION'
    | 'FOUNDER_CONTRIBUTION'
    | 'LOAN_DRAW'
    | 'LOAN_REPAYMENT'
    | 'EQUITY_ISSUANCE'
    /* #187: the company buys back shares (listed) or an investor's stake (private), and the founder trades their own */
    | 'SHARE_BUYBACK'
    | 'FOUNDER_SHARE_TRADE'
    /* #190: the company sold to a buyer; every holder paid */
    | 'COMPANY_SALE'
    /* #209: money taken out while private, and a listed company's dividend */
    | 'FOUNDER_WITHDRAWAL'
    | 'DIVIDEND_PAID';

export interface OwnedStreamingCapitalAction {
    id: string;
    idempotencyKey: string;
    type: StreamingCapitalActionType;
    absoluteWeek: number;
    amount: number;
    treasuryDelta: number;
    personalCashDelta: number;
    debtDelta: number;
    ownershipBefore: number;
    ownershipAfter: number;
}

export interface OwnedStreamingLoanPosition {
    id: string;
    lenderName: string;
    status: 'ACTIVE' | 'REPAID' | 'LEGACY_NO_TERMS';
    principal: number;
    outstandingPrincipal: number;
    weeklyInterestRate: number;
    openedAtAbsoluteWeek: number;
}

export interface OwnedStreamingEquityPosition {
    id: string;
    holderName: string;
    ownershipPercent: number;
    investedCapital: number;
    issuedAtAbsoluteWeek: number;
}

export interface OwnedStreamingFinanceState {
    capitalActions: OwnedStreamingCapitalAction[];
    loans: OwnedStreamingLoanPosition[];
    equityHolders: OwnedStreamingEquityPosition[];
}

export interface OwnedStreamingHqOnboardingState {
    status: StreamingHqTourStatus;
    currentStep: number;
    visitedSections: StreamingHqSection[];
    startedAtAbsoluteWeek: number | null;
    completedAtAbsoluteWeek: number | null;
}

export type StreamingCapacityPackageId = 'STARTER' | 'ESSENTIAL' | 'GROWTH' | 'PREMIERE';
export type StreamingInfrastructureRolloutPace = 'SAFE' | 'STANDARD' | 'RUSHED';
export type StreamingSubscriptionTierId = 'BASIC' | 'PREMIUM' | 'FAMILY';
export type StreamingLoadTestStatus = 'PASS' | 'CONDITIONAL' | 'FAIL';
export type StreamingNetworkNodeRole = 'CORE_ORIGIN' | 'REGIONAL_HUB' | 'EDGE_CACHE';
export type StreamingRackDuty =
    | 'CONTENT_ORIGIN'
    | 'REGIONAL_CACHE'
    | 'LOCAL_EDGE'
    | 'ENCODING'
    | 'PLATFORM_SERVICES'
    | 'LIVE_EVENT'
    | 'SPECIALIZED';
export type StreamingServerTier = 'SCOUT' | 'WORKHORSE' | 'TITAN';
export type StreamingCloudProviderId = 'ATLAS' | 'NORTHWIND' | 'MERIDIAN';

/** Player-authored regional intent, kept separate from system-derived facilities. */
export interface OwnedStreamingRegionNetworkPlan {
    regionId: string;
    serverCounts: Record<StreamingServerTier, number>;
    cloudProvider: StreamingCloudProviderId | null;
    cloudCompute: number;
}
export type StreamingInfrastructureManagementMode = 'ASSISTED' | 'HANDS_ON';
export type StreamingAssistedNetworkPriority = 'ECONOMY' | 'BALANCED' | 'RELIABLE' | 'PREMIUM';
export type StreamingAssistedRiskTolerance = 'LOW' | 'MEDIUM' | 'HIGH';
export type StreamingFacilityType =
    | 'CLOUD_ALLOCATION'
    | 'RENTED_CABINET'
    | 'PRIVATE_CAGE'
    | 'PRIVATE_SUITE'
    | 'DEDICATED_DATA_HALL'
    /** Research-gated long-term facility; visible in the market before it is buildable. */
    | 'OWNED_DATA_CENTRE'
    /** Migration-only contract that preserves oversized facilities from old saves. */
    | 'LEGACY_CAMPUS';

export type StreamingFacilitySecurityGrade = 'STANDARD' | 'REINFORCED' | 'FORTIFIED';
export type StreamingFacilityFibreGrade = 'METRO' | 'CARRIER' | 'GLOBAL_BACKBONE';
export type StreamingCoolingMode = 'AIR' | 'DIRECT_LIQUID' | 'IMMERSION';
export type StreamingBackupPowerMode = 'NONE' | 'UPS' | 'GENERATOR' | 'N_PLUS_ONE';

/**
 * The engineering envelope of a facility. It is optional for migration safety;
 * normalizers materialize it before any forecast uses the facility.
 */
export interface OwnedStreamingFacilityPhysicalState {
    powerContractKw: number;
    backupPowerKw: number;
    backupPowerMode: StreamingBackupPowerMode;
    coolingCapacityKw: number;
    coolingMode: StreamingCoolingMode;
    bandwidthMbps: number;
    burstBandwidthMbps: number;
    maintenanceConditionPercent: number;
    lastMaintenanceAbsoluteWeek: number;
    powerUpgradeCount: number;
    coolingUpgradeCount: number;
    bandwidthUpgradeCount: number;
    equipmentReplacementCount: number;
}

/**
 * Commercial terms frozen when a player chooses a city listing. Keeping the
 * snapshot on the facility means a future market refresh cannot rewrite an
 * already accepted draft or commissioned lease.
 */
export interface StreamingFacilityLeaseSnapshot {
    listingId: string;
    providerName: string;
    rackPositions: number;
    depositCost: number;
    setupCost: number;
    weeklyRent: number;
    electricityRatePerKwh: number;
    taxRatePercent: number;
    reliabilityPercent: number;
    securityGrade: StreamingFacilitySecurityGrade;
    fibreGrade: StreamingFacilityFibreGrade;
    contractWeeks: number;
    provisioningWeeks: number;
    expansionRackPositions: number;
    /** How this room is held. Missing on legacy saves, which normalize to rented. */
    tenure?: 'CLOUD' | 'RENTED' | 'OWNED';
    /** Cloud contract identity. Missing legacy cloud rooms use Atlas. */
    cloudProvider?: StreamingCloudProviderId;
    /** Compute purchased above the provider's normal regional ceiling. */
    cloudExtendedCompute?: number;
    /** Contract start for renewal math. Missing legacy values never auto-expire. */
    startedAtAbsoluteWeek?: number;
    /** Frozen amount paid when the building was purchased outright. */
    purchasePrice?: number;
}

export interface OwnedStreamingNetworkPlacement {
    cityId: string;
    racks: number;
    role: StreamingNetworkNodeRole;
}

export interface StreamingRackDutyMigration {
    fromDuty: StreamingRackDuty;
    toDuty: StreamingRackDuty;
    weeks: number;
    pressurePercent: number;
}

/** A physical set of racks sharing one workload inside a facility. */
export interface OwnedStreamingRackGroup {
    id: string;
    name: string;
    rackCount: number;
    duty: StreamingRackDuty;
    /** Persistent player-facing machine class. Missing only on legacy saves. */
    serverTier?: StreamingServerTier;
    /** Present while a draft is being rewired; finalized when the revision commissions. */
    migration?: StreamingRackDutyMigration;
}

/**
 * A real leased/owned space inside a city. Network placements remain as the
 * aggregate compatibility model read by launch, reach and rival simulations;
 * facilities are the player-owned source of truth for what physically fits.
 */
export interface OwnedStreamingFacility {
    id: string;
    cityId: string;
    type: StreamingFacilityType;
    installedRacks: number;
    role: StreamingNetworkNodeRole;
    /** Canonical Phase 4 workload layout. Missing only on older saves. */
    rackGroups?: OwnedStreamingRackGroup[];
    /** Absent only on Phase 1/legacy saves, which keep their original economics. */
    lease?: StreamingFacilityLeaseSnapshot;
    /** Phase 5 physical limits; absent only on older saves and auto-migrated. */
    physical?: OwnedStreamingFacilityPhysicalState;
}

/**
 * Player preference layer for Network Build. This never changes simulation
 * math by itself: Assisted mode drafts the same facilities that Hands-On mode
 * edits directly, and commissioning remains the only treasury boundary.
 */
export interface StreamingInfrastructureManagementPolicy {
    mode: StreamingInfrastructureManagementMode;
    priority: StreamingAssistedNetworkPriority;
    maximumBudget: number;
    riskTolerance: StreamingAssistedRiskTolerance;
    preferredCityIds: string[];
    requireApprovalForExpensiveChanges: boolean;
    approvalThreshold: number;
}

export interface OwnedStreamingInfrastructureSetupDraft {
    currentStep: number;
    strategy: Exclude<StreamingInfrastructureStrategy, 'UNDECIDED'>;
    capacityPackageId: StreamingCapacityPackageId;
    rolloutPace: StreamingInfrastructureRolloutPace;
    subscriptionPrices: Record<StreamingSubscriptionTierId, number>;
    /** Physical network plan. Founding chooses markets; Network Build owns these machines. */
    networkPlacements: OwnedStreamingNetworkPlacement[];
    /** Region-first player intent. Facilities remain the deterministic placement projection. */
    regionPlans?: OwnedStreamingRegionNetworkPlan[];
    /** Explicit spaces and their fixed rack limits. Optional for legacy saves. */
    facilities?: OwnedStreamingFacility[];
    /** Optional for legacy saves; normalized to a deterministic default. */
    managementPolicy?: StreamingInfrastructureManagementPolicy;
    /** True only after the founder approves the current assisted drawing. */
    assistedPlanApproved?: boolean;
    /** Capability earned by the approved drawing; never inferred from spend alone. */
    assistedPlanClass?: StreamingCapacityPackageId;
    /** Exact opening-night demand handed over by the Day-One Markets rehearsal. */
    openingDemandForecast?: {
        low: number;
        likely: number;
        high: number;
    };
    lastLoadTestSignature: string | null;
    /** Country and facility evidence from the last visual launch rehearsal. */
    lastLaunchRehearsal?: OwnedStreamingLaunchRehearsalSnapshot;
    updatedAtAbsoluteWeek: number;
}

export interface OwnedStreamingLaunchRehearsalSnapshot {
    configurationSignature: string;
    scenario: 'QUIET' | 'LIKELY' | 'SURGE';
    verdict: 'HELD' | 'BURST' | 'BROKE';
    peakConcurrentStreams: number;
    steadyCapacity: number;
    burstCapacity: number;
    peakLoadPercent: number;
    spareCapacityPercent: number;
    failedPercent: number;
    estimatedDowntimeMinutes: number;
    catalogueAvailabilityPercent: number;
    regionalSinglePointFailures: string[];
    warningSummary: string;
    countries: Array<{
        marketId: string;
        country: string;
        demand: number;
        startupTimeMs: number | null;
        bufferingRiskPercent: number;
        catalogueAvailabilityPercent: number;
        outageResistance: 'REDUNDANT' | 'EXPOSED' | 'SINGLE_POINT' | 'UNSERVED';
        verdict: 'HELD' | 'BURST' | 'BROKE';
        failedPercent: number;
        viewerConsequence: string;
    }>;
    facilities: Array<{
        facilityId: string;
        cityId: string;
        demand: number;
        loadPercent: number;
        state: 'CLEAR' | 'STRESSED' | 'BURSTING' | 'FAILED';
        verdict: 'HELD' | 'BURST' | 'BROKE';
        failedPercent: number;
        limitingFactor: string;
    }>;
    completedAtAbsoluteWeek: number;
}

/** Physical utility footprint frozen with a commissioned infrastructure revision. */
export interface OwnedStreamingInfrastructurePhysicalSummary {
    energyKwhWeekly: number;
    waterLitresWeekly: number;
    physicalWeeklyOperatingCost: number;
    sustainabilityScore: number;
    publicReputation: number;
    reliabilityPercent: number;
    backupCoveragePercent: number;
    limitingFactors: string[];
}

export interface OwnedStreamingLoadTestSnapshot {
    configurationSignature: string;
    forecastLowConcurrentStreams: number;
    forecastLikelyConcurrentStreams: number;
    forecastHighConcurrentStreams: number;
    testedBurstCapacity: number;
    headroomPercent: number;
    status: StreamingLoadTestStatus;
    driverKeys: string[];
    launchRehearsal?: OwnedStreamingLaunchRehearsalSnapshot;
    completedAtAbsoluteWeek: number;
}

export interface OwnedStreamingInfrastructureSetup {
    /** Strategy frozen with this revision; absent only on pre-v27 saves. */
    strategy?: Exclude<StreamingInfrastructureStrategy, 'UNDECIDED'>;
    capacityPackageId: StreamingCapacityPackageId;
    rolloutPace: StreamingInfrastructureRolloutPace;
    storageCapacityHours: number;
    reliabilityTarget: number;
    weeklyOperatingCost: number;
    staffRequired: number;
    capitalInvested: number;
    technicalDebt: number;
    networkPlacements: OwnedStreamingNetworkPlacement[];
    /** Commissioned region-first intent retained independently from physical placement. */
    regionPlans?: OwnedStreamingRegionNetworkPlan[];
    /** Commissioned spaces. Old saves are upgraded into deterministic legacy facilities. */
    facilities?: OwnedStreamingFacility[];
    /** Retained so players can switch workflows after launch without losing preferences. */
    managementPolicy?: StreamingInfrastructureManagementPolicy;
    /** Optional only for saves commissioned before physical infrastructure existed. */
    physicalSummary?: OwnedStreamingInfrastructurePhysicalSummary;
    /** Frozen capacity of this revision; absent only on saves commissioned before Phase 6. */
    baselineConcurrentStreams?: number;
    burstConcurrentStreams?: number;
    readyAtAbsoluteWeek: number;
    revision: number;
    committedAtAbsoluteWeek: number;
    loadTest: OwnedStreamingLoadTestSnapshot;
    /** #89: capacity counted with each maker's power (Scout 0.6, Workhorse 1, Titan 1.8). Absent on an older revision,
     *  which the weekly close recounts once. */
    capacityModel?: 'TIERED';
}

/**
 * #89: a live company's change to one region's network, ordered on Platform › Network (no Build wizard): racks added
 * by maker, cloud by company, or hardware sold back. Its money moves when it is ordered (hardware's price, new rooms'
 * deposit and setup; a sell-back's refund at the region's resale rate); the region changes when it is ready. Each
 * region has one order at a time, and regions build side by side. Energy brings a build's ready week forward.
 */
export interface OwnedStreamingNetworkOrder {
    id: string;
    idempotencyKey: string;
    regionId: string;
    status: 'BUILDING' | 'DONE';
    /** The region's rooms and plan once the order is in service; emptied when it is done. */
    facilities: OwnedStreamingFacility[];
    regionPlan: OwnedStreamingRegionNetworkPlan;
    /** Hardware racks added (+) or sold back (−) by maker, and cloud compute added or dropped. */
    racksDelta: Record<StreamingServerTier, number>;
    cloudDelta: number;
    /** Cities the network had never used (a room there takes a week more). */
    newCityIds: string[];
    capitalCost: number;
    refund: number;
    buildWeeks: number;
    orderedAtAbsoluteWeek: number;
    readyAtAbsoluteWeek: number;
    energySpent: number;
    weeksCut: number;
    completedAtAbsoluteWeek: number | null;
    /** #169: the executive who placed it, when the team did */
    orderedBy?: { name: string; seatId: string };
}

export type StreamingTechnologyCampusBranch =
    | 'DELIVERY_CAPACITY'
    | 'PLAYBACK_QUALITY'
    | 'RELIABILITY'
    | 'DATA_RECOMMENDATIONS'
    | 'SECURITY'
    | 'CONTENT_OPERATIONS';
export type StreamingTechnologyBuildMode = 'HARDENED' | 'BALANCED' | 'SPRINT';
export type StreamingTechnologyProjectStatus = 'UNDER_CONSTRUCTION' | 'COMPLETED';
export type StreamingTechnologyRisk = 'LOW' | 'MODERATE' | 'HIGH';

export interface OwnedStreamingTechnologyBenefit {
    baselineConcurrentStreamsDelta: number;
    burstConcurrentStreamsDelta: number;
    reliabilityDelta: number;
    playbackQualityDelta: number;
    recommendationDelta: number;
    securityDelta: number;
    contentOperationsDelta: number;
}

export interface OwnedStreamingTechnologyProject {
    id: string;
    idempotencyKey: string;
    definitionId: string;
    branch: StreamingTechnologyCampusBranch;
    title: string;
    targetLevel: number;
    buildMode: StreamingTechnologyBuildMode;
    status: StreamingTechnologyProjectStatus;
    capitalCost: number;
    weeklyOperatingCostDelta: number;
    staffRequired: number;
    constructionWeeks: number;
    benefit: OwnedStreamingTechnologyBenefit;
    risk: StreamingTechnologyRisk;
    riskNote: string;
    technicalDebtDelta: number;
    startedAtAbsoluteWeek: number;
    readyAtAbsoluteWeek: number;
    completedAtAbsoluteWeek: number | null;
}

export type StreamingResearchCategory =
    | 'NETWORK_INFRASTRUCTURE'
    | 'SERVERS_DELIVERY'
    | 'COOLING_ENERGY'
    | 'STREAMING_EXPERIENCE'
    | 'PLATFORM_PRODUCTS'
    | 'SECURITY_RELIABILITY'
    | 'EXPERIMENTAL_TECHNOLOGY';
export type StreamingResearchLifecycleStage =
    | 'RESEARCHING'
    | 'PROTOTYPING'
    | 'TESTING'
    | 'AWAITING_IP'
    | 'READY_TO_INSTALL'
    | 'INSTALLING'
    | 'OPERATING';
export type StreamingResearchIpStrategy = 'PATENT' | 'LICENSE';
export type StreamingResearchInstallTargetType =
    | 'TECHNOLOGY_PROJECT'
    | 'FACILITY'
    | 'RACK_GROUP'
    | 'PRODUCT_LINE'
    | 'LOCALIZATION_CAPABILITY'
    | 'CONSTRUCTION_PROGRAM'
    | 'NETWORK_FIBRE';

/** Research unlocks a real installation; it never grants the installation benefit itself. */
export interface OwnedStreamingResearchProgram {
    id: string;
    idempotencyKey: string;
    definitionId: string;
    title: string;
    category: StreamingResearchCategory;
    stage: StreamingResearchLifecycleStage;
    buildMode: StreamingTechnologyBuildMode;
    ipStrategy: StreamingResearchIpStrategy | null;
    researchCost: number;
    patentCost: number;
    installationCost: number;
    weeklyOperatingCost: number;
    licenseWeeklyCost: number;
    staffRequired: number;
    researchWeeks: number;
    prototypeWeeks: number;
    testWeeks: number;
    installationWeeks: number;
    startedAtAbsoluteWeek: number;
    stageStartedAtAbsoluteWeek: number;
    stageReadyAtAbsoluteWeek: number;
    installationTargetType: StreamingResearchInstallTargetType;
    installationTargetId: string | null;
    installationTargetLabel: string | null;
    rivalInterestPercent: number;
    completedAtAbsoluteWeek: number | null;
}

export type StreamingCampusScale = 'OWNED_DATA_CENTRE' | 'GIGA_CAMPUS';
export type StreamingCampusConstructionStage =
    | 'PERMITS'
    | 'UTILITIES'
    | 'DESIGN'
    | 'SYSTEMS'
    | 'DATA_HALLS'
    | 'RACK_INSTALLATION'
    | 'COMMISSIONING';
export type StreamingCampusProjectStatus = 'AWAITING_DECISION' | 'IN_PROGRESS' | 'DELAYED' | 'READY_TO_OPEN' | 'OPEN';

export interface OwnedStreamingCampusEvent {
    id: string;
    stage: StreamingCampusConstructionStage;
    type: 'PERMIT_DELAY' | 'CONTRACTOR_OVERRUN' | 'GRID_SHORTAGE' | 'WATER_RESTRICTION' | 'LOCAL_OPPOSITION' | 'FIBRE_DISPUTE' | 'COOLING_DEFECT' | 'INDUSTRIAL_ESPIONAGE';
    title: string;
    detail: string;
    delayWeeks: number;
    cost: number;
    occurredAtAbsoluteWeek: number;
}

/** Major owned-facility construction. No OwnedStreamingFacility exists until this project opens. */
export interface OwnedStreamingCampusProject {
    id: string;
    idempotencyKey: string;
    name: string;
    cityId: string;
    scale: StreamingCampusScale;
    status: StreamingCampusProjectStatus;
    stage: StreamingCampusConstructionStage;
    currentStageOptionId: string | null;
    campusDesignId: string | null;
    utilitiesPackageId: string | null;
    systemsPackageId: string | null;
    rackPackageId: string | null;
    hallCount: number;
    rackCapacity: number;
    installedRacks: number;
    landCost: number;
    capitalCommitted: number;
    weeklyOperatingCost: number;
    staffRequired: number;
    startedAtAbsoluteWeek: number;
    stageStartedAtAbsoluteWeek: number;
    stageReadyAtAbsoluteWeek: number;
    openedAtAbsoluteWeek: number | null;
    facilityId: string | null;
    events: OwnedStreamingCampusEvent[];
    expansionCount: number;
    expansionReadyAtAbsoluteWeek: number | null;
}

export type StreamingStarterCatalogPackageId = 'CURATED_PREMIERE' | 'BROAD_APPEAL' | 'PRESTIGE_VAULT';
export type StreamingLicenseTerritory = 'DOMESTIC' | 'MULTI_REGION' | 'GLOBAL';
export type StreamingLicenseExclusivity = 'NON_EXCLUSIVE' | 'EXCLUSIVE';
export type StreamingCatalogNegotiationStatus = 'BUILDING' | 'COUNTERED' | 'READY_TO_SIGN';
export type StreamingCatalogLicenseStatus = 'ACTIVE' | 'EXPIRED' | 'TERMINATED' | 'TRANSFERRED_OUT';
export type StreamingRightsSellerType = 'STUDIO' | 'PLATFORM';
export type StreamingRightsWindowType = 'FIRST_WINDOW' | 'SECOND_WINDOW' | 'PERMANENT';
export type StreamingRightsNegotiationKind = 'ACQUIRE' | 'RENEW' | 'SUBLICENSE_OUT' | 'TRANSFER_OUT';
export type StreamingRightsNegotiationStatus =
    | 'OPEN'
    | 'COUNTERED'
    | 'READY_TO_SIGN'
    | 'SIGNED'
    | 'LOST'
    | 'WITHDRAWN'
    | 'EXPIRED';
export type StreamingPrivateOfferResponseStatus =
    | 'AWAITING_RESPONSE'
    | 'SELLER_COUNTERED'
    | 'SELLER_ACCEPTED'
    | 'SELLER_DECLINED'
    | 'RIGHTS_SOLD'
    | 'WITHDRAWN'
    | 'EXPIRED'
    | 'SIGNED';
export type StreamingRightsChangeOfControl = 'NONE' | 'NOTICE' | 'CONSENT_REQUIRED';
export type StreamingRightsObligationType = 'MARKETING_SPEND' | 'VIEWERSHIP_THRESHOLD' | 'FUTURE_GREENLIGHT';
export type StreamingRightsObligationStatus = 'PENDING' | 'ON_TRACK' | 'SATISFIED' | 'BREACHED';
export const STREAMING_RIGHTS_CONTRACT_SCHEMA_VERSION = 2 as const;
export type StreamingRightsContractPartyType =
    | 'PLAYER_STUDIO'
    | 'NPC_STUDIO'
    | 'PLAYER_PLATFORM'
    | 'AI_PLATFORM';
export type StreamingRightsDealStructure =
    | 'FLAT_LICENSE'
    | 'GUARANTEE_BONUS'
    | 'GUARANTEE_REVENUE_SHARE'
    | 'PERMANENT_ACQUISITION'
    | 'PRE_BUY'
    | 'INTERNAL_ALLOCATION';
export type StreamingRightsLocalizationTerms = 'NONE' | 'SUBTITLES' | 'DUBS_AND_SUBTITLES';
export type StreamingRightsGuaranteeDisposition = 'PENDING' | 'PAID' | 'LEGACY_PAID' | 'INTERNAL';
export type StreamingRightsContractLegacySource =
    | 'OWNED_PLATFORM_LICENSE'
    | 'PLATFORM_AI_LICENSE'
    | 'PRODUCTION_RELEASE';

/** A proven legacy sale whose buyer cannot safely be reconstructed. */
export interface LegacyStreamingRightsHold {
    id: string;
    sourceProjectId: string;
    reason: 'UNKNOWN_BUYER' | 'CONFLICTING_EVIDENCE' | 'UNVERIFIED_ACCEPTED_BID';
    observedAtAbsoluteWeek: number;
}

export interface LegacyStreamingRightsMigrationSummary {
    schemaVersion: 1;
    reconciledAtAbsoluteWeek: number;
    explicitDealsPreserved: number;
    permanentDealsProtected: number;
    unresolvedTitlesHeld: number;
}

/** Compact, per-save recipe for the immutable historical screen library. */
export interface HistoricalCatalogueProducer {
    id: string;
    name: string;
    archetype: string;
    languageId: string;
    regionId: string;
    weight: number;
    earliestYear?: number;
    kind: 'WORLD_STUDIO' | 'FICTIONAL_REGIONAL';
}

export interface HistoricalCatalogueOverlay {
    rating?: number;
    quality?: number;
    boxOffice?: number;
    reach?: number;
    prestige?: number;
    updatedAtAbsoluteWeek: number;
}

export interface HistoricalMarketPacingState {
    anchorAbsoluteWeek: number;
    protectedTitleIds: string[];
    rivalOpeningContractIds: string[];
    lastRivalCycle: number | null;
}

export interface HistoricalCatalogueState {
    schemaVersion: 1;
    generatorVersion: 1;
    /** Separate append-only premium batch; v1 generation never changes. */
    marqueeVersion?: 2;
    marqueeActivatedAtAbsoluteWeek?: number;
    marketPacing?: HistoricalMarketPacingState;
    seed: string;
    initializedAtAbsoluteWeek: number;
    seededCount: number;
    savedTitleCountAtInitialization: number;
    producerRoster: HistoricalCatalogueProducer[];
    overlays: Record<string, HistoricalCatalogueOverlay>;
}

/** Saved public discovery shelf. Unsold offers are not world projects. */
export interface StreamingOpportunityOffer {
    id: string;
    projectId: string;
    cycle: number;
    title: string;
    logline: string;
    projectType: 'MOVIE' | 'SERIES';
    genre: Genre;
    originalLanguageId: string;
    sellerId: string;
    sellerName: string;
    writerId: string;
    writerName: string;
    directorId: string;
    directorName: string;
    leadActorId: string;
    leadActorName: string;
    cast: Array<{ id: string; name: string }>;
    askingPrice: number;
    qualityForecast: number;
    premium: boolean;
    talentUpfrontPool: number;
    /** New offers freeze production economics separately from their rights guarantee. */
    budgetTier?: BudgetTier;
    productionBudgetEstimate?: number;
}

export interface StreamingOpportunityMarketState {
    schemaVersion: 1;
    cycle: number;
    openedAtAbsoluteWeek?: number;
    offers: StreamingOpportunityOffer[];
    /** References to existing rights-valid collection opportunities, not copied films. */
    collectionIds: string[];
    /** Frozen public discovery for this cycle. Missing in old saves; initialized once without changing deals. */
    discovery?: {
        titleIds: string[];
        listingIds: string[];
        auctionListingIds: string[];
        auctionCollectionIds: string[];
        collectionTitleIdsBySeller?: Record<string, string[]>;
    };
    /** Private, unsigned player-first scouting shelf; expires with this cycle. */
    scoutedOffers?: StreamingOpportunityOffer[];
    scoutedCollectionIds?: string[];
    paidScoutCount?: number;
    sellerReceipts: Record<string, number>;
    lastRivalCycle: number | null;
    /** One bounded public auction opportunity per non-opening week. */
    lastRivalPublicWeek?: number | null;
}

export interface HistoricalCatalogueTitle {
    id: string;
    title: string;
    projectType: 'MOVIE' | 'SERIES';
    genre: Genre;
    originalLanguageId: string;
    regionId: string;
    studioId: string;
    studioName: string;
    rightsHolderId: string;
    year: number;
    weekReleased: number;
    quality: number;
    rating: number;
    boxOffice: number;
    budgetTier: BudgetTier;
    reach: number;
    prestige: number;
    provenance: 'SAVED_RELEASE' | 'SEEDED_HISTORY';
    catalogueTier?: 'MARQUEE';
    inferredFields: string[];
}

export interface StreamingRightsContractParty {
    type: StreamingRightsContractPartyType;
    id: string;
    name: string;
    /** Canonical ecosystem operator id. Includes seeded and generated platforms. */
    platformId: string | null;
}

export interface StreamingRightsContractSettlement {
    guarantee: StreamingRightsGuaranteeDisposition;
    paymentKey: string;
    settledAtAbsoluteWeek: number | null;
}

export interface OwnedStreamingCatalogSetupDraft {
    currentStep: number;
    selectedOwnedProjectIds: string[];
    packageId: StreamingStarterCatalogPackageId;
    opportunityProjectId: string | null;
    territory: StreamingLicenseTerritory;
    durationWeeks: number;
    exclusivity: StreamingLicenseExclusivity;
    minimumGuarantee: number;
    platformRevenueShare: number;
    negotiationStatus: StreamingCatalogNegotiationStatus;
    counterMinimumGuarantee: number | null;
    counterPlatformRevenueShare: number | null;
    negotiationRound: number;
    updatedAtAbsoluteWeek: number;
    /** Missing on pre-V3 saves: their in-progress quote remains V1. */
    quoteVersion?: 1 | 2 | 3;
}

export interface OwnedStreamingStarterCatalog {
    packageId: StreamingStarterCatalogPackageId;
    ownedProjectIds: string[];
    licensedProjectIds: string[];
    establishedAtAbsoluteWeek: number;
}

export type StreamingTitleAccessMode = 'SUBSCRIPTION' | 'AD_SUPPORTED' | 'RENTAL' | 'PURCHASE';

/** Access permissions frozen when a title position is acquired. */
export interface StreamingRightsAccessGrant {
    schemaVersion: 1;
    modes: StreamingTitleAccessMode[];
    earlyWindowWeeks: number;
    purchaseFulfillment: 'NONE' | 'PERPETUAL';
    source: 'EXPLICIT' | 'LEGACY_SNAPSHOT';
}

export interface OwnedStreamingCatalogLicense {
    id: string;
    sourceProjectId: string;
    titleAtSigning: string;
    projectType?: 'MOVIE' | 'SERIES';
    genre?: string;
    licensorName: string;
    territory: StreamingLicenseTerritory;
    /**
     * Exact country snapshot for bounded territory contracts. GLOBAL contracts
     * intentionally leave this empty so future markets remain covered.
     */
    countryIds?: string[];
    durationWeeks: number;
    exclusivity: StreamingLicenseExclusivity;
    /** Fully funded Original production participation; separate from a licensing offer. */
    royaltyPurpose?: 'PRODUCER_PARTICIPATION';
    backendBasis?: StreamingBackendBasis;
    minimumGuarantee: number;
    platformRevenueShare: number;
    licensorRevenueShare: number;
    /** Durable earned-week guard and counters, retained even when statement history is compacted. */
    lastRoyaltyReceiptAbsoluteWeek?: number;
    cumulativeRoyaltyAccrued?: number;
    cumulativeRoyaltyPaid?: number;
    guaranteeRecoupment?: StreamingGuaranteeRecoupment;
    backendCap?: number | null;
    signedAtAbsoluteWeek: number;
    startsAtAbsoluteWeek: number;
    expiresAtAbsoluteWeek: number;
    status: StreamingCatalogLicenseStatus;
    origin?: 'STARTER' | 'STUDIO_MARKET' | 'PLATFORM_TRADE' | 'RENEWAL' | 'OWNED_STUDIO_TRANSFER' | 'CATALOGUE_ACQUISITION';
    /** Bought in the Content Market or the Rights Exchange (Zeesh, 2026-11-09): it waits on the shelves, as a setup
        (STARTER) title does, until the player schedules it on the Slate, instead of going on the service by itself
        when its rights start. Older licences have no mark and keep going on by themselves. */
    holdForSlate?: boolean;
    buyerPlatformId?: string | null;
    platformContentPlanId?: string | null;
    cataloguePackageId?: string | null;
    /** Future-release market sale that originated this contract. */
    upcomingRightsSaleId?: string | null;
    contentSource?: PlatformAiContentSource;
    sellerType?: StreamingRightsSellerType;
    sellerPlatformId?: string | null;
    windowType?: StreamingRightsWindowType;
    permanentPurchase?: boolean;
    marketingGuarantee?: number;
    viewershipBonusThreshold?: number;
    viewershipBonusAmount?: number;
    renewalOption?: boolean;
    sublicensingAllowed?: boolean;
    sequelRightsIncluded?: boolean;
    changeOfControl?: StreamingRightsChangeOfControl;
    cancellationPenalty?: number;
    renewedFromLicenseId?: string | null;
    accessGrant?: StreamingRightsAccessGrant;
}

/** Actor-neutral canonical record shared by production and distribution views. */
export interface StreamingRightsContract extends OwnedStreamingCatalogLicense {
    /** #243: signed during a cinema run: the window waits for the run to close */
    holdsForCinemaClose?: boolean;
    /** Durable obligation states across full transfers, independent of pruned ledgers. */
    transferredObligationStates?: OwnedStreamingRightsObligation[];
    lastRoyaltySellerReceiptAbsoluteWeek?:number;
    schemaVersion: typeof STREAMING_RIGHTS_CONTRACT_SCHEMA_VERSION;
    idempotencyKey: string;
    biddingSessionId: string | null;
    sourceOfferId: string | null;
    seller: StreamingRightsContractParty;
    buyer: StreamingRightsContractParty;
    dealStructure: StreamingRightsDealStructure;
    productionFunding: number;
    futureSeasonFunding: number;
    futureFunding?: StreamingAuctionFutureFundingTerms;
    localization: StreamingRightsLocalizationTerms;
    localizationRequirements?: StreamingLocalizationPromise[];
    backendBasis: StreamingBackendBasis;
    guaranteeRecoupment: StreamingGuaranteeRecoupment;
    backendCap: number | null;
    cumulativeRoyaltyAccrued: number;
    cumulativeRoyaltyPaid: number;
    settlement: StreamingRightsContractSettlement;
    legacySource?: StreamingRightsContractLegacySource;
    /** Original studio-to-platform contract at the start of this rights chain. */
    rootContractId: string;
    /** Immediately preceding contract position; null for an original grant. */
    parentContractId: string | null;
    /** A6 transaction that created this successor; null for an original grant. */
    rightsTransactionId: string | null;
    /** Successor contract after a full transfer closes this position. */
    transferredToContractId: string | null;
    transferredAtAbsoluteWeek: number | null;
}

export type StreamingRightsContractRegistry = Record<string, StreamingRightsContract>;

export const STREAMING_RIGHTS_TRANSACTION_SCHEMA_VERSION = 1 as const;
export type StreamingRightsTransactionKind = 'LICENSE_TRANSFER' | 'SUBLICENSE' | 'PERMANENT_ACQUISITION';
export type StreamingRightsTransactionStatus = 'LISTED' | 'OPEN' | 'ACCEPTED' | 'SETTLED' | 'CANCELLED' | 'INVALIDATED';
export type StreamingRightsTransactionController = 'AI' | 'PLAYER';

export interface StreamingRightsTransaction {
    schemaVersion: typeof STREAMING_RIGHTS_TRANSACTION_SCHEMA_VERSION;
    id: string;
    idempotencyKey: string;
    kind: StreamingRightsTransactionKind;
    status: StreamingRightsTransactionStatus;
    originalOwner: StreamingRightsContractParty;
    seller: StreamingRightsContractParty;
    buyer: StreamingRightsContractParty;
    sourceContractId: string;
    rootContractId: string;
    successorContractId: string | null;
    sourceProjectId: string;
    title: string;
    territory: StreamingLicenseTerritory;
    countryIds: string[];
    exclusivity: StreamingLicenseExclusivity;
    windowType: StreamingRightsWindowType;
    startsAtAbsoluteWeek: number;
    expiresAtAbsoluteWeek: number;
    askingPrice: number;
    acceptedPrice: number;
    sellerReceipt: number;
    /** Downstream transfers never create a new payment to the original studio. */
    originalOwnerParticipation: 0;
    controllerAtCommitment: {
        seller: StreamingRightsTransactionController;
        buyer: StreamingRightsTransactionController;
    };
    groupId: string | null;
    listedAtAbsoluteWeek: number;
    committedAtAbsoluteWeek: number | null;
    settledAtAbsoluteWeek: number | null;
    resolvedAtAbsoluteWeek: number | null;
    resolutionReason: string | null;
}

export type StreamingRightsTransactionRegistry = Record<string, StreamingRightsTransaction>;

export const STREAMING_RIGHTS_CALENDAR_SCHEMA_VERSION = 2 as const;
export type StreamingRightsControlMode = 'STRATEGY' | 'CUSTOM' | 'FULL';
export type StreamingRightsFinancialPriority = 'UPFRONT_SECURITY' | 'BALANCED_RETURN' | 'BACKEND_UPSIDE';
export type StreamingRightsDistributionPriority = 'GLOBAL_PARTNER' | 'REGIONAL_OPTIMIZATION' | 'BROAD_NON_EXCLUSIVE';
export type StreamingRightsExclusivityPolicy = 'ALLOW_WITHIN_LIMITS' | 'RESTRICT' | 'REQUIRE_APPROVAL';
export type StreamingRightsDurationPreference = 'SHORT' | 'BALANCED' | 'LONG';
export type StreamingRightsPartnerPreference = 'STRONGEST_ECONOMICS' | 'WIDEST_REACH' | 'TRUSTED_RELATIONSHIPS';
export type StreamingRightsTitleControlOverride = 'MANUAL' | 'DELEGATED';
export type StreamingRightsRenewalPreference =
    | 'BALANCED'
    | 'RENEW_WINNERS'
    | 'RETEST_MARKET'
    | 'UPFRONT_SECURITY'
    | 'BACKEND_UPSIDE'
    | 'RELATIONSHIP_FIRST';
export type StreamingRightsRenewalCaseStatus =
    | 'WATCHING'
    | 'OFFER_AVAILABLE'
    | 'ACTION_REQUIRED'
    | 'RENEWAL_SECURED'
    | 'RETURNING_TO_MARKET'
    | 'LETTING_EXPIRE'
    | 'NO_OFFER'
    | 'EXPIRED';
export type StreamingRightsRenewalOutcome =
    | 'PENDING'
    | 'ACCEPTED'
    | 'DELEGATED_ACCEPTED'
    | 'RETURN_TO_MARKET'
    | 'LET_EXPIRE'
    | 'NO_OFFER';
export type StreamingRightsRenewalOfferDisposition = 'PENDING' | 'OFFERED' | 'DECLINED';

export interface StreamingRightsRenewalPolicy {
    /** #305: from the studio's mandate, while a case is being decided */
    exclusivityPolicy?: StreamingRightsExclusivityPolicy;
    noticeWeeks: number;
    preference: StreamingRightsRenewalPreference;
    autoRenewMinimumScore: number;
    letWeakContractsExpireBelowScore: number;
    maximumAutomaticGuarantee: number;
    maximumAutomaticDurationWeeks: number;
    protectGlobalExclusives: boolean;
    protectFranchises: boolean;
}

export interface StreamingRightsStudioMandate {
    studioId: string;
    controlMode: StreamingRightsControlMode;
    financialPriority: StreamingRightsFinancialPriority;
    distributionPriority: StreamingRightsDistributionPriority;
    exclusivityPolicy: StreamingRightsExclusivityPolicy;
    durationPreference: StreamingRightsDurationPreference;
    partnerPreference: StreamingRightsPartnerPreference;
    renewalPreference: StreamingRightsRenewalPreference;
    maximumAutomaticGuarantee: number;
    maximumAutomaticDurationWeeks: number;
    protectGlobalExclusives: boolean;
    protectFranchises: boolean;
    titleOverrides: Record<string, StreamingRightsTitleControlOverride>;
    revision: number;
    updatedAtAbsoluteWeek: number;
}

export interface StreamingRightsDelegationTrace {
    mandateStudioId: string;
    mandateRevision: number;
    controlMode: StreamingRightsControlMode;
    rule: string;
    facts: Record<string, string | number | boolean | null>;
    explanation: string;
}

export interface StreamingRightsManagementState {
    schemaVersion: typeof STREAMING_RIGHTS_CALENDAR_SCHEMA_VERSION;
    controlMode: StreamingRightsControlMode;
    policy: StreamingRightsRenewalPolicy;
    packagePolicy?: StreamingCataloguePackagePolicy;
    protectedProjectIds: string[];
    manualContractIds: string[];
    studioMandates: Record<string, StreamingRightsStudioMandate>;
    updatedAtAbsoluteWeek: number;
}

export interface StreamingRightsRenewalPerformanceSnapshot {
    attributedRevenue: number;
    viewingAccounts: number;
    watchHours: number;
    subscriberAcquisition: number;
    subscriberRetention: number;
    royaltiesPaid: number;
    rating: number;
    awards: number;
    performanceScore: number;
    marketDemandScore: number;
    relationshipScore: number;
    rivalInterestScore: number;
    affordabilityScore: number;
}

export interface StreamingRightsRenewalEconomics {
    minimumGuarantee: number;
    platformRevenueShare: number;
    licensorRevenueShare: number;
    durationWeeks: number;
    offerExpiresAtAbsoluteWeek: number;
}

export interface StreamingRightsRenewalCase {
    id: string;
    idempotencyKey: string;
    sourceContractId: string;
    sourceProjectId: string;
    title: string;
    projectType: 'MOVIE' | 'SERIES';
    genre: string;
    territory: StreamingLicenseTerritory;
    countryIds: string[];
    exclusivity: StreamingLicenseExclusivity;
    windowType: StreamingRightsWindowType;
    seller: StreamingRightsContractParty;
    incumbentBuyer: StreamingRightsContractParty;
    sourceExpiresAtAbsoluteWeek: number;
    renewalStartsAtAbsoluteWeek: number;
    openedAtAbsoluteWeek: number;
    decisionDeadlineAbsoluteWeek: number;
    renewalOption: boolean;
    status: StreamingRightsRenewalCaseStatus;
    offerDisposition: StreamingRightsRenewalOfferDisposition;
    performance: StreamingRightsRenewalPerformanceSnapshot | null;
    proposedEconomics: StreamingRightsRenewalEconomics | null;
    controlModeAtOpen: StreamingRightsControlMode;
    policyPreferenceAtOpen: StreamingRightsRenewalPreference;
    protectionReasons: string[];
    delegatedReason: string | null;
    delegationTrace?: StreamingRightsDelegationTrace | null;
    /** #168: the executive who decided it ("Renewed by Nia"), when the team did */
    decidedBy?: { name: string; seatId: string; absoluteWeek: number } | null;
    outcome: StreamingRightsRenewalOutcome;
    replacementContractId: string | null;
    resolvedAtAbsoluteWeek: number | null;
    lastProcessedAbsoluteWeek: number;
}

export type StreamingRightsRenewalCaseRegistry = Record<string, StreamingRightsRenewalCase>;

export interface StreamingRightsCalendarDigest {
    id: string;
    absoluteWeek: number;
    actionRequired: number;
    approachingExpiry: number;
    delegatedRenewals: number;
    returnedToMarket: number;
    expired: number;
    summary: string;
}

export interface StreamingRightsCalendarState {
    schemaVersion: typeof STREAMING_RIGHTS_CALENDAR_SCHEMA_VERSION;
    renewalCases: StreamingRightsRenewalCaseRegistry;
    digests: StreamingRightsCalendarDigest[];
    urgentNoticeKeys: string[];
    lastProcessedAbsoluteWeek: number;
}

export const STREAMING_RIGHTS_OFFICE_SCHEMA_VERSION = 1 as const;

export interface StreamingRightsOfficeDigest {
    id: string;
    absoluteWeek: number;
    actionRequired: number;
    delegatedDecisions: number;
    renewals: number;
    expiries: number;
    packages: number;
    transfers: number;
    royaltySettlements: number;
    summary: string;
}

export interface StreamingRightsOfficeState {
    schemaVersion: typeof STREAMING_RIGHTS_OFFICE_SCHEMA_VERSION;
    digests: StreamingRightsOfficeDigest[];
    lastProcessedAbsoluteWeek: number;
}

export type StreamingBiddingSessionStatus = 'LIVE' | 'CLOSING' | 'ACCEPTED' | 'LEFT';
export type StreamingBiddingPlatformStatus = 'WAITING' | 'RESPONDING' | 'FINAL' | 'WITHDRAWN';
export type StreamingOfferStatus = 'ACTIVE' | 'FINAL' | 'REPLACED' | 'WITHDRAWN' | 'ACCEPTED';
export type StreamingGuaranteeRecoupment = 'NON_RECOUPABLE' | 'RECOUPABLE';
export type StreamingBackendBasis = 'ADJUSTED_GROSS_RECEIPTS' | 'ADS_RENTAL_RECEIPTS';
export type StreamingRoyaltyRevenueSource = 'SUBSCRIPTION' | 'ADVERTISING' | 'RENTAL' | 'PURCHASE' | 'SPONSORSHIP' | 'ANCILLARY';
export type StreamingBiddingEventType = 'OPENED' | 'PITCHED' | 'REVISED' | 'FINAL' | 'WITHDREW' | 'CLOSED' | 'ACCEPTED' | 'LEFT';

/** Immutable rights scope shared by every offer in one bidding room. */
export interface StreamingBiddingRightsLot {
    id: string;
    sourceProjectId: string;
    territory: StreamingLicenseTerritory;
    /** Exact canonical country snapshot, including for a worldwide lot. */
    countryIds: string[];
    excludedCountryIds: string[];
    startsAtAbsoluteWeek: number;
    maximumDurationWeeks: number;
    windowType: StreamingRightsWindowType;
    notice: string | null;
}

export interface StreamingBiddingPlatformInput {
    /** New film quotes from incremental households; absent preserves signed/legacy rooms. Full dollars. */
    cinemaExpectedValue?:number;
    cinemaMaximumBid?:number;
    id: string;
    name: string;
    color: string;
    /** Full currency available for new fixed commitments. */
    cashAvailable: number;
    baseBid: number;
    acquisitionCeiling: number;
    qualityPreference: number;
    relationshipMultiplier: number;
    /** False when administration or funding covenants prohibit fresh rights bids. */
    canStartNewBids?: boolean;
    /** Highest public localization term backed by currently operating language tiers. */
    localizationLevelCap?: StreamingRightsLocalizationTerms;
    /** Exact language scope behind the public three-value term. */
    localizationRequirements?: StreamingLocalizationPromise[];
    /** Markets this platform values strategically for this title. */
    strategicCountryIds?: string[];
    /** Optional deterministic strategy inputs; 1 is neutral. */
    catalogueGapMultiplier?: number;
    subscriberOpportunityMultiplier?: number;
    /** Company-specific chance (0-1) of attaching adjusted-gross participation. */
    eligibleBackendRevenueFraction?: number;
    backendPreference?: number;
    /** Company-specific chance (0-1) of requesting a shared rather than exclusive licence. */
    sharedRightsPreference?: number;
    /** Platform calendar slots this bidder can contractually promise for the title. */
    availablePremiereAbsoluteWeeks?: number[];
    /** Earliest currently available slot, retained for compact UI adapters. */
    availablePremiereAbsoluteWeek?: number;
}

export interface StreamingOfferVersion {
    id: string;
    sessionId: string;
    platformId: string;
    platformName: string;
    revision: number;
    status: StreamingOfferStatus;
    replacesOfferId: string | null;
    isClearingOffer: boolean;
    dealStructure: StreamingRightsDealStructure;
    minimumGuarantee: number;
    productionFunding: number;
    futureSeasonFunding: number;
    licensorRevenueShare: number;
    platformRevenueShare: number;
    backendBasis: StreamingBackendBasis;
    guaranteeRecoupment: StreamingGuaranteeRecoupment;
    backendCap: number | null;
    durationWeeks: number;
    territory: StreamingLicenseTerritory;
    countryIds: string[];
    windowType: StreamingRightsWindowType;
    exclusivity: StreamingLicenseExclusivity;
    localization: StreamingRightsLocalizationTerms;
    localizationRequirements?: StreamingLocalizationPromise[];
    renewalOption: boolean;
    fixedExposure: number;
    expectedRoyaltyCost: number;
    expectedTotalCost: number;
    expectedPlatformValue: number;
    createdAtActiveSecond: number;
    /** Premiere date promised by this specific contract offer. */
    proposedPremiereAbsoluteWeek?: number;
    cataloguePackageId?: string | null;
    componentTerms?: StreamingCataloguePackageOfferRow[];
}

export interface StreamingBiddingPlatformState {
    /** Fixed caps and dollar rounding for new incremental film quotes only. */
    cinemaValueBased?:boolean;
    platformId: string;
    platformName: string;
    color: string;
    status: StreamingBiddingPlatformStatus;
    actionCooldownSeconds: number;
    secondsUntilAction: number;
    revision: number;
    currentOfferId: string | null;
    isClearingBidder: boolean;
    fixedExposureCeiling: number;
    expectedTitleGross: number;
    relationshipMultiplier: number;
    rightsLotValueMultiplier: number;
    localizationLevelCap?: StreamingRightsLocalizationTerms;
    localizationRequirements?: StreamingLocalizationPromise[];
    catalogueComponentValues?: Record<string, number>;
    eligibleBackendRevenueFraction?: number;
    backendPreference?: number;
    sharedRightsPreference?: number;
    availablePremiereAbsoluteWeeks?: number[];
    availablePremiereAbsoluteWeek?: number;
}

export interface StreamingBiddingEvent {
    id: string;
    type: StreamingBiddingEventType;
    activeSecond: number;
    platformId: string | null;
    offerId: string | null;
}

export interface StreamingBiddingSession {
    id: string;
    idempotencyKey: string;
    projectId: string;
    title: string;
    sellerStudioId: string;
    sellerStudioName: string;
    absoluteWeek: number;
    projectType: 'MOVIE' | 'SERIES';
    genre: string;
    rightsLot: StreamingBiddingRightsLot;
    status: StreamingBiddingSessionStatus;
    roomSecondsRemaining: number;
    activeSecondsElapsed: number;
    materialEventCount: number;
    platformStates: StreamingBiddingPlatformState[];
    offers: StreamingOfferVersion[];
    events: StreamingBiddingEvent[];
    acceptedOfferId: string | null;
    closedAtActiveSecond: number | null;
    /** Shared licences in one room must all use this date after the first signature. */
    lockedPremiereAbsoluteWeek?: number | null;
    subjectKind?: 'TITLE' | 'CATALOGUE_PACKAGE';
    cataloguePackageId?: string | null;
    componentLots?: StreamingBiddingRightsLot[];
    catalogueComponents?: StreamingCataloguePackageComponent[];
    /** #315: what the seller asked for; every package offer is on these terms */
    catalogueExclusivity?: StreamingLicenseExclusivity;
}

export type StreamingBiddingSessionRegistry = Record<string, StreamingBiddingSession>;

export type StreamingBuyerAuctionStatus = 'LIVE' | 'WON' | 'LOST' | 'NO_SALE' | 'WITHDRAWN' | 'INVALIDATED';
export type StreamingBuyerAuctionBidStatus = 'ACTIVE' | 'OUTBID' | 'WITHDRAWN' | 'WON' | 'LOST';
export type StreamingBuyerAuctionEventType = 'OPENED' | 'BID_PLACED' | 'BID_REVISED' | 'RIVAL_BID' | 'RIVAL_WITHDREW' | 'CLOSED' | 'SETTLED' | 'INVALIDATED';

/** Agreed future production, separate from the rights acquisition price. */
export interface StreamingAuctionFutureFundingTerms {
    kind: 'NEW_ORIGINAL' | 'SEQUEL' | 'NEXT_SEASON';
    count: number;
    budgetPerProject: number;
    format: 'ANY' | ProjectFormat;
    commitment: 'FIRM' | 'OPTION';
    deadlineWeeks: number;
    platformRightsPercent: number;
    /** Frozen continuation identity for new promises; absent on pre-existing signed agreements. */
    parentProjectId?: string;
    lineageId?: string;
    firstInstallmentNumber?: number;
    baseTitle?: string;
}

export interface StreamingBuyerAuctionAllowedTerms {
    backendMinimum: number;
    backendMaximum: number;
    marketingMaximum: number;
    futureGreenlightAllowed: boolean;
    futureGreenlightReserve: number;
}

export interface StreamingBuyerAuctionSellerPriorities {
    cash: number;
    backend: number;
    marketing: number;
    futureGreenlight: number;
}

export interface StreamingBuyerAuctionLot {
    id: string;
    listingId: string;
    listingSignature: string;
    listingKind: 'TITLE' | 'CATALOGUE_PACKAGE';
    sourceProjectId: string;
    title: string;
    projectType: 'MOVIE' | 'SERIES';
    genre: string;
    sellerId: string;
    sellerName: string;
    sourceLicenseId: string | null;
    territory: StreamingLicenseTerritory;
    countryIds: string[];
    excludedCountryIds: string[];
    windowType: StreamingRightsWindowType;
    exclusivity: StreamingLicenseExclusivity;
    durationWeeks: number;
    startsAtAbsoluteWeek: number;
    referenceValue: number;
    minimumGuarantee: number;
    minimumBidIncrement: number;
    reserveSellerValue: number;
    allowedTerms: StreamingBuyerAuctionAllowedTerms;
    sellerPriorities: StreamingBuyerAuctionSellerPriorities;
    notice: string | null;
    cataloguePackageId: string | null;
    /** CM4 future-release sale represented by this lot, when applicable. */
    upcomingRightsSaleId?: string | null;
    /** Frozen component projects when the lot represents an all-or-nothing catalogue package. */
    catalogueComponentIds?: string[];
}

export interface StreamingBuyerAuctionBid {
    id: string;
    sessionId: string;
    bidderId: string;
    bidderName: string;
    platformId: string | null;
    isPlayer: boolean;
    revision: number;
    status: StreamingBuyerAuctionBidStatus;
    replacesBidId: string | null;
    minimumGuarantee: number;
    licensorRevenueShare: number;
    marketingGuarantee: number;
    futureGreenlight: boolean;
    productionFunding?: number;
    futureFunding?: StreamingAuctionFutureFundingTerms;
    guaranteedExposure: number;
    sellerValue: number;
    createdAtActiveSecond: number;
}

export interface StreamingBuyerAuctionRival {
    bidderId: string;
    platformId: string;
    platformName: string;
    color: string;
    cashAvailable: number;
    sellerValueCeiling: number;
    eligibleBackendRevenueFraction?: number;
    preferredBackend: number;
    marketingLimit: number;
    nextActionSecond: number;
    revision: number;
    status: 'WATCHING' | 'ACTIVE' | 'FINAL' | 'WITHDRAWN';
    currentBidId: string | null;
}

export interface StreamingBuyerAuctionEvent {
    id: string;
    type: StreamingBuyerAuctionEventType;
    activeSecond: number;
    bidderId: string | null;
    bidId: string | null;
}

export interface StreamingBuyerAuctionSession {
    id: string;
    idempotencyKey: string;
    lot: StreamingBuyerAuctionLot;
    status: StreamingBuyerAuctionStatus;
    openedAtAbsoluteWeek: number;
    roomSecondsRemaining: number;
    activeSecondsElapsed: number;
    hardClosesAtSecond: number;
    lastExtensionSeconds?: number;
    lastExtensionAtSecond?: number;
    materialEventCount: number;
    lastRealtimeAtMs: number;
    playerBidderId: string;
    playerBidId: string | null;
    rivals: StreamingBuyerAuctionRival[];
    bids: StreamingBuyerAuctionBid[];
    events: StreamingBuyerAuctionEvent[];
    leaderBidId: string | null;
    winnerBidId: string | null;
    closedAtActiveSecond: number | null;
    settledAtAbsoluteWeek: number | null;
    resultReason: string | null;
    outcomeMessageId: string | null;
}

export type StreamingUpcomingRightsSaleStatus = 'ANNOUNCED' | 'LIVE' | 'ACQUIRED' | 'LOST' | 'CLOSED' | 'WITHDRAWN';
export type StreamingUpcomingRightsInterest = 'EMERGING' | 'ACTIVE' | 'HIGH' | 'EVENT';

/** A saved public sale window for a real canonical production that has not released yet. */
export interface StreamingUpcomingRightsSale {
    schemaVersion: 1;
    id: string;
    idempotencyKey: string;
    sourceProductionId: string;
    sourceProjectId: string;
    title: string;
    projectType: 'MOVIE' | 'SERIES';
    genre: string;
    sellerId: string;
    sellerName: string;
    announcedAtAbsoluteWeek: number;
    opensAtAbsoluteWeek: number;
    originalAvailabilityAbsoluteWeek: number;
    plannedAvailabilityAbsoluteWeek: number;
    durationWeeks: number;
    territory: StreamingLicenseTerritory;
    countryIds: string[];
    windowType: StreamingRightsWindowType;
    exclusivity: StreamingLicenseExclusivity;
    referenceValue: number;
    minimumGuarantee: number;
    publicInterestScore: number;
    publicInterest: StreamingUpcomingRightsInterest;
    publicInterestDrivers: string[];
    status: StreamingUpcomingRightsSaleStatus;
    followedAtAbsoluteWeek: number | null;
    openedNotificationId: string | null;
    auctionSessionId: string | null;
    winningContractId: string | null;
    winnerName: string | null;
    resolvedAtAbsoluteWeek: number | null;
    lastProcessedAbsoluteWeek: number;
}

export const STREAMING_CATALOGUE_PACKAGE_SCHEMA_VERSION = 1 as const;
export type StreamingCataloguePackageLifecycle =
    | 'DRAFT'
    | 'READY'
    | 'LIVE'
    | 'SIGNED'
    | 'WITHDRAWN'
    | 'INVALIDATED';
export type StreamingCataloguePackageSource =
    | 'PLAYER_CURATED'
    | 'RIGHTS_DESK_PROPOSAL'
    | 'PLATFORM_AI_SOURCING'
    | 'OWNED_PLATFORM_MARKET';
export type StreamingCataloguePackageAutomation = 'SUGGEST_ONLY' | 'ROUTINE_AUTOMATIC';

export interface StreamingCataloguePackagePolicy {
    automation: StreamingCataloguePackageAutomation;
    preferredSize: { min: number; max: number };
    maximumAutomaticSize: number;
    maximumAutomaticDurationWeeks: number;
    allowAutomaticExclusive: boolean;
    allowAutomaticGlobal: boolean;
    minimumGuaranteeRatio: number;
}

export interface StreamingCataloguePackageExclusion {
    projectId: string;
    title: string;
    code: string;
    detail: string;
}

export interface StreamingCataloguePackageComponent {
    sourceProjectId: string;
    title: string;
    catalogueTier?: 'MARQUEE';
    projectType: 'MOVIE' | 'SERIES';
    genre: string;
    originalLanguageId: string;
    sellerStudioId: string;
    quality: number;
    audience: number;
    budget: number;
    theatricalGross: number;
    streamingRevenue: number;
    franchiseProtected: boolean;
    rightsLot: StreamingBiddingRightsLot;
    referenceValue: number;
    referenceWeight: number;
    /** #315: licences this title already has running in these markets */
    otherLicences?: number;
}

export interface StreamingCataloguePackageOfferRow {
    componentProjectId: string;
    componentLotId: string;
    minimumGuarantee: number;
    licensorRevenueShare: number;
    platformRevenueShare: number;
    backendBasis: StreamingBackendBasis;
    guaranteeRecoupment: StreamingGuaranteeRecoupment;
    backendCap: number | null;
    territory: StreamingLicenseTerritory;
    countryIds: string[];
    windowType: StreamingRightsWindowType;
    durationWeeks: number;
    exclusivity: StreamingLicenseExclusivity;
    localization: StreamingRightsLocalizationTerms;
    localizationRequirements?: StreamingLocalizationPromise[];
    expectedRoyaltyCost: number;
    expectedTotalCost: number;
    referenceAllocation: number;
    bidderWeight: number;
}

export interface StreamingCataloguePackageDigest {
    id: string;
    absoluteWeek: number;
    proposed: number;
    signed: number;
    skipped: number;
    summary: string;
}

export interface StreamingCataloguePackage {
    schemaVersion: typeof STREAMING_CATALOGUE_PACKAGE_SCHEMA_VERSION;
    id: string;
    idempotencyKey: string;
    source: StreamingCataloguePackageSource;
    lifecycle: StreamingCataloguePackageLifecycle;
    name: string;
    seller: StreamingRightsContractParty;
    createdAtAbsoluteWeek: number;
    startsAtAbsoluteWeek: number;
    requestedWindowType: StreamingRightsWindowType;
    requestedExclusivity: StreamingLicenseExclusivity;
    requestedCountryIds: string[];
    maximumDurationWeeks: number;
    components: StreamingCataloguePackageComponent[];
    excluded: StreamingCataloguePackageExclusion[];
    controlModeAtCreation: StreamingRightsControlMode;
    protectionReasons: string[];
    delegatedReason: string | null;
    delegationTrace?: StreamingRightsDelegationTrace | null;
    manualApprovalRequired: boolean;
    biddingSessionId: string | null;
    acceptedOfferId: string | null;
    signedAtAbsoluteWeek: number | null;
    totalGuarantee: number;
    totalExpectedExposure: number;
    acceptedTerms: StreamingCataloguePackageOfferRow[];
    componentContractIds: string[];
    digestId: string | null;
}

export type StreamingCataloguePackageRegistry = Record<string, StreamingCataloguePackage>;

export interface StreamingTitleRevenueSignal {
    projectId: string;
    viewingAccounts: number;
    watchHours: number;
    subscriberAcquisition: number;
    subscriberRetention: number;
    advertisingRevenue: number;
    transactionalRevenue: number;
    taxesRefundsAndStorefrontFees: number;
}

export interface StreamingTitleRevenueAttribution {
    projectId: string;
    contributionWeight: number;
    attributedSubscriptionRevenue: number;
    attributedAdvertisingRevenue: number;
    attributedTransactionalRevenue: number;
    allowedDeductions: number;
    adjustedGrossReceipts: number;
}

export interface StreamingRoyaltySettlement {
    id: string;
    idempotencyKey: string;
    contractId: string;
    projectId: string;
    buyerPlatformId: string | null;
    sellerStudioId: string;
    absoluteWeek: number;
    adjustedGrossReceipts: number;
    grossRoyaltyAccrued: number;
    royaltyPaid: number;
    recoupmentRemaining: number;
    capRemaining: number | null;
}

export type StreamingRoyaltySettlementRegistry = Record<string, StreamingRoyaltySettlement>;

export interface StreamingCollectionNegotiationSnapshot {
    schemaVersion: 1;
    package: StreamingCataloguePackage;
    accessGrant: StreamingRightsAccessGrant;
    signature: string;
}

export interface OwnedStreamingRightsNegotiation {
    /** Frozen complete offer, never rebuilt from rotating public stock. */
    collectionSnapshot?: StreamingCollectionNegotiationSnapshot;
    id: string;
    idempotencyKey: string;
    kind: StreamingRightsNegotiationKind;
    sourceProjectId: string;
    sourceLicenseId: string | null;
    title: string;
    projectType: 'MOVIE' | 'SERIES';
    genre: string;
    sellerType: StreamingRightsSellerType;
    sellerId: string;
    sellerName: string;
    buyerPlatformId: PlatformId | null;
    buyerName: string | null;
    territory: StreamingLicenseTerritory;
    /** Exact bounded scope captured when the term sheet opens. GLOBAL uses []. */
    countryIds: string[];
    /** Access modes frozen on the accepted term sheet, bounded by the seller's rights. */
    accessGrant?: StreamingRightsAccessGrant;
    durationWeeks: number;
    exclusivity: StreamingLicenseExclusivity;
    windowType: StreamingRightsWindowType;
    minimumGuarantee: number;
    platformRevenueShare: number;
    marketingGuarantee: number;
    viewershipBonusThreshold: number;
    viewershipBonusAmount: number;
    renewalOption: boolean;
    sublicensingAllowed: boolean;
    sequelRightsIncluded: boolean;
    changeOfControl: StreamingRightsChangeOfControl;
    cancellationPenalty: number;
    rivalPlatformId: PlatformId | null;
    rivalPlatformName: string | null;
    rivalBidAmount: number;
    marketHeat: 'COOL' | 'ACTIVE' | 'HOT';
    status: StreamingRightsNegotiationStatus;
    round: number;
    counterMinimumGuarantee: number | null;
    counterPlatformRevenueShare: number | null;
    createdAtAbsoluteWeek: number;
    updatedAtAbsoluteWeek: number;
    expiresAtAbsoluteWeek: number;
    /** CM2 metadata exists only for offers submitted through the Content Market. */
    proposalVersion?: number;
    submittedAtAbsoluteWeek?: number | null;
    responseDueAbsoluteWeek?: number | null;
    responseStatus?: StreamingPrivateOfferResponseStatus | null;
    responseReason?: string | null;
    respondedAtAbsoluteWeek?: number | null;
    processedProposalVersion?: number | null;
    signingDeadlineAbsoluteWeek?: number | null;
    responseMessageId?: string | null;
    /** Exact advertised fixed-price terms at initial submission, for delayed acceptance parity. */
    advertisedTermsSignature?: string;
    /** Earliest canonical availability for a pre-release acquisition. */
    availabilityAtAbsoluteWeek?: number | null;
    /** Future-release sale that opened this term sheet. */
    upcomingRightsSaleId?: string | null;
}

export interface OwnedStreamingSublicenseDeal {
    id: string;
    sourceLicenseId: string;
    sourceProjectId: string;
    title: string;
    buyerPlatformId: PlatformId;
    buyerName: string;
    territory: StreamingLicenseTerritory;
    countryIds: string[];
    windowType: StreamingRightsWindowType;
    durationWeeks: number;
    exclusivity: StreamingLicenseExclusivity;
    upfrontFee: number;
    sellerRevenueShare: number;
    buyerRevenueShare: number;
    signedAtAbsoluteWeek: number;
    startsAtAbsoluteWeek: number;
    expiresAtAbsoluteWeek: number;
    status: 'ACTIVE' | 'EXPIRED' | 'TERMINATED';
    changeOfControl: StreamingRightsChangeOfControl;
    cancellationPenalty: number;
}

export interface OwnedStreamingRightsObligation {
    id: string;
    licenseId: string;
    sourceProjectId: string;
    title: string;
    type: StreamingRightsObligationType;
    targetAmount: number;
    observedAmount: number;
    dueAtAbsoluteWeek: number;
    status: StreamingRightsObligationStatus;
    breachPenalty: number;
    successPayment: number;
    resolvedAtAbsoluteWeek: number | null;
    /** Optional producer/counterparty required by a future-greenlight promise. */
    counterpartyId?: string | null;
    createdAtAbsoluteWeek?: number | null;
    futureFunding?: StreamingAuctionFutureFundingTerms;
    sourceAuctionId?: string;
    fundingActivatedAtAbsoluteWeek?: number;
    fundedProductionIds?: string[];
}

export type StreamingOriginalGapId =
    | 'SERIES_RETENTION'
    | 'GENRE_WHITE_SPACE'
    | 'PRESTIGE_ANCHOR'
    | 'BROAD_AUDIENCE';
export type StreamingOriginalCommissionStatus = 'READY_FOR_GREENLIGHT' | 'GREENLIT' | 'IN_PRODUCTION' | 'DELIVERED' | 'RELEASED';
export type StreamingOriginalReleasePattern = 'SINGLE_PREMIERE' | 'FULL_SEASON' | 'WEEKLY' | 'SPLIT_VOLUME';
export type StreamingSlateMarketingPlan = 'LEAN' | 'STANDARD' | 'EVENT';
export type StreamingSlateEntrySource = 'ORIGINAL' | 'OWNED_LIBRARY' | 'LICENSED_WINDOW';
export type StreamingOriginalStrategy =
    | 'EVENT_BLOCKBUSTER'
    | 'WEEKLY_RETENTION'
    | 'PRESTIGE_LIMITED'
    | 'REGIONAL_BREAKOUT'
    | 'KIDS_EVERGREEN'
    | 'REALITY_ENGAGEMENT'
    | 'DOCUMENTARY_HALO'
    | 'EXPERIMENTAL_CULT';
export type StreamingOriginalLocalizationPackage = 'DOMESTIC' | 'MULTI_REGION' | 'GLOBAL';
export type StreamingOriginalReleaseScope = 'DOMESTIC' | 'MULTI_REGION' | 'GLOBAL';
export type StreamingOriginalLifecycleDecisionType = 'RENEW' | 'CANCEL' | 'LICENSE_WINDOW' | 'FRANCHISE';

export interface OwnedStreamingOriginalContract {
    platformRightsPercent: number;
    producerBackendPercent: number;
    exclusiveWindowWeeks: number;
    sequelRightsIncluded: boolean;
}

export interface OwnedStreamingOriginalLocalization {
    packageId: StreamingOriginalLocalizationPackage;
    subtitleLanguageCount: number;
    dubbedLanguageCount: number;
    cashCost: number;
    committedAtAbsoluteWeek: number;
    readyAtAbsoluteWeek: number;
}

export interface OwnedStreamingOriginalReleasePlan {
    scope: StreamingOriginalReleaseScope;
    releasePattern: StreamingOriginalReleasePattern;
    marketingPlan: StreamingSlateMarketingPlan;
    premiereAtAbsoluteWeek: number;
    authorizedAtAbsoluteWeek: number;
}

export interface OwnedStreamingOriginalLifecycleDecision {
    id: string;
    type: StreamingOriginalLifecycleDecisionType;
    decidedAtAbsoluteWeek: number;
    evidenceWeeks: number;
    evidenceSummary: string;
    exclusiveWindowWeeks: number | null;
}

/** #279: a studio comes to the platform with something to make: the Script and ProjectConcept the Greenlight wizard reads */
export interface OwnedStreamingOriginalPitch {
    id: string;
    seed: string;
    studioId: string;
    studioName: string;
    /** Picks the story, which is built when the pitch is opened */
    frameIndex: number;
    heroName: string;
    script: Script;
    concept: ProjectConcept;
    createdAtAbsoluteWeek: number;
    answerByAbsoluteWeek: number;
    /** #294: a rival is after it too */
    chasedByPlatformName?: string;
    /** #294: the price has climbed with the interest, in percent */
    priceClimbPercent?: number;
}

export interface OwnedStreamingPassedPitch {
    id: string;
    title: string;
    studioId: string;
    studioName: string;
    genre: string;
    passedAtAbsoluteWeek: number;
    /** #294: a rival made it instead */
    madeByPlatformName?: string;
    /** #294: a rival took it while the player thought about it */
    lostToRival?: boolean;
    /** #294: asked once whether a rival wants it */
    rivalChecked?: boolean;
    /** #294: how it did on the rival's service */
    rating?: number;
    projectType?: 'SERIES' | 'MOVIE';
    quality?: number;
    leadName?: string;
    directorName?: string;
}

/** #280: one thing the platform's viewers want and its catalogue does not have */
export interface OwnedStreamingAudienceGap {
    id: string;
    countryId: string;
    countryName: string;
    homes: number;
    genre?: string;
    language?: string;
    title: string;
    wantPercent: number;
    havePercent: number;
}

export interface OwnedStreamingAudienceReport {
    boughtAtAbsoluteWeek: number;
    expiresAtAbsoluteWeek: number;
    gaps: OwnedStreamingAudienceGap[];
}

export interface OwnedStreamingOriginalPitchState {
    /** The 3-week cycle of the last new set */
    cycle: number;
    scoutCycle: number;
    scoutCount: number;
    pitches: OwnedStreamingOriginalPitch[];
    passed: OwnedStreamingPassedPitch[];
    /** The Head of Content's choice */
    recommendedPitchId?: string;
}

export interface OwnedStreamingOriginalCommissionDraft {
    currentStep: number;
    gapId: StreamingOriginalGapId;
    title: string;
    projectType: ProjectType;
    genre: Genre;
    episodes: number;
    targetAudience: TargetAudience;
    producerStudioId: string | null;
    productionBudgetCap: number;
    updatedAtAbsoluteWeek: number;
    strategy?: StreamingOriginalStrategy;
    platformRightsPercent?: number;
    exclusiveWindowWeeks?: number;
    sequelRightsIncluded?: boolean;
    parentCommissionId?: string | null;
    lineageId?: string | null;
    seasonNumber?: number;
}

export interface OwnedStreamingOriginalCommission {
    id: string;
    scriptId: string;
    canonicalProjectId: string | null;
    title: string;
    /** B20: the poster the player set on the Original's page (a saved picture, kept by id) */
    customPoster?: CustomPoster;
    gapId: StreamingOriginalGapId;
    projectType: ProjectType;
    genre: Genre;
    episodes: number;
    producerStudioId: string;
    producerStudioName: string;
    commissionedByPlatformName: string;
    productionBudgetCap: number;
    productionFundingApplied: number;
    status: StreamingOriginalCommissionStatus;
    commissionedAtAbsoluteWeek: number;
    greenlitAtAbsoluteWeek: number | null;
    strategy?: StreamingOriginalStrategy;
    parentCommissionId?: string | null;
    lineageId?: string;
    seasonNumber?: number;
    contract?: OwnedStreamingOriginalContract;
    localization?: OwnedStreamingOriginalLocalization | null;
    releasePlan?: OwnedStreamingOriginalReleasePlan | null;
    lifecycleDecision?: OwnedStreamingOriginalLifecycleDecision | null;
    /** #287: how it was ordered. Older commissions have none of these. */
    way?: 'PITCH' | 'OUTSIDE' | 'OWN_STUDIO';
    deal?: 'BUY' | 'LICENCE';
    making?: number;
    fee?: number;
    feePercent?: number;
    licenceEndsAtAbsoluteWeek?: number;
    /** #289: what the studio still has to come back with */
    issues?: OwnedStreamingOriginalIssue[];
    /** #292: the next season, once it is ordered */
    nextSeasonCommissionId?: string;
    /** #291: the week it is booked to premiere */
    notes?: string[];
}

/** #289: a studio comes back for money */
export interface OwnedStreamingOriginalIssue {
    id: string;
    kind: 'QUALITY' | 'LOCATION' | 'BUDGET';
    /** It comes up this far through the making, in weeks from the start */
    atElapsedWeek: number;
    amount: number;
    qualityRisk: number;
    /** UPCOMING until its week comes, WAITING while the popup is up */
    status: 'UPCOMING' | 'WAITING' | 'PAID' | 'AD' | 'COMPROMISED';
}

export interface OwnedStreamingSlateEntry {
    id: string;
    projectId: string;
    title: string;
    source: StreamingSlateEntrySource;
    projectType: ProjectType;
    genre: string;
    launchWeek: number;
    releasePattern: StreamingOriginalReleasePattern;
    marketingPlan: StreamingSlateMarketingPlan;
}

export interface OwnedStreamingLaunchSlate {
    entries: OwnedStreamingSlateEntry[];
    programmedAtAbsoluteWeek: number;
    revision: number;
}

export type StreamingLaunchMarketingObjective =
    | 'PLATFORM_INTRODUCTION'
    | 'CATALOGUE_SHOWCASE'
    | 'FLAGSHIP_ORIGINAL'
    | 'VALUE_PROPOSITION';

export type StreamingLaunchMarketingTimeline = 'FRONT_LOADED' | 'BALANCED' | 'LAST_WEEK_PUSH';
export type StreamingLaunchMarketingAllocationMode = 'AUTO' | 'MANUAL';
export type StreamingLaunchMarketingChannelId =
    | 'SOCIAL_DIGITAL'
    | 'CREATORS'
    | 'TV_OUTDOOR'
    | 'DEVICE_STORES'
    | 'TELCO_BUNDLES'
    | 'PRESS_EVENTS';
export type StreamingLaunchMarketingWarningCode =
    | 'NO_OPENING_COUNTRIES'
    | 'NO_SELLABLE_PLAN'
    | 'MISSING_FLAGSHIP_ORIGINAL'
    | 'INSUFFICIENT_MARKET_COVERAGE'
    | 'MANUAL_ALLOCATION_REVIEW'
    | 'LOCKED_CHANNEL'
    | 'BUDGET_SHORTFALL';

export interface StreamingLaunchMarketingCountryForecast {
    countryId: string;
    countryName: string;
    allocatedAmount: number;
    organicAwareness: number;
    likelyAwarenessLift: number;
    likelyAcquiredAccounts: number;
    likelyConcurrentStreams: number;
    customerAcquisitionCost: number | null;
    confidenceScore: number;
    confidence: 'LOW' | 'MEDIUM' | 'HIGH';
}

export interface StreamingLaunchMarketingForecastSnapshot {
    id: string;
    version: 1;
    signature: string;
    effectiveBudget: number;
    organicAwareness: number;
    likelyAwarenessLift: number;
    /** Opening demand before paid launch marketing changes it. */
    baselineConcurrentStreams: number;
    /** How much of the useful paid reach has already been captured. */
    saturationPercent: number;
    efficiencyStatus: 'ORGANIC' | 'EFFICIENT' | 'DIMINISHING' | 'SATURATED';
    acquiredAccounts: { low: number; likely: number; high: number };
    concurrentStreams: { low: number; likely: number; high: number };
    customerAcquisitionCost: number | null;
    confidenceScore: number;
    confidence: 'LOW' | 'MEDIUM' | 'HIGH';
    countryForecasts: StreamingLaunchMarketingCountryForecast[];
    warnings: StreamingLaunchMarketingWarningCode[];
}

export interface OwnedStreamingLaunchMarketingDraft {
    schemaVersion: 1;
    objective: StreamingLaunchMarketingObjective;
    timeline: StreamingLaunchMarketingTimeline;
    budgetCeiling: number;
    allocationMode: StreamingLaunchMarketingAllocationMode;
    countryWeights: Record<string, number>;
    channelAllocations: Partial<Record<StreamingLaunchMarketingChannelId, number>>;
    /** #151: the campaign formats picked in the launch builder; they set `channelAllocations` */
    formatIds?: CampaignFormatId[];
    /** #151: the art uploaded for each picked format (media ids); the rest is made for you */
    creativeIds?: Partial<Record<CampaignFormatId, string>>;
    /** #151: the picture of its opening night, for the news */
    pictureMediaId?: string;
    /** #158: the weeks before opening it runs (1–15), a week of what is picked in each; absent (before #158): the whole build */
    weeks?: number;
    /** #158: how hard it runs: ×1, ×1.5 or ×2 the rate card */
    strength?: number;
    /** #158: where each big moment happens (its country): one night at one place */
    places?: Partial<Record<CampaignFormatId, string>>;
    /** #158: what the big moments cost, inside `budgetCeiling`, paid on the last week before opening */
    openingNight?: number;
    updatedAtAbsoluteWeek: number;
    revision: number;
}

export interface OwnedStreamingLaunchMarketingPlan extends OwnedStreamingLaunchMarketingDraft {
    id: string;
    idempotencyKey: string;
    status: 'RESERVED' | 'SPENDING' | 'SETTLED' | 'CANCELLED';
    openingCountryIds: string[];
    committedAtAbsoluteWeek: number;
    startsAtAbsoluteWeek: number;
    endsAtAbsoluteWeek: number;
    spentAmount: number;
    returnedAmount: number;
    lastProcessedAbsoluteWeek: number | null;
    forecastSnapshot: StreamingLaunchMarketingForecastSnapshot;
    countryAwareness: Record<string, number>;
    /** #160: paid in full from the treasury at commission (a plan built with its weeks, #158); its weeks then use what
        was paid, and what is left at opening comes back. Before: reserved, and paid week by week. */
    prepaid?: boolean;
}

export type StreamingLaunchCapacityPlan = 'STANDARD' | 'CLOUD_BURST' | 'STAGGERED_PREMIERE';
export type StreamingLaunchOutcomeTier = 'SMOOTH_OPENING' | 'PRESSURED_OPENING' | 'DEGRADED_OPENING';

/**
 * Immutable Phase 8 launch-night facts. Phase 9 may present and expand these
 * results, but it must never reroll them when a cinematic is skipped/replayed.
 */
export interface OwnedStreamingLaunchCommit {
    id: string;
    idempotencyKey: string;
    committedAtAbsoluteWeek: number;
    capacityPlan: StreamingLaunchCapacityPlan;
    capacityPlanCost: number;
    readinessScore: number;
    forecastLikelyConcurrentStreams: number;
    forecastHighConcurrentStreams: number;
    protectedPeakConcurrentStreams: number;
    launchHeadroomPercent: number;
    initialSubscribers: number;
    openingDemandIndex: number;
    playbackSuccessRate: number;
    outcomeTier: StreamingLaunchOutcomeTier;
    openingTitleCount: number;
    openingOriginalTitle: string;
    marketingForecastSnapshotId?: string | null;
}

export interface OwnedStreamingPlatformMetrics {
    subscribers: number;
    netSubscriberMovement: number;
    churnRate: number;
    engagementRate: number;
    averageRevenuePerUser: number;
    cashRunwayWeeks: number;
    technologyHealth: number;
}

export type StreamingWeeklyPlanId =
    | 'AUDIENCE_PUSH'
    | 'RELIABILITY_GUARD'
    | 'RETENTION_SPOTLIGHT';

export interface OwnedStreamingWeeklyDecision {
    id: string;
    idempotencyKey: string;
    planId: StreamingWeeklyPlanId;
    label: string;
    selectedAtAbsoluteWeek: number;
    targetAbsoluteWeek: number;
    cashCost: number;
    status: 'LOCKED' | 'APPLIED';
    appliedAtAbsoluteWeek: number | null;
    outcomeNote: string | null;
}

export type StreamingCampaignChannelId = 'TRAILER' | 'BILLBOARD' | 'SOCIAL' | 'REGIONAL';
export type StreamingHomepagePlacement = 'NONE' | 'HERO' | 'TOP_TEN' | 'GENRE_SPOTLIGHT';
export type StreamingRecommendationObjective = 'BALANCED' | 'RETENTION' | 'CATALOG_DISCOVERY' | 'BREAKOUT';
export type StreamingArtworkVariant = 'FACE_FORWARD' | 'WORLD_BUILDING' | 'MYSTERY_HOOK';

export interface OwnedStreamingGrowthAttribution {
    attributedViewingAccounts: number;
    attributedJoins: number;
    costPerAttributedJoin: number | null;
    artworkWinner: StreamingArtworkVariant | null;
    artworkWinnerLiftPercent: number | null;
    observedDiscoveryMix: OwnedStreamingTitleDiscoveryMix | null;
    summary: string;
}

/** #145 (plan §20.10 point 3): the campaign engine. A campaign runs formats (online, out of home, big moments) in a
    set of countries on one of three budgets; each week it spends, reaches people and builds awareness that fades by
    half about every four weeks. The engine knows no business: the streaming adapter
    (`services/campaigns/streamingCampaigns.ts`) turns awareness into the world's marketing index per country and a
    title's pull, and reports the joins and viewers it brought. */
export type CampaignFormatId =
    | 'SOCIAL_FEED' | 'SHORT_VIDEO' | 'SEARCH' | 'CREATORS' | 'CTV' | 'TV_SPOTS'
    | 'BILLBOARD' | 'METRO_WRAP' | 'POSTER_WALL' | 'FLYERS' | 'AIRPORT_SCREENS' | 'MALL_SCREENS' | 'CITY_SCREEN'
    | 'BUILDING_REVEAL' | 'LANDMARK_LIGHT_SHOW' | 'DRONE_SHOW' | 'FAN_FESTIVAL' | 'LIVE_SHOW';
export type CampaignFormatGroup = 'ONLINE' | 'OUT_OF_HOME' | 'BIG_MOMENT';
export type CampaignSubjectKind = 'SERVICE' | 'TITLE' | 'UNIVERSE' | 'FRANCHISE';
/** One-time burst (1–6 weeks, a total); a pot spent week after week until it runs out (its own pace, or the one set);
    always-on (a monthly amount, online and app formats only, charged weekly until stopped).
    #154 (plan §20.13): weeks — what the picked formats cost a week in the campaign's countries (the rate card) ×
    how hard (1, 1.5 or 2), for 1–12 weeks (extended up to 52), the big moments once in the first. The builder makes
    weeks only; the other three are kept for campaigns started before #154 and for the rivals' bursts. */
export type CampaignBudget =
    | { kind: 'BURST'; total: number; weeks: number }
    | { kind: 'POT'; total: number; weekly: number | null }
    | { kind: 'ALWAYS_ON'; monthly: number }
    | { kind: 'WEEKS'; weeks: number; strength: number };
export type CampaignStatus = 'RUNNING' | 'PAUSED' | 'FINISHED' | 'STOPPED';
export interface CampaignWeek {
    absoluteWeek: number;
    spend: number;
    /** people reached this week */
    reach: number;
    /** the campaign's awareness across its countries after the week, 0–1, weighted by homes */
    awareness: number;
    /** joins and viewers the week's lift is credited with (modelled from the marketing lift; 0 until settled) */
    joins: number;
    viewers: number;
    /** the always-on campaign skipped the week: the treasury could not pay it */
    paused?: 'TREASURY';
}
export interface Campaign {
    id: string;
    name: string;
    subject: { kind: CampaignSubjectKind; id: string; name: string; projectIds: string[] };
    where: { kind: 'LIVE' | 'REGION' | 'COUNTRIES'; regionId?: string };
    countryIds: string[];
    formats: CampaignFormatId[];
    budget: CampaignBudget;
    /** #154: where each big moment happens, one night in one country (default: the biggest ad market where the
        format exists). Without it (campaigns before #154), a big moment is one show in each country where it exists. */
    places?: Partial<Record<CampaignFormatId, string>>;
    /** energy paid at launch. #154: 5 to commission, plus each big moment's own once, at most 20; before #154, the big
        moments' only, one per show */
    energy: number;
    status: CampaignStatus;
    startedAtAbsoluteWeek: number;
    endedAtAbsoluteWeek: number | null;
    endReason?: 'SPENT' | 'DONE' | 'STOPPED';
    spent: number;
    /** money added to a pot after it started */
    toppedUp: number;
    /** the last 26 weeks */
    weeks: CampaignWeek[];
    /** #148: an uploaded creative per format, by media id */
    creativeIds?: Partial<Record<CampaignFormatId, string>>;
    /** #149: what it has been credited with in each of its countries, over all its weeks */
    byCountry?: Record<string, { joins: number; viewers: number }>;
    /** #149: its picture in the media store (its scene with its creative), drawn after launch for the news */
    pictureMediaId?: string;
    /** #160: paid in full from the treasury when commissioned, and each extension when it is made; its weeks are not
        charged again and never wait for money. Campaigns from before #160 have none and pay each week as it runs. */
    paid?: number;
    /** #160: what came back to the treasury: the weeks not run when stopped early, or what was left at its end */
    refunded?: number;
    /** #167: started by the player's team (the executive's name and seat), shown as "Run by Jonah" */
    runBy?: { name: string; seatId: string };
}
export interface CampaignBook {
    schemaVersion: 1;
    campaigns: Campaign[];
    /** what the campaigns built, by country, 0–1: the service's awareness, and each title's */
    serviceAwareness: Record<string, number>;
    titleAwareness: Record<string, Record<string, number>>;
    lastRunAbsoluteWeek: number | null;
}

export interface OwnedStreamingGrowthAction {
    id: string;
    idempotencyKey: string;
    projectId: string;
    title: string;
    selectedAtAbsoluteWeek: number;
    targetAbsoluteWeek: number;
    channels: StreamingCampaignChannelId[];
    homepagePlacement: StreamingHomepagePlacement;
    recommendationObjective: StreamingRecommendationObjective;
    explorationPercent: number;
    artworkVariants: StreamingArtworkVariant[];
    cashCost: number;
    status: 'LOCKED' | 'APPLIED';
    appliedAtAbsoluteWeek: number | null;
    outcome: OwnedStreamingGrowthAttribution | null;
}

export interface OwnedStreamingWeeklyCausalDriver {
    id: string;
    label: string;
    detail: string;
    impact: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL';
}

export interface OwnedStreamingWeeklyOperations {
    programWeek: number;
    releaseTitles: string[];
    joinedSubscribers: number;
    cancellations: number;
    reactivations: number;
    subscriptionRevenue: number;
    worldCompetitionTargetSubscribers?: number;
    worldCompetitionEffectiveMonthlyPrice?: number;
    worldCompetitionPlanAllocations?: WorldStreamingPlanAllocation[];
    worldCustomerStartingPaidAccounts?: number;
    worldCustomerEndingPaidAccounts?: number;
    worldCustomerPayingHouseholds?: number;
    worldCustomerUpgrades?: number;
    worldCustomerDowngrades?: number;
    worldCustomerSwitchIns?: number;
    worldCustomerSwitchOuts?: number;
    worldCustomerExternalSharedHouseholds?: number;
    worldCustomerSharedActiveViewers?: number;
    worldCustomerPiracyReach?: number;
    worldCustomerAccessLoadAccounts?: number;
    worldCustomerMonthlySubscriptionRevenue?: number;
    /** #56: outside homes paying to stay as extra members, and what they paid this week (in subscription revenue) */
    worldCustomerExtraMemberHouseholds?: number;
    worldCustomerExtraMemberRevenue?: number;
    worldCustomerPlanAllocations?: WorldStreamingCustomerPlanSummary[];
    audienceEnforcementCost?: number;
    worldViewingAccounts?: number;
    worldViewingHours?: number;
    worldViewingUnmetDemandAccounts?: number;
    worldViewingAdvertisingRevenue?: number;
    worldViewingTransactionRevenue?: number;
    worldViewingSponsorshipRevenue?: number;
    worldViewingIncrementalRevenue?: number;
    worldViewingCommercialOperatingCost?: number;
    partnerRevenueShareCost: number;
    contractRoyaltyStatements?: Array<{contractId:string;adjustedGrossReceipts:number;grossRoyaltyAccrued:number;
        royaltyPayable:number;cumulativeRoyaltyAccrued:number;cumulativeRoyaltyPaid:number;recoupmentRemaining:number;
        capRemaining:number|null;lastRoyaltyReceiptAbsoluteWeek:number}>;
    infrastructureCost: number;
    leadershipCost: number;
    financingCost: number;
    weeklyPlanCost: number;
    growthPlanCost?: number;
    /** #145: what the campaign engine spent this week */
    campaignCost?: number;
    rightsComplianceCost?: number;
    marketPolicyCost?: number;
    marketIncomeTax?: number;
    marketRevenueLevy?: number;
    /** Frozen earned-week rates and remaining actual tax payment for later maintenance deductions. */
    marketTaxSettlement?: {
        schemaVersion: 1;
        revenueLevy: number;
        bands: Array<{preMaintenanceProfit: number; maintenanceShare: number; taxRate: number}>;
        remainingFundedPolicyCost: number;
    };
    marketOperatingCost?: number;
    technologyCampusCost?: number;
    productSuiteCost?: number;
    productRevenue?: number;
    productPeakLoadPercent?: number;
    governanceCost?: number;
    competitiveOperationsCost?: number;
    acquisitionIntegrationCost?: number;
    crisisRecoveryCost?: number;
    totalCashCost: number;
    netCashContribution: number;
    contentAmortization: number;
    contentAccountingVersion?: 1;
    /** Actual maintenance cash already paid outside the core weekly transfer. */
    additionalOperatingExpense?: number;
    accountingContribution: number;
    peakConcurrentStreams: number;
    /** Phase 2 load units: peak viewers × what each streams (1080p = 1), after Optimisation and calibration.
        Capacity utilization is this against burst capacity. Absent before Phase 2. */
    peakLoadUnits?: number;
    /** load units a viewer stood for this week (the plan mix's picture, after Optimisation and calibration) */
    viewerLoad?: number;
    /** bandwidth for the week's viewing hours, by picture quality, after Optimisation and tech debt (Phase 2) */
    streamingDeliveryCost?: number;
    /** share of the delivery cost billed this week: a save from before Phase 2 phases it in over 8 weeks */
    streamingDeliveryPhaseIn?: number;
    capacityUtilizationPercent: number;
    playbackSuccessRate: number;
    appliedDecisionId: string | null;
    appliedGrowthActionId?: string | null;
    headline: string;
    summary: string;
    nextWeekHook: string;
    causalDrivers: OwnedStreamingWeeklyCausalDriver[];
    titlePerformance?: OwnedStreamingTitleWeekPerformance[];
}

export interface OwnedStreamingTitleDiscoveryMix {
    homepagePercent: number;
    recommendationsPercent: number;
    searchPercent: number;
    directPercent: number;
    marketingPercent?: number;
    externalBuzzPercent?: number;
}

export interface OwnedStreamingTitleWeekPerformance {
    id: string;
    projectId: string;
    title: string;
    source: StreamingSlateEntrySource;
    projectType: ProjectType;
    genre: string;
    absoluteWeek: number;
    programWeek: number;
    weeksAvailable: number;
    viewingAccounts: number;
    estimatedViewers?: number;
    starts?: number;
    hoursViewed: number;
    completionRate: number;
    repeatViewingRate: number;
    abandonmentRate?: number;
    paidViewingAccounts?: number;
    sharedViewingAccounts?: number;
    piracyViewingAccounts?: number;
    topCountryId?: string | null;
    acquisitionAttributedAccounts?: number;
    retentionAttributedAccounts?: number;
    satisfactionScore: number;
    discoveryMix: OwnedStreamingTitleDiscoveryMix;
    attributedSubscriptionRevenue: number;
    advertisingRevenue?: number;
    premiumRevenue?: number;
    rentalRevenue?: number;
    purchaseRevenue?: number;
    dayPassRevenue?: number;
    meteredRevenue?: number;
    patronRevenue?: number;
    sponsorshipRevenue?: number;
    incrementalRevenue?: number;
    allocatedCashCost: number;
    allocatedContentAmortization: number;
    cashContribution: number;
    accountingContribution: number;
    playbackSuccessRate: number;
}

export interface OwnedStreamingWeeklySnapshot extends OwnedStreamingPlatformMetrics {
    id: string;
    absoluteWeek: number;
    causeMarkers: string[];
    operations?: OwnedStreamingWeeklyOperations;
}

export type StreamingCycleReviewKind = 'FOUR_WEEK_BEAT' | 'TWELVE_WEEK_REVIEW';
export type StreamingStrategicIdentity =
    | 'AUDIENCE_HUNTER'
    | 'RETENTION_HOUSE'
    | 'RELIABLE_OPERATOR'
    | 'EVENT_DESTINATION'
    | 'CASH_COMPOUNDER'
    | 'BALANCED_SERVICE'
    | 'FRAGILE_MOMENTUM';
export type StreamingCyclePerformanceTier = 'BREAKOUT' | 'GROWING' | 'STEADY' | 'UNDER_PRESSURE';
export type StreamingTechnicalVerdict = 'RESILIENT' | 'HEALTHY' | 'WATCH_LOAD' | 'AT_RISK';
export type StreamingRivalPressure = 'LOW' | 'MEDIUM' | 'HIGH';

export interface OwnedStreamingRivalMovement {
    platformId: PlatformId;
    platformName: string;
    pressure: StreamingRivalPressure;
    signal: string;
}

export interface OwnedStreamingCycleReview {
    id: string;
    idempotencyKey: string;
    ledgerFactId: string;
    kind: StreamingCycleReviewKind;
    cycleNumber: number;
    startAbsoluteWeek: number;
    endAbsoluteWeek: number;
    weeksIncluded: number;
    strategicIdentity: StreamingStrategicIdentity;
    performanceTier: StreamingCyclePerformanceTier;
    subscriberStart: number;
    subscriberEnd: number;
    subscriberNetMovement: number;
    averageChurnRate: number;
    averageEngagementRate: number;
    averagePlaybackSuccessRate: number;
    peakCapacityUtilizationPercent: number;
    totalSubscriptionRevenue: number;
    totalCashContribution: number;
    totalAccountingContribution: number;
    technicalVerdict: StreamingTechnicalVerdict;
    rivalMovement: OwnedStreamingRivalMovement;
    hits: string[];
    misses: string[];
    headline: string;
    boardVerdict: string;
    nextMandate: string;
    acknowledgedAtAbsoluteWeek: number | null;
}

export type StreamingLegacyIdentity =
    | 'AUDIENCE_ARCHITECT'
    | 'ORIGINALS_TITAN'
    | 'TECHNOLOGY_PIONEER'
    | 'GLOBAL_BRIDGE'
    | 'TRUSTED_STEWARD'
    | 'CORPORATE_STRATEGIST'
    | 'COMEBACK_BUILDER'
    | 'BALANCED_EMPIRE';

export type StreamingEraMandate =
    | 'BALANCED'
    | 'AUDIENCE_GROWTH'
    | 'ORIGINALS_PRESTIGE'
    | 'TECHNOLOGY_LEADERSHIP'
    | 'GLOBAL_EXPANSION'
    | 'TRUST_AND_RESILIENCE'
    | 'CASH_DISCIPLINE';

export type StreamingFounderOfficeRole =
    | 'FOUNDER_CEO'
    | 'EXECUTIVE_CHAIR'
    | 'FOUNDER_EMERITUS';

export interface OwnedStreamingSuccessionPlan {
    id: string;
    candidateType: 'EXECUTIVE' | 'FAMILY_HEIR';
    candidateId: string;
    candidateName: string;
    readinessScore: number;
    selectedAtAbsoluteWeek: number;
    mandate: StreamingEraMandate;
    status: 'DESIGNATED' | 'TRANSITIONED';
}

export interface OwnedStreamingCompanyEra {
    id: string;
    eraNumber: number;
    title: string;
    leaderName: string;
    leaderType: 'FOUNDER' | 'EXECUTIVE' | 'FAMILY_HEIR';
    mandate: StreamingEraMandate;
    legacyIdentity: StreamingLegacyIdentity;
    startedAtAbsoluteWeek: number;
    endedAtAbsoluteWeek: number;
    closingReason: 'FOUNDER_TRANSITION' | 'GENERATION_HANDOFF' | 'NEW_MANDATE';
    subscriberStart: number;
    subscriberEnd: number;
    treasuryEnd: number;
    globalPrestigeEnd: number;
    publicTrustEnd: number;
    highlightFactIds: string[];
}

export interface OwnedStreamingLegacyMontageChapter {
    id: string;
    title: string;
    caption: string;
    absoluteWeek: number;
    factId: string;
}

export interface OwnedStreamingLegacyMontage {
    id: string;
    idempotencyKey: string;
    eraNumber: number;
    createdAtAbsoluteWeek: number;
    identity: StreamingLegacyIdentity;
    title: string;
    chapters: OwnedStreamingLegacyMontageChapter[];
}

export interface OwnedStreamingLegacyState {
    founderOfficeRole: StreamingFounderOfficeRole;
    currentEraNumber: number;
    currentEraStartedAtAbsoluteWeek: number;
    currentMandate: StreamingEraMandate;
    successionPlan: OwnedStreamingSuccessionPlan | null;
    closedEras: OwnedStreamingCompanyEra[];
    montages: OwnedStreamingLegacyMontage[];
    endlessMode: boolean;
    transitionCount: number;
}

export type OwnedStreamingLedgerEventType =
    /** #181: what a team job came back under or over budget, and an executive's padded expenses */
    | 'TEAM_RESULT'
    | 'FOUNDATION_CREATED'
    | 'FOUNDER_CAPITAL_CONTRIBUTED'
    | 'LOAN_DRAWN'
    | 'LOAN_REPAID'
    | 'EQUITY_ISSUED'
    | 'EXECUTIVE_APPOINTED'
    | 'EXECUTIVE_DEPARTED'
    | 'EXECUTIVE_DEVELOPMENT_STARTED'
    | 'EXECUTIVE_DEVELOPMENT_COMPLETED'
    | 'DELEGATION_MANDATE_UPDATED'
    | 'BOARD_DIRECTOR_APPOINTED'
    | 'BOARD_DIRECTOR_REMOVED'
    | 'BOARD_VOTE_RESOLVED'
    | 'CELEBRITY_INVESTMENT_ACCEPTED'
    | 'RIVAL_MOVE_COMMITTED'
    | 'RIVAL_MOVE_RESPONDED'
    | 'REGIONAL_LAUNCH_STARTED'
    | 'REGIONAL_LAUNCH_COMPLETED'
    | 'MARKET_CLEARANCE_STARTED'
    | 'MARKET_CLEARANCE_UPDATED'
    | 'MARKET_CLEARANCE_COMPLETED'
    | 'MARKET_REQUIREMENT_RESOLVED'
    | 'MARKET_POLICY_CHANGED'
    | 'SERVICE_CONFIGURATION_COMMITTED'
    | 'MARKET_SHARE_COMMITTED'
    | 'STREAMING_AWARDS_RESOLVED'
    | 'ACQUISITION_SCOUTED'
    | 'ACQUISITION_VALUED'
    | 'ACQUISITION_OFFER_SUBMITTED'
    | 'ACQUISITION_DILIGENCE_COMPLETED'
    | 'ACQUISITION_COUNTERBID_RESOLVED'
    | 'ACQUISITION_APPROVAL_RESOLVED'
    | 'ACQUISITION_REGULATORY_RESOLVED'
    | 'ACQUISITION_FINANCING_LOCKED'
    | 'STREAMING_PLATFORM_ACQUIRED'
    | 'ACQUISITION_INTEGRATION_COMPLETED'
    | 'IPO_ROADSHOW_STARTED'
    | 'IPO_LISTED'
    | 'PUBLIC_GUIDANCE_ISSUED'
    | 'PUBLIC_EARNINGS_REPORTED'
    | 'SHAREHOLDER_VOTE_RESOLVED'
    | 'ACTIVIST_CAMPAIGN_RESOLVED'
    | 'HOSTILE_TAKEOVER_OPENED'
    | 'HOSTILE_TAKEOVER_DEFENDED'
    | 'CRISIS_DETECTED'
    | 'CRISIS_RESPONSE_LOCKED'
    | 'CRISIS_RECOVERED'
    | 'INFRASTRUCTURE_INCIDENT_DETECTED'
    | 'INFRASTRUCTURE_RESPONSE_LOCKED'
    | 'INFRASTRUCTURE_INCIDENT_RECOVERED'
    | 'INFRASTRUCTURE_MAINTENANCE_COMPLETED'
    | 'INFRASTRUCTURE_OPERATIONS_POLICY_UPDATED'
    | 'TRUST_INITIATIVE_COMPLETED'
    | 'SHADOW_OPERATION_COMMITTED'
    | 'SHADOW_EVIDENCE_RESOLVED'
    | 'REGULATORY_CASE_OPENED'
    | 'REGULATORY_CASE_RESOLVED'
    | 'WHISTLEBLOWER_REPORT_OPENED'
    | 'WHISTLEBLOWER_REPORT_RESOLVED'
    | 'SUCCESSION_PLAN_UPDATED'
    | 'SUCCESSOR_APPOINTED'
    | 'FOUNDER_ROLE_CHANGED'
    | 'COMPANY_ERA_CLOSED'
    | 'COMPANY_ERA_OPENED'
    | 'LEGACY_FILM_COMMITTED'
    | 'GENERATION_HANDOFF'
    | 'INFRASTRUCTURE_COMMITTED'
    | 'TECHNOLOGY_PROJECT_STARTED'
    | 'TECHNOLOGY_PROJECT_COMPLETED'
    | 'CAMPUS_PROJECT_STARTED'
    | 'CAMPUS_STAGE_COMPLETED'
    | 'CAMPUS_OPENED'
    | 'PRODUCT_DEVELOPMENT_STARTED'
    | 'PRODUCT_LAUNCHED'
    | 'PRODUCT_STATUS_CHANGED'
    | 'CATALOG_IMPORTED'
    | 'CATALOG_PULLED'
    | 'LICENSE_NEGOTIATION_UPDATED'
    | 'LICENSE_SIGNED'
    | 'ORIGINAL_COMMISSIONED'
    | 'ORIGINAL_ISSUE_PAID'
    | 'ORIGINAL_GREENLIT'
    | 'ORIGINAL_LOCALIZATION_COMMITTED'
    | 'TITLE_LOCALIZATION_COMMITTED'
    | 'TITLE_LOCALIZATION_READY'
    | 'ORIGINAL_RELEASE_AUTHORIZED'
    | 'ORIGINAL_LIFECYCLE_DECIDED'
    | 'LAUNCH_SLATE_PROGRAMMED'
    | 'LAUNCH_COMMITTED'
    | 'LIFECYCLE_CHANGED'
    | 'WEEKLY_PLAN_SELECTED'
    | 'GROWTH_ACTION_LOCKED'
    | 'GROWTH_ACTION_APPLIED'
    | 'WEEK_CHECKPOINT'
    | 'METRICS_COMMITTED'
    | 'QUARTER_BEAT_COMMITTED'
    | 'SEASON_REVIEW_COMMITTED'
    | 'CINEMATIC_QUEUED'
    | 'MILESTONE_REACHED'
    /** a live service's prices or plans changed in a way the news reports (Phase 5, #68) */
    | 'PRICING_CHANGED'
    | 'SYSTEM_REPAIR';

export interface OwnedStreamingLedgerEntry {
    id: string;
    idempotencyKey: string;
    absoluteWeek: number;
    type: OwnedStreamingLedgerEventType;
    summary: string;
    source: 'MIGRATION' | 'FOUNDING' | 'WEEK_PROCESSOR' | 'PLAYER_ACTION' | 'SYSTEM';
    metadata?: Record<string, string | number | boolean | null>;
}

export type OwnedStreamingCinematicType =
    | 'FOUNDING_KEYNOTE'
    | 'LAUNCH_NIGHT'
    | 'BREAKOUT_HIT'
    | 'PLATFORM_OUTAGE'
    | 'BOARD_REVIEW'
    | 'CELEBRITY_INVESTOR_REVEAL'
    | 'PLATFORM_WAR_DECLARATION'
    | 'MARKET_SHARE_BREAKTHROUGH'
    | 'GLOBAL_DOMINANCE'
    | 'STREAMING_AWARDS_CEREMONY'
    | 'ACQUISITION_SIGNING'
    | 'IPO_LISTING'
    | 'HOSTILE_TAKEOVER_DEFENCE'
    | 'CRISIS_EXPOSURE'
    | 'WHISTLEBLOWER_REVEAL'
    | 'REGULATORY_HEARING'
    | 'SHADOW_OPERATION'
    | 'LEGACY_MONTAGE'
    | 'SUCCESSION_CEREMONY'
    | 'NEW_ERA_KEYNOTE'
    | 'FIRST_ORIGINAL_ANNOUNCEMENT'
    | 'FACILITY_OPENING'
    | 'SERVER_HALL_EVOLUTION'
    | 'GIGA_CAMPUS_CONSTRUCTION'
    | 'OPENING_NIGHT_CONTROL_ROOM'
    | 'INFRASTRUCTURE_RECOVERY'
    | 'PATENT_ANNOUNCEMENT'
    | 'RIVAL_ESPIONAGE_STORY'
    | 'INFRASTRUCTURE_AWARDS'
    | 'GLOBAL_RELIABILITY_MILESTONE'
    | 'MILESTONE';

export interface OwnedStreamingCinematicEvent {
    id: string;
    idempotencyKey: string;
    type: OwnedStreamingCinematicType;
    status: 'QUEUED' | 'VIEWED' | 'DISMISSED';
    priority: 'STANDARD' | 'IMPORTANT' | 'MAJOR';
    availableAtAbsoluteWeek: number;
    title: string;
    factIds: string[];
}

export interface StreamingContentCostAsset {
    id: string;
    projectId: string;
    title: string;
    source: 'LICENSED_WINDOW' | 'ORIGINAL';
    projectType: 'MOVIE' | 'SERIES';
    genre: string;
    costBasis: number;
    recognizedCost: number;
    startsAtAbsoluteWeek: number | null;
    usefulLifeWeeks: number;
    /** Funding already carried by a separately funded Original asset. */
    productionFundingOffset?: number;
}

export interface StreamingContentAccountingState {
    schemaVersion: 1;
    lastProcessedAbsoluteWeek: number;
    assets: StreamingContentCostAsset[];
    unverifiedAssetIds?: string[];
}

export interface OwnedStreamingPlatformState {
    schemaVersion: number;
    lifecycle: OwnedStreamingPlatformLifecycle;
    identity: OwnedStreamingPlatformIdentity | null;
    foundingDraft: OwnedStreamingFoundingDraft | null;
    foundingProfile: OwnedStreamingFoundingProfile | null;
    leadership: OwnedStreamingLeadershipState;
    governance: OwnedStreamingGovernanceState;
    competitiveWorld: OwnedStreamingCompetitiveWorldState;
    corporateDevelopment: OwnedStreamingCorporateDevelopmentState;
    publicCompany: OwnedStreamingPublicCompanyState;
    crisisSecurity: OwnedStreamingCrisisSecurityState;
    legacy: OwnedStreamingLegacyState;
    finance: OwnedStreamingFinanceState;
    launchProgram: OwnedStreamingLaunchProgramState;
    openingProgrammeCommission: OwnedStreamingOpeningProgrammeCommission | null;
    marketOperations: OwnedStreamingMarketOperation[];
    serviceConfiguration: OwnedStreamingServiceConfiguration;
    capabilities: OwnedStreamingCapabilityPortfolio;
    localizationOperations: OwnedStreamingLocalizationOperationsState;
    costCommitments: OwnedStreamingCostCommitment[];
    hqOnboarding: OwnedStreamingHqOnboardingState;
    infrastructureSetupDraft: OwnedStreamingInfrastructureSetupDraft | null;
    infrastructureSetup: OwnedStreamingInfrastructureSetup | null;
    /** A paid live-network change order that has not completed construction yet. */
    pendingInfrastructureSetup: OwnedStreamingInfrastructureSetup | null;
    technologyProjects: OwnedStreamingTechnologyProject[];
    researchPrograms: OwnedStreamingResearchProgram[];
    campusProjects: OwnedStreamingCampusProject[];
    productLines: OwnedStreamingProductLine[];
    catalogSetupDraft: OwnedStreamingCatalogSetupDraft | null;
    /** New quotes start only at this market cycle; absent on legacy saves until a safe weekly rollover. */
    marketQuotePolicy?: { version: 2 | 3; effectiveCycle: number; previousVersion?: 1 | 2 };
    /** #245: views each title had before its general release. The weekly report rows start at general release, so this keeps its opening whole. */
    titleEarlyViews?: Record<string, number>;
    contentMarketDraft?: { tab: 'ALL' | 'MOVIE' | 'SERIES' | 'COLLECTIONS' | 'OWNED' | 'OFFERS' | 'AUCTIONS' | 'UPCOMING'; search: string; selectedId: string | null; ownedIds: string[] } | null;
    buyerAuctionSessions: StreamingBuyerAuctionSession[];
    upcomingRightsSales: StreamingUpcomingRightsSale[];
    starterCatalog: OwnedStreamingStarterCatalog | null;
    catalogLicenses: OwnedStreamingCatalogLicense[];
    /** Non-cash content cost recognition; never a second treasury payment. */
    contentAccounting?: StreamingContentAccountingState;
    rightsNegotiations: OwnedStreamingRightsNegotiation[];
    sublicenseDeals: OwnedStreamingSublicenseDeal[];
    rightsObligations: OwnedStreamingRightsObligation[];
    originalCommissionDraft: OwnedStreamingOriginalCommissionDraft | null;
    originalCommissions: OwnedStreamingOriginalCommission[];
    /** #279 */
    originalPitches?: OwnedStreamingOriginalPitchState;
    /** #280 */
    audienceReport?: OwnedStreamingAudienceReport;
    launchSlateDraft: OwnedStreamingLaunchSlate | null;
    launchSlate: OwnedStreamingLaunchSlate | null;
    launchMarketingDraft: OwnedStreamingLaunchMarketingDraft | null;
    launchMarketingPlan: OwnedStreamingLaunchMarketingPlan | null;
    launchCommit: OwnedStreamingLaunchCommit | null;
    subscriptionPrices: Record<StreamingSubscriptionTierId, number>;
    founderOwnershipPercent: number;
    /** Canonical network-wide fibre position. Optional for pre-ladder saves. */
    fibre?: { generation: number; level: number };
    /** The platform tech tree. Optional: a save without it is converted from its technology levels on load. */
    techTree?: OwnedStreamingTechTreeState;
    /** #89: per-region network orders (Platform › Network); absent on older saves */
    networkOrders?: OwnedStreamingNetworkOrder[];
    /** load units and the bandwidth bill (Phase 2); absent until the first weekly close under them */
    deliveryEconomics?: OwnedStreamingDeliveryEconomics;
    /** Week from which the rising service standard is measured. */
    serviceStandardFromWeek?: number;
    /** Week from which rivals' tech moves on at their own pace (#69): stamped the first week a live service runs under it. */
    rivalTechFromWeek?: number;
    treasuryCash: number;
    debtPrincipal: number;
    infrastructureStrategy: StreamingInfrastructureStrategy;
    capacity: {
        baselineConcurrentStreams: number;
        burstConcurrentStreams: number;
    };
    technologyLevels: Record<StreamingTechnologyBranch, number>;
    metrics: OwnedStreamingPlatformMetrics;
    audienceAccessPolicy: WorldStreamingCustomerAccessPolicy;
    catalogProjectIds: string[];
    simulationSeed: string;
    lastProcessedAbsoluteWeek: number | null;
    processedWeekKeys: string[];
    weeklyDecisions: OwnedStreamingWeeklyDecision[];
    growthActions: OwnedStreamingGrowthAction[];
    /** #145: campaigns run by the campaign engine; absent until the first one */
    campaignBook?: CampaignBook;
    lastAcknowledgedWeeklyReportAbsoluteWeek: number | null;
    weeklyHistory: OwnedStreamingWeeklySnapshot[];
    cycleReviews: OwnedStreamingCycleReview[];
    eventLedger: OwnedStreamingLedgerEntry[];
    cinematicQueue: OwnedStreamingCinematicEvent[];
    milestoneKeys: string[];
}

export const OWNED_STREAMING_PLATFORM_SCHEMA_VERSION = 27;

export const createInitialOwnedStreamingPlatformState = (playerId = ''): OwnedStreamingPlatformState => ({
    schemaVersion: OWNED_STREAMING_PLATFORM_SCHEMA_VERSION,
    marketQuotePolicy: { version: 3, effectiveCycle: 0 },
    lifecycle: 'LOCKED',
    identity: null,
    foundingDraft: null,
    foundingProfile: null,
    leadership: {
        currentCeo: {
            holderType: 'FOUNDER',
            executiveId: null,
            sinceAbsoluteWeek: 0,
        },
        appointments: [],
        developmentPrograms: [],
        delegation: {
            maximumRightsBid: 50_000_000,
            minimumCapacityHeadroomPercent: 20,
            weeklyCampaignLimit: 10_000_000,
            renewalMinimumMarginPercent: 15,
            incidentPolicy: 'SERVICE_FIRST',
            updatedAtAbsoluteWeek: 0,
        },
    },
    governance: {
        boardConfidence: 72,
        directors: [],
        motions: [],
        celebrityInvestors: [],
    },
    competitiveWorld: {
        initializedAtAbsoluteWeek: null,
        lastSimulatedAbsoluteWeek: null,
        rivalryHeat: 0,
        globalPrestige: 0,
        rivals: [],
        moves: [],
        weeklyRivalHistory: [],
        regionalLaunches: [],
        marketShareHistory: [],
        awardSeasons: [],
    },
    corporateDevelopment: {
        acquisitionCases: [],
        integrations: [],
        acquiredPlatformIds: [],
    },
    publicCompany: {
        lifecycle: 'PRIVATE',
        ipoPlan: null,
        ipoJourney: null,
        listing: null,
        quoteHistory: [],
        guidance: [],
        earnings: [],
        shareholderVotes: [],
        activistCampaigns: [],
        hostileTakeovers: [],
    },
    crisisSecurity: {
        publicTrust: 72,
        regulatoryScrutiny: 0,
        employeeLoyalty: 75,
        evidenceTrail: 0,
        securityPressure: 15,
        lastEvaluatedAbsoluteWeek: null,
        crises: [],
        shadowOperations: [],
        trustInitiatives: [],
        regulatoryCases: [],
        whistleblowerReports: [],
        infrastructureOperations: {
            maintenanceCadence: 'BALANCED',
            insuranceTier: 'NONE',
            lastProcessedAbsoluteWeek: null,
            incidents: [],
            totalMaintenanceSpend: 0,
            totalCompensationPaid: 0,
            totalInsuranceRecovered: 0,
            assistedResponseCount: 0,
            reliabilityStreakWeeks: 0,
            lastProgressionTier: 'RENTED_CABINET',
            performanceHistory: [],
            awards: [],
            orchestratedFactIds: [],
        },
    },
    legacy: {
        founderOfficeRole: 'FOUNDER_CEO',
        currentEraNumber: 1,
        currentEraStartedAtAbsoluteWeek: 0,
        currentMandate: 'BALANCED',
        successionPlan: null,
        closedEras: [],
        montages: [],
        endlessMode: false,
        transitionCount: 0,
    },
    finance: {
        capitalActions: [],
        loans: [],
        equityHolders: [],
    },
    launchProgram: {
        status: 'NOT_STARTED',
        startedAtAbsoluteWeek: null,
        configurationRevision: 0,
        serviceConfigurationCommittedAtAbsoluteWeek: null,
        lastRehearsalSignature: null,
        completedAtAbsoluteWeek: null,
        defineCurrentStep: 'FUND',
        buildCurrentStep: 'BLUEPRINT',
        lastBlueprintSignature: null,
        blueprintSavedAtAbsoluteWeek: null,
        defineDraft: null,
    },
    openingProgrammeCommission: null,
    marketOperations: [],
    serviceConfiguration: {
        source: 'UNCONFIGURED',
        soundIdentKey: null,
        identPackageId: null,
        identDurationSeconds: 0,
        customIdentAudio: null,
        storefrontLayoutId: null,
        pricingApproach: null,
        pricing: {
            commercialOffers: {
                schemaVersion: 1, coreModel: 'SUBSCRIPTION', coreModelSelected: false,
                freeAdAccess: false, adFreePasses: { oneHourPrice: null, dayPrice: null },
                benefits: { plans: {}, freeAds: { premiumAccess: false, earlyAccessWeeks: 0 },
                    store: { premiumAccess: false, earlyAccessWeeks: 0 } },
            },
            /* Starter plans that differ (Phase 2, §6.2): a new service owns only 480p and stereo, so
               the honest difference is ads. Three plans with the same offer at three prices left two
               with no households at all; these two split new households about 60/40. More plans
               come from the builder as tech is unlocked. */
            streams: ['subs', 'ads'],
            plans: [
                { id: 'BASIC', name: 'Basic with ads', monthly: 7.99, featureIds: [], ads: true },
                { id: 'PREMIUM', name: 'Standard', monthly: 9.99, featureIds: [], ads: false },
            ],
            annualDiscount: 15,
            introOffer: 0,
            ads: { minutesPerHour: 4, cpm: 22 },
            rentals: { rent: 5.99, buy: 19.99, windowWeeks: 6 },
            premium: { price: 29.99 },
            daypass: { price: 7.99 },
            sponsor: { perTitle: 4_000_000, titles: 0 },
            metered: { perHour: 1 },
            patron: { monthly: 10 },
        },
        committedCost: 0,
        committedAtAbsoluteWeek: null,
        revision: 0,
    },
    capabilities: {
        installed: [],
        legacyLevelFloors: {
            DELIVERY_CAPACITY: 0,
            PLAYBACK_QUALITY: 0,
            RELIABILITY: 0,
            DATA_RECOMMENDATIONS: 0,
            SECURITY: 0,
            CONTENT_OPERATIONS: 0,
            ADVERTISING_COMMERCE: 0,
            PRODUCT_EXPERIENCE: 0,
        },
    },
    localizationOperations: {
        providers: [],
        facilities: [],
        jobs: [],
        titleLanguageAssets: [],
        legacyPackageGrants: [],
    },
    costCommitments: [],
    hqOnboarding: {
        status: 'NOT_STARTED',
        currentStep: 0,
        visitedSections: [],
        startedAtAbsoluteWeek: null,
        completedAtAbsoluteWeek: null,
    },
    infrastructureSetupDraft: null,
    infrastructureSetup: null,
    pendingInfrastructureSetup: null,
    technologyProjects: [],
    researchPrograms: [],
    campusProjects: [],
    productLines: [],
    catalogSetupDraft: null,
    buyerAuctionSessions: [],
    upcomingRightsSales: [],
    starterCatalog: null,
    catalogLicenses: [],
    rightsNegotiations: [],
    sublicenseDeals: [],
    rightsObligations: [],
    originalCommissionDraft: null,
    originalCommissions: [],
    launchSlateDraft: null,
    launchSlate: null,
    launchMarketingDraft: {
        schemaVersion: 1,
        objective: 'PLATFORM_INTRODUCTION',
        timeline: 'BALANCED',
        budgetCeiling: 0,
        allocationMode: 'AUTO',
        countryWeights: {},
        channelAllocations: {},
        updatedAtAbsoluteWeek: 0,
        revision: 0,
    },
    launchMarketingPlan: null,
    launchCommit: null,
    subscriptionPrices: {
        BASIC: 7.99,
        PREMIUM: 13.99,
        FAMILY: 18.99,
    },
    founderOwnershipPercent: 100,
    treasuryCash: 0,
    debtPrincipal: 0,
    infrastructureStrategy: 'UNDECIDED',
    capacity: {
        baselineConcurrentStreams: 0,
        burstConcurrentStreams: 0,
    },
    technologyLevels: {
        DELIVERY_CAPACITY: 0,
        PLAYBACK_QUALITY: 0,
        RELIABILITY: 0,
        DATA_RECOMMENDATIONS: 0,
        SECURITY: 0,
        CONTENT_OPERATIONS: 0,
        ADVERTISING_COMMERCE: 0,
        PRODUCT_EXPERIENCE: 0,
    },
    metrics: {
        subscribers: 0,
        netSubscriberMovement: 0,
        churnRate: 0,
        engagementRate: 0,
        averageRevenuePerUser: 0,
        cashRunwayWeeks: 0,
        technologyHealth: 0,
    },
    audienceAccessPolicy: {
        sharingPosture: 'BALANCED',
        enforcementInvestment: 'STANDARD',
        source: 'LEADERSHIP_DEFAULT',
        updatedAtAbsoluteWeek: 0,
    },
    catalogProjectIds: [],
    simulationSeed: playerId ? `owned-streaming:${playerId}` : '',
    lastProcessedAbsoluteWeek: null,
    processedWeekKeys: [],
    weeklyDecisions: [],
    growthActions: [],
    lastAcknowledgedWeeklyReportAbsoluteWeek: null,
    weeklyHistory: [],
    cycleReviews: [],
    eventLedger: [],
    cinematicQueue: [],
    milestoneKeys: [],
});

export interface FuturePotential {
    sequelChance: number;
    franchiseChance: number;
    rebootChance: number;
    renewalChance: number;
    isFranchiseStarter: boolean;
    isSequelGreenlit: boolean;
    isRenewed: boolean;
    seriesStatus: SeriesStatus;
    playerReturnStatus?: PlayerReturnStatus;
    returnStatusNote?: string;
}

export type TheatricalExtensionReason = 'STRONG_HOLD' | 'BREAKOUT_DEMAND' | 'SLEEPER_MOMENTUM';

export interface TheatricalExtensionDecision {
    reviewWeek: number;
    addedWeeks: number;
    reason: TheatricalExtensionReason;
    weeklyGross: number;
    holdPercent: number;
    marketDemand: number;
}

export interface ActiveRelease {
    cinema?: CinemaProjectMarker;
    id: string;
    name: string;
    type: ProjectType;
    roleType: RoleType;
    projectDetails: ProjectDetails;
    distributionPhase: 'THEATRICAL' | 'STREAMING_BIDDING' | 'STREAMING';
    weekNum: number;
    weeklyGross: number[];
    totalGross: number;
    weeklyStudioReceipts?: number[];
    totalStudioReceipts?: number;
    /** Historical ticket gross whose producer receipts were never recorded. */
    unrecordedTheatricalGross?: number;
    weeklyExhibitorReceipts?: number[];
    totalExhibitorReceipts?: number;
    weeklyDistributionBreakdowns?: TheatricalDistributionBreakdown[];
    bookingCostPaid?:number;
    talentBackendPaid?:number;
    budget: number;
    status: 'RUNNING' | 'BLOCKBUSTER_TRACK' | 'FLOP_WARNING' | 'FINISHED';
    imdbRating?: number;
    productionPerformance: number;
    maxTheatricalWeeks?: number;
    baseTheatricalWeeks?: number;
    theatricalExtensionWeeks?: number;
    theatricalExtensionHistory?: TheatricalExtensionDecision[];
    weeksInTheaters?: number;
    streaming?: StreamingState;
    /** Canonical per-contract runs. `streaming` remains the aggregate legacy projection. */
    streamingRuns?: StreamingPlatformRun[];
    /** Canonical rights record shared with the buyer platform. */
    streamingContractId?: string;
    streamingRevenue?: number;
    weeklyStreamingBreakdowns?: StreamingDistributionBreakdown[];
    soundtrackRevenue?: number;
    weeklySoundtrackRevenue?: number[];
    soundtrackRevenueBreakdown?: ProjectSoundtrackRevenueBreakdown;
    weeklySoundtrackBreakdowns?: ProjectSoundtrackRevenueBreakdown[];
    investorPlan?: ProjectInvestorPlan;
    investorPayouts?: ProjectInvestorPayoutSummary;
    audienceReception?: AudienceReception;
    studioRoyaltyPercentage?: number;
    // Keep contract cash separate from later view-based royalties. Older saves may only have streamingRevenue.
    streamingUpfrontFee?: number;
    streamingRoyaltyRevenue?: number;
    streamingFundingAmount?: number;
    platformProductionFunding?: number;
    studioCashAtRisk?: number;
    productionFundApplied?: number;
    bids?: { platformId: PlatformId, upfront: number, royalty: number, duration: number, fundingAmount?: number }[];
    sequelDecisionWeek?: number;
    sequelDecisionMade?: boolean;
    futurePotential?: FuturePotential;
    promotionalBuzz?: number;
    royaltyPercentage?: number;
    actorRoyaltyPayeeId?:string;
    previousBestBidValue?: number;
    generatedNewsKeys?: string[];
    releaseWeek?: number;
    releaseYear?: number;
    releasedAtAbsoluteWeek?: number;
}

export interface Award {
    id: string;
    name: string;
    category: string;
    year: number;
    outcome: 'WON' | 'NOMINATED';
    projectId: string;
    projectName: string;
    type: AwardType;
}

export interface PastProject {
    releaseCountryIds?: string[];
    originalLanguageId?:string;
    cinema?: CinemaProjectMarker;
    id: string;
    name: string;
    type: 'ACTING_GIG';
    roleType: RoleType;
    playerCharacterProfile?: CharacterIdentityProfile;
    playerRolePerformance?: number;
    year: number;
    earnings: number;
    rating: number;
    reception: string;
    projectQuality: number;
    imdbRating?: number;
    boxOfficeResult: string;
    outcomeTier: OutcomeTier;
    subtype: ProjectSubtype;
    futurePotential: FuturePotential;
    studioId: StudioId;
    streamingPlatform?: PlatformId;
    streamingContractId?: string;
    /** Final per-contract platform runs for shared or exclusive streaming releases. */
    streamingRuns?: StreamingPlatformRun[];
    totalViews?: number;
    weeklyViews?: number[];
    streamingRevenue?: number;
    streamingRoyaltyRevenue?:number;
    talentParticipation?:TalentParticipationPackage;
    platformProductionFunding?: number;
    studioCashAtRisk?: number;
    productionFundApplied?: number;
    weeklyStreamingBreakdowns?: StreamingDistributionBreakdown[];
    soundtrackRevenue?: number;
    weeklySoundtrackRevenue?: number[];
    soundtrackRevenueBreakdown?: ProjectSoundtrackRevenueBreakdown;
    weeklySoundtrackBreakdowns?: ProjectSoundtrackRevenueBreakdown[];
    investorPlan?: ProjectInvestorPlan;
    investorPayouts?: ProjectInvestorPayoutSummary;
    castList?: CastMember[];
    backgroundCastingPlan?: BackgroundCastingPlan;
    reviews?: Review[];
    audienceReception?: AudienceReception;
    episodeRatings?: SeasonEpisodeRatings[];
    /** #273: names are built from this; only another set and typed names are saved */
    episodeNameSeed?: string;
    episodeNameSet?: number;
    customEpisodeNames?: Record<string, string>;
    pacing?: GreenlightPacingId;
    pacingLive?: boolean;
    /** #286: how the season's money was split, episode by episode */
    episodeBudgetShares?: number[];
    /** #288: made by an outside studio for the player's platform: on its shelves, not in the player's credits */
    outsideOriginal?: boolean;
    /** #292: what the last season's finale left this one: its first four weeks */
    previousSeasonHype?: number;
    directorName?: string;
    campaignRealitySnapshot?: CampaignRealitySnapshot;
    campaignPositioning?: CampaignPositioning;
    campaignTimeline?: CampaignTimeline;
    campaignFitSnapshot?: CampaignFitSnapshot;
    campaignForecastSnapshot?: CampaignForecastSnapshot;
    marketingChannelAllocations?: MarketingChannelAllocations;
    reservedMarketingBudget?: number;
    marketingBudgetSpent?: number;
    marketingBudgetRemaining?: number;
    returnedMarketingBudget?: number;
    totalCampaignSpend?: number;
    budget: number;
    gross: number;
    weeklyGross?: number[];
    weeklyStudioReceipts?: number[];
    totalStudioReceipts?: number;
    /** Historical ticket gross whose producer receipts were never recorded. */
    unrecordedTheatricalGross?: number;
    weeklyExhibitorReceipts?: number[];
    totalExhibitorReceipts?: number;
    weeklyDistributionBreakdowns?: TheatricalDistributionBreakdown[];
    bookingCostPaid?:number;
    talentBackendPaid?:number;
    releaseRegionIds?: BoxOfficeRegionId[];
    releaseChainSelections?: Partial<Record<BoxOfficeRegionId, CinemaChainId[]>>;
    boxOfficeArchiveVersion?: number;
    cinemaExposure?: CinemaExposureRecord;
    baseTheatricalWeeks?: number;
    theatricalExtensionWeeks?: number;
    theatricalExtensionHistory?: TheatricalExtensionDecision[];
    genre: Genre;
    format?: ProjectFormat;
    subjectName?: string;
    subjectType?: ScriptSubjectType;
    description?: string;
    projectType: ProjectType;
    royaltyPercentage?: number;
    actorRoyaltyPayeeId?:string;
    awards?: Award[];
    franchiseId?: string;
    universeId?: UniverseId;
    universeSagaName?: string;
    universePhaseName?: string;
    installmentNumber?: number;
    directorId?: string;
    releaseWeek?: number;
    releaseYear?: number;
    releasedAtAbsoluteWeek?: number;
    customPoster?: CustomPoster;
    /** Developer-only archive fixture. It renders in Box Office but must not affect the player's career or awards. */
    isQaArchive?: boolean;
    musicPlan?: ProjectMusicPlan;
    sourceScriptId?: string;
    writerId?: string;
    writerName?: string;
    isOriginal?: boolean;
}

export interface Commitment {
    /** Versioned preparation rules; absent means preserve the signed legacy project. */
    careerBalanceVersion?: 1;
    careerLearningActions?: number;
    /** New projects only; old active projects retain their original learning allowance. */
    careerRewardPacingVersion?: 1;
    careerLearningWeek?: number;
    careerLearningActionsThisWeek?: number;
    careerPerformanceFinalized?: boolean;
    careerPreparationScore?: number;
    id: string;
    name: string;
    nameKey?: string;
    type: 'ACTING_GIG' | 'JOB' | 'COURSE' | 'GYM' | 'DIRECTOR_GIG' | 'WRITER_GIG';
    roleType?: RoleType;
    energyCost: number;
    income: number;
    lumpSum?: number;
    weeklyCost?: number;
    upfrontCost?: number;
    payoutType: 'WEEKLY' | 'LUMPSUM';
    projectDetails?: ProjectDetails;
    projectPhase?: 'AUDITION' | 'PLANNING' | 'PRE_PRODUCTION' | 'PRODUCTION' | 'POST_PRODUCTION' | 'SCHEDULED' | 'AWAITING_RELEASE';
    phaseWeeksLeft?: number;
    totalPhaseDuration?: number;
    productionCalendar?: ProductionCalendar;
    auditionPerformance?: number;
    productionPerformance?: number;
    promotionalBuzz?: number;
    lastPressWeek?: number;
    lastPressAbsolute?: number;
    weeksCompleted?: number;
    totalDuration?: number;
    skillGains?: Partial<ActorSkills>;
    statGains?: Partial<Stats>;
    writerGains?: Partial<WriterStats>;
    directorGains?: Partial<DirectorStats>;
    agentCommission?: number;
    royaltyPercentage?: number;
    actorRoyaltyPayeeId?:string;
    durationLeft?: number;
    previousBestBidValue?: number;
}

export interface ContractFilm {
    title: string;
    role: RoleType;
    type: ProjectSubtype;
    projectType?: ProjectType;
    weeksOffset: number;
}

export interface UniverseContract {
    universeId: UniverseId;
    characterName: string;
    films: ContractFilm[];
    salaryTotal: number;
    fanTrust: number;
    startWeek: number;
}

export interface AuditionOpportunity {
    id: string;
    roleType: RoleType;
    projectName: string;
    genre: Genre;
    config: { label: string, difficulty: number, energyCost: number, baseIncome: number, expGain: number };
    project: ProjectDetails;
    estimatedIncome: number;
    source: 'CASTING_APP' | 'AGENT' | 'DIRECTOR' | 'DIRECT';
    royaltyPercentage?: number;
    actorRoyaltyPayeeId?:string;
    universeContract?: UniverseContract;
    /** The authored character offer, separate from billing size such as LEAD. */
    characterProfile?: CharacterIdentityProfile;
    characterName?: string;
    /** How the authored character fits this script, separate from the actor's career/typecasting fit. */
    characterStoryFit?: CharacterStoryFit;
    roleFit?: {
        score: number;
        label: 'NATURAL_FIT' | 'STRONG_FIT' | 'STRETCH' | 'AGAINST_TYPE';
        reasons: string[];
    };
    /** Why the market produced this role, derived from recent work rather than stored as permanent state. */
    industryContext?: {
        kind: 'OPEN' | 'MOMENTUM' | 'TYPECAST' | 'RANGE';
        marketRole?: CharacterStoryRole;
        originalRole: CharacterStoryRole;
        demand: number;
        typecastingPressure: number;
        label: string;
        reason: string;
    };
}

export interface NegotiationData {
    opportunity: AuditionOpportunity;
    basePay: number;
    currentOffer: number;
    roundsUsed: number;
    maxRounds: number;
    status: 'PENDING' | 'ACCEPTED' | 'FAILED';
    studioPatience: number;
    hasRoyaltyOption: boolean;
    royaltyPercentage?: number;
    actorRoyaltyPayeeId?:string;
}

export interface SponsorshipValueBasis {
    version: 1;
    source: 'MANAGER' | 'INSTAGRAM_DM';
    audienceBasis: 'OBSERVED_ENGAGEMENT' | 'ESTIMATED_REACH';
    absoluteWeek: number;
    eligiblePeople: number;
    reachablePeople: number;
    qualifiedImpressions: number;
    referenceCpm: number;
    weeklyBuyerBudget: number;
    perDeliverableValue: number;
    estimatedContractValue: number;
}

export interface SponsorshipOffer {
    id: string;
    brandName: string;
    category: SponsorshipCategory;
    weeklyPay: number;
    durationWeeks: number;
    requirements: {
        type: SponsorshipActionType;
        energyCost: number;
        totalRequired: number; // Replaced weekly count with Total Required over contract
        progress: number; // Tasks completed so far
    };
    isExclusive: boolean;
    penalty: number;
    description: string;
    expiresIn?: number;
    weeksCompleted?: number;
    // Quoted once on new offers. Legacy and already signed terms are not repriced.
    valueBasis?: SponsorshipValueBasis;
}

export interface YoutubeCollabOffer {
    id: string;
    creatorId?: string;
    creatorName: string;
    creatorHandle: string;
    creatorAvatar: string;
    conceptTitle: string;
    requiredType: YoutubeVideoType;
    energyCost: number;
    qualityBonus: number;
    bonusViews: number;
    bonusSubscribers: number;
    description: string;
    expiresInWeeks: number;
}

export interface YoutubeBrandDeal {
    valueBasis?: {version:1; qualifiedViews:number; buyerBudget:number};
    id: string;
    brandName: string;
    category: SponsorshipCategory;
    description: string;
    payout: number;
    requiredType: YoutubeVideoType;
    energyCost: number;
    bonusViews: number;
    penalty: number;
    expiresInWeeks: number;
}

export interface YoutubeMusicVideoFeatureOffer {
    id: string;
    artistId: string;
    artistName: string;
    artistHandle: string;
    songTitle: string;
    genre: string;
    description: string;
    appearanceFee: number;
    energyCost: number;
    bonusViews: number;
    followerGain: number;
    fameBoost: number;
    reputationRisk: number;
    expiresInWeeks: number;
}

export interface Festival {
    id: string;
    name: string;
    nameKey?: string;
    weeks: number[]; // Week of the year (1-52)
    prestigeReq: number;
    cost: number;
    description: string;
    descriptionKey?: string;
}

export interface RedCarpetInterview {
    id: string;
    question: string;
    options: {
        text: string;
        style: 'FUNNY' | 'PROFESSIONAL' | 'CONTROVERSIAL';
        impact: number; // Hype impact
    }[];
}

export type ScheduledEventType = 'AWARD_CEREMONY' | 'PREMIERE' | 'PARTY' | 'PRODUCTION_CRISIS' | 'DIRECTOR_DECISION' | 'LIFE_EVENT' | 'LEGAL_HEARING' | 'SCANDAL' | 'UNDERWORLD_OFFER' | 'STOCK_CONTROL'
    /* #75: a new incident on STATUS, answered in the week's popup */
    | 'STREAMING_INCIDENT'
    /* #210: a decision that needs you, answered in the week's popup or on its page */
    | 'STREAMING_DECISION'
    /* #289: a studio making an Original comes back for money */
    | 'ORIGINAL_ISSUE';

export type LocalizedTextVars = Record<string, string | number>;

export interface ProductionCrisisImpactResult {
    updatedPlayer: Player;
    updatedProject: Commitment;
    log: string;
    logKey?: string;
    logVars?: LocalizedTextVars;
}

export interface ProductionCrisisOption {
    label: string;
    labelKey?: string;
    textVars?: LocalizedTextVars;
    isGolden?: boolean;
    impact: (player: Player, project: Commitment) => ProductionCrisisImpactResult;
}

export interface ProductionCrisis {
    id: string;
    title: string;
    titleKey?: string;
    description: string;
    descriptionKey?: string;
    textVars?: LocalizedTextVars;
    options: ProductionCrisisOption[];
}

export interface LegalCase {
    id: string;
    title: string;
    description: string;
    weeksRemaining: number;
    severity: 'LOW' | 'MEDIUM' | 'HIGH';
    evidence: number; // 0-100, higher is worse for player
}

export interface LifeEventOption {
    id?: string;
    label: string;
    labelKey?: string;
    description?: string;
    descriptionKey?: string;
    textVars?: LocalizedTextVars;
    isGolden?: boolean; // Requires Ad
    previewEffects?: EventImpactSignal[];
    impactId?: LifeEventImpactId;
    impactPayload?: MaterializedLifeEventImpactPayload;
    resolutionSeed?: string;
    noEffect?: boolean;
    safeFallback?: LifeEventSafeFallback;
    impact?: (player: Player) => LifeEventImpactResult;
}

export type LifeEventSafeFallbackStat = 'fame' | 'reputation' | 'happiness';

export interface LifeEventSafeFallback {
    statDeltas?: Partial<Record<LifeEventSafeFallbackStat, number>>;
    log?: string;
    logKey?: string;
    logVars?: LocalizedTextVars;
}

export type LifeEventImpactId = 'MATERIALIZED_PATCH_V1';

export interface LifeEventPatchOperation {
    op: 'add' | 'remove' | 'replace';
    path: Array<string | number>;
    value?: unknown;
}

export interface MaterializedLifeEventImpactPayload {
    patches: LifeEventPatchOperation[];
    outcome: Omit<LifeEventImpactResult, 'updatedPlayer'>;
}

export interface EventImpactSignal {
    label: string;
    labelKey?: string;
    textVars?: LocalizedTextVars;
    value: string;
    valueKey?: string;
    tone?: 'positive' | 'negative' | 'neutral';
}

export interface LifeEventImpactResult {
    updatedPlayer: Player;
    log: string;
    logKey?: string;
    logVars?: LocalizedTextVars;
    effects?: EventImpactSignal[];
    feedbackDelay?: number;
    feedbackType?: string;
    resolutionKind?: LifeEventResolutionKind;
    legacyReason?: string;
    fallbackReason?: string;
    fallbackSource?: 'EXPLICIT' | 'STRUCTURED_PREVIEW' | 'NO_CHANGE';
}

export type LifeEventResolutionKind =
    | 'SERIALIZED'
    | 'SERIALIZED_ADAPTER'
    | 'RUNTIME_CALLBACK'
    | 'EXPLICIT_NO_EFFECT'
    | 'LEGACY_RECONSTRUCTED'
    | 'LEGACY_UNRESOLVABLE'
    | 'SAFE_FALLBACK';

export interface LifeEventResolutionReceipt {
    id: string;
    eventId: string;
    optionId: string;
    impactId?: string;
    resolutionSeed?: string;
    resolutionKind: LifeEventResolutionKind;
    resolvedAt: number;
    resolvedAge: number;
    resolvedWeek: number;
}

export interface LifeEvent {
    id: string;
    type: 'LIFE' | 'POLITICS' | 'CRIME' | 'SCANDAL' | 'LEGAL' | 'NETWORKING' | 'CONFLICT' | 'EARLY_LIFE';
    title: string;
    titleKey?: string;
    description: string;
    descriptionKey?: string;
    textVars?: LocalizedTextVars;
    options: LifeEventOption[];
    image?: string;
    category?: string;
    eventSchemaVersion?: number;
}

export interface LegalCase {
    id: string;
    title: string;
    description: string;
    currentHearing: number;
    totalHearings: number;
    nextHearingWeek: number;
    evidenceStrength: number; // 0-100
    playerDefense: number; // 0-100
    status: 'ACTIVE' | 'WON' | 'LOST' | 'SETTLED';
    history: { hearing: number, choice: string }[];
    caseType?: 'STUDIO_NAME_RIGHTS' | string;
    /** #241: a platform's claim against your studio */
    platformClaim?: { kind: 'WALKED_AWAY' | 'MISSED_DEADLINE' | 'FUNDING'; platformId: string; platformName: string; titleName: string; feeBack: number; damages: number };
    studioId?: string;
    claimantName?: string;
    protectedStudioName?: string;
    rebrandedStudioName?: string;
    settlementDemand?: number;
    legalFeePerHearing?: number;
    restorationCost?: number;
}

export interface ScheduledEvent {
    id: string;
    week: number;
    type: ScheduledEventType;
    title: string;
    description?: string;
    data?: any;
}

export interface PendingEvent extends ScheduledEvent {}

export interface YoutubeVideo {
    id: string;
    title: string;
    type: YoutubeVideoType;
    thumbnailColor: string;
    thumbnailMediaId?: string;
    views: number;
    likes: number;
    earnings: number;
    weekUploaded: number;
    yearUploaded?: number; // Added to prevent age calculation bugs across years
    isPlayer: boolean;
    authorName: string;
    qualityScore: number;
    uploadPlan?: YoutubeUploadPlan;
    controversyScore?: number;
    trustImpact?: number;
    weeklyHistory: number[];
    comments: string[];
    sourceArtistId?: string;
    sourceArtistName?: string;
    /** C7 player-selected project promoted by this upload. */
    promotedProjectId?: string;
    /** C7 exact-once promotion attribution record. */
    promotionAttributionId?: string;
    songTitle?: string;
    isMusicVideo?: boolean;
    assetContext?: {
        assetId: string;
        assetName: string;
        assetType: 'Property' | 'Vehicle' | 'Clothing';
        label: string;
        qualityBonus: number;
        viewBoost: number;
    };
    /** C4 presentation-only metadata for a saved NPC industry creator video. */
    industryContext?: {
        videoId: string;
        industryEventId: string;
        mediaStoryId: string;
        personalityId: string;
        institutionId?: string;
        format: IndustryMediaYoutubeFormat;
        claimMode: IndustryMediaClaimMode;
        summary: string;
        confirmedFacts: string;
        interpretation?: string;
        creatorSubscribers: number;
        creatorCredibility: number;
        creatorAvatar: string;
        primaryColor: string;
        secondaryColor: string;
        thumbnailLabel: string;
        thumbnailMotif: string;
        outcome: IndustryMediaYoutubeOutcome;
        responseOutcome?: IndustryMediaResponseOutcome;
        mediaClaimId?: string;
    };
}

export type CreatorPlatform = 'YOUTUBE' | 'INSTAGRAM' | 'X';
export interface CreatorEconomyLedger {
    schemaVersion: 1;
    absoluteWeek: number;
    actions: Record<CreatorPlatform, number>;
    rewardSpent: Record<string, number>;
    publicationKeys: string[];
    fanSpend: number;
}
export interface YoutubeEconomyState {
    schemaVersion: 1;
    paidMembers?: number;
    lifetimeViews: number;
    observedVideoViews: number;
    lastProcessedAbsoluteWeek: number;
    recentWeeks: Array<{week:number;views:number;newSubscribers:number}>;
    recentPublicationKeys: string[];
    merchDemand: number;
}

export interface YoutubeChannel {
    economy?: YoutubeEconomyState;
    handle: string;
    subscribers: number;
    videos: YoutubeVideo[];
    lifetimeEarnings: number;
    isMonetized: boolean;
    bannerColor: string;
    totalChannelViews: number;
    activeCollabs: YoutubeCollabOffer[];
    activeBrandDeals: YoutubeBrandDeal[];
    audienceTrust: number;
    fanMood: number;
    controversy: number;
    membershipsActive: boolean;
    members: number;
    lastLivestreamWeek: number;
    lastMerchDropWeek: number;
    lastMerchResult?: string;
    lastMerchOutcome?: {
        id: string;
        tier: YoutubeMerchTier;
        result: YoutubeMerchResult;
        grossRevenue: number;
        productionCost: number;
        netProfit: number;
        cashAfter: number;
        week: number;
        year: number;
    };
    creatorIdentity: YoutubeCreatorIdentity;
    lastIdentityChangeWeek: number;
}

export interface NewsItem {
    id: string;
    headline: string;
    subtext?: string;
    category: NewsCategory;
    week: number;
    year: number;
    impactLevel: 'LOW' | 'MEDIUM' | 'HIGH';
    projectId?: string;
    universeId?: UniverseId;
    /** B7 shared public-world fact reference. */
    industryEventId?: string;
    /** C1 shared media-story reference. */
    mediaStoryId?: string;
    /** C2 recurring media-institution reference. */
    mediaInstitutionId?: string;
    /** C2 recurring journalist or commentator reference. */
    mediaPersonalityId?: string;
    /** C3 public-discussion lineage. */
    mediaDiscussionId?: string;
    /** C3 player-response lineage. */
    mediaResponseId?: string;
    /** C6 rumour/leak/prediction lineage. */
    mediaClaimId?: string;
    /** Saved player-facing publisher name; legacy items continue to infer a source. */
    sourceName?: string;
    /** Saved player-facing journalist or commentator byline. */
    byline?: string;
    companyId?: string;
    /** #149: a picture in the media store (a campaign's scene) */
    imageMediaId?: string;
}

export interface Message {
    id: string;
    sender: string;
    subject: string;
    text: string;
    type: 'OFFER_ROLE' | 'OFFER_AUDITION' | 'OFFER_SPONSORSHIP' | 'OFFER_NEGOTIATION' | 'OFFER_EVENT' | 'OFFER_OUTSIDE_PRODUCER_INVESTMENT' | 'OFFER_PLATFORM_COMMISSION' | YoutubeMessageType | 'TEXT' | 'SYSTEM' | 'CASTING_FEEDBACK' | 'RIGHTS_REPORT' | 'RIGHTS_NEGOTIATION' | 'STUDIO_ACQUISITION' | 'STUDIO_CONTINUATION' | 'SHAREHOLDER_VOTE';
    data?: AuditionOpportunity | SponsorshipOffer | NegotiationData | ScheduledEvent | YoutubeCollabOffer | YoutubeBrandDeal | YoutubeMusicVideoFeatureOffer | any;
    isRead: boolean;
    weekSent: number;
    expiresIn?: number;
    isExpired?: boolean;
    expiredAtWeek?: number;
    expiredNoticeWeeks?: number;
}

export interface Business {
    id: string;
    name: string;
    type: BusinessType;
    subtype: BusinessSubtype;
    logo: string;
    color: string;
    foundedWeek: number;
    foundedYear?: number;
    foundedAbsoluteWeek?: number;
    balance: number;
    isActive: boolean;
    config: BusinessConfig;
    stats: BusinessStats;
    staff: BusinessStaff[];
    products: BusinessProduct[];
    hiringPool: EmployeeCandidate[];
    lastHiringRefreshWeek: number;
    history: { week: number, year?: number, profit: number }[];
    studioState?: StudioState;
}

export interface Agent {
    id: string;
    name: string;
    description: string;
    descriptionKey?: string;
    annualFee: number;
    commission: number;
    specialty: 'FILM' | 'TV' | 'BALANCED';
    tier: 'ROOKIE' | 'STANDARD' | 'ELITE' | 'LEGEND';
    studioAccess: 'LOW' | 'MID' | 'HIGH';
}

export interface Manager {
    id: string;
    name: string;
    description: string;
    descriptionKey?: string;
    annualFee: number;
    commission: number;
    tier: 'ROOKIE' | 'STANDARD' | 'ELITE';
    sponsorshipPower: number;
}

export interface TeamMember {
    id: string;
    name: string;
    type: 'TRAINER' | 'STYLIST' | 'THERAPIST' | 'PUBLICIST' | 'WELLNESS';
    tier: 'ROOKIE' | 'STANDARD' | 'ELITE' | 'LEGEND';
    weeklyCost: number;
    description: string;
    descriptionKey?: string;
    perks: string;
    perksKey?: string;
}

export interface InstaPost {
    id: string;
    authorId: string;
    authorName: string;
    authorHandle: string;
    authorAvatar: string;
    type: InstaPostType;
    caption: string;
    week: number;
    year: number;
    likes: number;
    comments: number;
    shares?: number;
    saves?: number;
    commentList?: string[];
    engagementScore?: number;
    mood?: 'SUPPORTIVE' | 'MESSY' | 'FASHION' | 'INDUSTRY' | 'ROMANCE' | 'NEUTRAL';
    contentMediaId?: string;
    hasLiked?: boolean;
    hasSaved?: boolean;
    isPlayer: boolean;
    contentImage?: string;
    /** B7 shared public-world fact reference. */
    industryEventId?: string;
    /** C1 shared media-story reference. */
    mediaStoryId?: string;
    /** C2 recurring media-institution reference. */
    mediaInstitutionId?: string;
    /** C2 recurring media-personality reference. */
    mediaPersonalityId?: string;
    /** C4 saved industry creator-video reference. */
    industryYoutubeVideoId?: string;
    /** C5 persistent fandom reference. */
    fandomId?: string;
    /** C5 public-campaign reference. */
    campaignId?: string;
    /** C5 saved campaign-moment reference. */
    campaignMomentId?: string;
    /** C6 rumour/leak/prediction lineage. */
    mediaClaimId?: string;
    companyId?: string;
    projectId?: string;
    /** C7 player-selected project promoted by this post. */
    promotedProjectId?: string;
    /** C7 exact-once promotion attribution record. */
    promotionAttributionId?: string;
}

export interface XPost {
    id: string;
    authorId: string;
    authorName: string;
    authorHandle: string;
    authorAvatar: string;
    content: string;
    timestamp: number;
    likes: number;
    retweets: number;
    replies: number;
    isPlayer: boolean;
    isLiked: boolean;
    isRetweeted: boolean;
    isVerified: boolean;
    postType?: 'CAREER' | 'HOT_TAKE' | 'JOKE' | 'FILM_OPINION' | 'PR_STATEMENT' | 'DRAMA_REPLY' | 'FAN_THANKS' | 'GENERAL';
    replyList?: string[];
    quoteList?: string[];
    controversyScore?: number;
    sentiment?: 'SUPPORTIVE' | 'MESSY' | 'FUNNY' | 'INDUSTRY' | 'NEUTRAL';
    quoteOfId?: string;
    /** B7 shared public-world fact reference. */
    industryEventId?: string;
    /** C1 shared media-story reference. */
    mediaStoryId?: string;
    /** C2 recurring media-institution reference. */
    mediaInstitutionId?: string;
    /** C2 recurring media-personality reference. */
    mediaPersonalityId?: string;
    /** C4 saved industry creator-video reference. */
    industryYoutubeVideoId?: string;
    /** C5 persistent fandom reference. */
    fandomId?: string;
    /** C5 public-campaign reference. */
    campaignId?: string;
    /** C5 saved campaign-moment reference. */
    campaignMomentId?: string;
    /** C3 public-discussion lineage. */
    mediaDiscussionId?: string;
    /** C3 player-response lineage. */
    mediaResponseId?: string;
    /** C6 rumour/leak/prediction lineage. */
    mediaClaimId?: string;
    /** C3 direct-reply source post. */
    replyToId?: string;
    /** Canonical entered week used by C3; legacy timestamp remains presentation-compatible. */
    publishedAbsoluteWeek?: number;
    companyId?: string;
    projectId?: string;
    /** C7 player-selected project promoted by this post. */
    promotedProjectId?: string;
    /** C7 exact-once promotion attribution record. */
    promotionAttributionId?: string;
    /** #149: a picture in the media store (a campaign's scene) */
    contentMediaId?: string;
}

export interface TalentNegotiationState {
    attempts: number;
    cooldownUntilAbsoluteWeek?: number;
    roll: number;
    rejectedOffers: string[];
    actorSnapshot?: Pick<NPCActor, 'tier' | 'stats' | 'traits' | 'isIndependent' | 'prestigeBias' | 'potential' | 'netWorth'>;
}

export interface StudioContract {
    id: string;
    /** Owning production house. Missing on older saves means the parent/HQ studio. */
    studioId?: string;
    npcId: string;
    /** Exact signed actor identity, used only if the live saved profile is missing. */
    actorSnapshot?: NPCActor;
    type: ContractType;
    paymentMode: PaymentMode;
    totalAmount: number;
    maintenanceFee: number;
    installmentsPaid: number;
    totalInstallments: number;
    /** Financial progress is independent of film obligations. Legacy counts migrate without repricing. */
    amountPaid?: number;
    lastPaymentAbsoluteWeek?: number;
    consumedProjectIds?: string[];
    accountingVersion?: 1;
    moviesRemaining: number;
    totalMovies: number;
    startWeek: number;
    status: 'ACTIVE' | 'EXPIRED' | 'TERMINATED';
}

export interface NPCActor {
    id: string;
    name: string;
    handle: string;
    gender: Gender;
    avatar: string;
    tier: NPCTier;
    prestigeBias: NPCPrestige;
    openness: number;
    followers: number;
    netWorth: number;
    occupation: 'ACTOR' | 'DIRECTOR' | 'WRITER' | 'MUSIC_ARTIST' | 'INVESTOR' | 'EXECUTIVE' | CrewOccupation;
    crewRole?: CrewOccupation;
    crewTier?: CrewMarketTier;
    salary?: number;
    specialties?: string[];
    bio: string;
    age?: number;
    forbesCategory?: string;
    stats?: Partial<Stats>;
    traits?: ActorTrait[];
    potential?: number; // 0-100
    isIndependent?: boolean; // If true, harder to sign to multi-movie deals
    contractId?: string; // ID of the active contract with the player's studio
}

export interface NPCState {
    npcId: string;
    isFollowing: boolean;
    isFollowedBy: boolean;
    relationshipScore: number;
    relationshipLevel: string;
    lastInteractionWeek: number;
    hasMet: boolean;
    chatHistory: {
        sender: 'PLAYER'|'NPC';
        text: string;
        timestamp: number;
        tag?: string;
        action?: {
            id: string;
            kind: 'IG_REFERRAL' | 'IG_BRAND_OFFER' | 'IG_RIVALRY';
            status: 'PENDING' | 'ACCEPTED' | 'DECLINED';
            payload?: any;
        };
    }[];
}

export interface DatingMatch {
    id: string;
    name: string;
    age: number;
    gender?: Gender;
    job: string;
    image: string;
    type: 'RANDOM' | 'NPC';
    npcId?: string;
    chemistry: number;
    isPremium: boolean;
    chatHistory?: { sender: 'PLAYER'|'MATCH', text: string; tag?: string }[];
    bio?: string;
    handle?: string;
    netWorth?: number;
    followers?: number;
    prestigeBias?: NPCPrestige;
    prestigeTier?: 'Celebrity' | 'Power Player' | 'Old Money' | 'Industry Royalty' | 'Rising Elite';
    luxeTraits?: string[];
    relationshipIntent?: 'CASUAL' | 'PRIVATE_ROMANCE' | 'POWER_COUPLE' | 'LONG_TERM' | 'DISCREET';
    privacyStyle?: 'LOW_KEY' | 'PUBLIC_FACING' | 'MEDIA_MAGNET';
    compatibility?: number;
    matchReason?: string;
    lastActiveLabel?: string;
    inviteHistory?: { kind: string; mode: 'PRIVATE' | 'PUBLIC'; outcome: 'SUCCESS' | 'REJECTED' }[];
    hasGoneOnDate?: boolean;
    officialStatus?: 'MATCHED' | 'SEEING' | 'COOLDOWN' | 'GHOSTED' | 'DATING';
    officialSinceWeek?: number;
    dateCount?: number;
    intimacyCount?: number;
    scandalHeat?: number;
    lastInteractionAbsolute?: number;
    tinderStage?: 'MATCHED' | 'TALKING' | 'CASUAL' | 'FWB' | 'GHOSTED' | 'DATING';
}

export interface DatingPreferences {
    gender: 'MALE' | 'FEMALE' | 'ALL';
    minAge: number;
    maxAge: number;
}

export interface Stock {
    id: string;
    symbol: string;
    name: string;
    sector: 'TECH' | 'MEDIA' | 'FASHION' | 'BEVERAGE' | 'AUTOMOTIVE';
    price: number;
    outstandingShares?: number;
    publicFloatPercent?: number;
    lastShareIssueWeek?: number;
    /** #185: where its value was measured from: the week, the price, (for a studio's ticker) its studio's value then, and
     *  the shares then (new shares dilute what each is worth) */
    fairAnchor?: { week: number; price: number; value: number; shares?: number };
    volatility: number;
    dividendYield: number;
    relatedBrandName?: string;
    relatedStudioId?: StudioId;
    priceHistory: number[];
    lastDividendPayoutWeek: number;
    /** Absolute game-week markers avoid replay and year-rollover ambiguity. */
    lastMarketProcessedAbsoluteWeek?: number;
    lastDividendPayoutAbsoluteWeek?: number;
    lastDividendSettledAbsoluteWeek?: number;
    lastShareIssueAbsoluteWeek?: number;
}

export type ShareholderInfluenceLevel =
    | 'PASSIVE_INVESTOR'
    | 'SHAREHOLDER_VOTER'
    | 'STRATEGIC_INFLUENCE'
    | 'BOARD_SEAT'
    | 'CONTROLLING_OWNER';

export type ShareholderVoteType =
    | 'DIVIDEND_POLICY'
    | 'SLATE_APPROVAL'
    | 'CEO_CONFIDENCE'
    | 'CAPITAL_RAISE';

export interface ShareholderVote {
    id: string;
    stockId: string;
    stockSymbol: string;
    companyName: string;
    type: ShareholderVoteType;
    title: string;
    summary: string;
    stakes: string[];
    status: 'OPEN' | 'RESOLVED' | 'EXPIRED';
    playerVotingPower: number;
    expectedSupport: number;
    createdWeek: number;
    createdYear: number;
    dueWeek: number;
    dueYear?: number;
    selectedVote?: 'FOR' | 'AGAINST';
    outcomeSummary?: string;
    resolvedWeek?: number;
    resolvedYear?: number;
}

export type StockTakeoverRoute =
    | 'FRIENDLY_TAKEOVER'
    | 'SHAREHOLDER_ALLIANCE'
    | 'HOSTILE_TAKEOVER'
    | 'CONTROL_TRANSFER';

export type StockTakeoverStatus =
    | 'ACTIVE'
    | 'READY_FOR_CONTROL'
    | 'RIVAL_DEFENCE'
    | 'CONTROLLED'
    | 'FAILED';

export interface StockTakeoverCase {
    id: string;
    stockId: string;
    stockSymbol: string;
    companyName: string;
    relatedStudioId?: StudioId;
    route: StockTakeoverRoute;
    status: StockTakeoverStatus;
    ownershipPercent: number;
    alliedSupportPercent: number;
    effectiveControlPercent: number;
    supportScore: number;
    rivalDefenceRisk: number;
    cost: number;
    summary: string;
    createdWeek: number;
    createdYear: number;
    resolvedWeek?: number;
    resolvedYear?: number;
    acquiredBusinessId?: string;
}

export interface PortfolioItem {
    /** Corporate-funded shares remain assets of their funding studio. */
    equityFunding?: Array<{ ownerStudioId: string; shares: number }>;
    stockId: string;
    shares: number;
    averageCost?: number;
    totalInvested?: number;
}

export interface Transaction {
    id: string;
    week: number;
    year: number;
    amount: number;
    category: TransactionCategory;
    description: string;
    cashFlowType?: 'OPERATING' | 'CAPITAL_TRANSFER' | 'FINANCING' | 'ASSET_DISPOSAL';
}

export interface PlayerLoan {
    id: string;
    lenderName: string;
    principal: number;
    originalPrincipal: number;
    annualInterestRate: number;
    weeklyPayment: number;
    termWeeks: number;
    weeksRemaining: number;
    takenWeek: number;
    takenYear: number;
    takenAbsoluteWeek: number;
    missedPayments: number;
    successfulPayments: number;
    status: 'ACTIVE' | 'PAID' | 'DEFAULTED';
}

export interface CreditHistory {
    successfulPayments: number;
    missedPayments: number;
    defaults: number;
    totalBorrowed: number;
    totalRepaid: number;
    lastLoanAbsoluteWeek?: number;
    lastManualPaymentAbsoluteWeek?: number;
}

export interface YearlyFinance {
    year: number;
    totalIncome: number;
    totalExpenses: number;
    incomeByCategory: Record<TransactionCategory, number>;
}

export interface IndustryProject {
    releaseCountryIds?: string[];
    /** Committed geography for newly released NPC films; missing legacy geography keeps its prior defaults. */
    releaseRegionIds?: BoxOfficeRegionId[];
    cinema?: CinemaProjectMarker;
    cinemaCast?: CastMember[];
    id: string;
    title: string;
    genre: Genre;
    originalLanguageId?: string;
    mediaType?: ProjectType;
    targetAudience?: TargetAudience;
    studioId: StudioId;
    budgetTier: BudgetTier;
    quality: number;
    rating?: number;
    boxOffice: number;
    year: number;
    weekReleased: number;
    leadActorId: string;
    leadActorName: string;
    directorId?: string;
    directorName: string;
    writerId?: string | null;
    writerName?: string;
    /** Market-born films are canonical after signing but award-eligible only after a public premiere. */
    marketOpportunityId?: string;
    marketAcquiredAtAbsoluteWeek?: number;
    marketPremiereAtAbsoluteWeek?: number | null;
    marketBuyerPlatformId?: string | null;
    reviews: string;
    awardProfile?: {
        leadPerformance: number;
        directing: number;
        screenplay: number;
        cinematography: number;
        picture: number;
        originalScore: number;
        originalSong: number;
        campaign: number;
    };
    universeId?: UniverseId;
    isFamous?: boolean;
    /** @deprecated Legacy single-platform projection. `streamingWindows` is canonical. */
    streamingPlatformId?: PlatformId;
    /** @deprecated Legacy single-platform projection. `streamingWindows` is canonical. */
    platformRelationship?: 'ORIGINAL_COMMISSIONER' | 'LICENSEE' | 'OWNED_STUDIO' | 'CATALOGUE_RIGHTSHOLDER';
    physicalProducerStudioId?: StudioId;
    platformContentSource?: PlatformAiContentSource;
    platformContentPlanId?: string;
    /** Stable B5 lineage for AI-studio projects materialized by the temporary legacy bridge. */
    studioAiSlateCommitmentId?: string;
    industryContentFingerprintId?: string;
    releaseStrategy?: ReleaseStrategy;
    /** Every platform window is retained so non-exclusive licences can coexist. */
    streamingWindows?: PlatformAiProjectStreamingWindow[];
    /** Latest explicit performance observation; settlement remains the weekly economy's responsibility. */
    streamingPerformance?: PlatformAiStreamingPerformance;
    cinemaExposure?: CinemaExposureRecord;
}

export interface UniverseCharacter {
    id?: string;
    name: string;
    actorId: string;
    actorName: string;
    status: 'ACTIVE' | 'RECAST' | 'RETIRED';
    fanApproval: number;
    characterId?: string;
    roleType?: RoleType;
    storyFunction?: CharacterStoryFunction;
    storyRole?: CharacterStoryRole;
    abilityType?: CharacterAbilityType;
    nature?: CharacterNature;
    identitySource?: CharacterIdentitySource;
    firstAppearanceTitle?: string;
    latestAppearanceTitle?: string;
    appearances?: number;
    description?: string;
    fame?: number;
    appeal?: number;
    type?: string;
}

export interface UniverseSaga {
    id: string;
    name: string;
    phases: {
        id: string;
        name: string;
        number: number;
    }[];
}

export type UniverseStatus = 'ACTIVE' | 'RETIRED';

export interface UniverseLifecycleEvent {
    id: string;
    type: 'RETIRED' | 'REBOOTED';
    year: number;
    week: number;
    label: string;
}

export interface Universe {
    id: UniverseId;
    name: string;
    description?: string;
    studioId: StudioId;
    /** Canonical owner metadata for studio- and platform-originated universes. */
    ownerCompanyId?: string;
    ownerCompanyKind?: IndustryCompanyKind;
    /** Stable private-intelligence lineage; WorldState.universes remains authoritative. */
    blueprintId?: string;
    originFingerprintId?: string;
    currentPhase: UniversePhase | string;
    saga: number | string;
    currentSagaName?: string;
    currentPhaseName?: string;
    sagas?: UniverseSaga[];
    momentum: number;
    brandPower: number;
    marketShare: number;
    color: string;
    roster: UniverseCharacter[];
    slate: ProjectDetails[];
    products?: BusinessProduct[];
    stats?: {
        weeklyRevenue: number;
        lifetimeRevenue: number;
    };
    weeksUntilNextPhase: number;
    status?: UniverseStatus;
    retiredAt?: {
        year: number;
        week: number;
    };
    lastRebootAt?: {
        year: number;
        week: number;
    };
    rebootCount?: number;
    lifecycleHistory?: UniverseLifecycleEvent[];
}

export interface MusicArtistWorldState {
    artistId: string;
    artistName: string;
    genre: string;
    rank: number;
    momentum: number;
    followers: number;
    followersLastWeek?: number;
    weeklyFollowerGain?: number;
    socialGrowthPct?: number;
    youtubeViews?: number;
    peakRank?: number;
    chartMovement?: number;
    scandalHeat?: number;
    rivalryHeat?: number;
    lastReleaseWeek?: number;
    lastReleaseYear?: number;
    lastScandalWeek?: number;
    lastScandalYear?: number;
    currentSingle?: string;
    rivalArtistId?: string;
}

export interface MusicChartEntry {
    artistId: string;
    artistName: string;
    songTitle: string;
    genre: string;
    score: number;
    week: number;
    year: number;
    previousRank?: number;
    currentRank?: number;
    movement?: number;
}

export type MusicReleaseKind = 'SINGLE' | 'VIDEO' | 'REMIX' | 'EP' | 'ALBUM';

export interface MusicReleaseRecord {
    id: string;
    artistId: string;
    artistName: string;
    songTitle: string;
    genre: string;
    kind: MusicReleaseKind;
    score: number;
    week: number;
    year: number;
    previousRank?: number;
    currentRank?: number;
    movement?: number;
    followerGain: number;
    socialGrowthPct: number;
    youtubeViews: number;
}

export interface MusicRivalryRecord {
    id: string;
    artistIds: string[];
    artistNames: string[];
    reason: string;
    heat: number;
    startedWeek: number;
    startedYear: number;
    lastEventWeek: number;
    lastEventYear: number;
    status: 'ACTIVE' | 'COOLING' | 'ENDED';
}

export interface MusicScandalRecord {
    id: string;
    artistId: string;
    artistName: string;
    headline: string;
    severity: 'LOW' | 'MEDIUM' | 'HIGH';
    week: number;
    year: number;
    momentumHit: number;
    followerLoss: number;
}

export type MusicCultureMomentType =
    | 'FANBASE_WAR'
    | 'SONG_BEATS_SONG'
    | 'ARTIST_BREAKOUT'
    | 'SOUNDTRACK_TREND'
    | 'CONTROVERSIAL_CAMPAIGN'
    | 'SONG_BIGGER_THAN_MOVIE';

export interface MusicCultureMomentRecord {
    id: string;
    type: MusicCultureMomentType;
    headline: string;
    description: string;
    artistIds: string[];
    artistNames: string[];
    songTitle?: string;
    projectTitle?: string;
    heat: number;
    week: number;
    year: number;
    impactLevel: 'LOW' | 'MEDIUM' | 'HIGH';
}

export interface MusicIndustryState {
    artists: Record<string, MusicArtistWorldState>;
    generatedArtists?: MusicArtist[];
    chart: MusicChartEntry[];
    recentReleases?: MusicReleaseRecord[];
    rivalries?: MusicRivalryRecord[];
    scandals?: MusicScandalRecord[];
    cultureMoments?: MusicCultureMomentRecord[];
    lastProcessedWeek?: number;
    history: string[];
}

export interface AwardHistoryEntry {
    year: number;
    type: AwardType;
    winners: {
        category: string;
        winnerName: string;
        projectName: string;
        /** Stable identity lets later systems observe awards without title matching. */
        projectId?: string;
        /** 22 Nov 2026: the winning NPC's id (performer, director, writer, crew), so credits reach the right person. */
        personId?: string;
        isPlayer: boolean;
    }[];
    /** 21 Nov 2026 (heir careers): a season from an earlier generation. Its `year` is that generation's age, so it
        must never stand for (or block) a season of the heir's own, whose age restarted. */
    inherited?: boolean;
}

export type IndustryTalentBookingRole = 'ACTOR' | 'DIRECTOR' | 'WRITER';
export type IndustryTalentBookingOwner = 'PLAYER_COMMITMENT' | 'INDUSTRY_PRODUCTION';
export type IndustryTalentBookingStatus = 'BOOKED' | 'CANCELLED' | 'RELEASED';

export interface IndustryTalentBooking {
    id: string;
    npcId: string;
    role: IndustryTalentBookingRole;
    projectId: string;
    projectOwner: IndustryTalentBookingOwner;
    producerStudioId: StudioId;
    commissioningPlatformId?: PlatformId;
    startAbsoluteWeek: number;
    endAbsoluteWeek: number;
    status: IndustryTalentBookingStatus;
    cancelledAtAbsoluteWeek?: number;
    releasedAtAbsoluteWeek?: number;
}

export type IndustryProductionStatus =
    | 'PLANNED'
    | 'PRE_PRODUCTION'
    | 'PRODUCTION'
    | 'POST_PRODUCTION'
    | 'DELIVERED'
    | 'AWAITING_RELEASE'
    | 'TURNAROUND'
    | 'RELEASED'
    | 'ON_HOLD'
    | 'CANCELLED';

export type IndustryProductionSource = 'PLATFORM_COMMISSION' | 'STUDIO_INDEPENDENT';
export type StudioAiProductionMilestone = 'PRE_PRODUCTION_START' | 'PRODUCTION_START' | 'POST_PRODUCTION_START' | 'DELIVERY';
export type StudioAiProductionCheckpoint = 'PRODUCTION_START' | 'PRODUCTION_35' | 'PRODUCTION_70' | 'POST_PRODUCTION_START';
export type StudioAiProductionProblemType = 'DELAY' | 'OVERRUN' | 'QUALITY_LOSS' | 'TALENT_ISSUE' | 'FINANCING_HOLD' | 'POST_PRODUCTION_DIFFICULTY';
export type StudioAiProductionRecovery = 'NONE' | 'CONTINGENCY_SPEND' | 'SCHEDULE_EXTENSION' | 'SCOPE_REDUCTION' | 'QUALITY_PROTECTION' | 'RELEASE_DELAY' | 'FINANCING_HOLD' | 'TURNAROUND' | 'CANCEL';
export type StudioAiReleaseMode = 'LIMITED_THEATRICAL' | 'WIDE_THEATRICAL' | 'EVENT_THEATRICAL' | 'PRESTIGE_THEATRICAL' | 'STREAMING_ONLY' | 'THEATRICAL_THEN_STREAMING' | 'HOLD' | 'TURNAROUND';

export interface StudioAiProductionProblem {
    id: string;
    checkpoint: StudioAiProductionCheckpoint;
    type: StudioAiProductionProblemType;
    severity: number;
    occurredAtAbsoluteWeek: number;
    delayWeeks: number;
    overrunMillions: number;
    qualityImpact: number;
    response: StudioAiProductionRecovery;
    responseAppliedAtAbsoluteWeek: number | null;
}

export interface StudioAiProductionTalent {
    leadActorId: string;
    leadActorName: string;
    directorId: string;
    directorName: string;
    packageScore: number;
    estimatedCostMillions: number;
    writerId?: string;
    writerName?: string;
    upfrontFeesMillions?: { actor: number; director: number; writer: number };
    talentParticipation?: TalentParticipationPackage;
}

export interface StudioAiFinalQuality {
    creativeQuality: number;
    executionQuality: number;
    commercialPotential: number;
    prestigePotential: number;
    downsideRisk: number;
}

export interface StudioAiCommercialResult {
    cinemaSettlement?: 'WEEKLY_PENDING' | 'WEEKLY_CLOSED';
    releasedAtAbsoluteWeek: number;
    theatricalGrossMillions: number;
    streamingValueMillions: number;
    studioReceiptsMillions: number;
    productionSpendMillions: number;
    marketingSpendMillions: number;
    netResultMillions: number;
    rating: number;
    outcome: 'HIT' | 'SOLID' | 'FLOP';
}

export interface StudioAiProductionRecord {
    schemaVersion: 1;
    source: 'STUDIO_INDEPENDENT';
    slateCommitmentId: string;
    fingerprintId: string;
    /** Immutable creative input retained after bounded planning history evicts the source fingerprint. */
    fingerprintSnapshot?: IndustryContentFingerprint;
    originalProducerStudioId?: StudioId;
    controllerAtLastProgression: StudioAiController;
    selectedReleaseMode: StudioAiReleaseMode | null;
    publicReleaseStrategy: ReleaseStrategy | null;
    releasePlannedAtAbsoluteWeek?: number;
    plannedReleaseAbsoluteWeek?: number;
    releaseBlockedReason?: 'MISSING_STREAMING_RIGHTS' | 'INSUFFICIENT_MARKETING' | 'RELEASE_CAPACITY' | 'NONE';
    talentSelected: boolean;
    talent: StudioAiProductionTalent | null;
    finalQuality: StudioAiFinalQuality | null;
    result: StudioAiCommercialResult | null;
    problems: StudioAiProductionProblem[];
    paidMilestoneIds?: StudioAiProductionMilestone[];
    processedKeys: string[];
    holdStartedAtAbsoluteWeek?: number | null;
    nextReviewAbsoluteWeek?: number | null;
    lastProgressedAbsoluteWeek: number;
    /** 18 Nov 2026 (rival learning): the cinema forecast it was greenlit on */
    underwriting?: StudioAiUnderwriting;
}

export interface IndustryProductionCommitment {
    id: string;
    canonicalProjectId: string;
    title: string;
    projectType: ProjectType;
    genre: Genre;
    producerStudioId: StudioId;
    commissioningPlatformId?: PlatformId;
    platformContentPlanId?: string;
    source?: IndustryProductionSource;
    status: IndustryProductionStatus;
    productionCalendar: ProductionCalendar;
    budgetMillions: number;
    paidMillions: number;
    talentBookingIds: string[];
    writerSource: 'IN_HOUSE_TEAM' | 'NPC_WRITER';
    writerId: string | null;
    writerName: string;
    writerSkill: number;
    /** Deterministic execution metadata for AI-commissioned productions. */
    aiExecution?: PlatformAiProductionRecord;
    /** B6 deterministic execution metadata for independent AI-studio productions. */
    studioAiExecution?: StudioAiProductionRecord;
    studioAiSlateCommitmentId?: string;
    industryContentFingerprintId?: string;
    universeId?: UniverseId;
    createdAtAbsoluteWeek: number;
    updatedAtAbsoluteWeek: number;
    /** Exactly-once B7 boundary between compact rival AI and detailed player workflow. */
    playerHandoff?: {
        schemaVersion: 1;
        playerCommitmentId: string;
        materializedAtAbsoluteWeek: number;
        lastPlayerControlledAbsoluteWeek: number;
        dematerializedAtAbsoluteWeek: number | null;
    };
}

export const INDUSTRY_INTELLIGENCE_SCHEMA_VERSION = 1 as const;

export type IndustryCompanyKind = 'PRODUCTION_STUDIO' | 'STREAMING_PLATFORM';
export type IndustryDecisionLane = 'CONTENT_STRATEGY' | 'PRODUCTION_REVIEW' | 'RELEASE_REVIEW' | 'FINANCE_REVIEW' | 'MARKET_EXPANSION' | 'CAPABILITY_GROWTH';
export type IndustryCapabilityDimension = 'DEVELOPMENT' | 'CREATIVE' | 'PRODUCTION' | 'FINANCE' | 'MARKETING_DISCOVERY' | 'DISTRIBUTION_MARKET' | 'NEGOTIATION' | 'TALENT_RELATIONSHIP' | 'TECHNOLOGY' | 'CATALOGUE' | 'LOCALIZATION';
export type IndustryIntelligenceProposalStatus = 'SHADOW' | 'PROPOSED' | 'ACCEPTED' | 'REJECTED' | 'EXECUTED' | 'EXPIRED' | 'SUPERSEDED';
export type IndustryIntelligenceReasonCode =
    | 'STRATEGIC_NEED'
    | 'AUDIENCE_OPPORTUNITY'
    | 'CAPABILITY_GAP'
    | 'COMPETITIVE_PRESSURE'
    | 'RELATIONSHIP_VALUE'
    | 'FINANCIAL_PRESSURE'
    | 'CAPACITY_PRESSURE'
    | 'FATIGUE_PRESSURE'
    | 'PLAYER_CONTROLLED'
    | 'TERMINAL_COMPANY'
    | 'INSUFFICIENT_RUNWAY'
    | 'INSUFFICIENT_CAPACITY'
    | 'SPENDING_RESTRICTED'
    | 'MISSING_CAPABILITY'
    | 'RIGHTS_CONFLICT'
    | 'DUPLICATE_COMMITMENT'
    | 'NO_ELIGIBLE_OPTION';

export interface IndustryIntelligenceScore {
    total: number;
    need: number;
    strategyFit: number;
    expectedUpside: number;
    relationshipValue: number;
    competitiveValue: number;
    financialRisk: number;
    capacityPressure: number;
    fatigue: number;
    executionRisk: number;
}

export interface IndustryIntelligenceLearningSample {
    id: string;
    evidenceId: string;
    absoluteWeek: number;
    lane: IndustryDecisionLane;
    outcomeScore: number;
    capabilityDelta: number;
    momentumDelta: number;
}

export interface IndustryIntelligenceLearningState {
    averageOutcomeByLane: Partial<Record<IndustryDecisionLane, number>>;
    capabilityProgress: Partial<Record<IndustryCapabilityDimension, number>>;
    repetitionFatigue: number;
    franchiseFatigue: number;
    samples: IndustryIntelligenceLearningSample[];
    processedEvidenceIds: string[];
}

export interface IndustryIntelligenceProposal {
    id: string;
    idempotencyKey: string;
    companyId: string;
    companyKind: IndustryCompanyKind;
    lane: IndustryDecisionLane;
    decisionCycle: number;
    absoluteWeek: number;
    actionFamily: string;
    optionId: string;
    urgency: number;
    confidence: number;
    expectedExposureMillions: number;
    affordabilityCeilingMillions: number;
    score: IndustryIntelligenceScore;
    reasonCodes: IndustryIntelligenceReasonCode[];
    uncertaintyKey: string;
    /** B3 winner consumed by later canonical activation phases. */
    contentFingerprintId?: string;
    status: IndustryIntelligenceProposalStatus;
    nextReviewAbsoluteWeek: number;
}

export type IndustryIntelligenceShadowDivergence =
    | 'MATCH'
    | 'ACT_VS_HOLD'
    | 'ACTION_FAMILY_DIFFERENCE'
    | 'EXPOSURE_BAND_DIFFERENCE'
    | 'TIMING_DIFFERENCE'
    | 'ELIGIBILITY_DIFFERENCE'
    | 'NO_AUTHORITATIVE_OBSERVATION';

export interface IndustryIntelligenceShadowComparison {
    id: string;
    idempotencyKey: string;
    companyId: string;
    lane: IndustryDecisionLane;
    absoluteWeek: number;
    proposalId: string;
    shadowActionFamily: string;
    authoritativeActionFamily: string | null;
    divergence: IndustryIntelligenceShadowDivergence;
}

export type IndustryContentFormat = 'MOVIE' | 'SERIES' | 'LIMITED_SERIES';
export type IndustryContentSourceIntent =
    | 'ORIGINAL'
    | 'INTERNAL_DEVELOPMENT'
    | 'PLATFORM_ORIGINAL'
    | 'INDIVIDUAL_COMMISSION'
    | 'LICENSED_WORK'
    | 'ACQUIRED_IP'
    | 'SEQUEL'
    | 'PREQUEL'
    | 'REBOOT'
    | 'SPIN_OFF'
    | 'UNIVERSE_ENTRY'
    | 'UNIVERSE_CROSSOVER'
    | 'UNIVERSE_EVENT'
    | 'INHERITED';
export type IndustryContentRelationship =
    | 'STANDALONE'
    | 'SEQUEL'
    | 'PREQUEL'
    | 'REBOOT'
    | 'SPIN_OFF'
    | 'UNIVERSE_ENTRY'
    | 'UNIVERSE_CROSSOVER'
    | 'UNIVERSE_EVENT'
    | 'FOUND_UNIVERSE';
export type IndustryContentLifecycle = 'SELECTED' | 'COMMITTED' | 'PUBLIC' | 'MATERIALIZED' | 'ABANDONED' | 'CANCELLED';
export type IndustryContentReleasePath = 'THEATRICAL_FIRST' | 'STREAMING_FIRST' | 'HYBRID' | 'LIMITED_EVENT';
export type IndustryUniverseBlueprintLifecycle = 'PLANNED' | 'EMERGING' | 'ACTIVE' | 'PAUSED' | 'RETIRED' | 'FAILED' | 'MATERIALIZED';

export interface IndustryBudgetSuitability {
    minimumMillions: number;
    idealLowMillions: number;
    idealHighMillions: number;
    ambitiousMaximumMillions: number;
}

export interface IndustryContentFingerprint {
    id: string;
    seed: string;
    ownerCompanyId: string;
    ownerCompanyKind: IndustryCompanyKind;
    format: IndustryContentFormat;
    primaryGenre: Genre;
    secondaryGenre?: Genre;
    subgenre: string;
    tone: string;
    theme: string;
    setting: string;
    period: string;
    targetAudience: string;
    originalLanguage: string;
    priorityMarket: string;
    commercialIntent: number;
    prestigeIntent: number;
    creativeRisk: number;
    starPowerTarget: number;
    /** New unsigned NPC movie scope; old fingerprints/cast contracts remain unmarked. */
    cinemaScopeVersion?: 1;
    releasePath: IndustryContentReleasePath;
    sourceIntent: IndustryContentSourceIntent;
    relationship: IndustryContentRelationship;
    budgetSuitability: IndustryBudgetSuitability;
    noveltySignature: string;
    noveltyScore: number;
    createdAtAbsoluteWeek: number;
    decisionCycle: number;
    lifecycle: IndustryContentLifecycle;
    sourceRightId?: string;
    relatedFingerprintId?: string;
    universeBlueprintId?: string;
    canonicalProjectId?: string;
    canonicalUniverseId?: UniverseId;
}

export interface IndustryUniverseBlueprint {
    id: string;
    seed: string;
    ownerCompanyId: string;
    ownerCompanyKind: IndustryCompanyKind;
    anchorFingerprintId: string;
    coreWorldSignature: string;
    creativePillars: string[];
    supportedFormats: IndustryContentFormat[];
    branchFamilies: string[];
    currentSagaLabel: string;
    currentPhaseLabel: string;
    plannedCadenceWeeks: number;
    financialScale: number;
    crossoverPotential: number;
    confidence: number;
    momentum: number;
    fatigue: number;
    lifecycle: IndustryUniverseBlueprintLifecycle;
    createdAtAbsoluteWeek: number;
    updatedAtAbsoluteWeek: number;
    canonicalUniverseId?: UniverseId;
}

export interface IndustryContentIntelligenceState {
    selectedFingerprints: IndustryContentFingerprint[];
    universeBlueprints: IndustryUniverseBlueprint[];
    recentNoveltySignatures: string[];
    materializationKeys: string[];
}

export interface IndustryIntelligenceState {
    schemaVersion: typeof INDUSTRY_INTELLIGENCE_SCHEMA_VERSION;
    companyId: string;
    companyKind: IndustryCompanyKind;
    seed: string;
    lastProcessedAbsoluteWeek: number;
    nextDueAbsoluteWeek: Record<IndustryDecisionLane, number | null>;
    decisionCycleByLane: Record<IndustryDecisionLane, number>;
    momentum: number;
    learning: IndustryIntelligenceLearningState;
    proposals: IndustryIntelligenceProposal[];
    shadowComparisons: IndustryIntelligenceShadowComparison[];
    processedKeys: string[];
    content: IndustryContentIntelligenceState;
    /** Streaming-only B4 execution ledger; absent for studio shadow intelligence. */
    platformMigration?: PlatformIntelligenceMigrationState;
}

export type PlatformAiController = 'AI' | 'PLAYER';
export type PlatformIntelligenceIntentRoute =
    | 'COMMISSION_ORIGINAL'
    | 'LICENSE_TITLE'
    | 'ACQUIRE_CATALOGUE'
    | 'TRANSFER_OWNED_TITLE'
    | 'RESEARCH_TECHNOLOGY'
    | 'RESEARCH_LOCALIZATION'
    | 'ENTER_MARKET'
    | 'LOCALIZE_COMMITTED_CONTENT'
    | 'HOLD';
export type PlatformIntelligenceOutcomeStatus = 'EXECUTED' | 'REJECTED' | 'HELD';

export interface PlatformIntelligenceOutcome {
    id: string;
    proposalId: string;
    proposalKey: string;
    intentRoute: PlatformIntelligenceIntentRoute;
    status: PlatformIntelligenceOutcomeStatus;
    absoluteWeek: number;
    reason: string;
    canonicalReferenceIds: string[];
}

export interface PlatformIntelligenceMigrationState {
    schemaVersion: 1;
    activatedAtAbsoluteWeek: number;
    legacyPlanningRetiredAtAbsoluteWeek: number;
    processedProposalKeys: string[];
    outcomes: PlatformIntelligenceOutcome[];
}
export type PlatformAiCompanyStatus = 'ACTIVE' | 'DISTRESSED' | 'RESTRUCTURING' | 'DORMANT';
export type PlatformAiContentSource = 'COMMISSIONED_ORIGINAL' | 'LICENSED_RELEASED_TITLE' | 'OWNED_STUDIO_TRANSFER' | 'CATALOGUE_ACQUISITION';
export type PlatformAiPlanStatus = 'SCOUTED' | 'BRIEF' | 'PRODUCER_SELECTED' | 'GREENLIT' | 'IN_PRODUCTION' | 'NEGOTIATING' | 'CONTRACTED' | 'RIGHTS_READY' | 'DELIVERED' | 'LOCALIZED' | 'SCHEDULED' | 'RELEASED' | 'ON_HOLD' | 'CANCELLED' | 'SOLD';
export type PlatformAiStreamingWindow = 'ORIGINAL_STREAMING_PREMIERE' | 'POST_THEATRICAL_WINDOW' | 'CATALOGUE_WINDOW' | 'OWNED_STUDIO_STREAMING_WINDOW';
export type PlatformAiLocalizationLevel = 'NONE' | 'SUBTITLES' | 'DUBS_AND_SUBTITLES';
export type PlatformAiReleasePattern =
    | 'MOVIE_SINGLE_PREMIERE'
    | 'SERIES_FULL_SEASON'
    | 'SERIES_WEEKLY'
    | 'SERIES_SPLIT_VOLUME';

export interface PlatformAiStreamingPerformance {
    calculatedAtAbsoluteWeek: number;
    /** Unique viewers in millions. */
    viewsMillions: number;
    /** Forecast subscriber movement in millions; Phase 5 applies any settlement. */
    subscriberImpactMillions: number;
    /** Optional at legacy-save and test-fixture boundaries; Phase 6 calculators always materialize it. */
    acquiredSubscribersMillions?: number;
    retainedSubscribersMillions?: number;
    churnedSubscribersMillions?: number;
    /** Bounded change to a 0-100 engagement index, expressed in points. */
    engagementIndexDelta: number;
    /** Bounded contribution used by catalogue projection and future planning. */
    catalogueStrengthDelta?: number;
    commercialScore: number;
    prestigeScore: number;
    localizationSupportMultiplier: number;
    outcome: 'FLOP' | 'SOLID' | 'HIT';
    regionalResults?: PlatformAiRegionalStreamingPerformance[];
    seed: string;
}

export interface PlatformAiRegionalStreamingPerformance {
    countryId: string;
    localizationState: 'NATIVE_OR_COMPATIBLE' | 'DUBBED' | 'SUBTITLED' | 'UNLOCALIZED';
    reachMultiplier: number;
    appreciationMultiplier: number;
    completionMultiplier: number;
    viewsMillions: number;
    commercialScore: number;
    subscriberImpactMillions: number;
}

export interface PlatformAiProjectStreamingWindow {
    id: string;
    platformId: string;
    platformContentPlanId: string;
    rightsContractId: string | null;
    contentSource: PlatformAiContentSource;
    platformRelationship: 'ORIGINAL_COMMISSIONER' | 'LICENSEE' | 'OWNED_STUDIO' | 'CATALOGUE_RIGHTSHOLDER';
    countryIds: string[];
    startsAtAbsoluteWeek: number;
    expiresAtAbsoluteWeek: number;
    exclusivity: StreamingLicenseExclusivity;
    localizationLevel: PlatformAiLocalizationLevel;
    releasePattern: PlatformAiReleasePattern;
    installmentAbsoluteWeeks: number[];
    performance: PlatformAiStreamingPerformance;
}

export interface PlatformAiReleaseEntry {
    id: string;
    sourceProjectId: string | null;
    canonicalProjectId: string;
    rightsContractId: string | null;
    premiereAtAbsoluteWeek: number;
    localizationReadyAtAbsoluteWeek: number;
    countryIds: string[];
    releasePattern: PlatformAiReleasePattern;
    installmentAbsoluteWeeks: number[];
    status: 'SCHEDULED' | 'RELEASED';
    releasedAtAbsoluteWeek: number | null;
    streamingWindowId: string | null;
}

export type PlatformAiReleaseReadinessBlocker =
    | 'PRODUCTION_NOT_DELIVERED'
    | 'SOURCE_NOT_FOUND'
    | 'RIGHTS_NOT_ACTIVE'
    | 'RIGHTS_NOT_COVERED'
    | 'COUNTRY_NOT_ACTIVE'
    | 'LOCALIZATION_INSUFFICIENT'
    | 'LOCALIZATION_NOT_READY'
    | 'RELEASE_CAPACITY_EXCEEDED'
    | 'ROLLOUT_OUTSIDE_RIGHTS_WINDOW';

export type PlatformAiPremiereSelectionReason =
    | 'EARLY_AVAILABILITY'
    | 'RIGHTS_EXPIRY_URGENCY'
    | 'LOW_CONGESTION'
    | 'AVOID_SELF_CANNIBALIZATION'
    | 'AWARDS_POSITIONING';

/** Persisted explanation of the canonical evidence used to approve a streaming schedule. */
export interface PlatformAiReleaseReadinessSnapshot {
    evaluatedAtAbsoluteWeek: number;
    premiereAtAbsoluteWeek: number;
    latestRequiredAbsoluteWeek: number;
    ready: boolean;
    blockers: PlatformAiReleaseReadinessBlocker[];
    canonicalProjectIds: string[];
    rightsContractIds: string[];
    countryIds: string[];
    localizationReadyAtAbsoluteWeek: number;
    scheduledTitleCount: number;
    releaseCapacity: number;
    selectionScore: number | null;
    selectionReasons: PlatformAiPremiereSelectionReason[];
}

export interface PlatformAiCompetence {
    strategy: number;
    creative: number;
    production: number;
    commercial: number;
    prestige: number;
    finance: number;
    technology: number;
    negotiation: number;
}

export type PlatformAiCompanyScale = 'REGIONAL' | 'GROWTH' | 'MATURE' | 'GLOBAL';
export type PlatformAiLocalizationMode = 'SUBTITLE' | 'DUB';

export interface PlatformAiOperatingEfficiencyPolicy {
    recurringOperationsCostMultiplier: number;
    researchCostMultiplier: number;
    installationCostMultiplier: number;
    marketEntryCostMultiplier: number;
    localizationCostMultiplier: number;
    leadTimeMultiplier: number;
    localizationThroughputMultiplier: number;
    localPartnershipEligible: boolean;
}

export interface PlatformAiEfficiencySnapshot {
    controller: 'AI' | 'PLAYER';
    policyVersion: number;
    kind: 'RESEARCH' | 'INSTALLATION' | 'MARKET_ENTRY' | 'LOCALIZATION';
    costMultiplier: number;
    leadTimeMultiplier: number;
    standardCostMillions: number;
    appliedCostMillions: number;
    savingMillions: number;
    standardLeadWeeks: number;
    appliedLeadWeeks: number;
}

export interface PlatformAiRecurringEfficiencySnapshot {
    controller: 'AI' | 'PLAYER';
    policyVersion: number;
    costMultiplier: number;
    standardEligibleCostMillions: number;
    appliedEligibleCostMillions: number;
    savingMillions: number;
}

export interface PlatformAiLanguageCapability {
    languageId: string;
    subtitleLevel: 0 | 1 | 2 | 3;
    dubbingLevel: 0 | 1 | 2 | 3;
    source: 'HISTORICAL_PROFILE' | 'LANGUAGE_PACKAGE' | 'PLAYER_HANDOFF';
    sourceReferenceId: string;
    activatedAtAbsoluteWeek: number;
}

export interface PlatformAiCapabilities {
    activeCountryIds: string[];
    technologyLevels: Record<StreamingTechnologyBranch, number>;
    subtitleCoveragePercent: number;
    dubCoveragePercent: number;
}

export interface PlatformAiResearchItem {
    id: string;
    idempotencyKey: string;
    researchDefinitionId: string;
    technologyDefinitionId: string;
    branch: StreamingTechnologyCampusBranch;
    targetLevel: number;
    buildMode: StreamingTechnologyBuildMode;
    stage: StreamingResearchLifecycleStage;
    ipStrategy: StreamingResearchIpStrategy;
    researchCostMillions: number;
    ipCostMillions: number;
    installationCostMillions: number;
    researchWeeklyOperatingCostMillions: number;
    licenseWeeklyCostMillions: number;
    /** Live technology operating cost, charged only after installation reaches OPERATING. */
    technologyWeeklyOperatingCostMillions?: number;
    efficiencySnapshot?: PlatformAiEfficiencySnapshot | null;
    installationEfficiencySnapshot?: PlatformAiEfficiencySnapshot | null;
    researchWeeks: number;
    prototypeWeeks: number;
    testWeeks: number;
    installationWeeks: number;
    startedAtAbsoluteWeek: number;
    stageStartedAtAbsoluteWeek: number;
    stageReadyAtAbsoluteWeek: number;
    completedAtAbsoluteWeek: number | null;
    lastProcessedAbsoluteWeek: number;
}

export type PlatformAiExpenseClass = 'CONTRACTUAL' | 'LOCALIZATION' | 'DISCRETIONARY';

export interface PlatformAiHeldObligation {
    expenseClass: PlatformAiExpenseClass;
    amountMillions: number;
    status: 'ON_HOLD';
}

export interface PlatformAiPendingOneTimeObligation {
    /** Stable idempotency key supplied by the owning system or derived from week and category. */
    id: string;
    category: PlatformAiExpenseClass;
    amountMillions: number;
    createdWeek: number;
    status: 'HELD' | 'SETTLED';
    settledWeek: number | null;
}

export type PlatformAiRightsRenewalStatus = 'PENDING_PAYMENT' | 'PAYMENT_SETTLED' | 'CONTRACTED';

/** Persisted before payment so renewal replay cannot duplicate either cash or rights. */
export interface PlatformAiRightsRenewalRecord {
    /** Stable id derived from the previous licence and the next non-overlapping start week. */
    id: string;
    platformId: PlatformId;
    previousLicenseId: string;
    sourceProjectId: string;
    platformContentPlanId: string;
    nextStartsAtAbsoluteWeek: number;
    durationWeeks: number;
    minimumGuaranteeMillions: number;
    /** Stable id consumed by the existing one-time economy settlement. */
    obligationId: string;
    status: PlatformAiRightsRenewalStatus;
    /** Written only when the economy changes this renewal's obligation from HELD to SETTLED. */
    paymentSettledAtAbsoluteWeek: number | null;
    renewalLicenseId: string | null;
    createdAtAbsoluteWeek: number;
    activatedAtAbsoluteWeek: number | null;
}

export interface PlatformAiAudienceSettlement {
    /** Stable key derived from streaming-window, canonical-project, and content-plan identity. */
    id: string;
    streamingWindowId: string;
    projectId: string;
    planId: string;
    subscriberImpactMillions: number;
    acquiredSubscribersMillions?: number;
    retainedSubscribersMillions?: number;
    churnedSubscribersMillions?: number;
    engagementIndexDelta?: number;
    catalogueStrengthDelta?: number;
    status: 'PENDING' | 'SETTLED';
    createdAtAbsoluteWeek: number;
    settledAtAbsoluteWeek: number | null;
}

export interface PlatformAiAudienceHealth {
    engagementIndex: number;
    catalogueStrengthIndex: number;
    acquiredSubscribersMillions: number;
    retainedSubscribersMillions: number;
    churnedSubscribersMillions: number;
}

export interface PlatformAiWorldEconomyFeedback {
    asOfAbsoluteWeek: number;
    endingPaidAccounts: number;
    viewingAccounts: number;
    hoursViewed: number;
    weeklyRevenue: number;
    weeklyOperatingResult: number;
    audienceMomentum: number;
    churnPressure: number;
    viewingDepth: number;
    unmetDemandPressure: number;
    strongestCountryId: string | null;
}

export type PlatformAiLocalizationJobStatus = 'WAITING_FOR_FUNDS' | 'IN_PROGRESS' | 'READY' | 'CANCELLED';

/** A paid, immutable localization promise for one canonical content plan. */
export interface PlatformAiLocalizationJob {
    id: string;
    platformId: PlatformId;
    contentPlanId: string;
    projectId: string;
    countryIds: string[];
    level: PlatformAiLocalizationLevel;
    languageId: string;
    mode: PlatformAiLocalizationMode;
    capabilityTierAtPlanning: 1 | 2 | 3;
    qualityForecast: number;
    efficiencySnapshot: PlatformAiEfficiencySnapshot | null;
    quoteVersion: 0 | 1;
    legacyObligationId?: string | null;
    contentOperationsLevelAtPlanning: number;
    costMillions: number;
    leadWeeks: number;
    obligationId: string;
    status: PlatformAiLocalizationJobStatus;
    createdAtAbsoluteWeek: number;
    startedAtAbsoluteWeek: number | null;
    readyAtAbsoluteWeek: number | null;
    cancelledAtAbsoluteWeek: number | null;
}

export interface StreamingLocalizationPromise {
    sourceProjectId?: string | null;
    languageId: string;
    mode: PlatformAiLocalizationMode;
    countryIds: string[];
    capabilityTierAtPromise: 1 | 2 | 3;
    mandatory: boolean;
}

export interface PlatformAiProductionRecord {
    standardDurationWeeks: number;
    effectiveDurationWeeks: number;
    qualityForecast: number;
    executionRoll: number;
    delayRoll: number;
    overrunRoll: number;
    failureRoll: number;
    delayWeeks: number;
    overrunMillions: number;
    leadActorId: string | null;
    leadActorName: string | null;
    directorId: string | null;
    directorName: string | null;
    writerId: string | null;
    writerName: string | null;
    finalQuality: number | null;
    failureDecision: 'NONE' | 'ADD_CONTINGENCY' | 'DELAY_RELEASE' | 'REPLACE_TALENT' | 'REDUCE_MARKETING' | 'SELL_OR_COPRODUCE' | 'CANCEL';
    failureResponse: 'NONE' | 'PENDING' | 'CONTINGENCY_TRANSFERRED' | 'MARKETING_TRANSFERRED' | 'SCHEDULE_EXTENDED' | 'ON_HOLD';
    failureResponseAmountMillions: number;
    failureResponseAppliedAtAbsoluteWeek: number | null;
    paidMilestoneIds: Array<'COMMISSIONING' | 'PROGRESS_35' | 'PROGRESS_70' | 'DELIVERY'>;
    controllerAtLastProgression: PlatformAiController;
    lastProgressedAbsoluteWeek: number;
    holdReason: 'INSUFFICIENT_CASH' | 'SCHEDULE_CONFLICT' | 'FAILURE_RESPONSE_UNAVAILABLE' | 'TALENT_DECEASED' | null;
}

export type PlatformAiProductionEscrowStatus = 'UNFUNDED' | 'FUNDED' | 'SETTLED';

/** Persisted proof that production reserves were actually removed from platform cash. */
export interface PlatformAiProductionEscrow {
    status: PlatformAiProductionEscrowStatus;
    fundingId: string | null;
    /** Original funded campaign value retained for release and award scoring. */
    marketingCampaignMillions: number;
    marketingBalanceMillions: number;
    contingencyBalanceMillions: number;
    fundedAtAbsoluteWeek: number | null;
    settledAtAbsoluteWeek: number | null;
    settlementReason: 'RELEASED' | 'CANCELLED' | null;
}

export interface PlatformAiCommissioningLifecycle {
    status: 'PENDING' | 'COMMISSIONED' | 'CANCELLED';
    attemptCount: number;
    lastAttemptAtAbsoluteWeek: number | null;
    deadlineAtAbsoluteWeek: number;
    lastFailureReason: string | null;
    /** The initial five-percent commitment remains refundable until commissioning succeeds. */
    depositEscrowMillions: number;
    depositRefundedAtAbsoluteWeek: number | null;
}

export interface PlatformAiContentPlan {
    id: string;
    platformId: PlatformId;
    controllerAtCommitment: PlatformAiController;
    source: PlatformAiContentSource;
    status: PlatformAiPlanStatus;
    title: string;
    projectType: ProjectType;
    genre: Genre;
    targetAudience: TargetAudience;
    sourceProjectIds: string[];
    rightsContractIds: string[];
    cataloguePackageId: string | null;
    commissionId: string | null;
    sourceStudioId: StudioId | null;
    streamingWindow: PlatformAiStreamingWindow;
    localizationLevel: PlatformAiLocalizationLevel;
    localizationRequirements?: StreamingLocalizationPromise[];
    releaseCountryIds: string[];
    minimumGuaranteeMillions: number;
    rightsCostMillions: number;
    productionFundingMillions: number;
    paidSpendMillions: number;
    marketingReserveMillions: number;
    contingencyMillions: number;
    /** Optional only at the raw-save boundary; schema normalization always materializes it. */
    productionEscrow?: PlatformAiProductionEscrow;
    /** Optional only for legacy saves and fixtures; new original briefs persist the lifecycle. */
    commissioningLifecycle?: PlatformAiCommissioningLifecycle | null;
    committedAtAbsoluteWeek: number | null;
    rightsReadyAtAbsoluteWeek: number | null;
    localizationReadyAtAbsoluteWeek: number | null;
    premiereAtAbsoluteWeek: number | null;
    releasePattern: PlatformAiReleasePattern | null;
    releaseEntries: PlatformAiReleaseEntry[];
    /** Optional only at raw-save/fixture boundaries; scheduled plans persist this readiness proof. */
    releaseReadiness?: PlatformAiReleaseReadinessSnapshot | null;
    scheduledAtAbsoluteWeek: number | null;
    releasedAtAbsoluteWeek: number | null;
    industryProductionId: string | null;
    /** First week a production milestone remained unfundable after considering escrow. */
    productionHoldStartedAtAbsoluteWeek?: number | null;
    forecast: { strategic: number; creative: number; commercial: number; prestige: number; risk: number };
}

export interface PlatformAiReleaseMemory {
    projectId: string;
    releasedAtAbsoluteWeek: number;
    genre: Genre;
    targetAudience: TargetAudience;
    leadActorId: string | null;
    directorId: string | null;
    quality: number;
    commercialScore: number;
    prestigeScore: number;
    subscriberImpactMillions: number;
    outcome: PlatformAiStreamingPerformance['outcome'];
    awardWins: number;
    observedAwardKeys: string[];
    regionalResults?: PlatformAiRegionalStreamingPerformance[];
    localizationLevel?: PlatformAiLocalizationLevel;
    releasePattern?: PlatformAiReleasePattern | null;
    productionDelayWeeks?: number;
}

export interface PlatformAiRegionalReleaseBelief {
    releases: number;
    averageCommercialScore: number;
    averageSubscriberImpact: number;
}

export interface PlatformAiLocalizationBelief {
    releases: number;
    averageCommercialScore: number;
    averageReachMultiplier: number;
}

export interface PlatformAiTalentPairBelief {
    releases: number;
    averageCommercialScore: number;
    averagePrestigeScore: number;
}

export interface PlatformAiReleasePatternBelief {
    releases: number;
    averageCommercialScore: number;
    averageEngagementDelta: number;
}

export interface PlatformAiProductionOutcomeMemory {
    observedProductions: number;
    deliveredProductions: number;
    delayedProductions: number;
    cancelledProductions: number;
    averageDelayWeeks: number;
    observedProductionIds: string[];
}

export interface PlatformAiFinanceSnapshot {
    contractRoyaltyStatements?:NonNullable<OwnedStreamingWeeklyOperations['contractRoyaltyStatements']>;
    absoluteWeek: number;
    openingCashMillions: number;
    subscriptionRevenueMillions: number;
    advertisingRevenueMillions: number;
    transactionRevenueMillions?: number;
    sponsorshipRevenueMillions?: number;
    communityRevenueMillions?: number;
    commercialOperatingCostMillions?: number;
    verifiedContractIncomeMillions: number;
    rescueIncomeMillions: number;
    /** Portion of a parent rescue applied directly to principal before cash is replenished. */
    rescueDebtReductionMillions: number;
    externalInvestmentIncomeMillions: number;
    externalInvestmentDebtReductionMillions: number;
    externalInvestmentArrearsReductionMillions: number;
    revenueMillions: number;
    deliveryCostMillions: number;
    baseOperationsCostMillions: number;
    marketOperatingCostMillions: number;
    marketPolicyCostMillions: number;
    partnerRevenueShareCostMillions: number;
    administrationCostMillions: number;
    recurringEfficiency: PlatformAiRecurringEfficiencySnapshot;
    /** Exact current-week PLATFORM_TRADE seller allocations; durable authority is mirrored in the buyer decision ledger. */
    platformTradeRoyaltyAllocations?: PlatformAiTradeRoyaltyAllocation[];
    /** Cumulative direct-store backend in full currency, separate from canonical non-store settlements. */
    storeRoyaltyAccruals?: Array<{contractId: string; accrued: number; paid: number}>;
    operatingCostMillions: number;
    contentCostMillions: number;
    researchCostMillions: number;
    technologyCostMillions: number;
    localizationCostMillions: number;
    contractualCostAccruedMillions: number;
    contractualCostMillions: number;
    localizationCostAccruedMillions: number;
    discretionaryCostAccruedMillions: number;
    discretionaryCostMillions: number;
    heldObligations: PlatformAiHeldObligation[];
    /** Recurring mandatory cost accrued before any cash shortfall is financed. */
    mandatoryCostAccruedMillions: number;
    /** Mandatory cost actually settled from cash in the exact reconciliation. */
    mandatoryCostMillions: number;
    settledObligationAccruedMillions: number;
    settledObligationCostMillions: number;
    financingCostAccruedMillions: number;
    financingCostMillions: number;
    unfundedMandatoryCostMillions: number;
    unfundedSettledObligationCostMillions: number;
    unfundedFinancingCostMillions: number;
    operatingNetCashFlowMillions: number;
    debtIncurredMillions: number;
    reserveAllocationMillions: number;
    allocations: PlatformAiReserveAllocation[];
    netCashFlowMillions: number;
    closingCashMillions: number;
    closingDebtMillions: number;
    reserveTargetMillions: number;
    reserveCoverageWeeks: number;
    lossRunwayWeeks: number | null;
    /** Backward-compatible alias for lossRunwayWeeks. */
    runwayWeeks: number | null;
}

export interface PlatformAiTradeRoyaltyAllocation {
    contractId: string;
    sellerPlatformId: string;
    amountMillions: number;
}

export type PlatformAiReserveAllocationType =
    | 'APPROVED_CONTENT'
    | 'APPROVED_RESEARCH'
    | 'DEBT_REDUCTION'
    | 'SHAREHOLDER_DISTRIBUTION';

export interface PlatformAiReserveAllocation {
    type: PlatformAiReserveAllocationType;
    amountMillions: number;
    referenceId: string | null;
}

export type PlatformAiDistressAction =
    | 'FREEZE_GREENLIGHTS'
    | 'PAUSE_RESEARCH'
    | 'HOLD_COMMISSION'
    | 'LICENSE_CATALOGUE'
    | 'WITHDRAW_REGION'
    | 'RESTRUCTURE'
    | 'PARENT_RESCUE'
    | 'EXTERNAL_RECAPITALIZATION'
    | 'BANKRUPTCY_ADMINISTRATION'
    | 'DORMANT'
    | 'DORMANT_RELAUNCH';

export type PlatformAiDistressEpisodeStatus =
    | 'ACTIVE'
    | 'MONITORING_RESTRUCTURE'
    | 'MONITORING_RESCUE'
    | 'MONITORING_RECAPITALIZATION'
    | 'ADMINISTRATION'
    | 'RECOVERED'
    | 'DORMANT';

export type PlatformAiDistressStageOutcome = 'PENDING' | 'APPLIED' | 'UNAVAILABLE' | 'FAILED';

export interface PlatformAiDistressStageResult {
    stage: PlatformAiDistressAction;
    outcome: PlatformAiDistressStageOutcome;
    enteredAtAbsoluteWeek: number;
    resolvedAtAbsoluteWeek: number | null;
    reason: string;
    referenceId: string | null;
}

/** Authoritative persisted distress progression. Decision history is presentation only. */
export interface PlatformAiDistressEpisode {
    id: string;
    platformId: PlatformId;
    status: PlatformAiDistressEpisodeStatus;
    startedAtAbsoluteWeek: number;
    completedAtAbsoluteWeek: number | null;
    currentStageIndex: number;
    lastAdvancedAtAbsoluteWeek: number;
    stageResults: PlatformAiDistressStageResult[];
}

export type PlatformAiCatalogueDistressDealStatus = 'PENDING_PAYMENT' | 'TRANSFERRED' | 'CANCELLED';
export type PlatformAiCataloguePaymentDisposition =
    | 'HELD'
    | 'CAPTURED'
    | 'REFUNDED'
    | 'VOIDED'
    | 'INVALID_EVIDENCE';

/** World-level ledger for a cross-platform distress catalogue licence. */
export interface PlatformAiCatalogueDistressDeal {
    id: string;
    episodeId: string;
    sellerPlatformId: PlatformId;
    buyerPlatformId: PlatformId;
    sourceProjectId: string;
    sellerEntitlementId: string;
    /** Canonical parent grant for a sublicense; null when the seller owns the original. */
    sourceContractId: string | null;
    sellerEntitlementExpiresAtAbsoluteWeek: number;
    territory: StreamingLicenseTerritory;
    /** Exact immutable buyer-market scope negotiated at queue time. */
    countryIds: string[];
    windowType: StreamingRightsWindowType;
    priceMillions: number;
    buyerObligationId: string;
    buyerPlanId: string;
    buyerContractId: string;
    durationWeeks: number;
    startsAtAbsoluteWeek: number;
    expiresAtAbsoluteWeek: number;
    status: PlatformAiCatalogueDistressDealStatus;
    paymentDisposition: PlatformAiCataloguePaymentDisposition;
    createdAtAbsoluteWeek: number;
    paymentSettledAtAbsoluteWeek: number | null;
    refundedAtAbsoluteWeek: number | null;
    refundedAmountMillions: number;
    transferredAtAbsoluteWeek: number | null;
    cancelledAtAbsoluteWeek: number | null;
    cancellationReason: string | null;
}

export interface PlatformAiDecisionRecord {
    id: string;
    absoluteWeek: number;
    type: string;
    summary: string;
    reason: string;
    cashImpactMillions: number;
    action?: PlatformAiDistressAction | PlatformAiReserveAllocationType;
}

export type PlatformAiExternalCommitmentStatus = 'PENDING_PAYMENT' | 'SETTLED';

/** Canonical payment record for a Platform Wars action that already executed in the market. */
export interface PlatformAiExternalCommitment {
    /** Stable canonical identifier. Equal to the matching one-time obligation identifier. */
    id: string;
    moveId: string;
    obligationId: string;
    platformId: PlatformId;
    moveType: StreamingRivalMoveType;
    /** Immutable tariff table used when the move was created. */
    pricingVersion: number;
    outcome: 'SUCCESS' | 'MISFIRED';
    costMillions: number;
    createdAtAbsoluteWeek: number;
    status: PlatformAiExternalCommitmentStatus;
    settledAtAbsoluteWeek: number | null;
}

export type PlatformAiExternalRecapitalizationStatus =
    | 'OFFERED'
    | 'DECLINED'
    | 'SETTLED'
    | 'FAILED';

export interface PlatformAiSpendingRestrictions {
    source: 'NONE' | 'RESTRUCTURE' | 'PARENT_RESCUE' | 'EXTERNAL_RECAPITALIZATION' | 'ADMINISTRATION';
    blocksNewBids: boolean;
    blocksNewGreenlights: boolean;
    blocksNewResearch: boolean;
    blocksExpansion: boolean;
    expiresAtAbsoluteWeek: number | null;
}

export interface PlatformAiExternalRecapitalization {
    id: string;
    idempotencyKey: string;
    episodeId: string;
    platformId: PlatformId;
    status: PlatformAiExternalRecapitalizationStatus;
    investorArchetype: 'PRIVATE_EQUITY' | 'MEDIA_GROUP' | 'TECH_GROUP' | 'TELECOM_GROUP' | 'SOVEREIGN_FUND';
    offeredMillions: number;
    settledMillions: number;
    arrearsReductionMillions: number;
    debtReductionMillions: number;
    cashRemainderMillions: number;
    dilutionPercent: number;
    autonomyPenalty: number;
    valuationConfidenceMultiplier: number;
    offeredAtAbsoluteWeek: number;
    settledAtAbsoluteWeek: number | null;
    cooldownUntilAbsoluteWeek: number | null;
    reason: string;
}

export interface PlatformAiAdministrationState {
    enteredAtAbsoluteWeek: number;
    episodeId: string;
    outcome: 'PENDING' | 'ACQUISITION_AVAILABLE' | 'REGIONAL_DOWNSIZE' | 'DORMANT';
    resolvedAtAbsoluteWeek: number | null;
    referenceId: string | null;
}

export interface PlatformAiLaunchMarketingCampaign {
    id: string;
    absoluteWeek: number;
    countryIds: string[];
    objective: StreamingLaunchMarketingObjective;
    timeline: StreamingLaunchMarketingTimeline;
    budgetCeilingMillions: number;
    weeklyScheduleMillions: number[];
    accruedSpendMillions: number;
    lastProcessedAbsoluteWeek: number | null;
    status: 'ACTIVE' | 'COMPLETE';
    likelyPaidAccounts: number;
    likelyConcurrentStreams: number;
    awarenessLift: number;
    forecastSignature: string;
}

export const PLATFORM_AI_RUNTIME_SCHEMA_VERSION = 12 as const;

export interface PlatformAiRuntimeState {
    schemaVersion: typeof PLATFORM_AI_RUNTIME_SCHEMA_VERSION;
    profileId: PlatformId;
    operatingProfileVersion: number;
    /** First canonical week AI operating advantages were converted to player-standard future terms. */
    playerAcquisitionHandoffAtAbsoluteWeek: number | null;
    competence: PlatformAiCompetence;
    effectiveCompetenceDelta: number;
    lastProcessedAbsoluteWeek: number;
    nextPlanningAbsoluteWeek: number;
    strategyCycle: number;
    status: PlatformAiCompanyStatus;
    capabilities: PlatformAiCapabilities;
    languageCapabilities: PlatformAiLanguageCapability[];
    researchQueue: PlatformAiResearchItem[];
    marketOperations: OwnedStreamingMarketOperation[];
    slate: PlatformAiContentPlan[];
    rightsContracts: OwnedStreamingCatalogLicense[];
    talentBookingRefs: string[];
    releaseMemory: PlatformAiReleaseMemory[];
    genreMemory: Partial<Record<Genre, { releases: number; averageQuality: number; averageCommercialScore: number }>>;
    audienceMemory: Partial<Record<TargetAudience, { releases: number; averageCommercialScore: number; averageSubscriberImpact: number }>>;
    regionalMemory: Record<string, PlatformAiRegionalReleaseBelief>;
    localizationMemory: Partial<Record<PlatformAiLocalizationLevel, PlatformAiLocalizationBelief>>;
    talentPairMemory: Record<string, PlatformAiTalentPairBelief>;
    releasePatternMemory: Partial<Record<PlatformAiReleasePattern, PlatformAiReleasePatternBelief>>;
    productionOutcomeMemory: PlatformAiProductionOutcomeMemory;
    financeHistory: PlatformAiFinanceSnapshot[];
    /** Durable all-mode royalty totals; independent of compacted finance/decision histories. */
    royaltyAccruals?: Record<string,{accrued:number;paid:number;lastReceiptAbsoluteWeek:number}>;
    royaltySellerPaidThrough?: Record<string,number>;
    decisionHistory: PlatformAiDecisionRecord[];
    launchMarketingHistory: PlatformAiLaunchMarketingCampaign[];
    /** #152: its campaigns through the campaign engine (titles, universes, the service), and what they built */
    campaignBook?: CampaignBook;
    distressEpisodes: PlatformAiDistressEpisode[];
    externalRecapitalizations: PlatformAiExternalRecapitalization[];
    administration: PlatformAiAdministrationState | null;
    spendingRestrictions: PlatformAiSpendingRestrictions;
    externalCommitments: PlatformAiExternalCommitment[];
    pendingOneTimeObligations: PlatformAiPendingOneTimeObligation[];
    localizationJobs: PlatformAiLocalizationJob[];
    rightsRenewals: PlatformAiRightsRenewalRecord[];
    pendingAudienceSettlements: PlatformAiAudienceSettlement[];
    audienceHealth: PlatformAiAudienceHealth;
    worldEconomyFeedback?: PlatformAiWorldEconomyFeedback;
    debtMillions: number;
    lastRescueAbsoluteWeek: number | null;
    rescueCount: number;
    standaloneValuationBillions: number;
    healthyOperatingWeeks: number;
    restructuringStartedAtAbsoluteWeek: number | null;
    restructuringFailedAtAbsoluteWeek: number | null;
    restructuringInterestRateMultiplier: number;
    debtInterestRateAnnualPercent: number;
    outstandingApprovedContentMillions?: number;
    outstandingApprovedResearchMillions?: number;
    intelligence?: IndustryIntelligenceState;
}

export interface PlatformState {
    id: PlatformId;
    name: string;
    subscribers: number; // in millions
    valuation: number; // in billions
    reputation: number; // 0-100
    cashReserve: number; // in millions
    recentHits: number;
    color: string;
    churnRate: 'FAST' | 'MEDIUM' | 'SLOW';
    ai?: PlatformAiRuntimeState;
}

export interface NPCStudioState {
    listedValuationAdjustment?: { version: 1; originalValuationBillions: number; firstAdjustedAbsoluteWeek: number; ceilingBillions: number };
    id: StudioId;
    name: string;
    valuation: number; // in billions
    reputation: number; // 0-100
    cashReserve: number; // in millions
    recentHits: number;
    archetype: string;
    projectsReleased?: number;
    hits?: number;
    flops?: number;
    slateMomentum?: number;
    lastReleaseTitle?: string;
    lastReleaseWeek?: number;
    lastReleaseYear?: number;
    lifetimeBoxOffice?: number;
    lifetimeProfit?: number;
    ownerNpcId?: string;
    ownerName?: string;
    isNpcVenture?: boolean;
    ai?: StudioAiRuntimeState;
}

export const STUDIO_AI_RUNTIME_SCHEMA_VERSION = 1 as const;

export type StudioAiController = 'AI' | 'PLAYER';
export type StudioAiCompanyStatus = 'ACTIVE' | 'DISTRESSED' | 'RESTRUCTURING' | 'DORMANT' | 'SOLD_MERGED' | 'CLOSED';
export type StudioAiOrigin = 'ESTABLISHED' | 'REGIONAL' | 'GENERATED' | 'PLATFORM_OWNED' | 'PLAYER_FOUNDED';
export type StudioAiStrategy = 'BALANCED' | 'PRESTIGE' | 'COMMERCIAL' | 'FRANCHISE' | 'GENRE_SPECIALIST' | 'CREATOR_LED';
export type StudioAiLaunchClass = 'ESTABLISHED_MAJOR' | 'ESTABLISHED_LABEL' | 'BOOTSTRAPPED_BOUTIQUE' | 'FOUNDER_BACKED' | 'INVESTOR_BACKED' | 'BREAKOUT_COMPANY' | 'STRATEGIC_SPINOUT' | 'MAJOR_CHALLENGER';

export interface StudioAiCompetence {
    development: number;
    creative: number;
    finance: number;
    production: number;
    marketing: number;
    distribution: number;
    negotiation: number;
    talentRelations: number;
}

export interface StudioAiProfile {
    strategy: StudioAiStrategy;
    launchClass: StudioAiLaunchClass;
    riskTolerance: number;
    budgetAppetite: number;
    creativePatience: number;
    franchiseDependence: number;
    prestigeAmbition: number;
    financialDiscipline: number;
}

export interface StudioAiFinanceState {
    debtPrincipalMillions: number;
    weeklyOperatingCostMillions: number;
    committedSpendMillions: number;
    runwayWeeks: number;
    consecutiveLossWeeks: number;
    restructuringStartedAtAbsoluteWeek: number | null;
    /** 18 Nov 2026: the studio's loans from the Bank (loanLogic.ts), in dollars, the same shape as the player's. */
    loans?: PlayerLoan[];
    /** 18 Nov 2026: the studio's record with the Bank (same fields as the player's credit history). */
    credit?: StudioBankCreditHistory;
}

export interface StudioBankCreditHistory {
    successfulPayments: number;
    missedPayments: number;
    defaults: number;
    totalBorrowed: number;
    totalRepaid?: number;
    lastLoanAbsoluteWeek?: number;
}

export interface StudioAiCapacityState {
    developmentSlots: number;
    productionSlots: number;
    releaseSlotsPerQuarter: number;
    committedDevelopmentSlots: number;
    committedProductionSlots: number;
}

export type StudioAiSlateStatus = 'DEVELOPING' | 'REWRITE' | 'ON_HOLD' | 'GREENLIT' | 'HANDED_OFF' | 'TURNAROUND' | 'ABANDONED' | 'CANCELLED';
export type StudioAiSlateSource = 'INDEPENDENT' | 'COMMISSION';

export interface StudioAiSlateScores {
    creative: number;
    commercial: number;
    prestige: number;
    execution: number;
    financialRisk: number;
    greenlightConfidence: number;
}

export interface StudioAiSlateCommitment {
    id: string;
    proposalId: string;
    proposalKey: string;
    fingerprintId: string;
    source: StudioAiSlateSource;
    industryProductionId?: string;
    commissioningPlatformId?: PlatformId;
    status: StudioAiSlateStatus;
    createdAtAbsoluteWeek: number;
    updatedAtAbsoluteWeek: number;
    nextReviewAbsoluteWeek: number | null;
    developmentSpendMillions: number;
    rewriteCount: number;
    proposedBudgetMillions: number;
    proposalSnapshot?: {
        confidence: number;
        affordabilityCeilingMillions: number;
        score: IndustryIntelligenceScore;
        uncertaintyKey: string;
    };
    greenlightBudgetMillions?: number;
    greenlitAtAbsoluteWeek?: number;
    scores?: StudioAiSlateScores;
    legacyReleaseConsumedAtAbsoluteWeek?: number;
    /** 18 Nov 2026 (rival learning): the studio's cinema forecast for the greenlit budget */
    underwriting?: StudioAiUnderwriting;
}

/** 18 Nov 2026 (rival learning): what the studio's market forecast said a movie would bring back from paid cinema
 *  admissions (producer receipts, no streaming), for the budget it greenlit. */
export interface StudioAiUnderwriting {
    absoluteWeek: number;
    productionMillions: number;
    campaignMillions: number;
    /** the market model's own figure, before the studio's experience is applied */
    marketForecastReceiptsMillions: number;
    /** what the studio expected after its experience (equal to the market figure when it had none) */
    expectedReceiptsMillions: number;
}

/** 18 Nov 2026 (rival learning): one finished release the studio remembers: what it cost, what came back and, for a
 *  movie planned on the cinema forecast, what that forecast said. */
export interface StudioAiReleaseLesson {
    productionId: string;
    /** the week its result was known: the cinema run closed, or the release settled */
    absoluteWeek: number;
    format: IndustryContentFormat;
    budgetTier: BudgetTier;
    /** production, campaign, talent backend and cinema booking: everything it paid to make and release it */
    costMillions: number;
    /** what the release brought back to the studio (producer receipts, or a signed streaming deal's guarantee) */
    receiptsMillions: number;
    /** the cinema forecast it was greenlit on; only on a movie that had one */
    marketForecastReceiptsMillions?: number;
    outcome: 'HIT' | 'SOLID' | 'FLOP';
}

export interface StudioAiSlateState {
    schemaVersion: 1;
    activatedAtAbsoluteWeek: number;
    legacyProjectOriginRetiredAtAbsoluteWeek: number;
    commitments: StudioAiSlateCommitment[];
    processedProposalKeys: string[];
    processedReviewKeys: string[];
}

export type StudioAiLedgerCategory = 'CATALOGUE_OPERATIONS' | 'DEVELOPMENT' | 'REWRITE' | 'PRODUCTION' | 'RELEASE_MARKETING' | 'RIGHTS_INCOME' | 'TALENT_BACKEND' | 'TURNAROUND' | 'OPERATING_COST' | 'DEBT_SERVICE' | 'PROJECT_OUTCOME' | 'SHORTFALL_BORROWING' | 'OWNERSHIP_HANDOFF';

export interface StudioAiLedgerEntry {
    id: string;
    absoluteWeek: number;
    category: StudioAiLedgerCategory;
    amountMillions: number;
    balanceAfterMillions: number;
    description: string;
}

export interface StudioAiEventRecord {
    id: string;
    absoluteWeek: number;
    type: 'MIGRATED' | 'STATUS_CHANGED' | 'OWNERSHIP_CHANGED' | 'VENTURE_SYNCED' | 'BANK';
    summary: string;
    /** 18 Nov 2026: what happened at the Bank (a loan taken, turned down, paid off, missed, defaulted, or a comeback). */
    bank?: StudioAiBankEvent;
}

export interface StudioAiBankEvent {
    kind: 'TAKEN' | 'REJECTED' | 'PAID_OFF' | 'MISSED' | 'DEFAULTED' | 'COMEBACK';
    amountDollars: number;
    lenderName: string;
    reason?: 'BILLS' | 'PRODUCTION';
    projectTitle?: string;
    early?: boolean;
}

export interface StudioAiDecisionRecord {
    id: string;
    absoluteWeek: number;
    type: 'FOUNDATION_WEEK' | 'OWNERSHIP_HANDOFF';
    summary: string;
}

export interface StudioAiRuntimeState {
    schemaVersion: typeof STUDIO_AI_RUNTIME_SCHEMA_VERSION;
    studioId: StudioId;
    origin: StudioAiOrigin;
    controller: StudioAiController;
    status: StudioAiCompanyStatus;
    seed: string;
    profile: StudioAiProfile;
    competence: StudioAiCompetence;
    finance: StudioAiFinanceState;
    capacity: StudioAiCapacityState;
    ledger: StudioAiLedgerEntry[];
    decisions: StudioAiDecisionRecord[];
    events: StudioAiEventRecord[];
    /** Temporary compatibility payload while the older venture scheduler is retired in B2-B5. */
    legacyVenture?: NpcVentureState;
    migrationKeys: string[];
    handoffKeys: string[];
    lastProcessedAbsoluteWeek: number;
    intelligence?: IndustryIntelligenceState;
    /** B5 compact private development and greenlight slate. */
    slate?: StudioAiSlateState;
    /** 18 Nov 2026 (rival learning): its most recent finished cinema runs, forecast against what came back */
    lessons?: StudioAiReleaseLesson[];
}

export type NpcVentureArchetype = 'PRESTIGE_LABEL' | 'COMMERCIAL_STUDIO' | 'GENRE_HOUSE' | 'CREATOR_MEDIA' | 'AWARDS_BOUTIQUE';
export type NpcVentureStatus = 'ACTIVE' | 'CLOSED';

export interface NpcVentureProjectHistory {
    id: string;
    title: string;
    week: number;
    year: number;
    budgetTier: BudgetTier;
    quality: number;
    revenue: number;
    profit: number;
    outcome: 'HIT' | 'SOLID' | 'FLOP';
}

export interface NpcVentureState {
    id: string;
    name: string;
    ownerNpcId: string;
    ownerName: string;
    archetype: NpcVentureArchetype;
    status: NpcVentureStatus;
    valuation: number; // in billions
    cashReserve: number; // in millions
    hype: number;
    reputation: number;
    creativeQuality: number;
    risk: number;
    foundedWeek: number;
    foundedYear: number;
    lastProjectWeek: number;
    nextProjectWeek: number;
    projectsReleased: number;
    hits: number;
    flops: number;
    history: NpcVentureProjectHistory[];
    closureReason?: string;
}

export type WorldPopulationRegionId =
    | 'NORTH_AMERICA'
    | 'SOUTH_AMERICA'
    | 'EUROPE'
    | 'AFRICA'
    | 'ASIA'
    | 'OCEANIA';

export type WorldPopulationAgeBandId =
    | 'CHILD'
    | 'TEEN'
    | 'YOUNG_ADULT'
    | 'ADULT'
    | 'OLDER';

export type WorldPopulationIncomeBandId =
    | 'SUBSISTENCE'
    | 'WORKING'
    | 'MIDDLE'
    | 'AFFLUENT'
    | 'WEALTHY'
    | 'ULTRA_WEALTHY';

export type WorldCountryDevelopmentProfile = 'LOW' | 'EMERGING' | 'DEVELOPED' | 'ADVANCED';

export interface WorldPopulationMacroState {
    purchasingPowerIndex: number;
    inflationPressure: number;
    unemploymentPressure: number;
    consumerConfidence: number;
    inequalityIndex: number;
    annualPopulationGrowthPercent: number;
}

export interface WorldPopulationCountryState {
    id: string;
    name: string;
    regionId: WorldPopulationRegionId;
    developmentProfile: WorldCountryDevelopmentProfile;
    languages: string[];
    population: number;
    households: number;
    averageHouseholdSize: number;
    ageBands: Record<WorldPopulationAgeBandId, number>;
    incomeBands: Record<WorldPopulationIncomeBandId, number>;
    urbanPercent: number;
    reliableInternetPercent: number;
    smartphoneAccessPercent: number;
    homeScreenAccessPercent: number;
    digitalPaymentAccessPercent: number;
    cinemaAccessPercent: number;
    macro: WorldPopulationMacroState;
    lastDemographicYear: number;
    lastMacroPeriod: number;
}

export interface WorldPopulationRegionSummary {
    id: WorldPopulationRegionId;
    population: number;
    households: number;
    countryCount: number;
}

export interface WorldPopulationGlobalSummary {
    population: number;
    households: number;
    countryCount: number;
    weightedUrbanPercent: number;
    weightedReliableInternetPercent: number;
    weightedDigitalPaymentAccessPercent: number;
    weightedCinemaAccessPercent: number;
}

export interface WorldPopulationSnapshot {
    absoluteWeek: number;
    population: number;
    households: number;
    weightedPurchasingPowerIndex: number;
    weightedConsumerConfidence: number;
}

export interface WorldPopulationState {
    schemaVersion: 1;
    epochAbsoluteWeek: number;
    initializedAtAbsoluteWeek: number;
    lastProcessedAbsoluteWeek: number;
    countries: Record<string, WorldPopulationCountryState>;
    regions: Record<WorldPopulationRegionId, WorldPopulationRegionSummary>;
    global: WorldPopulationGlobalSummary;
    snapshots: WorldPopulationSnapshot[];
    /** #206: the weeks an heir's clock has been moved back against the world's */
    clockOffsetWeeks?: number;
}

export type WorldAudiencePersonaId =
    | 'FAMILY_HOUSEHOLDS'
    | 'VALUE_SEEKERS'
    | 'FANDOM_LOYALISTS'
    | 'PRESTIGE_EXPLORERS'
    | 'LOCAL_FIRST'
    | 'HABIT_STREAMERS';

export type WorldAudienceLifeStageId =
    | 'YOUTH'
    | 'YOUNG_ADULT'
    | 'FAMILY'
    | 'ADULT'
    | 'MATURE';

export type WorldAudiencePersonaAffinity = [number, number, number, number, number, number];

export interface WorldAudienceCohortState {
    id: string;
    primaryPersonaId: WorldAudiencePersonaId;
    incomeBandId: WorldPopulationIncomeBandId;
    lifeStageId: WorldAudienceLifeStageId;
    households: number;
    people: number;
    entertainmentAppetiteIndex: number;
    priceSensitivityIndex: number;
    accessReadinessIndex: number;
    localLanguageAffinityIndex: number;
    legalConsumptionIndex: number;
    sharingTendencyIndex: number;
    piracyTendencyIndex: number;
    monthlyEntertainmentBudgetPerHousehold: number;
    totalMonthlyEntertainmentBudget: number;
    personaAffinity: WorldAudiencePersonaAffinity;
}

export interface WorldAudienceCountryState {
    id: string;
    population: number;
    households: number;
    commercialPopulation: number;
    commercialHouseholds: number;
    nonParticipantPopulation: number;
    nonParticipantHouseholds: number;
    averageMonthlyEntertainmentBudget: number;
    totalMonthlyEntertainmentBudget: number;
    budgetPressureIndex: number;
    personaShares: Record<WorldAudiencePersonaId, number>;
    cohorts: WorldAudienceCohortState[];
    lastMacroPeriod: number;
}

export interface WorldAudienceGlobalSummary {
    population: number;
    households: number;
    commercialPopulation: number;
    commercialHouseholds: number;
    nonParticipantPopulation: number;
    nonParticipantHouseholds: number;
    averageMonthlyEntertainmentBudget: number;
    totalMonthlyEntertainmentBudget: number;
    cohortCount: number;
    countryCount: number;
}

export interface WorldAudienceEconomySnapshot {
    absoluteWeek: number;
    commercialHouseholds: number;
    nonParticipantHouseholds: number;
    averageMonthlyEntertainmentBudget: number;
    totalMonthlyEntertainmentBudget: number;
}

export interface WorldAudienceEconomyState {
    schemaVersion: 1;
    initializedAtAbsoluteWeek: number;
    lastProcessedAbsoluteWeek: number;
    countries: Record<string, WorldAudienceCountryState>;
    global: WorldAudienceGlobalSummary;
    snapshots: WorldAudienceEconomySnapshot[];
}

export type WorldAudienceParticipationBarrierId =
    | 'CONNECTIVITY'
    | 'DEVICE_ACCESS'
    | 'PAYMENT_ACCESS'
    | 'AFFORDABILITY'
    | 'CINEMA_ACCESS'
    | 'TRAVEL_ACCESS'
    | 'LANGUAGE_ACCESS'
    | 'LEISURE_TIME'
    | 'LOW_INTEREST'
    | 'NONE';

export interface WorldAudienceParticipationCohortState {
    cohortId: string;
    streamingEligibilityIndex: number;
    streamingInterestIndex: number;
    cinemaEligibilityIndex: number;
    cinemaInterestIndex: number;
    streamingOnlyHouseholds: number;
    cinemaOnlyHouseholds: number;
    dualParticipantHouseholds: number;
    neitherHouseholds: number;
    totalMonthlyStreamingBudget: number;
    totalMonthlyCinemaBudget: number;
    totalMonthlyOtherEntertainmentBudget: number;
    totalMonthlyUncommittedBudget: number;
    streamingBarrierId: WorldAudienceParticipationBarrierId;
    streamingBarrierIndex: number;
    cinemaBarrierId: WorldAudienceParticipationBarrierId;
    cinemaBarrierIndex: number;
}

export interface WorldAudienceParticipationCountryState {
    id: string;
    population: number;
    households: number;
    commercialHouseholds: number;
    nonParticipantHouseholds: number;
    streamingOnlyHouseholds: number;
    cinemaOnlyHouseholds: number;
    dualParticipantHouseholds: number;
    commercialNeitherHouseholds: number;
    neitherHouseholds: number;
    streamingReachableHouseholds: number;
    cinemaReachableHouseholds: number;
    totalMonthlyStreamingBudget: number;
    totalMonthlyCinemaBudget: number;
    totalMonthlyOtherEntertainmentBudget: number;
    totalMonthlyUncommittedBudget: number;
    topStreamingBarrierId: WorldAudienceParticipationBarrierId;
    topCinemaBarrierId: WorldAudienceParticipationBarrierId;
    cohorts: WorldAudienceParticipationCohortState[];
    lastMacroPeriod: number;
}

export interface WorldAudienceParticipationGlobalSummary {
    population: number;
    households: number;
    commercialHouseholds: number;
    nonParticipantHouseholds: number;
    streamingOnlyHouseholds: number;
    cinemaOnlyHouseholds: number;
    dualParticipantHouseholds: number;
    commercialNeitherHouseholds: number;
    neitherHouseholds: number;
    streamingReachableHouseholds: number;
    cinemaReachableHouseholds: number;
    totalMonthlyStreamingBudget: number;
    totalMonthlyCinemaBudget: number;
    totalMonthlyOtherEntertainmentBudget: number;
    totalMonthlyUncommittedBudget: number;
    cohortCount: number;
    countryCount: number;
}

export interface WorldAudienceParticipationSnapshot {
    absoluteWeek: number;
    streamingReachableHouseholds: number;
    cinemaReachableHouseholds: number;
    dualParticipantHouseholds: number;
    neitherHouseholds: number;
}

export interface WorldAudienceParticipationState {
    schemaVersion: 1;
    initializedAtAbsoluteWeek: number;
    lastProcessedAbsoluteWeek: number;
    countries: Record<string, WorldAudienceParticipationCountryState>;
    global: WorldAudienceParticipationGlobalSummary;
    snapshots: WorldAudienceParticipationSnapshot[];
}

export type StreamingBillingPath = 'MONTHLY' | 'ANNUAL';

export interface WorldStreamingPlanOffer {
    id: string;
    name: string;
    monthlyPrice: number;
    effectiveMonthlyPrice: number;
    monthlyBillingPrice: number;
    annualBillingMonthlyPrice: number;
    featureIds: string[];
    ads: boolean;
    appealIndex: number;
    /** Phase 2: the plan's ad level (absent reads as standard with ads, none without) */
    adLevel?: StreamingPlanAdLevel;
    /** Phase 2: the plan's picture on the ladder (480p 0 … 4K 3 … 24K 7), for comparing with rivals */
    pictureRank?: number;
    /** #106: watched on phones and tablets only */
    mobileOnly?: boolean;
}

export interface WorldStreamingPlatformOffer {
    platformId: string;
    name: string;
    isPlayer: boolean;
    activeCountryIds: string[];
    plans: WorldStreamingPlanOffer[];
    /** Full commercial strategy used by the same world-economy settlement for player and AI services. */
    commercialConfiguration: OwnedStreamingPricingConfiguration;
    annualDiscountPercent: number;
    introOfferPercent: number;
    catalogueStrengthIndex: number;
    /** Actual playable catalogue by market; absent on legacy/AI offers. */
    catalogueStrengthByCountry?: Record<string, number>;
    /** Paid membership appeal excludes titles available only through ads or a separate purchase. */
    subscriptionCatalogueStrengthByCountry?: Record<string, number>;
    /** Rights-valid transactional titles, independent of included subscription value. */
    storeCatalogueStrengthByCountry?: Record<string, number>;
    /** Prior delivered service and rights-specific content inputs for gross paid churn. */
    customerExperienceByCountry?: Record<string, { quality: number; freshness: number; delivery: number; weeklyChurnRate: number }>;
    localizationStrengthIndex: number;
    /** Player offer only: the index plus the subtitles and dubbing that reach each market's languages. */
    localizationStrengthByCountry?: Record<string, number>;
    reputationIndex: number;
    reliabilityIndex: number;
    marketingIndex: number;
    /** #145: the marketing index where the player's campaigns built awareness (the rest read `marketingIndex`).
        Recomputed every week, not saved. */
    marketingIndexByCountry?: Record<string, number>;
    loyaltyIndex: number;
    /** Weeks since this commercial offer began; omitted legacy fixtures are treated as established. */
    maturityWeeks?: number;
    /** Player offer only, once its free tier's quality is set (#46): that offer's appeal, which moves
        how many choose the free tier and how long they watch. Recomputed every week, not saved. */
    freeAdQualityIndex?: number;
    /** (#53): what Playback adds to a Habit streamer's appeal. Recomputed every week, not saved. A rival's
        from the steps its style has taken (#69), as are the next five. */
    habitAppealIndex?: number;
    /** (#60): what Watch party adds to a family household's appeal (#62: Kids profiles moved to the plans). */
    familyAppealIndex?: number;
    /** (#62): what Kids profiles adds to a family household's appeal, on the plans that include them. */
    kidsAppealIndex?: number;
    /** (#61, Smarter ad breaks): its plans' ads cost viewers this share of what they did (under 1). */
    adPenaltyFactor?: number;
    /** (#53): the extra share of homes that can watch, from the best Apps step (0.03 = 3%). */
    deviceReach?: number;
    /** #106: per market, the share of homes that watch on a phone alone (the player's offer, while it sells a phones-only plan) */
    phoneOnlyShareByCountry?: Record<string, number>;
    /** (#55): the share of household piracy of its titles Content protection stops, 0–100. */
    protectionIndex?: number;
    /** Rival offer only (#69): New ad formats' extra slots at the same ad minutes, Smarter ad breaks' gentler
        loss of viewers in long breaks, and the audience quality its targeting steps add to its ads. */
    adSlotFactor?: number;
    adBreakSlope?: number;
    adAudienceQualityBonus?: number;
    /** Player offer only (#56, Device check): outside homes watching on its accounts are multiplied by this (under 1). */
    sharingCheckFactor?: number;
    /** Player offer only (#56, Paid extra member): of the sharers its rules turn away, the share who pay to stay on a plan with Extra member. */
    extraMemberShare?: number;
    /** Player offer only (#56, Household detection): the share of a sharing crackdown's extra cancellations left (under 1). */
    crackdownFactor?: number;
    countryMomentum: Record<string, number>;
    preferredGenres: Genre[];
    sourceFingerprint: string;
}

export interface WorldStreamingOfferRegistry {
    schemaVersion: 1;
    absoluteWeek: number;
    offers: WorldStreamingPlatformOffer[];
    byCountry: Record<string, string[]>;
    fingerprint: string;
}

export interface WorldStreamingPlanAllocation {
    planId: string;
    planName: string;
    households: number;
    monthlyHouseholds: number;
    annualHouseholds: number;
    effectiveMonthlyPrice: number;
    monthlySubscriptionRevenue: number;
}

export interface WorldStreamingPlatformAllocation {
    platformId: string;
    platformName: string;
    households: number;
    primaryHouseholds: number;
    monthlySubscriptionRevenue: number;
    planAllocations: WorldStreamingPlanAllocation[];
    strongestDriver: string;
}

export interface WorldStreamingCompetitionCountryState {
    countryId: string;
    streamingReachableHouseholds: number;
    subscribingHouseholds: number;
    unclaimedHouseholds: number;
    totalSubscriptions: number;
    totalMonthlyStreamingBudget: number;
    totalMonthlySubscriptionSpend: number;
    evaluatedCohortCount: number;
    eligiblePlatformCount: number;
    platformAllocations: WorldStreamingPlatformAllocation[];
}

export interface WorldStreamingCompetitionGlobalSummary {
    streamingReachableHouseholds: number;
    subscribingHouseholds: number;
    unclaimedHouseholds: number;
    totalSubscriptions: number;
    totalMonthlyStreamingBudget: number;
    totalMonthlySubscriptionSpend: number;
    playerHouseholds: number;
    playerPrimaryHouseholds: number;
    playerMonthlySubscriptionRevenue: number;
    playerPlanAllocations: WorldStreamingPlanAllocation[];
    playerOfferPresent: boolean;
    countryCount: number;
    offerCount: number;
}

export interface WorldStreamingCompetitionSnapshot {
    absoluteWeek: number;
    subscribingHouseholds: number;
    totalSubscriptions: number;
    playerHouseholds: number;
    playerMonthlySubscriptionRevenue: number;
}

export interface WorldStreamingCompetitionState {
    schemaVersion: 1;
    initializedAtAbsoluteWeek: number;
    lastProcessedAbsoluteWeek: number;
    sourceFingerprint: string;
    countries: Record<string, WorldStreamingCompetitionCountryState>;
    global: WorldStreamingCompetitionGlobalSummary;
    snapshots: WorldStreamingCompetitionSnapshot[];
}

/** C3 shadow household choices; live WE5/WE6 cash switches only at C4. */
export type WorldStreamingPrimaryAccessKind = 'SUBSCRIPTION' | 'FREE_AD' | 'STORE';

export interface WorldStreamingAudienceChoiceAllocation {
    platformId: string;
    kind: WorldStreamingPrimaryAccessKind;
    planId: string | null;
    billingPath: StreamingBillingPath | null;
    households: number;
    primaryHouseholds: number;
    monthlySpend: number;
}

export interface WorldStreamingAudienceChoiceCountrySummary {
    countryId: string;
    reachableHouseholds: number;
    primarySubscriptions: number;
    monthlySubscriptions: number;
    annualSubscriptions: number;
    secondarySubscriptions: number;
    freeAdHouseholds: number;
    storeHouseholds: number;
    outsideHouseholds: number;
    paidMonthlyBudget: number;
    paidMonthlySpend: number;
    playerSubscriptions: number;
    playerFreeAdHouseholds: number;
    playerStoreHouseholds: number;
    /** Public transactional opportunities overlapping other services; not primary access or subscribers. */
    playerSecondaryStoreHouseholds?: number;
    /** Complementary ad discovery; overlaps primary subscription households. */
    playerSecondaryFreeAdHouseholds?: number;
}

export interface WorldStreamingAudienceChoicePlatformSummary {
    secondaryFreeAdHouseholds?: number;
    platformId: string;
    primarySubscriptions: number;
    secondarySubscriptions: number;
    freeAdHouseholds: number;
    storeHouseholds: number;
    passOpportunities: number;
    rentalOpportunities: number;
    purchaseOpportunities: number;
}

export interface WorldStreamingAudienceEntitlement {
    transactionId: string;
    platformId: string;
    countryId: string;
    titleId: string;
    kind: 'RENTAL' | 'PURCHASE';
    households: number;
    purchasedAtAbsoluteWeek: number;
    expiresAtAbsoluteWeek: number | null;
}

export interface WorldStreamingAudienceChoiceState {
    schemaVersion: 1;
    initializedAtAbsoluteWeek: number;
    lastProcessedAbsoluteWeek: number;
    sourceFingerprint: string;
    countries: Record<string, WorldStreamingAudienceChoiceCountrySummary>;
    platforms: Record<string, WorldStreamingAudienceChoicePlatformSummary>;
    global: Omit<WorldStreamingAudienceChoiceCountrySummary, 'countryId' | 'playerSubscriptions' | 'playerFreeAdHouseholds' | 'playerStoreHouseholds'> & {
        settledRevenue: 0;
        countryCount: number;
    };
    entitlements: WorldStreamingAudienceEntitlement[];
    /** Current-week replay guard survives ownership-row compaction. Older weeks cannot be submitted. */
    recordedTransactions?: { absoluteWeek: number; ids: string[] };
    /** Idempotency key for the latest WE6 transaction batch, never a revenue ledger. */
    settledViewingFingerprint?: string;
}

export type WorldStreamingCustomerMovementKind =
    | 'JOIN'
    | 'CANCEL'
    | 'REACTIVATE'
    | 'UPGRADE'
    | 'DOWNGRADE'
    | 'SWITCH'
    | 'ADD_SECONDARY'
    | 'DROP_SECONDARY';

export type WorldStreamingCustomerReasonId =
    | 'PRICE'
    | 'PLAN_VALUE'
    | 'CATALOGUE'
    | 'RELEASE'
    | 'LOCALIZATION'
    | 'RELIABILITY'
    | 'MARKETING'
    | 'COMPETITOR'
    | 'PROMO_EXPIRY'
    | 'ROTATION'
    | 'ECONOMY'
    | 'SHARING_POLICY'
    | 'PIRACY_ACCESS'
    | 'OTHER';

export type StreamingSharingPosture = 'REACH_FIRST' | 'BALANCED' | 'HOUSEHOLD_ONLY';
export type StreamingEnforcementInvestment = 'LIGHT' | 'STANDARD' | 'AGGRESSIVE';

export interface WorldStreamingCustomerAccessPolicy {
    sharingPosture: StreamingSharingPosture;
    enforcementInvestment: StreamingEnforcementInvestment;
    source: 'LEADERSHIP_DEFAULT' | 'PLAYER_ACTION';
    updatedAtAbsoluteWeek: number;
}

export interface WorldStreamingCustomerPlanCell {
    platformId: string;
    platformName: string;
    planId: string;
    planName: string;
    paidAccounts: number;
    primaryHouseholds: number;
    effectiveMonthlyPrice: number;
    monthlySubscriptionRevenue: number;
    tenureNewAccounts: number;
    tenureEstablishedAccounts: number;
    tenureLoyalAccounts: number;
    externalSharedHouseholds: number;
    sharedActiveViewers: number;
    piracyReach: number;
    accessLoadAccounts: number;
    /** #56: outside homes paying to stay as extra members (the player's plans with Extra member); absent when none */
    extraMemberHouseholds?: number;
    /** #56: what they pay a month, at 40% of the plan's price; not in monthlySubscriptionRevenue */
    extraMemberMonthlyRevenue?: number;
}

export interface WorldStreamingCustomerLapsedCell {
    platformId: string;
    planId: string;
    households: number;
    lastActiveAbsoluteWeek: number;
}

export interface WorldStreamingCustomerCohortState {
    cohortId: string;
    billingPath: StreamingBillingPath;
    reachableHouseholds: number;
    payingHouseholds: number;
    profiles: number;
    activeViewers: number;
    externalSharedHouseholds: number;
    sharedActiveViewers: number;
    piracyReach: number;
    accessLoadAccounts: number;
    planCells: WorldStreamingCustomerPlanCell[];
    lapsedCells: WorldStreamingCustomerLapsedCell[];
}

export interface WorldStreamingCustomerMovement {
    id: string;
    billingPath?: StreamingBillingPath;
    absoluteWeek: number;
    countryId: string;
    cohortId: string;
    kind: WorldStreamingCustomerMovementKind;
    households: number;
    sourcePlatformId: string | null;
    destinationPlatformId: string | null;
    fromPlanId: string | null;
    toPlanId: string | null;
    reasonId: WorldStreamingCustomerReasonId;
}

export interface WorldStreamingCustomerPlanSummary {
    planId: string;
    planName: string;
    paidAccounts: number;
    effectiveMonthlyPrice: number;
    monthlySubscriptionRevenue: number;
}

export interface WorldStreamingCustomerPlatformSummary {
    platformId: string;
    platformName: string;
    startingPaidAccounts: number;
    endingPaidAccounts: number;
    payingHouseholds: number;
    joins: number;
    cancellations: number;
    reactivations: number;
    upgrades: number;
    downgrades: number;
    switchIns: number;
    switchOuts: number;
    externalSharedHouseholds: number;
    sharedActiveViewers: number;
    piracyReach: number;
    accessLoadAccounts: number;
    monthlySubscriptionRevenue: number;
    planAllocations: WorldStreamingCustomerPlanSummary[];
    strongestReasonId: WorldStreamingCustomerReasonId;
}

export interface WorldStreamingCustomerCountryState {
    countryId: string;
    reachableHouseholds: number;
    startingPaidAccounts: number;
    endingPaidAccounts: number;
    payingHouseholds: number;
    profiles: number;
    activeViewers: number;
    joins: number;
    cancellations: number;
    reactivations: number;
    upgrades: number;
    downgrades: number;
    switchIns: number;
    switchOuts: number;
    externalSharedHouseholds: number;
    sharedActiveViewers: number;
    piracyReach: number;
    accessLoadAccounts: number;
    monthlySubscriptionRevenue: number;
    cohorts: WorldStreamingCustomerCohortState[];
    platformSummaries: WorldStreamingCustomerPlatformSummary[];
}

export interface WorldStreamingCustomerGlobalSummary {
    reachableHouseholds: number;
    startingPaidAccounts: number;
    endingPaidAccounts: number;
    payingHouseholds: number;
    profiles: number;
    activeViewers: number;
    joins: number;
    cancellations: number;
    reactivations: number;
    upgrades: number;
    downgrades: number;
    switchIns: number;
    switchOuts: number;
    externalSharedHouseholds: number;
    sharedActiveViewers: number;
    piracyReach: number;
    accessLoadAccounts: number;
    monthlySubscriptionRevenue: number;
    playerStartingPaidAccounts: number;
    playerEndingPaidAccounts: number;
    playerPayingHouseholds: number;
    playerJoins: number;
    playerCancellations: number;
    playerReactivations: number;
    playerUpgrades: number;
    playerDowngrades: number;
    playerSwitchIns: number;
    playerSwitchOuts: number;
    playerExternalSharedHouseholds: number;
    playerSharedActiveViewers: number;
    playerPiracyReach: number;
    playerAccessLoadAccounts: number;
    playerMonthlySubscriptionRevenue: number;
    /** #56: the player's paying extra members and what they pay a month; absent when none */
    playerExtraMemberHouseholds?: number;
    playerExtraMemberMonthlyRevenue?: number;
    playerPlanAllocations: WorldStreamingCustomerPlanSummary[];
    playerOfferPresent: boolean;
    countryCount: number;
    platformCount: number;
}

export interface WorldStreamingCustomerSnapshot {
    absoluteWeek: number;
    endingPaidAccounts: number;
    payingHouseholds: number;
    externalSharedHouseholds: number;
    piracyReach: number;
    playerEndingPaidAccounts: number;
    playerMonthlySubscriptionRevenue: number;
    /** #128: the households that came to the player's service this week and those that left it, by the
        movement's reason. A move between the player's own plans is in neither. Absent on a week the player
        sold nothing, and on weeks settled before #128. */
    playerFlows?: {
        in: Partial<Record<WorldStreamingCustomerReasonId, number>>;
        out: Partial<Record<WorldStreamingCustomerReasonId, number>>;
    };
}

export interface WorldStreamingCustomerState {
    schemaVersion: 2;
    initializedAtAbsoluteWeek: number;
    lastProcessedAbsoluteWeek: number;
    sourceFingerprint: string;
    playerAccessPolicy: WorldStreamingCustomerAccessPolicy;
    /** Pay yearly (#71): the discount the player's subscribers are billed at; the week it changes they switch
        billing. Unset (older saves, or before the player sells subscriptions) reads as 15%. */
    playerAnnualDiscount?: number;
    countries: Record<string, WorldStreamingCustomerCountryState>;
    global: WorldStreamingCustomerGlobalSummary;
    recentMovements: WorldStreamingCustomerMovement[];
    snapshots: WorldStreamingCustomerSnapshot[];
}

export interface WorldStreamingViewingDiscoveryMix {
    homepagePercent: number;
    recommendationsPercent: number;
    searchPercent: number;
    directPercent: number;
    marketingPercent: number;
    externalBuzzPercent: number;
}

export interface WorldStreamingViewingAccessMix {
    paidViewingAccounts: number;
    /** Legitimate no-fee viewing; never a subscription account. Optional for old saves. */
    freeViewingAccounts?: number;
    /** Playback purchased through a title-level rental or permanent store entitlement. */
    storeViewingAccounts?: number;
    sharedViewingAccounts: number;
    piracyViewingAccounts: number;
}

export interface WorldStreamingViewingRevenue {
    attributedSubscriptionRevenue: number;
    advertisingImpressions: number;
    advertisingRevenue: number;
    premiumTransactions: number;
    premiumRevenue: number;
    rentalTransactions: number;
    rentalRevenue: number;
    purchaseTransactions: number;
    purchaseRevenue: number;
    dayPassTransactions: number;
    dayPassRevenue: number;
    oneHourPassTransactions?: number;
    oneHourPassRevenue?: number;
    adFreeCoveredHours?: number;
    meteredAccounts: number;
    meteredHours: number;
    meteredRevenue: number;
    patronAccounts: number;
    patronRevenue: number;
    sponsorshipImpressions: number;
    sponsorshipRevenue: number;
    totalIncrementalRevenue: number;
    commercialOperatingCost: number;
}

export interface WorldStreamingViewingCountryTitleState {
    projectId: string;
    title: string;
    countryId: string;
    viewingAccounts: number;
    estimatedViewers: number;
    starts: number;
    hoursViewed: number;
    completionRate: number;
    repeatViewingRate: number;
    abandonmentRate: number;
    accessMix: WorldStreamingViewingAccessMix;
    revenue: WorldStreamingViewingRevenue;
}

/** A title's week in one country as the career keeps it once the week is over (26 Nov 2026,
 *  services/worldEconomy/viewingRowsAtRest.ts): what a later week, a screen or a save reads of it. While its own week
 *  runs a row holds everything (WorldStreamingViewingCountryTitleState). */
export type WorldStreamingViewingCountryTitleRow =
    Pick<WorldStreamingViewingCountryTitleState, 'projectId' | 'viewingAccounts' | 'estimatedViewers' | 'completionRate'>
    & Partial<WorldStreamingViewingCountryTitleState>;

export interface WorldStreamingViewingTitleState {
    projectId: string;
    title: string;
    source: StreamingSlateEntrySource;
    projectType: ProjectType;
    genre: string;
    weeksAvailable: number;
    viewingAccounts: number;
    estimatedViewers: number;
    starts: number;
    hoursViewed: number;
    completionRate: number;
    repeatViewingRate: number;
    abandonmentRate: number;
    satisfactionScore: number;
    acquisitionAttributedAccounts: number;
    retentionAttributedAccounts: number;
    accessMix: WorldStreamingViewingAccessMix;
    discoveryMix: WorldStreamingViewingDiscoveryMix;
    revenue: WorldStreamingViewingRevenue;
    topCountryId: string | null;
    /** The title's rows by country, the same objects as the countries' rows; none once the week is over. */
    countryPerformance: WorldStreamingViewingCountryTitleState[];
}

export interface WorldStreamingViewingPlatformSummary {
    platformId: string;
    platformName: string;
    totalViewingAccounts: number;
    estimatedViewers: number;
    totalStarts: number;
    totalHoursViewed: number;
    averageCompletionRate: number;
    averageRepeatViewingRate: number;
    unmetDemandAccounts: number;
    accessMix: WorldStreamingViewingAccessMix;
    revenue: WorldStreamingViewingRevenue;
    streamLoadAccounts: number;
    titlePerformance: WorldStreamingViewingTitleState[];
}

export interface WorldStreamingViewingCountryPlatformSummary {
    platformId: string;
    platformName: string;
    totalViewingAccounts: number;
    estimatedViewers: number;
    totalStarts: number;
    totalHoursViewed: number;
    unmetDemandAccounts: number;
    accessMix: WorldStreamingViewingAccessMix;
    revenue: WorldStreamingViewingRevenue;
}

export interface WorldStreamingViewingCountryState {
    countryId: string;
    accessibleAccounts: number;
    totalViewingAccounts: number;
    estimatedViewers: number;
    totalStarts: number;
    totalHoursViewed: number;
    unmetDemandAccounts: number;
    accessMix: WorldStreamingViewingAccessMix;
    revenue: WorldStreamingViewingRevenue;
    /** Whole rows while the week runs; the kept fields after it (WorldStreamingViewingCountryTitleRow). */
    titlePerformance: WorldStreamingViewingCountryTitleRow[];
    platformPerformance?: Record<string, WorldStreamingViewingCountryPlatformSummary>;
}

export interface WorldStreamingViewingGlobalSummary {
    totalViewingAccounts: number;
    estimatedViewers: number;
    totalStarts: number;
    totalHoursViewed: number;
    unmetDemandAccounts: number;
    accessMix: WorldStreamingViewingAccessMix;
    revenue: WorldStreamingViewingRevenue;
    platformCount: number;
    countryCount: number;
    titleCount: number;
}

/** The player's week in other languages, by localization region. */
export interface WorldStreamingViewingLocalizationSummary {
    /** every account that watched the player's service this week */
    playerViewingAccounts: number;
    /** accounts that watched a title from another language with a region's subtitles or dubbing */
    localizedViewingAccounts: number;
    /** accounts localization added (regions set up, their subtitles and dubbing): the same week with none has this many fewer */
    addedViewingAccounts: number;
    /** accounts that watched a title from another language that no subtitle or dubbing level reached */
    untappedViewingAccounts?: number;
    byPackage: Record<string, {
        localized: number;
        added: number;
        /** in markets whose main language is the region's, other-language viewing no level reached */
        untapped?: number;
        /** the region's five most-watched titles in its languages: [projectId, viewers] */
        top?: Array<[string, number]>;
    }>;
}

export interface WorldStreamingViewingSnapshot {
    absoluteWeek: number;
    totalViewingAccounts: number;
    totalHoursViewed: number;
    unmetDemandAccounts: number;
    incrementalRevenue: number;
    /** absent on weeks processed before region localization */
    localization?: WorldStreamingViewingLocalizationSummary;
}

/** A finite opening title grant for an ecosystem rival without an authored rights catalogue. */
export interface WorldStreamingAiCatalogueTitle {
    platformId: string;
    titleId: string;
    title: string;
    contractId: string;
    countryIds: string[];
    startsAtAbsoluteWeek: number;
    expiresAtAbsoluteWeek: number;
    accessGrant: StreamingRightsAccessGrant;
}

export interface WorldStreamingAiStoreEntitlement {
    platformId: string;
    countryId: string;
    titleId: string;
    kind: 'RENTAL' | 'PURCHASE';
    households: number;
    purchasedAtAbsoluteWeek: number;
    expiresAtAbsoluteWeek: number | null;
}

export interface WorldStreamingAiStoreTransaction {
    transactionId: string;
    platformId: string;
    countryId: string;
    titleId: string;
    contractId: string;
    kind: 'RENTAL' | 'PURCHASE';
    households: number;
    revenue: number;
    purchasedAtAbsoluteWeek: number;
}

export interface WorldStreamingViewingState {
    /** Funded, rights-valid cinema-title audience allocated within existing AI viewing envelopes. */
    cinemaAudienceEvidence?:import('./services/boxOffice/boxOfficeStreamingAudience').CinemaStreamingAudienceEvidence[];
    schemaVersion: 2;
    initializedAtAbsoluteWeek: number;
    lastProcessedAbsoluteWeek: number;
    sourceFingerprint: string;
    countries: Record<string, WorldStreamingViewingCountryState>;
    platforms: Record<string, WorldStreamingViewingPlatformSummary>;
    global: WorldStreamingViewingGlobalSummary;
    /** Derived commercial spending evidence; does not credit cash or create entitlements. */
    householdBudgets?: Array<{countryId:string;cohortId:string;monthlyBudget:number;
        monthlySubscriptionSpend:number;weeklyDiscretionaryCents:number;spentCents:number;
        spentByPlatformCents:Record<string,number>}>;
    /** Funded consumer product-line receipts settled separately by company operations. */
    householdProductRevenue?: number;
    /** Actual household funding source retained until title/contract attribution. */
    royaltySourceReceipts?: Array<{platformId:string;countryId:string;projectId?:string;
        sourceKind:'SUBSCRIPTION'|'FREE_AD'|'STORE';planId:string|null;grossReceipts:number}>;
    /** Conserved title-level billing attribution; null contract denotes owned/legacy access. */
    royaltyReceipts?: Array<{receiptId:string;platformId:string;countryId:string;projectId:string;
        contractId:string|null;kind:'SUBSCRIPTION'|'NON_STORE';sourceKind?:StreamingRoyaltyRevenueSource;grossReceipts:number;planId?:string}>;
    /** Current-week aggregate store sales; omitted on historical WE6 saves. */
    commercialTransactions?: Array<Omit<WorldStreamingAudienceEntitlement, 'platformId' | 'expiresAtAbsoluteWeek'> & {
        /** Source membership at purchase time; null is a public store/free-ad buyer. */
        buyerPlanId?: string | null;
    }>;
    /** Frozen only for rivals with no canonical title position at migration time. */
    aiCatalogue?: WorldStreamingAiCatalogueTitle[];
    aiCatalogueSeededPlatformIds?: string[];
    aiStoreEntitlements?: WorldStreamingAiStoreEntitlement[];
    aiStoreTransactions?: WorldStreamingAiStoreTransaction[];
    snapshots: WorldStreamingViewingSnapshot[];
}

export interface WorldStreamingPlatformOperatingCostPolicy {
    controller: 'AI' | 'PLAYER';
    policyVersion: 1;
    standardCostMultiplier: 1;
    appliedCostMultiplier: number;
    aiAssistanceActive: boolean;
}

export interface WorldStreamingPlatformCountryEconomy {
    countryId: string;
    endingPaidAccounts: number;
    payingHouseholds: number;
    monthlySubscriptionRevenue: number;
    viewingAccounts: number;
    hoursViewed: number;
    joinAccounts: number;
    cancellationAccounts: number;
}

export interface WorldStreamingPlatformStrategySignals {
    audienceMomentum: number;
    churnPressure: number;
    viewingDepth: number;
    unmetDemandPressure: number;
    revenuePerPaidAccount: number;
    strongestCountryId: string | null;
}

export interface WorldStreamingPlatformEconomySummary {
    platformId: string;
    platformName: string;
    controller: 'AI' | 'PLAYER';
    endingPaidAccounts: number;
    payingHouseholds: number;
    joins: number;
    cancellations: number;
    reactivations: number;
    sharedActiveViewers: number;
    piracyReach: number;
    viewingAccounts: number;
    estimatedViewers: number;
    hoursViewed: number;
    unmetDemandAccounts: number;
    monthlySubscriptionRevenue: number;
    weeklySubscriptionRevenue: number;
    weeklyIncrementalRevenue: number;
    weeklyRevenue: number;
    standardWeeklyOperatingCost: number;
    appliedWeeklyOperatingCost: number;
    weeklyOperatingResult: number;
    operatingCostPolicy: WorldStreamingPlatformOperatingCostPolicy;
    countryEconomy: WorldStreamingPlatformCountryEconomy[];
    strategySignals: WorldStreamingPlatformStrategySignals;
}

export interface WorldStreamingPlatformEconomyGlobalSummary {
    platformCount: number;
    endingPaidAccounts: number;
    payingHouseholds: number;
    viewingAccounts: number;
    hoursViewed: number;
    monthlySubscriptionRevenue: number;
    weeklySubscriptionRevenue: number;
    weeklyIncrementalRevenue: number;
    weeklyRevenue: number;
    standardWeeklyOperatingCost: number;
    appliedWeeklyOperatingCost: number;
    weeklyOperatingResult: number;
}

export interface WorldStreamingPlatformEconomySnapshot {
    absoluteWeek: number;
    platformCount: number;
    endingPaidAccounts: number;
    viewingAccounts: number;
    weeklyRevenue: number;
    weeklyOperatingResult: number;
}

export interface WorldStreamingPlatformEconomyHistoryEntry {
    absoluteWeek: number;
    controller: 'AI' | 'PLAYER';
    endingPaidAccounts: number;
    viewingAccounts: number;
    hoursViewed: number;
    weeklyRevenue: number;
    weeklyOperatingResult: number;
}

export interface WorldStreamingPlatformEconomyState {
    schemaVersion: 1;
    initializedAtAbsoluteWeek: number;
    lastProcessedAbsoluteWeek: number;
    sourceFingerprint: string;
    platforms: Record<string, WorldStreamingPlatformEconomySummary>;
    global: WorldStreamingPlatformEconomyGlobalSummary;
    snapshots: WorldStreamingPlatformEconomySnapshot[];
    historyByPlatform: Record<string, WorldStreamingPlatformEconomyHistoryEntry[]>;
}

export type WorldEconomyIntegrityStatus = 'VALID' | 'REBUILD_DERIVED' | 'ABORT_PROTECTED';
export type WorldEconomyIntegritySystem = 'WE1' | 'WE2' | 'WE3' | 'WE4' | 'WE5' | 'WE6' | 'WE7' | 'WEEK';
export type WorldEconomyIntegritySeverity = 'DERIVED' | 'PROTECTED';

export interface WorldEconomyIntegrityViolation {
    code: string;
    system: WorldEconomyIntegritySystem;
    severity: WorldEconomyIntegritySeverity;
}

export interface WorldEconomyValidationResult {
    status: WorldEconomyIntegrityStatus;
    violations: WorldEconomyIntegrityViolation[];
}

export interface WorldEconomyHealthSummary {
    schemaVersion: 1;
    lastValidatedAbsoluteWeek: number;
    sourceFingerprints: Partial<Record<WorldEconomyIntegritySystem, string>>;
    workloadMode: 'NORMAL' | 'LARGE_SAVE' | 'LEGACY_RECOVERY';
    warningCodes: string[];
    stateSizeCounters: Record<string, number>;
    lastSuccessfulMigrationVersion: number;
}

/** Bounded naming hints, independent of the actual film/rights/finance archives. */
export interface RecentProjectTitleMemory {
    schemaVersion: 1;
    entries: { title: string; week: number }[];
}

/** #178 (plan §22): where a person of the industry works now: a rival service, a studio, us, between roles, or their own firm */
export interface IndustryEmployer {
    kind: 'RIVAL' | 'STUDIO' | 'OURS' | 'FREE' | 'OWN';
    id?: string;
    name: string;
}

/** #178: what changes about the industry's people (executives and investors); who they are is drawn from the
 *  career's seed and never saved */
export interface IndustryPeopleWorldState {
    version: 1;
    /** where a person works when it is no longer where they started */
    employers: Record<string, IndustryEmployer>;
    /** pay banked since the registry began, which their net worth adds */
    earned: Record<string, number>;
    /** the last week the industry's weekly upkeep ran */
    lastWeek: number;
    /** recent moves, newest last: who left, who joined whom */
    moves: Array<{ personId: string; from: IndustryEmployer; to: IndustryEmployer; absoluteWeek: number }>;
    /** #199: the week the industry began, so people's years can grow */
    firstWeek?: number;
    /** #199: each person's last moves, for their CV: who they joined (name, kind) and when */
    joins?: Record<string, Array<{ n: string; k: IndustryEmployer['kind']; w: number }>>;
}

export interface WorldState {
    recentProjectTitles?: RecentProjectTitleMemory;
    cinemaMarket?: CinemaSavedState;
    projects: IndustryProject[];
    streamingOpportunityMarket?: StreamingOpportunityMarketState;
    talentCareer?: TalentCareerState;
    /** #178: the industry's executives and investors: where they work and what they have earned */
    industryPeople?: IndustryPeopleWorldState;
    historicalCatalogue?: HistoricalCatalogueState;
    trendingGenre: Genre;
    universes: Record<UniverseId, Universe>;
    famousMoviesReleased: string[];
    awardHistory: AwardHistoryEntry[];
    /** 21 Nov 2026 (heir awards): the earlier generations' seasons in awardHistory are marked `inherited` (set at
        succession, or once by the load repair for heirs who took over before). */
    awardHistoryInheritedTagged?: boolean;
    upcomingRivals: IndustryProject[];
    platforms?: Record<PlatformId, PlatformState>;
    studios?: Record<StudioId, NPCStudioState>;
    talentBookings?: IndustryTalentBooking[];
    /** 26 Nov 2026 (Phase 3b): the people of the finished films whose bookings are no longer kept (npcRetention.ts) */
    pastBookedTalentIds?: string[];
    industryProductions?: Record<string, IndustryProductionCommitment>;
    /** 26 Nov 2026 (Phase 3b): the rival studios' films that came out two years ago or more (pastFilms.ts) */
    pastFilms?: { films: string[]; notes: string[] };
    platformAiPlayerCommissionOffers?: Record<string, PlatformAiPlayerCommissionOffer>;
    platformAiCatalogueDistressDeals?: PlatformAiCatalogueDistressDeal[];
    streamingRightsContracts?: StreamingRightsContractRegistry;
    legacyStreamingRightsHolds?: Record<string, LegacyStreamingRightsHold>;
    legacyStreamingRightsMigration?: LegacyStreamingRightsMigrationSummary;
    streamingRightsTransactions?: StreamingRightsTransactionRegistry;
    streamingRightsCalendar?: StreamingRightsCalendarState;
    streamingRightsOffice?: StreamingRightsOfficeState;
    streamingBiddingSessions?: StreamingBiddingSessionRegistry;
    streamingCataloguePackages?: StreamingCataloguePackageRegistry;
    streamingCataloguePackageDigests?: StreamingCataloguePackageDigest[];
    streamingCataloguePackagesLastProcessedWeek?: number;
    streamingRoyaltySettlements?: StreamingRoyaltySettlementRegistry;
    streamingPlatformEcosystem?: StreamingPlatformEcosystemState;
    industryEvents?: IndustryEventLedgerState;
    industryMedia?: IndustryMediaWorldState;
    npcVentures?: Record<string, NpcVentureState>;
    npcVentureLastProcessedAbsoluteWeek?: number;
    musicIndustry?: MusicIndustryState;
    worldPopulation?: WorldPopulationState;
    worldAudienceEconomy?: WorldAudienceEconomyState;
    worldAudienceParticipation?: WorldAudienceParticipationState;
    worldStreamingCompetition?: WorldStreamingCompetitionState;
    worldStreamingAudienceChoice?: WorldStreamingAudienceChoiceState;
    worldStreamingCustomers?: WorldStreamingCustomerState;
    worldStreamingViewing?: WorldStreamingViewingState;
    worldStreamingPlatformEconomy?: WorldStreamingPlatformEconomyState;
    worldEconomyHealth?: WorldEconomyHealthSummary;
    /** #129: the weekly Top 10 of every streaming service, films and series, the last 12 settled weeks
        (`services/streamingWeeklyChart.ts`). Absent before a streaming company is founded, and on saves from
        before #129 until their next week settles. */
    streamingWeeklyChart?: StreamingWeeklyChartState;
}

/** #129: one title in a week's Top 10. Views = hours watched ÷ the title's runtime. */
export interface StreamingWeeklyChartRow {
    id: string;
    title: string;
    /** The service it was watched on most this week; 'PLAYER' for the player's own. */
    platformId: string;
    kind: 'FILM' | 'SERIES';
    /** The title's genre (#135: its poster). */
    genre: string;
    hours: number;
    views: number;
}

export interface StreamingWeeklyChartWeek {
    absoluteWeek: number;
    films: StreamingWeeklyChartRow[];
    series: StreamingWeeklyChartRow[];
    /** #142: the player's own service's Top 10 that week, on its own hours only; absent on weeks stored before schema 3. */
    own?: { films: StreamingWeeklyChartRow[]; series: StreamingWeeklyChartRow[] };
}

export interface StreamingWeeklyChartState {
    /** 3 since #142 (each week also keeps the player's own Top 10); 2 since #135 (rival titles from the services'
        catalogues, genres). A schema-2 chart is read as 3, its weeks without own lists; a schema-1 chart is dropped. */
    schemaVersion: 3;
    weeks: StreamingWeeklyChartWeek[];
}

export interface LogEntry {
    week: number;
    year: number;
    message: string;
    type: 'positive' | 'negative' | 'neutral';
}

export interface Application {
    id: string;
    type: 'AUDITION';
    name: string;
    weeksRemaining: number;
    data: any;
}

export interface PressInteraction {
    id: string;
    question: string;
    options: {
        text: string;
        style: 'RISKY' | 'SAFE' | 'BOLD' | 'HUMBLE';
        consequences: Partial<Stats> & { buzz?: number };
    }[];
}

export interface SocialEventOption {
    label: string;
    impact: Partial<Stats> & { relationship?: number, money?: number };
    logMessage: string;
}

export interface SocialEvent {
    id: string;
    title: string;
    description: string;
    options: SocialEventOption[];
}

export interface Property {
    id: string;
    baseAssetId?: string;
    name: string;
    type: 'Property';
    price: number;
    weeklyExpense: number;
    moodBonus: number;
    customizations?: string[];
    location?: string; // New: City/Region
    address?: string; // New: Specific address flavor text
}

export interface Vehicle {
    id: string;
    baseAssetId?: string;
    name: string;
    type: 'Vehicle';
    vehicleType: 'Car' | 'Motorcycle' | 'Boat' | 'Aircraft';
    price: number;
    reputationBonus: number;
    energySave: number;
    customizations?: string[];
}

export interface ClothingItem {
    id: string;
    name: string;
    category: ClothingCategory;
    subCategory?: 'EYEWEAR' | 'WATCH' | 'BAG' | 'JEWELRY'; // NEW: Accessory Subtypes
    type: 'Clothing';
    price: number;
    style: SettableClothingStyle | 'Casual' | 'Premium' | 'Luxury';
    auditionBonus: number;
}

export interface Studio {
    id: StudioId;
    name: string;
    archetype: StudioArchetype;
    valuation: number;
    castingBias: { reputation: number, followers: number, experience: number };
    qualityBias: { script: number, hype: number, distribution: number };
    payMultiplier: number;
    budgetComfort: BudgetTier[];
}

export interface Relationship {
    id: string;
    name: string;
    relation: 'Parent' | 'Friend' | 'Partner' | 'Spouse' | 'Ex-Partner' | 'Ex-Spouse' | 'Child' | 'Pet' | 'Connection' | 'Agent' | 'Director' | 'Manager' | 'Colleague' | 'Networking' | 'Deceased Parent' | 'Sibling';
    familyTitle?: 'Child' | 'Son' | 'Daughter' | 'Heir';
    closeness: number;
    image: string;
    lastInteractionWeek: number;
    lastInteractionAbsolute?: number;
    npcId?: string;
    age?: number;
    gender?: Gender;
    birthWeekAbsolute?: number;
    petSpecies?: string;
    petBreed?: string;
    petEmoji?: string;
    petAcquisition?: 'shelter' | 'breeder' | 'endangered' | 'exotic';
    petRarity?: 'common' | 'premium' | 'endangered' | 'exotic';
    petStoreName?: string;
    petHomeSetup?: string;
    petAccessory?: string;
    petCustomization?: string;
}

export interface ImprovementOption {
    id: string;
    label: string;
    nameKey?: string;
    energyCost: number;
    moneyCost: number;
    gains: Partial<Stats> & Partial<ActorSkills>;
    writerGains?: Partial<WriterStats>;
    directorGains?: Partial<DirectorStats>;
    risk: number;
    description: string;
    descriptionKey?: string;
}

export interface ImprovementActivity {
    id: string;
    name: string;
    nameKey?: string;
    description: string;
    descriptionKey?: string;
    options: ImprovementOption[];
}

export type LifestyleActivityCategory = 'TRAVEL' | 'NIGHTLIFE' | 'FAMILY' | 'WELLNESS' | 'IMAGE' | 'LEGACY' | 'COMPANION';

export type LifestyleActivityChoiceKind = 'SCALE' | 'PRIVACY' | 'INVITE' | 'DURATION' | 'EXTRA' | 'DESTINATION' | 'CITY' | 'STAY' | 'TRAVEL_MODE' | 'TRIP_ACTIVITY' | 'NIGHTLIFE_TYPE' | 'NIGHTLIFE_VENUE' | 'NIGHTLIFE_GUEST' | 'NIGHTLIFE_CROWD' | 'NIGHTLIFE_CONTROL' | 'WELLNESS_PROGRAM' | 'WELLNESS_PROVIDER' | 'WELLNESS_FOCUS' | 'WELLNESS_SUPPORT' | 'ADOPTION_CHILD' | 'ADOPTION_ROUTE' | 'ADOPTION_HOME_PREP' | 'ADOPTION_SUPPORT' | 'INDUSTRY_EVENT' | 'INDUSTRY_VENUE' | 'INDUSTRY_INVITE_GROUP' | 'INDUSTRY_GUEST' | 'INDUSTRY_HOSTING_STYLE' | 'INDUSTRY_SERVICE' | 'INDUSTRY_ADDON' | 'CHARITY_CAUSE' | 'CHARITY_FORMAT' | 'CHARITY_DONATION' | 'CHARITY_GUEST_CIRCLE' | 'CHARITY_PRESS' | 'CHARITY_ADDON' | 'COMPANION_STORE' | 'COMPANION_CATEGORY' | 'COMPANION_PET' | 'COMPANION_CARE' | 'COMPANION_HOME' | 'COMPANION_ACCESSORY' | 'COMPANION_CUSTOMIZATION' | 'COMPANION_PERMIT';

export interface LifestyleActivityChoice {
    id: string;
    label: string;
    labelKey?: string;
    description: string;
    descriptionKey?: string;
    kind: LifestyleActivityChoiceKind;
    costMultiplier?: number;
    flatCost?: number;
    statEffects?: Partial<Stats>;
    riskShift?: number;
    memoryTag?: string;
}

export interface LifestyleActivityDefinition {
    id: string;
    category: LifestyleActivityCategory;
    name: string;
    shortDescription: string;
    longDescription: string;
    baseCost: number;
    baseRisk: number;
    baseEffects: Partial<Stats>;
    cooldownWeeks: number;
    recommendedWhen?: string;
    scales: LifestyleActivityChoice[];
    privacyOptions: LifestyleActivityChoice[];
    inviteOptions: LifestyleActivityChoice[];
    durationOptions: LifestyleActivityChoice[];
    extras?: LifestyleActivityChoice[];
}

export interface LifestyleActivitySelections {
    scaleId: string;
    privacyId: string;
    inviteId: string;
    durationId: string;
    extraIds: string[];
    tripDestinationId?: string;
    tripCityId?: string;
    tripDurationDays?: number;
    tripStayId?: string;
    tripTravelId?: string;
    tripActivityIds?: string[];
    nightlifeTypeId?: string;
    nightlifeVenueId?: string;
    nightlifeGuestId?: string;
    nightlifeCrowdId?: string;
    nightlifeControlId?: string;
    wellnessProgramId?: string;
    wellnessProviderId?: string;
    wellnessFocusId?: string;
    wellnessSupportId?: string;
    adoptionChildId?: string;
    adoptionRouteId?: string;
    adoptionHomePrepId?: string;
    adoptionSupportId?: string;
    adoptionCustomName?: string;
    adoptionTitle?: 'Child' | 'Son' | 'Daughter' | 'Heir';
    industryEventId?: string;
    industryVenueId?: string;
    industryInviteGroupIds?: string[];
    industryGuestIds?: string[];
    industryHostingStyleId?: string;
    industryServiceId?: string;
    industryAddonIds?: string[];
    charityCauseId?: string;
    charityFormatId?: string;
    charityDonationId?: string;
    charityCustomDonationAmount?: number;
    charityGuestCircleId?: string;
    charityPressId?: string;
    charityAddonIds?: string[];
    companionStoreId?: string;
    companionCategoryId?: string;
    companionPetId?: string;
    companionCareId?: string;
    companionHomeId?: string;
    companionAccessoryId?: string;
    companionCustomizationId?: string;
    companionPermitId?: string;
    companionCustomName?: string;
}

export interface LifestyleActivityQuote {
    totalCost: number;
    risk: number;
    statEffects: Partial<Stats>;
    effectSummary: string[];
    selectedLabels: string[];
    assetSignals?: { label: string; description: string }[];
}

export interface LifestyleActivityMemory {
    id: string;
    activityId: string;
    title: string;
    summary: string;
    category: LifestyleActivityCategory;
    cost: number;
    risk: number;
    year: number;
    week: number;
    createdAbsoluteWeek: number;
    selections: LifestyleActivitySelections;
    effectSummary: string[];
    socialMoment?: string;
}

export type HealthConditionSeverity = 'MINOR' | 'MODERATE' | 'SEVERE' | 'CRITICAL';
export type HealthConditionSource = 'WORKLOAD' | 'PRODUCTION' | 'NIGHTLIFE' | 'ILLNESS' | 'OLD_AGE' | 'LIFESTYLE';

export interface HealthConditionState {
    id: string;
    conditionId: string;
    label: string;
    labelKey?: string;
    summaryKey?: string;
    severity: HealthConditionSeverity;
    source: HealthConditionSource;
    startedWeekAbsolute: number;
    expectedRecoveryWeekAbsolute?: number;
    healthCap: number;
    weeklyHealthDrain: number;
    workPenalty: number;
    treatmentTags: string[];
    treatedWeeks: number;
    ignoredWeeks: number;
    isPublic?: boolean;
    deathRisk?: number;
    lastProgressWeekAbsolute?: number;
}

export interface LifestyleActivityState {
    memories: LifestyleActivityMemory[];
    cooldowns: Record<string, number>;
    totalSpent: number;
    lifetimeActivityCounts?: Record<string, number>;
    lifetimeCategoryCounts?: Partial<Record<LifestyleActivityCategory, number>>;
    lifetimeTripDays?: number;
    lifetimeCharityGiven?: number;
    lifetimeFriendEncounters?: number;
    lifestyleIdentity?: string;
    lastActivityWeek?: number;
}

export interface BloodlineMember {
    id: string;
    name: string;
    finalAge: number;
    netWorth: number;
    moviesMade: number;
    awards: number;
    generation: number;
    avatar: string;
    peakFame?: number;
    businessCount?: number;
    legacyScore?: number;
}

export type DynastyCareerStatus = 'ACTIVE' | 'SELECTIVE' | 'HIATUS' | 'RETIRED' | 'DECEASED';
export type DynastyCareerEventType = 'SUCCESSION' | 'PROJECT_JOINED' | 'PROJECT_COMPLETED' | 'HIATUS_STARTED' | 'RETURNED' | 'RETIRED' | 'DIED';

export interface DynastyCareerEvent {
    id: string;
    type: DynastyCareerEventType;
    absoluteWeek: number;
    title: string;
    detail: string;
    projectId?: string;
}

export interface DynastyCareerMember {
    id: string;
    playerId: string;
    npcId: string;
    name: string;
    avatar: string;
    gender: Gender;
    generation: number;
    ageAtSuccession: number;
    successionAbsoluteWeek: number;
    health: number;
    fame: number;
    talent: number;
    ambition: number;
    selectivity: number;
    familyLoyalty: number;
    status: DynastyCareerStatus;
    currentProjectIds: string[];
    completedProjectIds: string[];
    lastDecisionAbsoluteWeek: number;
    nextDecisionAbsoluteWeek: number;
    hiatusUntilAbsoluteWeek?: number;
    retiredAtAbsoluteWeek?: number;
    diedAtAbsoluteWeek?: number;
    deathCause?: string;
    history: DynastyCareerEvent[];
}

export interface DynastyCareerState {
    schemaVersion: 1;
    members: Record<string, DynastyCareerMember>;
    lastProcessedAbsoluteWeek: number;
}

export interface FamilyObligation {
    id: string;
    type: 'CHILD_SUPPORT' | 'ALIMONY';
    targetId: string;
    targetName: string;
    weeklyAmount: number;
    active: boolean;
    startedWeek: number;
    startedYear: number;
    startedAbsoluteWeek: number;
    reason: 'ABANDONMENT' | 'DIVORCE';
}

export type GameLanguage = 'en' | 'pt-BR' | 'fr' | 'es' | 'tr' | 'de';

export interface PlayerSettings {
    language: GameLanguage;
    smoothMode?: boolean;
}

export interface PlayerAssetState {
    assetId: string;
    condition: number;
    currentValue?: number;
    valueTrend?: number;
    marketCycle?: string;
    neighborhoodTier?: string;
    rentDemand?: number;
    vacancyChance?: number;
    vacancyWeeks?: number;
    rentalListed?: boolean;
    weeklyRent?: number;
    lifetimeRevenue?: number;
    listedWeek?: number;
    lastMaintainedWeek?: number;
}

export interface Player {
    creatorEconomy?: CreatorEconomyLedger;
    id: string;
    name: string;
    age: number;
    totalPlayTimeMs: number;
    gender: Gender;
    avatar: string;
    settings: PlayerSettings;
    money: number;
    energy: { current: number; max: number };
    stats: Stats;
    writerStats?: WriterStats;
    directorStats?: DirectorStats;
    currentWeek: number;
    assets: string[];
    customItems: (Property | Vehicle)[];
    assetStates: PlayerAssetState[];
    residenceId: string | null;
    activeVehicleId: string | null;
    commitments: Commitment[];
    activeReleases: ActiveRelease[];
    pastProjects: PastProject[];
    outsideProductions?: OutsideProductionInvestment[];
    applications: Application[];
    relationships: Relationship[];
    bloodline?: BloodlineMember[];
    team: {
        agent: Agent | null;
        manager: Manager | null;
        personalTrainer: TeamMember | null;
        stylist: TeamMember | null;
        therapist: TeamMember | null;
        publicist: TeamMember | null;
        wellness: TeamMember | null;
        lastAgentFeePaidWeek: number;
        lastManagerFeePaidWeek: number;
        availableAgents: Agent[];
        availableManagers: Manager[];
        availableTrainers: TeamMember[];
        availableStylists: TeamMember[];
        availableTherapists: TeamMember[];
        availablePublicists: TeamMember[];
        availableWellness: TeamMember[];
    };
    news: NewsItem[];
    inbox: Message[];
    instagram: {
        handle: string;
        followers: number;
        posts: InstaPost[];
        feed: InstaPost[];
        npcStates: Record<string, NPCState>;
        weeklyPostCount: number;
        lastPostWeek: number;
        aesthetic: number;
        authenticity: number;
        controversy: number;
        fashionInfluence: number;
        fanLoyalty: number;
        lastBrandOfferWeek?: number;
    };
    x: {
        handle: string;
        followers: number; // SEPARATE FOLLOWER COUNT
        posts: XPost[];
        feed: XPost[];
        lastPostWeek: number;
    };
    youtube: YoutubeChannel;
    dating: {
        isTinderActive: boolean;
        isLuxeActive: boolean;
        preferences: DatingPreferences;
        matches: DatingMatch[];
        luxeRefreshOffset?: number;
        luxeCycleStartAbsoluteWeek?: number;
    };
    finance: {
        history: Transaction[];
        yearly: YearlyFinance[];
        loans: PlayerLoan[];
        credit: CreditHistory;
    };
    lifestyleActivities?: LifestyleActivityState;
    activeHealthConditions?: HealthConditionState[];
    businesses: Business[];
    activeSponsorships: SponsorshipOffer[];
    stocks: Stock[];
    portfolio: PortfolioItem[];
    shareholderVotes: ShareholderVote[];
    stockTakeovers: StockTakeoverCase[];
    world: WorldState;
    ownedStreamingPlatform: OwnedStreamingPlatformState;
    /** #190: the streaming companies you founded and sold, newest last */
    soldStreamingCompanies?: Array<{ name: string; soldAtAbsoluteWeek: number; buyerName: string; price: number; founderCash: number }>;
    streamingRightsManagement?: StreamingRightsManagementState;
    flags: Record<string, any>;
    weeklyOpportunities: {
        auditions: AuditionOpportunity[];
        jobs: Commitment[];
    };
    awards: Award[];
    scheduledEvents: ScheduledEvent[];
    pendingEvent: PendingEvent | null;
    pendingEvents?: PendingEvent[];
    activeUniverseContract?: UniverseContract;
    lastForbesRank?: number;
    studioMemory: Record<StudioId, { projectOutcomes: number[] }>;
    talentNegotiations?: Record<string, TalentNegotiationState>;
    heat: number;
    activeCases: LegalCase[];
    studio: {
        isUnlocked: boolean;
        baseType: 'GARAGE' | 'STUDIO_LOT' | null;
        talentRoster: StudioContract[];
        lastTalentRefreshWeek: number;
    };
    logs: LogEntry[];
    activePregnancy?: {
        partnerId: string;
        partnerName?: string;
        pregnancyCarrier?: PregnancyCarrier;
        babyGender?: 'MALE' | 'FEMALE';
        suggestedFirstName?: string;
        birthWeekAbsolute?: number;
        conceptionWeekAbsolute?: number;
        shouldCreateScandalNews?: boolean;
        weeksLeft: number;
    };
}

export const INITIAL_PLAYER: Player = {
    id: 'player',
    name: 'New Player',
    age: 15,
    totalPlayTimeMs: 0,
    gender: 'MALE',
    avatar: '',
    settings: {
        language: 'en',
        smoothMode: false,
    },
    money: 2000,
    energy: { current: 100, max: 100 },
    stats: {
        health: 80, happiness: 80, looks: 70, body: 70,
        fame: 0, reputation: 0, experience: 0, talent: 0, followers: 0, // Starts at 0
        skills: { delivery: 0, memorization: 0, expression: 0, improvisation: 0, discipline: 0, presence: 0, charisma: 0, writing: 0 },
        directorSkills: { vision: 0, technical: 0, leadership: 0, style: 0 },
        genreXP: { ACTION: 0, DRAMA: 0, COMEDY: 0, ROMANCE: 0, THRILLER: 0, MYSTERY: 0, HORROR: 0, SCI_FI: 0, ADVENTURE: 0, SUPERHERO: 0, MUSICAL: 0, BIOPIC: 0, SPORTS: 0, ANIMATION: 0, FANTASY: 0, CRIME: 0, DOCUMENTARY: 0 }
    },
    writerStats: { creativity: 0, dialogue: 0, structure: 0, pacing: 0 },
    directorStats: { vision: 0, technical: 0, leadership: 0, style: 0 },
    currentWeek: 1,
    assets: [],
    customItems: [], // NEW
    assetStates: [],
    residenceId: null,
    activeVehicleId: null,
    commitments: [],
    activeReleases: [],
    pastProjects: [],
    outsideProductions: [],
    applications: [],
    relationships: [
        { id: 'rel_mom', name: 'Mom', relation: 'Parent', closeness: 85, image: '', lastInteractionWeek: 0, lastInteractionAbsolute: 0, age: 46, gender: 'FEMALE' },
        { id: 'rel_dad', name: 'Dad', relation: 'Parent', closeness: 80, image: '', lastInteractionWeek: 0, lastInteractionAbsolute: 0, age: 49, gender: 'MALE' }
    ],
    team: {
        agent: null, manager: null, lastAgentFeePaidWeek: 0, lastManagerFeePaidWeek: 0, availableAgents: [], availableManagers: [],
        personalTrainer: null, stylist: null, therapist: null, publicist: null, wellness: null,
        availableTrainers: [], availableStylists: [], availableTherapists: [], availablePublicists: [], availableWellness: []
    },
    news: [],
    inbox: [
        {
            id: 'msg_dev_welcome',
            sender: 'Zeesh (Developer)',
            subject: 'A Note from the Creator',
            text: "Hey,\n\nThank you for playing this game.\n\nThis project has been a dream I’ve carried for a long time to build an experience where you don’t just play a career, but actually live through it. The struggles, the choices, the highs, the setbacks , all of it.\n\nAs you start your journey here, remember there’s no single “right” path. Take risks. Make mistakes. Chase the roles you believe in. Build your legacy your own way.\n\nI genuinely hope this world gives you moments you enjoy, stories you remember, and a career you feel proud of , even if it’s fictional.\n\nWishing you the very best for your journey ahead.\n\nZeesh\nZeesh Apps",
            type: 'SYSTEM',
            isRead: false,
            weekSent: 1,
            expiresIn: 10
        }
    ],
    instagram: { handle: '@player', followers: 0, posts: [], feed: [], npcStates: {}, weeklyPostCount: 0, lastPostWeek: 0, aesthetic: 50, authenticity: 55, controversy: 0, fashionInfluence: 10, fanLoyalty: 45 },
    x: { handle: '@player', followers: 0, posts: [], feed: [], lastPostWeek: 0 }, // Starts at 0
    youtube: { handle: '@player', subscribers: 0, videos: [], lifetimeEarnings: 0, isMonetized: false, bannerColor: 'bg-gradient-to-r from-red-900 to-zinc-900', totalChannelViews: 0, activeCollabs: [], activeBrandDeals: [], audienceTrust: 55, fanMood: 55, controversy: 0, membershipsActive: false, members: 0, lastLivestreamWeek: 0, lastMerchDropWeek: 0, creatorIdentity: 'ACTOR_VLOGGER', lastIdentityChangeWeek: 0 },
    dating: { isTinderActive: false, isLuxeActive: false, preferences: { gender: 'ALL', minAge: 18, maxAge: 35 }, matches: [], luxeRefreshOffset: 0, luxeCycleStartAbsoluteWeek: 0 },
    finance: {
        history: [],
        yearly: [],
        loans: [],
        credit: {
            successfulPayments: 0,
            missedPayments: 0,
            defaults: 0,
            totalBorrowed: 0,
            totalRepaid: 0
        }
    },
    lifestyleActivities: {
        memories: [],
        cooldowns: {},
        totalSpent: 0
    },
    businesses: [],
    activeSponsorships: [],
    stocks: [],
    portfolio: [],
    shareholderVotes: [],
    stockTakeovers: [],
    ownedStreamingPlatform: createInitialOwnedStreamingPlatformState(),
    streamingRightsManagement: {
        schemaVersion: STREAMING_RIGHTS_CALENDAR_SCHEMA_VERSION,
        controlMode: 'CUSTOM',
        policy: {
            noticeWeeks: 8,
            preference: 'BALANCED',
            autoRenewMinimumScore: 62,
            letWeakContractsExpireBelowScore: 35,
            maximumAutomaticGuarantee: 150_000_000,
            maximumAutomaticDurationWeeks: 104,
            protectGlobalExclusives: true,
            protectFranchises: true,
        },
        packagePolicy: {
            automation: 'SUGGEST_ONLY',
            preferredSize: { min: 3, max: 6 },
            maximumAutomaticSize: 7,
            maximumAutomaticDurationWeeks: 104,
            allowAutomaticExclusive: false,
            allowAutomaticGlobal: false,
            minimumGuaranteeRatio: 0.85,
        },
        protectedProjectIds: [],
        manualContractIds: [],
        studioMandates: {},
        updatedAtAbsoluteWeek: 0,
    },
    world: {
        projects: [],
        trendingGenre: 'ACTION',
        universes: {
            MCU: {
                id: 'MCU',
                name: 'Marvel Cinematic Universe',
                description: 'The biggest franchise in history, focusing on interconnected superhero stories.',
                studioId: 'MARVEL_STUDIOS',
                currentPhase: 'PHASE_4_MULTIVERSE',
                saga: 2,
                momentum: 85,
                brandPower: 95,
                marketShare: 45,
                color: '#e23636',
                roster: [],
                slate: [],
                weeksUntilNextPhase: 52
            },
            DCU: {
                id: 'DCU',
                name: 'DC Universe',
                description: 'A rebooted universe of iconic heroes like Superman and Batman.',
                studioId: 'DC_STUDIOS',
                currentPhase: 'PHASE_1_ORIGINS',
                saga: 1,
                momentum: 60,
                brandPower: 75,
                marketShare: 25,
                color: '#0476f2',
                roster: [],
                slate: [],
                weeksUntilNextPhase: 104
            },
            SW: {
                id: 'SW',
                name: 'Star Wars',
                description: 'A galaxy far, far away, spanning generations of Jedi and Sith.',
                studioId: 'LUCASFILM',
                currentPhase: 'PHASE_3_WAR',
                saga: 3,
                momentum: 70,
                brandPower: 88,
                marketShare: 30,
                color: '#ffe81f',
                roster: [],
                slate: [],
                weeksUntilNextPhase: 156
            }
        },
        famousMoviesReleased: [],
        awardHistory: [],
        upcomingRivals: [],
        talentBookings: [],
        industryProductions: {},
        industryEvents: {
            schemaVersion: 1,
            lastProcessedAbsoluteWeek: -1,
            lastProjectedAbsoluteWeek: -1,
            events: [],
            publishedEventKeys: [],
        },
        streamingRightsContracts: {},
        streamingRightsTransactions: {},
        streamingRightsCalendar: {
            schemaVersion: STREAMING_RIGHTS_CALENDAR_SCHEMA_VERSION,
            renewalCases: {},
            digests: [],
            urgentNoticeKeys: [],
            lastProcessedAbsoluteWeek: -1,
        },
        streamingRightsOffice: {
            schemaVersion: STREAMING_RIGHTS_OFFICE_SCHEMA_VERSION,
            digests: [],
            lastProcessedAbsoluteWeek: -1,
        },
        streamingBiddingSessions: {},
        streamingCataloguePackages: {},
        streamingCataloguePackageDigests: [],
        streamingCataloguePackagesLastProcessedWeek: -1,
        streamingRoyaltySettlements: {},
        platforms: {
            NETFLIX: { id: 'NETFLIX', name: 'Netflix', subscribers: 260, valuation: 260, reputation: 80, cashReserve: 5000, recentHits: 0, color: 'text-red-600', churnRate: 'FAST' },
            APPLE_TV: { id: 'APPLE_TV', name: 'Apple TV+', subscribers: 45, valuation: 2900, reputation: 95, cashReserve: 20000, recentHits: 0, color: 'text-zinc-400', churnRate: 'SLOW' },
            DISNEY_PLUS: { id: 'DISNEY_PLUS', name: 'Disney+', subscribers: 150, valuation: 180, reputation: 85, cashReserve: 8000, recentHits: 0, color: 'text-blue-500', churnRate: 'SLOW' },
            HULU: { id: 'HULU', name: 'Hulu', subscribers: 48, valuation: 27, reputation: 75, cashReserve: 2000, recentHits: 0, color: 'text-emerald-500', churnRate: 'MEDIUM' },
            YOUTUBE: { id: 'YOUTUBE', name: 'YouTube', subscribers: 2500, valuation: 1800, reputation: 60, cashReserve: 15000, recentHits: 0, color: 'text-red-500', churnRate: 'FAST' }
        },
        studios: {
            PARAMOUNT: { id: 'PARAMOUNT', name: 'Paramount Pictures', valuation: 22, reputation: 85, cashReserve: 3000, recentHits: 0, archetype: 'LEGACY' },
            HBO: { id: 'HBO', name: 'HBO', valuation: 18, reputation: 94, cashReserve: 3200, recentHits: 0, archetype: 'PRESTIGE' },
            WARNER_BROS: { id: 'WARNER_BROS', name: 'Warner Bros.', valuation: 74, reputation: 90, cashReserve: 5000, recentHits: 0, archetype: 'LEGACY' },
            UNIVERSAL: { id: 'UNIVERSAL', name: 'Universal Pictures', valuation: 65, reputation: 88, cashReserve: 4500, recentHits: 0, archetype: 'LEGACY' },
            ARTISAN_PICTURES: { id: 'ARTISAN_PICTURES', name: 'Artisan Pictures', valuation: 3, reputation: 95, cashReserve: 500, recentHits: 0, archetype: 'PRESTIGE' },
            NETFLIX: { id: 'NETFLIX', name: 'Netflix', valuation: 260, reputation: 80, cashReserve: 5000, recentHits: 0, archetype: 'PLATFORM' },
            APPLE_TV: { id: 'APPLE_TV', name: 'Apple TV+', valuation: 2900, reputation: 95, cashReserve: 20000, recentHits: 0, archetype: 'PLATFORM' },
            DISNEY_PLUS: { id: 'DISNEY_PLUS', name: 'Disney+', valuation: 180, reputation: 85, cashReserve: 8000, recentHits: 0, archetype: 'PLATFORM' },
            HULU: { id: 'HULU', name: 'Hulu', valuation: 27, reputation: 75, cashReserve: 2000, recentHits: 0, archetype: 'PLATFORM' },
            YOUTUBE: { id: 'YOUTUBE', name: 'YouTube', valuation: 1800, reputation: 60, cashReserve: 15000, recentHits: 0, archetype: 'PLATFORM' },
            MARVEL_STUDIOS: { id: 'MARVEL_STUDIOS', name: 'Marvel Studios', valuation: 50, reputation: 90, cashReserve: 6000, recentHits: 0, archetype: 'FRANCHISE' },
            DC_STUDIOS: { id: 'DC_STUDIOS', name: 'DC Studios', valuation: 30, reputation: 80, cashReserve: 4000, recentHits: 0, archetype: 'FRANCHISE' },
            LUCASFILM: { id: 'LUCASFILM', name: 'Lucasfilm', valuation: 40, reputation: 85, cashReserve: 5000, recentHits: 0, archetype: 'FRANCHISE' },
            SONY_PICTURES: { id: 'SONY_PICTURES', name: 'Sony Pictures', valuation: 45, reputation: 84, cashReserve: 3500, recentHits: 0, archetype: 'LEGACY' },
            LIONSGATE: { id: 'LIONSGATE', name: 'Lionsgate', valuation: 7, reputation: 76, cashReserve: 900, recentHits: 0, archetype: 'LEGACY' },
            MGM: { id: 'MGM', name: 'MGM', valuation: 8, reputation: 82, cashReserve: 1200, recentHits: 0, archetype: 'LEGACY' },
            DREAMWORKS: { id: 'DREAMWORKS', name: 'DreamWorks Pictures', valuation: 15, reputation: 83, cashReserve: 2200, recentHits: 0, archetype: 'LEGACY' },
            PIXAR: { id: 'PIXAR', name: 'Pixar', valuation: 20, reputation: 96, cashReserve: 3000, recentHits: 0, archetype: 'PRESTIGE' },
            SEARCHLIGHT: { id: 'SEARCHLIGHT', name: 'Searchlight Pictures', valuation: 5, reputation: 93, cashReserve: 650, recentHits: 0, archetype: 'PRESTIGE' },
            AMAZON_STUDIOS: { id: 'AMAZON_STUDIOS', name: 'Amazon Studios', valuation: 150, reputation: 82, cashReserve: 8000, recentHits: 0, archetype: 'PLATFORM' }
        },
        npcVentures: {}
    },
    flags: {},
    weeklyOpportunities: { auditions: [], jobs: [] },
    awards: [],
    scheduledEvents: [],
    pendingEvent: null,
    heat: 0,
    activeCases: [],
    studioMemory: {} as any,
    studio: {
        isUnlocked: false,
        baseType: null,
        talentRoster: [],
        lastTalentRefreshWeek: 0
    },
    logs: [
        { week: 1, year: 15, message: "Welcome to Hollywood. Your journey starts today.", type: 'neutral' },
        { week: 1, year: 15, message: "🔔 Check your Message App for a note from the developer.", type: 'positive' }
    ]
};
