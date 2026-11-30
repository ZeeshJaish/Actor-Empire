import {canonicalPersonName,fictionalHandle,projectBuiltinPerson,renamedHandle,satirePersonName,shownPersonName} from './fictionalNames';

// ... existing imports
import { NPCActor, NPCTier, NPCPrestige, Player, InstaPost, InstaPostType, InteractionType, Genre, Gender, ActorTrait, MusicArtist, GameLanguage } from '../types';
import { MOD_TALENT_ROWS, ModTalentRow } from './modTalentData';
import { MOD_TALENT_SUPPLEMENT_ROWS } from './modTalentSupplement';
import { getInstagramPostComments, getInstagramPresetCaption } from './instagramLogic';
import { getPlayerLanguage, t } from './i18n';
import { ALL_GENRES, hydrateGenreXP } from './genreCatalog';
import { MUSIC_ARTISTS, musicArtistFaceSeed } from './musicIndustry';
import { INVESTOR_LEADERSHIP_POOL, PROJECT_INVESTORS, investorOwnerNpcId, investorOwnerNpcIdFromName } from './projectInvestors';
import { CREW_PROFESSIONALS } from './crewMarket';
import { STREAMING_EXECUTIVE_CANDIDATES } from './streamingCompany';
import { WRITER_NPC_LIBRARY } from './writerNpcLibrary';
import { getNpcRelationshipScore } from './relationshipBond';
export { getGenderedAvatar } from './npcAvatar';
import { copyPersonKeepingFace, drawLazyFace, faceOnCreation, keepFace } from './npcAvatar';
import { createDeterministicRng } from './deterministicRandom';

const ACTOR_TRAITS: ActorTrait[] = ['DIVA', 'METHOD', 'WORKAHOLIC', 'UNRELIABLE', 'EASY_GOING', 'BOX_OFFICE_POISON', 'PROFESSIONAL', 'AMBITIOUS'];

// --- CURATED AVATAR SEEDS ---
// Pixel Art style seeds that definitely look like males
export const MALE_AVATAR_SEEDS = [
    'Felix', 'Jasper', 'Milo', 'Arthur', 'Leo', 'Jack', 'Max', 'Caleb', 'Liam', 'Noah',
    'Ethan', 'Mason', 'Logan', 'Lucas', 'Oliver', 'Elijah', 'Aiden', 'James', 'Benjamin', 'William',
    'Alexander', 'Michael', 'Daniel', 'Henry', 'Jackson', 'Sebastian', 'Owen', 'Samuel', 'Matthew', 'Joseph',
    'Levi', 'David', 'John', 'Wyatt', 'Luke', 'Asher', 'Carter', 'Julian', 'Grayson', 'Gabriel',
    'Anthony', 'Dylan', 'Lincoln', 'Thomas', 'Maverick', 'Elias', 'Josiah', 'Charles', 'Christopher', 'Jaxon'
];

// Pixel Art style seeds that definitely look like females
export const FEMALE_AVATAR_SEEDS = [
    'Sophie', 'Cleo', 'Bella', 'Daisy', 'Ruby', 'Luna', 'Mia', 'Ava', 'Amelia', 'Harper',
    'Evelyn', 'Abigail', 'Ella', 'Elizabeth', 'Sofia', 'Avery', 'Scarlett', 'Grace', 'Chloe', 'Victoria',
    'Riley', 'Aria', 'Lily', 'Aubrey', 'Zoey', 'Penelope', 'Lillian', 'Addison', 'Layla', 'Natalie',
    'Camila', 'Hannah', 'Brooklyn', 'Zoe', 'Nora', 'Leah', 'Savannah', 'Audrey', 'Claire', 'Eleanor',
    'Skylar', 'Ellie', 'Samantha', 'Stella', 'Paisley', 'Violet', 'Mila', 'Allison', 'Alexa', 'Anna'
];

const pick = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
// --- REAL CELEBRITY DATABASE ---

const M = 1000000;

interface RealCeleb {
    name: string;
    handle: string;
    followers: number;
    netWorth: number;
    tier: NPCTier;
    occupation: 'ACTOR' | 'DIRECTOR';
    bias: NPCPrestige;
    gender: Gender; // Added
    bio?: string;
    age?: number;
    forbesCategory?: string;
    genres?: Genre[];
    talentBase?: number;
    traits?: ActorTrait[];
    potential?: number;
    isIndependent?: boolean;
    country?: string;
}

const MUSIC_GENRE_TO_FILM_GENRE: Record<string, Genre> = {
    Pop: 'ROMANCE',
    Rap: 'CRIME',
    'Hip-Hop': 'CRIME',
    'Hip Hop': 'CRIME',
    RnB: 'ROMANCE',
    'R&B': 'ROMANCE',
    Rock: 'ACTION',
    Indie: 'DRAMA',
    EDM: 'SCI_FI',
    Country: 'DRAMA',
    Latin: 'ROMANCE',
    'K-pop': 'MUSICAL',
    Kpop: 'MUSICAL',
    Afrobeats: 'MUSICAL',
    Classical: 'DRAMA',
    Folk: 'DRAMA',
    Punjabi: 'MUSICAL',
    Bollywood: 'MUSICAL',
    Metal: 'HORROR',
    Jazz: 'DRAMA',
};

const musicArtistGenderToNpcGender = (gender: MusicArtist['gender']): Gender => {
    if (gender === 'MALE') return 'MALE';
    if (gender === 'FEMALE') return 'FEMALE';
    return 'NON_BINARY';
};

const musicArtistTierToNpcTier = (tier: MusicArtist['fameTier']): NPCTier => {
    if (tier === 'LEGEND') return 'ICON';
    if (tier === 'SUPERSTAR') return 'A_LIST';
    if (tier === 'STAR') return 'ESTABLISHED';
    if (tier === 'KNOWN') return 'RISING';
    return 'UNKNOWN';
};

const musicArtistNetWorth = (artist: MusicArtist): number => {
    const fameMultiplier = artist.fameTier === 'LEGEND' ? 5.8
        : artist.fameTier === 'SUPERSTAR' ? 3.8
            : artist.fameTier === 'STAR' ? 2.3
                : artist.fameTier === 'KNOWN' ? 1.2
                    : 0.45;
    const catalogValue = (artist.costLow + artist.costHigh) * 2.8;
    const socialValue = artist.socialFollowers * (artist.fameTier === 'LEGEND' || artist.fameTier === 'SUPERSTAR' ? 2.4 : 1.35);
    return Math.max(150_000, Math.round((catalogValue + socialValue) * fameMultiplier));
};

const investorOwnerGender = (ownerName: string): Gender => {
    const firstName = ownerName.split(' ')[0]?.toLowerCase() || '';
    if (['elena', 'rhea', 'lena', 'priya', 'mara', 'mina', 'sana', 'iris', 'valerie', 'nadia'].includes(firstName)) return 'FEMALE';
    return 'MALE';
};

const investorOwnerTier = (cashCapacity: number): NPCTier => {
    if (cashCapacity >= 180_000_000) return 'ICON';
    if (cashCapacity >= 80_000_000) return 'A_LIST';
    if (cashCapacity >= 35_000_000) return 'ESTABLISHED';
    return 'RISING';
};

const createInvestorOwnerNPC = ({
    id,
    name,
    company,
    title,
    cashCapacity = 30_000_000,
    tags = [],
    profile = 'Entertainment investor.'
}: {
    id: string;
    name: string;
    company: string;
    title?: string;
    cashCapacity?: number;
    tags?: string[];
    profile?: string;
}): NPCActor => {
    const gender = investorOwnerGender(canonicalPersonName(name));
    const netWorth = Math.max(5_000_000, Math.round(cashCapacity * 2.4));
    const tier = investorOwnerTier(cashCapacity);
    /* 22 Nov 2026 (phone book): the face seed is fixed when the person is made, never read again from a name */
    const faceSeed = canonicalPersonName(name);
    return faceOnCreation({
        id,
        name,
        handle: `@${name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 22) || id}`,
        gender,
        /* 21 Nov 2026: drawn when first read, not at load (services/npcAvatar.ts drawLazyFace) */
        get avatar() { return drawLazyFace(this, gender, faceSeed); },
        set avatar(value: string) { keepFace(this, value); },
        tier,
        prestigeBias: tags.includes('prestige') || tags.includes('legacy') ? 'PRESTIGE' : tags.includes('commercial') || tags.includes('global') ? 'COMMERCIAL' : 'MIXED',
        openness: 18 + (stableHash(canonicalPersonName(name)) % 32),
        followers: Math.max(80_000, Math.round(netWorth / 12)),
        netWorth,
        occupation: 'INVESTOR',
        bio: `${title || 'Investor'} at ${company}. ${profile}`,
        forbesCategory: 'Entertainment Investor',
        stats: {
            talent: 55 + (stableHash(`${canonicalPersonName(name)}:talent`) % 30),
            fame: Math.min(95, 35 + Math.log10(Math.max(10, netWorth)) * 8),
            genreXP: createGenreXP(['DRAMA'])
        },
        traits: tags.includes('aggressive') || tags.includes('high-risk') ? ['AMBITIOUS', 'DIVA'] : ['PROFESSIONAL', 'AMBITIOUS'],
        potential: Math.min(100, 60 + (stableHash(`${canonicalPersonName(name)}:potential`) % 30)),
        isIndependent: true
    });
};

export const createInvestorOwnerNPCs = (): NPCActor[] => {
    const ownerNpcs = PROJECT_INVESTORS
        .map(investor => {
            if (!investor.ownerName) return null;
            return createInvestorOwnerNPC({
                id: investorOwnerNpcId(investor) || investorOwnerNpcIdFromName(investor.ownerName),
                name: investor.ownerName,
                company: investor.name,
                title: investor.ownerTitle || 'Investor Principal',
                cashCapacity: investor.cashCapacity,
                tags: investor.investorTags,
                profile: investor.profile
            });
        })
        .filter((npc): npc is NPCActor => Boolean(npc));

    const futureOwners = INVESTOR_LEADERSHIP_POOL.map((name, index) => createInvestorOwnerNPC({
        id: investorOwnerNpcIdFromName(name),
        name,
        company: 'Entertainment Finance',
        title: index % 3 === 0 ? 'Investor CEO' : index % 3 === 1 ? 'Managing Partner' : 'Media Finance Chair',
        cashCapacity: 35_000_000 + (index * 7_500_000),
        tags: ['investor', 'leadership', index % 2 === 0 ? 'strategic' : 'gap-money'],
        profile: 'Part of the entertainment finance leadership pool and may take over investor companies over time.'
    }));

    const byId = new Map<string, NPCActor>();
    [...ownerNpcs, ...futureOwners].forEach(npc => byId.set(npc.id, npc));
    return Array.from(byId.values());
};

export const createNPCFromMusicArtist = (artist: MusicArtist, idOverride?: string): NPCActor => {
    const gender = musicArtistGenderToNpcGender(artist.gender);
    const filmGenre = MUSIC_GENRE_TO_FILM_GENRE[artist.genre] || MUSIC_GENRE_TO_FILM_GENRE[artist.subgenre] || 'DRAMA';
    /* 22 Nov 2026 (phone book): the face comes from the artist's original stage name, fixed now */
    const faceSeed = musicArtistFaceSeed(artist);
    return faceOnCreation({
        id: idOverride || `music_npc_${artist.id}`,
        name: artist.stageName,
        handle: `@${artist.stageName.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 24) || artist.id}`,
        gender,
        /* 21 Nov 2026: drawn when first read, not at load (services/npcAvatar.ts drawLazyFace) */
        get avatar() { return drawLazyFace(this, gender, faceSeed); },
        set avatar(value: string) { keepFace(this, value); },
        tier: musicArtistTierToNpcTier(artist.fameTier),
        prestigeBias: artist.soundtrackFitTags.includes('prestige') || artist.genre === 'Classical' || artist.genre === 'Jazz' ? 'PRESTIGE' : artist.fameTier === 'SUPERSTAR' || artist.fameTier === 'LEGEND' ? 'COMMERCIAL' : 'MIXED',
        openness: artist.availability === 'COMMON' ? 62 : artist.availability === 'SELECTIVE' ? 42 : 22,
        followers: artist.socialFollowers,
        netWorth: musicArtistNetWorth(artist),
        occupation: 'MUSIC_ARTIST',
        bio: `${artist.genre}${artist.subgenre ? ` / ${artist.subgenre}` : ''} artist. ${artist.personality || artist.audience || 'Known for soundtrack-ready releases.'}`,
        forbesCategory: `${artist.genre} Artist`,
        stats: {
            talent: Math.max(25, Math.min(100, artist.reputation)),
            fame: Math.max(5, Math.min(100, artist.reputation * 0.55 + Math.log10(Math.max(10, artist.socialFollowers)) * 8)),
            genreXP: createGenreXP([filmGenre])
        },
        traits: artist.scandalRisk === 'HIGH' ? ['DIVA', 'UNRELIABLE'] : artist.availability === 'RARE' ? ['PROFESSIONAL', 'AMBITIOUS'] : ['AMBITIOUS'],
        potential: Math.max(35, Math.min(100, artist.reputation + (artist.fameTier === 'EMERGING' ? 18 : artist.fameTier === 'KNOWN' ? 10 : 4))),
        isIndependent: artist.dealPreference.toLowerCase().includes('rights') || artist.availability === 'RARE'
    });
};

const normalizeTalentName = (value: string): string =>
    value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');

const stableHash = (value: string): number => {
    let hash = 0;
    for (const char of value) hash = ((hash << 5) - hash + char.charCodeAt(0)) | 0;
    return Math.abs(hash);
};

const estimateTalentAge = (celeb: Pick<RealCeleb, 'name' | 'tier' | 'occupation' | 'country'>): number => {
    const hash = stableHash(`${celeb.country || 'base'}:${celeb.name}:${celeb.occupation}`);
    if (celeb.tier === 'ICON') return 48 + (hash % 34);
    if (celeb.tier === 'A_LIST') return 29 + (hash % 24);
    if (celeb.tier === 'RISING') return 19 + (hash % 13);
    if (celeb.occupation === 'DIRECTOR') return 35 + (hash % 31);
    return 24 + (hash % 29);
};

const REAL_ACTORS: RealCeleb[] = [
    // A_LIST
    { name: "Dwayne Johnson", handle: "@therock", followers: 395 * M, netWorth: 800 * M, tier: 'A_LIST', occupation: 'ACTOR', bias: 'COMMERCIAL', gender: 'MALE', bio: "Mana. Gratitude. Tequila.", genres: ['ACTION', 'ADVENTURE', 'COMEDY'], talentBase: 70, traits: ['WORKAHOLIC', 'PROFESSIONAL'], potential: 80, isIndependent: true },
    { name: "Leonardo DiCaprio", handle: "@leodicaprio", followers: 62 * M, netWorth: 300 * M, tier: 'A_LIST', occupation: 'ACTOR', bias: 'PRESTIGE', gender: 'MALE', bio: "Actor and Environmentalist.", genres: ['DRAMA', 'THRILLER'], talentBase: 98, traits: ['METHOD', 'PROFESSIONAL'], potential: 95, isIndependent: true },
    { name: "Tom Cruise", handle: "@tomcruise", followers: 12 * M, netWorth: 600 * M, tier: 'A_LIST', occupation: 'ACTOR', bias: 'COMMERCIAL', gender: 'MALE', bio: "Running in movies since 1981.", genres: ['ACTION', 'SCI_FI'], talentBase: 90, traits: ['WORKAHOLIC', 'PROFESSIONAL'], potential: 90, isIndependent: true },
    { name: "Zendaya", handle: "@zendaya", followers: 184 * M, netWorth: 22 * M, tier: 'A_LIST', occupation: 'ACTOR', bias: 'MIXED', gender: 'FEMALE', bio: "I'm just a cool person.", age: 29, genres: ['DRAMA', 'SCI_FI', 'ROMANCE'], talentBase: 88, traits: ['AMBITIOUS', 'PROFESSIONAL'], potential: 98, isIndependent: false },
    { name: "Margot Robbie", handle: "@margotrobbieofficial", followers: 5 * M, netWorth: 60 * M, tier: 'A_LIST', occupation: 'ACTOR', bias: 'MIXED', gender: 'FEMALE', bio: "Producer & Actor. Aussie.", genres: ['COMEDY', 'DRAMA', 'ACTION'], talentBase: 92, traits: ['WORKAHOLIC', 'AMBITIOUS'], potential: 96, isIndependent: false }, 
    { name: "Ryan Reynolds", handle: "@vancityreynolds", followers: 51 * M, netWorth: 350 * M, tier: 'A_LIST', occupation: 'ACTOR', bias: 'COMMERCIAL', gender: 'MALE', bio: "Owner of Aviation Gin.", genres: ['COMEDY', 'ACTION', 'SUPERHERO'], talentBase: 85, traits: ['EASY_GOING', 'PROFESSIONAL'], potential: 85, isIndependent: true },
    { name: "Will Smith", handle: "@willsmith", followers: 65 * M, netWorth: 350 * M, tier: 'A_LIST', occupation: 'ACTOR', bias: 'COMMERCIAL', gender: 'MALE', bio: "West Philadelphia born and raised.", genres: ['ACTION', 'DRAMA', 'SCI_FI'], talentBase: 88, traits: ['DIVA', 'AMBITIOUS'], potential: 88, isIndependent: true },
    { name: "Robert Downey Jr.", handle: "@robertdowneyjr", followers: 56 * M, netWorth: 300 * M, tier: 'A_LIST', occupation: 'ACTOR', bias: 'COMMERCIAL', gender: 'MALE', bio: "You know who I am.", genres: ['SUPERHERO', 'DRAMA', 'COMEDY'], talentBase: 95, traits: ['PROFESSIONAL', 'EASY_GOING'], potential: 90, isIndependent: true },
    { name: "Scarlett Johansson", handle: "@scarlettjohanssonworld", followers: 4 * M, netWorth: 165 * M, tier: 'A_LIST', occupation: 'ACTOR', bias: 'MIXED', gender: 'FEMALE', bio: "Official Fan Page.", genres: ['ACTION', 'DRAMA', 'SCI_FI'], talentBase: 92, traits: ['PROFESSIONAL', 'AMBITIOUS'], potential: 92, isIndependent: true }, 
    { name: "Brad Pitt", handle: "@bradpitt_official", followers: 1 * M, netWorth: 400 * M, tier: 'A_LIST', occupation: 'ACTOR', bias: 'PRESTIGE', gender: 'MALE', bio: "Architecture enthusiast.", genres: ['DRAMA', 'ACTION', 'THRILLER'], talentBase: 94, traits: ['METHOD', 'EASY_GOING'], potential: 94, isIndependent: true },
    
    // ESTABLISHED (High Tier)
    { name: "Chris Hemsworth", handle: "@chrishemsworth", followers: 58 * M, netWorth: 130 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'COMMERCIAL', gender: 'MALE', bio: "Part-time Asgardian.", genres: ['ACTION', 'SUPERHERO', 'COMEDY'], talentBase: 82, traits: ['EASY_GOING', 'WORKAHOLIC'], potential: 85 },
    { name: "Gal Gadot", handle: "@gal_gadot", followers: 109 * M, netWorth: 40 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'COMMERCIAL', gender: 'FEMALE', bio: "Wonder Woman.", genres: ['ACTION', 'SUPERHERO'], talentBase: 75, traits: ['PROFESSIONAL', 'EASY_GOING'], potential: 80 },
    { name: "Florence Pugh", handle: "@florencepugh", followers: 9 * M, netWorth: 10 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'PRESTIGE', gender: 'FEMALE', bio: "Cooking with Flo.", genres: ['DRAMA', 'HORROR', 'THRILLER'], talentBase: 94, traits: ['AMBITIOUS', 'PROFESSIONAL'], potential: 97 },
    { name: "Timothée Chalamet", handle: "@tchalamet", followers: 19 * M, netWorth: 25 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'PRESTIGE', gender: 'MALE', bio: "Lisan al Gaib.", genres: ['DRAMA', 'SCI_FI', 'ROMANCE'], talentBase: 93, traits: ['METHOD', 'AMBITIOUS'], potential: 98 },
    { name: "Viola Davis", handle: "@violadavis", followers: 12 * M, netWorth: 25 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'PRESTIGE', gender: 'FEMALE', bio: "EGOT Winner.", genres: ['DRAMA', 'THRILLER'], talentBase: 99, traits: ['PROFESSIONAL', 'WORKAHOLIC'], potential: 99 },
    { name: "Denzel Washington", handle: "@denzelwashington.official", followers: 500000, netWorth: 280 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'PRESTIGE', gender: 'MALE', bio: "Actor. Director.", genres: ['DRAMA', 'ACTION', 'THRILLER'], talentBase: 99, traits: ['PROFESSIONAL', 'METHOD'], potential: 99 },
    { name: "Meryl Streep", handle: "@merylstreep", followers: 300000, netWorth: 160 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'PRESTIGE', gender: 'FEMALE', bio: "The G.O.A.T.", genres: ['DRAMA', 'COMEDY'], talentBase: 100, traits: ['PROFESSIONAL', 'METHOD'], potential: 100 },
    { name: "Keanu Reeves", handle: "@keanu_reeves_fan", followers: 2 * M, netWorth: 380 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'COMMERCIAL', gender: 'MALE', bio: "Be kind to animals.", genres: ['ACTION', 'SCI_FI'], talentBase: 85, traits: ['EASY_GOING', 'PROFESSIONAL'], potential: 85 },
    { name: "Tom Holland", handle: "@tomholland2013", followers: 66 * M, netWorth: 25 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'COMMERCIAL', gender: 'MALE', bio: "I spoil movies accidentally.", genres: ['SUPERHERO', 'ADVENTURE', 'DRAMA'], talentBase: 88, traits: ['EASY_GOING', 'AMBITIOUS'], potential: 95 },
    { name: "Emma Stone", handle: "@emmastone_official_", followers: 500000, netWorth: 40 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'PRESTIGE', gender: 'FEMALE', bio: "La La Land.", genres: ['COMEDY', 'DRAMA', 'ROMANCE'], talentBase: 96, traits: ['PROFESSIONAL', 'AMBITIOUS'], potential: 98 },
    
    // ESTABLISHED (Mid Tier)
    { name: "Austin Butler", handle: "@austinbutler", followers: 4 * M, netWorth: 5 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'PRESTIGE', gender: 'MALE', bio: "Elvis has left the building.", genres: ['DRAMA', 'SCI_FI'], talentBase: 89 },
    { name: "Jenna Ortega", handle: "@jennaortega", followers: 39 * M, netWorth: 5 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'MIXED', gender: 'FEMALE', bio: "I like dark things.", genres: ['HORROR', 'DRAMA', 'COMEDY'], talentBase: 87 },
    { name: "Anya Taylor-Joy", handle: "@anyataylorjoy", followers: 10 * M, netWorth: 7 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'PRESTIGE', gender: 'FEMALE', bio: "Queen's Gambit.", genres: ['HORROR', 'DRAMA', 'THRILLER'], talentBase: 91 },
    { name: "Pedro Pascal", handle: "@pascalispunk", followers: 8 * M, netWorth: 10 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'MIXED', gender: 'MALE', bio: "Daddy is a state of mind.", genres: ['ACTION', 'SCI_FI', 'DRAMA'], talentBase: 90 },
    { name: "Adam Driver", handle: "@adamdriver_updates", followers: 200000, netWorth: 16 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'PRESTIGE', gender: 'MALE', bio: "Marine turned actor.", genres: ['DRAMA', 'SCI_FI'], talentBase: 94 },
    { name: "Cillian Murphy", handle: "@cillianmurphyofficial", followers: 2 * M, netWorth: 20 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'PRESTIGE', gender: 'MALE', bio: "Oppenheimer.", genres: ['DRAMA', 'THRILLER', 'HORROR'], talentBase: 95 },
    { name: "Ana de Armas", handle: "@ana_d_armas", followers: 13 * M, netWorth: 6 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'MIXED', gender: 'FEMALE', bio: "Cuban-Spanish Actress.", genres: ['ACTION', 'THRILLER', 'DRAMA'], talentBase: 86 },
    { name: "Michael B. Jordan", handle: "@michaelbjordan", followers: 26 * M, netWorth: 25 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'COMMERCIAL', gender: 'MALE', bio: "Creed.", genres: ['ACTION', 'DRAMA', 'SUPERHERO'], talentBase: 89 },
    { name: "Jason Momoa", handle: "@prideofgypsies", followers: 17 * M, netWorth: 25 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'COMMERCIAL', gender: 'MALE', bio: "Aloha always.", genres: ['ACTION', 'ADVENTURE', 'SUPERHERO'], talentBase: 78 },
    { name: "Millie Bobby Brown", handle: "@milliebobbybrown", followers: 63 * M, netWorth: 14 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'COMMERCIAL', gender: 'FEMALE', bio: "Florence by Mills.", genres: ['SCI_FI', 'ADVENTURE', 'DRAMA'], talentBase: 84 },

    // ESTABLISHED (Vets)
    { name: "Julia Roberts", handle: "@juliaroberts", followers: 12 * M, netWorth: 250 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'MIXED', gender: 'FEMALE', bio: "Pretty Woman.", genres: ['ROMANCE', 'DRAMA'], talentBase: 90 },
    { name: "George Clooney", handle: "@clooneyfoundation", followers: 500000, netWorth: 500 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'PRESTIGE', gender: 'MALE', bio: "Casamigos.", genres: ['DRAMA', 'THRILLER'], talentBase: 89 },
    { name: "Jennifer Aniston", handle: "@jenniferaniston", followers: 45 * M, netWorth: 320 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'COMMERCIAL', gender: 'FEMALE', bio: "Friends forever.", genres: ['COMEDY', 'ROMANCE'], talentBase: 85 },
    { name: "Reese Witherspoon", handle: "@reesewitherspoon", followers: 30 * M, netWorth: 400 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'COMMERCIAL', gender: 'FEMALE', bio: "Hello Sunshine.", genres: ['DRAMA', 'COMEDY'], talentBase: 88 },
    { name: "Matt Damon", handle: "@matt_damon_official", followers: 200000, netWorth: 170 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'PRESTIGE', gender: 'MALE', bio: "How do you like them apples?", genres: ['ACTION', 'DRAMA', 'SCI_FI'], talentBase: 91 },
    { name: "Ben Affleck", handle: "@benaffleck", followers: 5 * M, netWorth: 150 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'COMMERCIAL', gender: 'MALE', bio: "Boston.", genres: ['THRILLER', 'DRAMA', 'ACTION'], talentBase: 87 },
    { name: "Sandra Bullock", handle: "@sandra.bullock.official", followers: 1 * M, netWorth: 250 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'COMMERCIAL', gender: 'FEMALE', bio: "Official page.", genres: ['COMEDY', 'THRILLER', 'ACTION'], talentBase: 89 },
    { name: "Christian Bale", handle: "@christianbale_", followers: 300000, netWorth: 120 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'PRESTIGE', gender: 'MALE', bio: "Transformation specialist.", genres: ['DRAMA', 'THRILLER', 'ACTION'], talentBase: 98 },
    { name: "Bradley Cooper", handle: "@bradleycooper_org", followers: 100000, netWorth: 100 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'PRESTIGE', gender: 'MALE', bio: "Maestro.", genres: ['DRAMA', 'ROMANCE', 'COMEDY'], talentBase: 92 },
    { name: "Matthew McConaughey", handle: "@officiallymcconaughey", followers: 9 * M, netWorth: 160 * M, tier: 'ESTABLISHED', occupation: 'ACTOR', bias: 'MIXED', gender: 'MALE', bio: "Alright, alright, alright.", genres: ['DRAMA', 'SCI_FI'], talentBase: 93 },

    // RISING (Next Gen)
    { name: "Paul Mescal", handle: "@paulmescalpics", followers: 500000, netWorth: 3 * M, tier: 'RISING', occupation: 'ACTOR', bias: 'PRESTIGE', gender: 'MALE', bio: "Normal People.", genres: ['DRAMA', 'ROMANCE'], talentBase: 92 },
    { name: "Jacob Elordi", handle: "@jacobelordi", followers: 13 * M, netWorth: 4 * M, tier: 'RISING', occupation: 'ACTOR', bias: 'MIXED', gender: 'MALE', bio: "Euphoria.", genres: ['DRAMA', 'THRILLER', 'ROMANCE'], talentBase: 85 },
    { name: "Sydney Sweeney", handle: "@sydney_sweeney", followers: 20 * M, netWorth: 10 * M, tier: 'RISING', occupation: 'ACTOR', bias: 'COMMERCIAL', gender: 'FEMALE', bio: "Car enthusiast.", age: 28, genres: ['DRAMA', 'COMEDY', 'ROMANCE'], talentBase: 83 },
    { name: "Barry Keoghan", handle: "@barrykeoghan", followers: 2 * M, netWorth: 4 * M, tier: 'RISING', occupation: 'ACTOR', bias: 'PRESTIGE', gender: 'MALE', bio: "Saltburn.", genres: ['THRILLER', 'DRAMA', 'HORROR'], talentBase: 93 },
    { name: "Jeremy Allen White", handle: "@jeremyallenwhitefinally", followers: 5 * M, netWorth: 8 * M, tier: 'RISING', occupation: 'ACTOR', bias: 'PRESTIGE', gender: 'MALE', bio: "Yes Chef.", genres: ['DRAMA', 'COMEDY'], talentBase: 94 },
    { name: "Rachel Zegler", handle: "@rachelzegler", followers: 1 * M, netWorth: 3 * M, tier: 'RISING', occupation: 'ACTOR', bias: 'MIXED', gender: 'FEMALE', bio: "WSS.", genres: ['DRAMA', 'ACTION'], talentBase: 88 },
    { name: "Halle Bailey", handle: "@hallebailey", followers: 7 * M, netWorth: 3 * M, tier: 'RISING', occupation: 'ACTOR', bias: 'COMMERCIAL', gender: 'FEMALE', bio: "The Little Mermaid.", genres: ['DRAMA', 'ADVENTURE'], talentBase: 86 },
    { name: "Simu Liu", handle: "@simuliu", followers: 3 * M, netWorth: 4 * M, tier: 'RISING', occupation: 'ACTOR', bias: 'COMMERCIAL', gender: 'MALE', bio: "Shang-Chi.", genres: ['ACTION', 'COMEDY'], talentBase: 82 },
    { name: "Daisy Edgar-Jones", handle: "@daisyedgarjones", followers: 2 * M, netWorth: 2 * M, tier: 'RISING', occupation: 'ACTOR', bias: 'PRESTIGE', gender: 'FEMALE', bio: "Twisters.", genres: ['DRAMA', 'THRILLER', 'HORROR'], talentBase: 87 },
    { name: "Yahya Abdul-Mateen II", handle: "@yahya", followers: 1 * M, netWorth: 5 * M, tier: 'RISING', occupation: 'ACTOR', bias: 'MIXED', gender: 'MALE', bio: "Aquaman.", genres: ['ACTION', 'DRAMA', 'THRILLER'], talentBase: 89 }
];

const globalActor = (
    name: string,
    country: string,
    gender: Gender,
    tier: NPCTier,
    followersM: number,
    netWorthM: number,
    bias: NPCPrestige,
    genres: Genre[],
    talentBase = tier === 'A_LIST' ? 90 : tier === 'ESTABLISHED' ? 84 : 78
): RealCeleb => ({
    name,
    handle: `@${name.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
    followers: followersM * M,
    netWorth: netWorthM * M,
    tier,
    occupation: 'ACTOR',
    bias,
    gender,
    bio: `${country} screen star.`,
    country,
    genres,
    talentBase,
    traits: ['PROFESSIONAL', 'AMBITIOUS'],
    potential: tier === 'RISING' ? 88 : tier === 'ESTABLISHED' ? 84 : 90,
    isIndependent: true
});

const inferGenresFromKnownFor = (knownFor: string, category: ModTalentRow['category']): Genre[] => {
    const source = knownFor.toLowerCase();
    const genres: Genre[] = [];
    if (/action|martial|superhero|spy|thriller|crime|war|western|heist/.test(source)) genres.push('ACTION');
    if (/comedy|comic|stand|sketch|vlog|challenge/.test(source)) genres.push('COMEDY');
    if (/horror|gothic|supernatural|slasher|body horror/.test(source)) genres.push('HORROR');
    if (/sci|space|fantasy|streaming|digital|tech/.test(source)) genres.push('SCI_FI');
    if (/romance|romantic|love|period/.test(source)) genres.push('ROMANCE');
    if (/adventure|travel|epic|fantasy/.test(source)) genres.push('ADVENTURE');
    if (/drama|prestige|emotional|historical|indie|auteur/.test(source)) genres.push('DRAMA');
    if (/psychological|noir/.test(source)) genres.push('THRILLER');
    if (/mystery|detective|whodunit|case|investigation/.test(source)) genres.push('MYSTERY');
    if (category === 'director' && genres.length === 0) genres.push('DRAMA');
    return [...new Set(genres.length ? genres : ['DRAMA', 'COMEDY'])] as Genre[];
};

const modTalentToCeleb = (row: ModTalentRow): RealCeleb => ({
    name: row.name,
    handle: `@${row.name.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
    followers: Math.max(0, Math.floor(row.followersM * M)),
    netWorth: Math.max(250000, Math.floor(row.netWorthM * M)),
    tier: row.tier,
    occupation: row.category === 'director' ? 'DIRECTOR' : 'ACTOR',
    bias: row.prestigeBias,
    gender: row.gender,
    bio: `${row.country} ${row.forbesCategory.toLowerCase()}. ${row.knownFor}.`,
    country: row.country,
    genres: inferGenresFromKnownFor(row.knownFor, row.category),
    talentBase: row.tier === 'ICON' ? 94 : row.tier === 'A_LIST' ? 90 : row.tier === 'RISING' ? 78 : 84,
    traits: ['PROFESSIONAL', 'AMBITIOUS'],
    potential: row.tier === 'RISING' ? 88 : row.tier === 'INDIE' ? 82 : 86,
    isIndependent: true,
    age: row.age,
    forbesCategory: row.forbesCategory
});

const GLOBAL_ACTOR_EXPANSION: RealCeleb[] = [
    // United States
    globalActor("Jennifer Lawrence", "United States", 'FEMALE', 'A_LIST', 10, 160, 'MIXED', ['DRAMA', 'ACTION', 'COMEDY'], 91),
    globalActor("Joaquin Phoenix", "United States", 'MALE', 'A_LIST', 1, 80, 'PRESTIGE', ['DRAMA', 'THRILLER'], 97),
    globalActor("Samuel L. Jackson", "United States", 'MALE', 'A_LIST', 8, 250, 'COMMERCIAL', ['ACTION', 'THRILLER', 'SUPERHERO'], 88),
    globalActor("Anne Hathaway", "United States", 'FEMALE', 'ESTABLISHED', 32, 80, 'MIXED', ['DRAMA', 'COMEDY', 'ROMANCE'], 90),
    globalActor("Mark Ruffalo", "United States", 'MALE', 'ESTABLISHED', 20, 35, 'MIXED', ['DRAMA', 'SUPERHERO'], 87),
    globalActor("Jessica Chastain", "United States", 'FEMALE', 'ESTABLISHED', 6, 50, 'PRESTIGE', ['DRAMA', 'THRILLER'], 93),
    globalActor("Mahershala Ali", "United States", 'MALE', 'ESTABLISHED', 1, 12, 'PRESTIGE', ['DRAMA', 'THRILLER'], 94),
    globalActor("Amy Adams", "United States", 'FEMALE', 'ESTABLISHED', 1, 60, 'PRESTIGE', ['DRAMA', 'ROMANCE', 'COMEDY'], 92),
    globalActor("Oscar Isaac", "United States", 'MALE', 'ESTABLISHED', 1, 12, 'MIXED', ['DRAMA', 'SCI_FI', 'SUPERHERO'], 91),
    globalActor("Lupita Nyongo", "United States", 'FEMALE', 'ESTABLISHED', 11, 10, 'PRESTIGE', ['DRAMA', 'HORROR', 'SUPERHERO'], 92),

    // United Kingdom
    globalActor("Daniel Craig", "United Kingdom", 'MALE', 'A_LIST', 1, 160, 'COMMERCIAL', ['ACTION', 'THRILLER'], 88),
    globalActor("Kate Winslet", "United Kingdom", 'FEMALE', 'A_LIST', 2, 65, 'PRESTIGE', ['DRAMA', 'ROMANCE'], 96),
    globalActor("Benedict Cumberbatch", "United Kingdom", 'MALE', 'A_LIST', 4, 40, 'MIXED', ['DRAMA', 'SUPERHERO', 'THRILLER'], 92),
    globalActor("Idris Elba", "United Kingdom", 'MALE', 'A_LIST', 7, 40, 'COMMERCIAL', ['ACTION', 'DRAMA', 'THRILLER'], 89),
    globalActor("Tilda Swinton", "United Kingdom", 'FEMALE', 'ESTABLISHED', 1, 14, 'PRESTIGE', ['DRAMA', 'SCI_FI'], 95),
    globalActor("Daniel Kaluuya", "United Kingdom", 'MALE', 'ESTABLISHED', 1, 15, 'PRESTIGE', ['DRAMA', 'HORROR', 'THRILLER'], 93),
    globalActor("Olivia Colman", "United Kingdom", 'FEMALE', 'ESTABLISHED', 1, 12, 'PRESTIGE', ['DRAMA', 'COMEDY'], 95),
    globalActor("Dev Patel", "United Kingdom", 'MALE', 'ESTABLISHED', 1, 10, 'PRESTIGE', ['DRAMA', 'ACTION'], 90),
    globalActor("Emily Blunt", "United Kingdom", 'FEMALE', 'ESTABLISHED', 1, 80, 'MIXED', ['ACTION', 'COMEDY', 'THRILLER'], 89),
    globalActor("John Boyega", "United Kingdom", 'MALE', 'ESTABLISHED', 2, 8, 'MIXED', ['SCI_FI', 'ACTION', 'DRAMA'], 85),

    // Brazil
    globalActor("Wagner Moura", "Brazil", 'MALE', 'ESTABLISHED', 3, 10, 'PRESTIGE', ['DRAMA', 'THRILLER'], 91),
    globalActor("Alice Braga", "Brazil", 'FEMALE', 'ESTABLISHED', 1, 4, 'MIXED', ['ACTION', 'SCI_FI', 'DRAMA'], 86),
    globalActor("Rodrigo Santoro", "Brazil", 'MALE', 'ESTABLISHED', 1, 10, 'MIXED', ['ACTION', 'DRAMA', 'ROMANCE'], 85),
    globalActor("Sonia Braga", "Brazil", 'FEMALE', 'ESTABLISHED', 1, 60, 'PRESTIGE', ['DRAMA'], 93),
    globalActor("Fernanda Torres", "Brazil", 'FEMALE', 'ESTABLISHED', 1, 8, 'PRESTIGE', ['DRAMA', 'COMEDY'], 91),
    globalActor("Seu Jorge", "Brazil", 'MALE', 'ESTABLISHED', 2, 20, 'MIXED', ['DRAMA', 'COMEDY'], 82),
    globalActor("Bruna Marquezine", "Brazil", 'FEMALE', 'RISING', 45, 3, 'COMMERCIAL', ['ROMANCE', 'DRAMA', 'SUPERHERO'], 82),
    globalActor("Lazaro Ramos", "Brazil", 'MALE', 'ESTABLISHED', 6, 5, 'PRESTIGE', ['DRAMA', 'COMEDY'], 89),
    globalActor("Tais Araujo", "Brazil", 'FEMALE', 'ESTABLISHED', 12, 5, 'MIXED', ['DRAMA', 'COMEDY'], 87),
    globalActor("Selton Mello", "Brazil", 'MALE', 'ESTABLISHED', 2, 5, 'PRESTIGE', ['DRAMA', 'COMEDY'], 90),

    // Germany
    globalActor("Diane Kruger", "Germany", 'FEMALE', 'ESTABLISHED', 1, 24, 'MIXED', ['DRAMA', 'ACTION', 'THRILLER'], 87),
    globalActor("Daniel Bruhl", "Germany", 'MALE', 'ESTABLISHED', 1, 8, 'MIXED', ['DRAMA', 'THRILLER', 'SUPERHERO'], 89),
    globalActor("Matthias Schweighofer", "Germany", 'MALE', 'ESTABLISHED', 1, 10, 'COMMERCIAL', ['ACTION', 'COMEDY'], 82),
    globalActor("Franka Potente", "Germany", 'FEMALE', 'ESTABLISHED', 1, 18, 'MIXED', ['ACTION', 'THRILLER'], 86),
    globalActor("Moritz Bleibtreu", "Germany", 'MALE', 'ESTABLISHED', 1, 4, 'PRESTIGE', ['DRAMA', 'THRILLER'], 87),
    globalActor("Nina Hoss", "Germany", 'FEMALE', 'ESTABLISHED', 1, 3, 'PRESTIGE', ['DRAMA'], 92),
    globalActor("Jurgen Vogel", "Germany", 'MALE', 'ESTABLISHED', 1, 4, 'PRESTIGE', ['DRAMA', 'COMEDY'], 84),
    globalActor("August Diehl", "Germany", 'MALE', 'ESTABLISHED', 1, 5, 'PRESTIGE', ['DRAMA', 'THRILLER'], 89),
    globalActor("Karoline Herfurth", "Germany", 'FEMALE', 'ESTABLISHED', 1, 5, 'MIXED', ['COMEDY', 'ROMANCE'], 84),
    globalActor("Sandra Huller", "Germany", 'FEMALE', 'ESTABLISHED', 1, 4, 'PRESTIGE', ['DRAMA', 'THRILLER'], 94),

    // Canada
    globalActor("Rachel McAdams", "Canada", 'FEMALE', 'A_LIST', 1, 25, 'MIXED', ['ROMANCE', 'COMEDY', 'DRAMA'], 88),
    globalActor("Jim Carrey", "Canada", 'MALE', 'A_LIST', 1, 180, 'COMMERCIAL', ['COMEDY', 'DRAMA'], 90),
    globalActor("Sandra Oh", "Canada", 'FEMALE', 'ESTABLISHED', 5, 25, 'PRESTIGE', ['DRAMA', 'COMEDY'], 91),
    globalActor("Elliot Page", "Canada", 'MALE', 'ESTABLISHED', 6, 8, 'PRESTIGE', ['DRAMA', 'SCI_FI'], 86),
    globalActor("Cobie Smulders", "Canada", 'FEMALE', 'ESTABLISHED', 2, 25, 'COMMERCIAL', ['COMEDY', 'ACTION', 'SUPERHERO'], 82),
    globalActor("Hayden Christensen", "Canada", 'MALE', 'ESTABLISHED', 1, 12, 'COMMERCIAL', ['SCI_FI', 'DRAMA'], 80),
    globalActor("Tatiana Maslany", "Canada", 'FEMALE', 'ESTABLISHED', 1, 3, 'PRESTIGE', ['SCI_FI', 'DRAMA', 'SUPERHERO'], 91),
    globalActor("Donald Sutherland", "Canada", 'MALE', 'ICON', 1, 60, 'PRESTIGE', ['DRAMA', 'THRILLER'], 94),
    globalActor("Evangeline Lilly", "Canada", 'FEMALE', 'ESTABLISHED', 2, 15, 'COMMERCIAL', ['ACTION', 'ADVENTURE', 'SUPERHERO'], 81),
    globalActor("Finn Wolfhard", "Canada", 'MALE', 'RISING', 26, 7, 'COMMERCIAL', ['HORROR', 'SCI_FI', 'DRAMA'], 82),

    // India
    globalActor("Shah Rukh Khan", "India", 'MALE', 'A_LIST', 45, 750, 'COMMERCIAL', ['ROMANCE', 'ACTION', 'DRAMA'], 92),
    globalActor("Deepika Padukone", "India", 'FEMALE', 'A_LIST', 80, 60, 'MIXED', ['ROMANCE', 'DRAMA', 'ACTION'], 90),
    globalActor("Aamir Khan", "India", 'MALE', 'A_LIST', 4, 230, 'PRESTIGE', ['DRAMA', 'COMEDY', 'ACTION'], 93),
    globalActor("Priyanka Chopra Jonas", "India", 'FEMALE', 'A_LIST', 90, 80, 'MIXED', ['DRAMA', 'ACTION', 'ROMANCE'], 88),
    globalActor("Hrithik Roshan", "India", 'MALE', 'A_LIST', 48, 375, 'COMMERCIAL', ['ACTION', 'ROMANCE', 'THRILLER'], 88),
    globalActor("Alia Bhatt", "India", 'FEMALE', 'A_LIST', 85, 25, 'MIXED', ['DRAMA', 'ROMANCE', 'COMEDY'], 90),
    globalActor("Ranbir Kapoor", "India", 'MALE', 'ESTABLISHED', 1, 45, 'MIXED', ['DRAMA', 'ROMANCE', 'ACTION'], 88),
    globalActor("Kareena Kapoor Khan", "India", 'FEMALE', 'ESTABLISHED', 12, 60, 'COMMERCIAL', ['COMEDY', 'ROMANCE', 'DRAMA'], 87),
    globalActor("Vijay", "India", 'MALE', 'A_LIST', 12, 55, 'COMMERCIAL', ['ACTION', 'DRAMA'], 85),
    globalActor("Nayanthara", "India", 'FEMALE', 'A_LIST', 8, 25, 'COMMERCIAL', ['DRAMA', 'ACTION', 'ROMANCE'], 86),

    // Nigeria
    globalActor("Genevieve Nnaji", "Nigeria", 'FEMALE', 'A_LIST', 8, 10, 'PRESTIGE', ['DRAMA', 'ROMANCE'], 90),
    globalActor("Ramsey Nouah", "Nigeria", 'MALE', 'ESTABLISHED', 1, 5, 'MIXED', ['DRAMA', 'ROMANCE'], 86),
    globalActor("Omotola Jalade Ekeinde", "Nigeria", 'FEMALE', 'A_LIST', 6, 7, 'MIXED', ['DRAMA', 'ROMANCE'], 88),
    globalActor("Rita Dominic", "Nigeria", 'FEMALE', 'ESTABLISHED', 7, 5, 'PRESTIGE', ['DRAMA'], 88),
    globalActor("Jim Iyke", "Nigeria", 'MALE', 'ESTABLISHED', 3, 5, 'COMMERCIAL', ['ACTION', 'DRAMA'], 82),
    globalActor("Funke Akindele", "Nigeria", 'FEMALE', 'A_LIST', 17, 12, 'COMMERCIAL', ['COMEDY', 'DRAMA'], 87),
    globalActor("Richard Mofe-Damijo", "Nigeria", 'MALE', 'ESTABLISHED', 3, 15, 'PRESTIGE', ['DRAMA'], 89),
    globalActor("Adesua Etomi", "Nigeria", 'FEMALE', 'ESTABLISHED', 5, 3, 'PRESTIGE', ['DRAMA', 'ROMANCE'], 86),
    globalActor("Kunle Remi", "Nigeria", 'MALE', 'RISING', 1, 2, 'MIXED', ['DRAMA', 'ROMANCE'], 81),
    globalActor("Bimbo Ademoye", "Nigeria", 'FEMALE', 'RISING', 4, 2, 'COMMERCIAL', ['COMEDY', 'DRAMA'], 82),

    // Italy
    globalActor("Sophia Loren", "Italy", 'FEMALE', 'ICON', 1, 150, 'PRESTIGE', ['DRAMA', 'ROMANCE'], 96),
    globalActor("Monica Bellucci", "Italy", 'FEMALE', 'A_LIST', 5, 45, 'MIXED', ['DRAMA', 'ACTION', 'ROMANCE'], 88),
    globalActor("Toni Servillo", "Italy", 'MALE', 'ESTABLISHED', 1, 5, 'PRESTIGE', ['DRAMA'], 93),
    globalActor("Pierfrancesco Favino", "Italy", 'MALE', 'ESTABLISHED', 1, 5, 'PRESTIGE', ['DRAMA', 'THRILLER'], 90),
    globalActor("Alessandro Borghi", "Italy", 'MALE', 'ESTABLISHED', 1, 3, 'MIXED', ['DRAMA', 'THRILLER'], 86),
    globalActor("Luca Marinelli", "Italy", 'MALE', 'ESTABLISHED', 1, 3, 'PRESTIGE', ['DRAMA', 'ACTION'], 89),
    globalActor("Matilda De Angelis", "Italy", 'FEMALE', 'RISING', 1, 2, 'MIXED', ['DRAMA', 'THRILLER'], 83),
    globalActor("Valeria Golino", "Italy", 'FEMALE', 'ESTABLISHED', 1, 10, 'PRESTIGE', ['DRAMA', 'ROMANCE'], 88),
    globalActor("Riccardo Scamarcio", "Italy", 'MALE', 'ESTABLISHED', 1, 5, 'MIXED', ['ROMANCE', 'DRAMA'], 84),
    globalActor("Michele Morrone", "Italy", 'MALE', 'RISING', 16, 4, 'COMMERCIAL', ['ROMANCE', 'DRAMA'], 78),

    // France
    globalActor("Marion Cotillard", "France", 'FEMALE', 'A_LIST', 2, 50, 'PRESTIGE', ['DRAMA', 'ROMANCE'], 95),
    globalActor("Omar Sy", "France", 'MALE', 'A_LIST', 3, 10, 'COMMERCIAL', ['COMEDY', 'ACTION', 'DRAMA'], 87),
    globalActor("Lea Seydoux", "France", 'FEMALE', 'ESTABLISHED', 1, 5, 'PRESTIGE', ['DRAMA', 'ACTION', 'ROMANCE'], 88),
    globalActor("Vincent Cassel", "France", 'MALE', 'ESTABLISHED', 2, 40, 'MIXED', ['THRILLER', 'DRAMA', 'ACTION'], 89),
    globalActor("Juliette Binoche", "France", 'FEMALE', 'A_LIST', 1, 20, 'PRESTIGE', ['DRAMA', 'ROMANCE'], 95),
    globalActor("Jean Dujardin", "France", 'MALE', 'ESTABLISHED', 1, 16, 'MIXED', ['COMEDY', 'DRAMA'], 88),
    globalActor("Eva Green", "France", 'FEMALE', 'ESTABLISHED', 1, 10, 'MIXED', ['THRILLER', 'HORROR', 'DRAMA'], 88),
    globalActor("Adèle Exarchopoulos", "France", 'FEMALE', 'ESTABLISHED', 1, 3, 'PRESTIGE', ['DRAMA', 'ROMANCE'], 87),
    globalActor("Louis Garrel", "France", 'MALE', 'ESTABLISHED', 1, 5, 'PRESTIGE', ['DRAMA', 'ROMANCE'], 86),
    globalActor("Noemie Merlant", "France", 'FEMALE', 'RISING', 1, 2, 'PRESTIGE', ['DRAMA', 'ROMANCE'], 88),

    // South Africa
    globalActor("Charlize Theron", "South Africa", 'FEMALE', 'A_LIST', 7, 200, 'MIXED', ['ACTION', 'DRAMA', 'THRILLER'], 94),
    globalActor("Sharlto Copley", "South Africa", 'MALE', 'ESTABLISHED', 1, 15, 'MIXED', ['SCI_FI', 'ACTION', 'THRILLER'], 84),
    globalActor("Thuso Mbedu", "South Africa", 'FEMALE', 'RISING', 1, 2, 'PRESTIGE', ['DRAMA', 'ACTION'], 87),
    globalActor("John Kani", "South Africa", 'MALE', 'ESTABLISHED', 1, 5, 'PRESTIGE', ['DRAMA', 'SUPERHERO'], 89),
    globalActor("Pearl Thusi", "South Africa", 'FEMALE', 'ESTABLISHED', 4, 3, 'COMMERCIAL', ['ACTION', 'DRAMA'], 82),
    globalActor("Terry Pheto", "South Africa", 'FEMALE', 'ESTABLISHED', 1, 2, 'PRESTIGE', ['DRAMA'], 86),
    globalActor("Connie Ferguson", "South Africa", 'FEMALE', 'ESTABLISHED', 5, 4, 'COMMERCIAL', ['DRAMA'], 83),
    globalActor("Sello Maake KaNcube", "South Africa", 'MALE', 'ESTABLISHED', 1, 3, 'PRESTIGE', ['DRAMA'], 88),
    globalActor("Nomzamo Mbatha", "South Africa", 'FEMALE', 'RISING', 4, 3, 'MIXED', ['DRAMA', 'COMEDY'], 83),
    globalActor("Trevor Noah", "South Africa", 'MALE', 'A_LIST', 9, 100, 'COMMERCIAL', ['COMEDY', 'DRAMA'], 82),

    // Spain
    globalActor("Penelope Cruz", "Spain", 'FEMALE', 'A_LIST', 7, 85, 'PRESTIGE', ['DRAMA', 'ROMANCE'], 94),
    globalActor("Javier Bardem", "Spain", 'MALE', 'A_LIST', 1, 30, 'PRESTIGE', ['DRAMA', 'THRILLER'], 96),
    globalActor("Antonio Banderas", "Spain", 'MALE', 'A_LIST', 4, 50, 'MIXED', ['ACTION', 'DRAMA', 'ROMANCE'], 89),
    globalActor("Ester Exposito", "Spain", 'FEMALE', 'RISING', 25, 3, 'COMMERCIAL', ['DRAMA', 'THRILLER'], 80),
    globalActor("Miguel Herran", "Spain", 'MALE', 'RISING', 13, 2, 'COMMERCIAL', ['THRILLER', 'DRAMA'], 81),
    globalActor("Úrsula Corberó", "Spain", 'FEMALE', 'ESTABLISHED', 20, 3, 'COMMERCIAL', ['ACTION', 'THRILLER'], 83),
    globalActor("Itziar Ituño", "Spain", 'FEMALE', 'ESTABLISHED', 6, 2, 'MIXED', ['THRILLER', 'DRAMA'], 83),
    globalActor("Mario Casas", "Spain", 'MALE', 'ESTABLISHED', 8, 4, 'COMMERCIAL', ['ROMANCE', 'THRILLER'], 82),
    globalActor("Paz Vega", "Spain", 'FEMALE', 'ESTABLISHED', 1, 10, 'MIXED', ['DRAMA', 'ROMANCE'], 84),
    globalActor("Pedro Alonso", "Spain", 'MALE', 'ESTABLISHED', 8, 6, 'COMMERCIAL', ['THRILLER', 'DRAMA'], 83),

    // Australia
    globalActor("Nicole Kidman", "Australia", 'FEMALE', 'A_LIST', 10, 250, 'PRESTIGE', ['DRAMA', 'THRILLER', 'ROMANCE'], 94),
    globalActor("Hugh Jackman", "Australia", 'MALE', 'A_LIST', 32, 180, 'COMMERCIAL', ['ACTION', 'DRAMA', 'SUPERHERO'], 90),
    globalActor("Cate Blanchett", "Australia", 'FEMALE', 'A_LIST', 1, 95, 'PRESTIGE', ['DRAMA', 'ADVENTURE'], 97),
    globalActor("Russell Crowe", "Australia", 'MALE', 'A_LIST', 1, 120, 'PRESTIGE', ['ACTION', 'DRAMA'], 92),
    globalActor("Naomi Watts", "Australia", 'FEMALE', 'ESTABLISHED', 2, 35, 'PRESTIGE', ['DRAMA', 'HORROR', 'THRILLER'], 89),
    globalActor("Sam Worthington", "Australia", 'MALE', 'ESTABLISHED', 1, 30, 'COMMERCIAL', ['SCI_FI', 'ACTION', 'ADVENTURE'], 80),
    globalActor("Rebel Wilson", "Australia", 'FEMALE', 'ESTABLISHED', 11, 22, 'COMMERCIAL', ['COMEDY'], 79),
    globalActor("Joel Edgerton", "Australia", 'MALE', 'ESTABLISHED', 1, 4, 'MIXED', ['DRAMA', 'THRILLER'], 86),
    globalActor("Mia Wasikowska", "Australia", 'FEMALE', 'ESTABLISHED', 1, 8, 'PRESTIGE', ['DRAMA', 'ADVENTURE'], 86),
    globalActor("Ben Mendelsohn", "Australia", 'MALE', 'ESTABLISHED', 1, 9, 'MIXED', ['DRAMA', 'THRILLER', 'SCI_FI'], 87),

    // Philippines
    globalActor("Dingdong Dantes", "Philippines", 'MALE', 'A_LIST', 7, 8, 'COMMERCIAL', ['DRAMA', 'ROMANCE', 'ACTION'], 84),
    globalActor("Marian Rivera", "Philippines", 'FEMALE', 'A_LIST', 13, 6, 'COMMERCIAL', ['DRAMA', 'ROMANCE'], 84),
    globalActor("Kathryn Bernardo", "Philippines", 'FEMALE', 'A_LIST', 20, 8, 'COMMERCIAL', ['ROMANCE', 'DRAMA'], 86),
    globalActor("Daniel Padilla", "Philippines", 'MALE', 'A_LIST', 5, 6, 'COMMERCIAL', ['ROMANCE', 'DRAMA'], 82),
    globalActor("Nadine Lustre", "Philippines", 'FEMALE', 'ESTABLISHED', 12, 4, 'MIXED', ['ROMANCE', 'DRAMA'], 83),
    globalActor("Liza Soberano", "Philippines", 'FEMALE', 'ESTABLISHED', 18, 6, 'COMMERCIAL', ['ROMANCE', 'COMEDY'], 82),
    globalActor("Anne Curtis", "Philippines", 'FEMALE', 'A_LIST', 19, 10, 'COMMERCIAL', ['ROMANCE', 'COMEDY', 'DRAMA'], 83),
    globalActor("Alden Richards", "Philippines", 'MALE', 'ESTABLISHED', 4, 5, 'COMMERCIAL', ['ROMANCE', 'DRAMA'], 82),
    globalActor("Jericho Rosales", "Philippines", 'MALE', 'ESTABLISHED', 2, 4, 'PRESTIGE', ['DRAMA', 'ROMANCE'], 84),
    globalActor("Bea Alonzo", "Philippines", 'FEMALE', 'ESTABLISHED', 12, 6, 'MIXED', ['DRAMA', 'ROMANCE'], 85),

    // Netherlands
    globalActor("Carice van Houten", "Netherlands", 'FEMALE', 'ESTABLISHED', 2, 5, 'MIXED', ['DRAMA', 'SCI_FI', 'THRILLER'], 88),
    globalActor("Famke Janssen", "Netherlands", 'FEMALE', 'ESTABLISHED', 1, 20, 'COMMERCIAL', ['ACTION', 'THRILLER', 'SUPERHERO'], 84),
    globalActor("Rutger Hauer", "Netherlands", 'MALE', 'ICON', 1, 16, 'PRESTIGE', ['SCI_FI', 'THRILLER', 'DRAMA'], 92),
    globalActor("Michiel Huisman", "Netherlands", 'MALE', 'ESTABLISHED', 1, 3, 'MIXED', ['DRAMA', 'ROMANCE'], 83),
    globalActor("Thekla Reuten", "Netherlands", 'FEMALE', 'ESTABLISHED', 1, 3, 'PRESTIGE', ['DRAMA', 'THRILLER'], 85),
    globalActor("Marwan Kenzari", "Netherlands", 'MALE', 'ESTABLISHED', 1, 3, 'MIXED', ['ACTION', 'ADVENTURE', 'DRAMA'], 84),
    globalActor("Halina Reijn", "Netherlands", 'FEMALE', 'ESTABLISHED', 1, 2, 'PRESTIGE', ['DRAMA', 'THRILLER'], 84),
    globalActor("Barry Atsma", "Netherlands", 'MALE', 'ESTABLISHED', 1, 3, 'MIXED', ['DRAMA', 'THRILLER'], 83),
    globalActor("Abbey Hoes", "Netherlands", 'FEMALE', 'RISING', 1, 1, 'MIXED', ['DRAMA', 'ROMANCE'], 80),
    globalActor("Jeroen Krabbe", "Netherlands", 'MALE', 'ESTABLISHED', 1, 4, 'PRESTIGE', ['DRAMA', 'THRILLER'], 86),

    // Indonesia
    globalActor("Iko Uwais", "Indonesia", 'MALE', 'A_LIST', 2, 4, 'COMMERCIAL', ['ACTION', 'THRILLER'], 88),
    globalActor("Joe Taslim", "Indonesia", 'MALE', 'ESTABLISHED', 1, 3, 'COMMERCIAL', ['ACTION', 'THRILLER'], 86),
    globalActor("Reza Rahadian", "Indonesia", 'MALE', 'A_LIST', 4, 5, 'PRESTIGE', ['DRAMA', 'ROMANCE'], 90),
    globalActor("Chelsea Islan", "Indonesia", 'FEMALE', 'ESTABLISHED', 12, 2, 'MIXED', ['DRAMA', 'ROMANCE'], 83),
    globalActor("Dian Sastrowardoyo", "Indonesia", 'FEMALE', 'A_LIST', 10, 4, 'PRESTIGE', ['DRAMA', 'ROMANCE'], 87),
    globalActor("Nicholas Saputra", "Indonesia", 'MALE', 'ESTABLISHED', 1, 3, 'PRESTIGE', ['DRAMA', 'ROMANCE'], 85),
    globalActor("Tara Basro", "Indonesia", 'FEMALE', 'ESTABLISHED', 1, 2, 'PRESTIGE', ['HORROR', 'DRAMA'], 85),
    globalActor("Raline Shah", "Indonesia", 'FEMALE', 'ESTABLISHED', 9, 3, 'COMMERCIAL', ['DRAMA', 'ROMANCE'], 82),
    globalActor("Vino G. Bastian", "Indonesia", 'MALE', 'ESTABLISHED', 5, 3, 'MIXED', ['DRAMA', 'ACTION'], 84),
    globalActor("Julie Estelle", "Indonesia", 'FEMALE', 'ESTABLISHED', 1, 2, 'COMMERCIAL', ['ACTION', 'HORROR'], 83),

    // Türkiye
    globalActor("Kivanc Tatlitug", "Türkiye", 'MALE', 'A_LIST', 4, 15, 'COMMERCIAL', ['DRAMA', 'ROMANCE'], 85),
    globalActor("Beren Saat", "Türkiye", 'FEMALE', 'A_LIST', 6, 10, 'PRESTIGE', ['DRAMA', 'ROMANCE'], 87),
    globalActor("Tuba Buyukustun", "Türkiye", 'FEMALE', 'A_LIST', 6, 10, 'MIXED', ['DRAMA', 'ROMANCE'], 86),
    globalActor("Engin Akyurek", "Türkiye", 'MALE', 'A_LIST', 2, 8, 'PRESTIGE', ['DRAMA', 'ROMANCE'], 87),
    globalActor("Burak Ozcivit", "Türkiye", 'MALE', 'A_LIST', 25, 12, 'COMMERCIAL', ['ACTION', 'DRAMA', 'ROMANCE'], 84),
    globalActor("Hande Ercel", "Türkiye", 'FEMALE', 'A_LIST', 31, 8, 'COMMERCIAL', ['ROMANCE', 'COMEDY'], 82),
    globalActor("Can Yaman", "Türkiye", 'MALE', 'ESTABLISHED', 11, 8, 'COMMERCIAL', ['ROMANCE', 'COMEDY'], 81),
    globalActor("Demet Ozdemir", "Türkiye", 'FEMALE', 'ESTABLISHED', 16, 6, 'COMMERCIAL', ['ROMANCE', 'COMEDY'], 82),
    globalActor("Fahriye Evcen", "Türkiye", 'FEMALE', 'ESTABLISHED', 13, 10, 'MIXED', ['DRAMA', 'ROMANCE'], 82),
    globalActor("Haluk Bilginer", "Türkiye", 'MALE', 'ESTABLISHED', 1, 5, 'PRESTIGE', ['DRAMA', 'THRILLER'], 91),

    // Russia
    globalActor("Danila Kozlovsky", "Russia", 'MALE', 'A_LIST', 1, 5, 'MIXED', ['ACTION', 'DRAMA'], 85),
    globalActor("Svetlana Khodchenkova", "Russia", 'FEMALE', 'ESTABLISHED', 1, 3, 'MIXED', ['ACTION', 'DRAMA', 'THRILLER'], 84),
    globalActor("Yuliya Snigir", "Russia", 'FEMALE', 'ESTABLISHED', 1, 2, 'PRESTIGE', ['DRAMA', 'ACTION'], 83),
    globalActor("Konstantin Khabensky", "Russia", 'MALE', 'ESTABLISHED', 1, 5, 'PRESTIGE', ['DRAMA', 'THRILLER'], 90),
    globalActor("Chulpan Khamatova", "Russia", 'FEMALE', 'ESTABLISHED', 1, 3, 'PRESTIGE', ['DRAMA'], 91),
    globalActor("Oksana Akinshina", "Russia", 'FEMALE', 'ESTABLISHED', 1, 2, 'MIXED', ['DRAMA', 'THRILLER'], 84),
    globalActor("Aleksei Serebryakov", "Russia", 'MALE', 'ESTABLISHED', 1, 4, 'PRESTIGE', ['DRAMA', 'THRILLER'], 88),
    globalActor("Irina Starshenbaum", "Russia", 'FEMALE', 'RISING', 1, 1, 'MIXED', ['SCI_FI', 'DRAMA'], 80),
    globalActor("Alexander Petrov", "Russia", 'MALE', 'ESTABLISHED', 1, 3, 'COMMERCIAL', ['DRAMA', 'ACTION'], 83),
    globalActor("Viktoriya Isakova", "Russia", 'FEMALE', 'ESTABLISHED', 1, 2, 'PRESTIGE', ['DRAMA'], 86),

    // Mexico
    globalActor("Salma Hayek", "Mexico", 'FEMALE', 'A_LIST', 28, 200, 'MIXED', ['DRAMA', 'COMEDY', 'ACTION'], 89),
    globalActor("Diego Luna", "Mexico", 'MALE', 'A_LIST', 3, 12, 'MIXED', ['DRAMA', 'SCI_FI', 'ACTION'], 88),
    globalActor("Gael Garcia Bernal", "Mexico", 'MALE', 'A_LIST', 2, 12, 'PRESTIGE', ['DRAMA', 'ROMANCE'], 91),
    globalActor("Eiza Gonzalez", "Mexico", 'FEMALE', 'ESTABLISHED', 8, 5, 'COMMERCIAL', ['ACTION', 'THRILLER'], 82),
    globalActor("Karla Souza", "Mexico", 'FEMALE', 'ESTABLISHED', 5, 3, 'MIXED', ['COMEDY', 'DRAMA'], 82),
    globalActor("Demián Bichir", "Mexico", 'MALE', 'ESTABLISHED', 1, 10, 'PRESTIGE', ['DRAMA', 'THRILLER'], 89),
    globalActor("Yalitza Aparicio", "Mexico", 'FEMALE', 'RISING', 2, 1, 'PRESTIGE', ['DRAMA'], 84),
    globalActor("Kate del Castillo", "Mexico", 'FEMALE', 'ESTABLISHED', 10, 10, 'COMMERCIAL', ['DRAMA', 'ACTION'], 83),
    globalActor("Tenoch Huerta", "Mexico", 'MALE', 'ESTABLISHED', 1, 5, 'MIXED', ['DRAMA', 'SUPERHERO'], 85),
    globalActor("Maite Perroni", "Mexico", 'FEMALE', 'ESTABLISHED', 13, 6, 'COMMERCIAL', ['ROMANCE', 'DRAMA'], 81),

    // Poland
    globalActor("Joanna Kulig", "Poland", 'FEMALE', 'ESTABLISHED', 1, 2, 'PRESTIGE', ['DRAMA', 'ROMANCE'], 87),
    globalActor("Tomasz Kot", "Poland", 'MALE', 'ESTABLISHED', 1, 3, 'PRESTIGE', ['DRAMA'], 87),
    globalActor("Agnieszka Grochowska", "Poland", 'FEMALE', 'ESTABLISHED', 1, 2, 'PRESTIGE', ['DRAMA', 'THRILLER'], 86),
    globalActor("Marcin Dorocinski", "Poland", 'MALE', 'ESTABLISHED', 1, 3, 'MIXED', ['DRAMA', 'ACTION'], 85),
    globalActor("Magdalena Cielecka", "Poland", 'FEMALE', 'ESTABLISHED', 1, 2, 'PRESTIGE', ['DRAMA'], 86),
    globalActor("Maciej Stuhr", "Poland", 'MALE', 'ESTABLISHED', 1, 3, 'MIXED', ['DRAMA', 'COMEDY'], 84),
    globalActor("Borys Szyc", "Poland", 'MALE', 'ESTABLISHED', 1, 3, 'COMMERCIAL', ['DRAMA', 'COMEDY'], 83),
    globalActor("Maja Ostaszewska", "Poland", 'FEMALE', 'ESTABLISHED', 1, 2, 'PRESTIGE', ['DRAMA'], 87),
    globalActor("Dawid Ogrodnik", "Poland", 'MALE', 'RISING', 1, 1, 'PRESTIGE', ['DRAMA'], 85),
    globalActor("Weronika Rosati", "Poland", 'FEMALE', 'ESTABLISHED', 1, 3, 'MIXED', ['DRAMA', 'THRILLER'], 82),

    // Ireland
    globalActor("Saoirse Ronan", "Ireland", 'FEMALE', 'A_LIST', 1, 9, 'PRESTIGE', ['DRAMA', 'ROMANCE'], 95),
    globalActor("Colin Farrell", "Ireland", 'MALE', 'A_LIST', 1, 80, 'MIXED', ['DRAMA', 'ACTION', 'THRILLER'], 91),
    globalActor("Brendan Gleeson", "Ireland", 'MALE', 'ESTABLISHED', 1, 8, 'PRESTIGE', ['DRAMA', 'COMEDY'], 91),
    globalActor("Domhnall Gleeson", "Ireland", 'MALE', 'ESTABLISHED', 1, 7, 'MIXED', ['DRAMA', 'SCI_FI', 'COMEDY'], 87),
    globalActor("Caitriona Balfe", "Ireland", 'FEMALE', 'ESTABLISHED', 2, 4, 'MIXED', ['DRAMA', 'ROMANCE'], 85),
    globalActor("Andrew Scott", "Ireland", 'MALE', 'ESTABLISHED', 1, 8, 'PRESTIGE', ['DRAMA', 'THRILLER'], 91),
    globalActor("Aidan Turner", "Ireland", 'MALE', 'ESTABLISHED', 1, 5, 'MIXED', ['DRAMA', 'ROMANCE', 'ADVENTURE'], 84),
    globalActor("Jamie Dornan", "Ireland", 'MALE', 'ESTABLISHED', 4, 14, 'MIXED', ['DRAMA', 'THRILLER', 'ROMANCE'], 85),
    globalActor("Jessie Buckley", "Ireland", 'FEMALE', 'RISING', 1, 2, 'PRESTIGE', ['DRAMA', 'THRILLER'], 90),
    globalActor("Ruth Negga", "Ireland", 'FEMALE', 'ESTABLISHED', 1, 4, 'PRESTIGE', ['DRAMA', 'ROMANCE'], 88),

    // Sweden
    globalActor("Alexander Skarsgard", "Sweden", 'MALE', 'A_LIST', 1, 14, 'MIXED', ['DRAMA', 'ACTION', 'THRILLER'], 87),
    globalActor("Alicia Vikander", "Sweden", 'FEMALE', 'A_LIST', 1, 8, 'PRESTIGE', ['DRAMA', 'ACTION', 'ADVENTURE'], 91),
    globalActor("Noomi Rapace", "Sweden", 'FEMALE', 'ESTABLISHED', 1, 20, 'MIXED', ['THRILLER', 'SCI_FI', 'DRAMA'], 88),
    globalActor("Stellan Skarsgard", "Sweden", 'MALE', 'A_LIST', 1, 50, 'PRESTIGE', ['DRAMA', 'SCI_FI', 'SUPERHERO'], 92),
    globalActor("Bill Skarsgard", "Sweden", 'MALE', 'ESTABLISHED', 1, 5, 'MIXED', ['HORROR', 'ACTION', 'DRAMA'], 86),
    globalActor("Rebecca Ferguson", "Sweden", 'FEMALE', 'A_LIST', 1, 6, 'COMMERCIAL', ['ACTION', 'SCI_FI', 'THRILLER'], 87),
    globalActor("Joel Kinnaman", "Sweden", 'MALE', 'ESTABLISHED', 1, 14, 'COMMERCIAL', ['ACTION', 'SCI_FI', 'THRILLER'], 84),
    globalActor("Gustaf Skarsgard", "Sweden", 'MALE', 'ESTABLISHED', 1, 8, 'MIXED', ['DRAMA', 'ADVENTURE'], 84),
    globalActor("Lena Olin", "Sweden", 'FEMALE', 'ESTABLISHED', 1, 5, 'PRESTIGE', ['DRAMA', 'THRILLER'], 87),
    globalActor("Malin Akerman", "Sweden", 'FEMALE', 'ESTABLISHED', 1, 10, 'COMMERCIAL', ['COMEDY', 'ACTION', 'ROMANCE'], 81),
];

const REAL_DIRECTORS: RealCeleb[] = [
    // CUSTOM ELITE DIRECTOR
    { name: "Nyanika Mishra", handle: "@nyanikacinema", followers: 5 * M, netWorth: 500 * M, tier: 'A_LIST', occupation: 'DIRECTOR', bias: 'PRESTIGE', gender: 'FEMALE', bio: "Every frame is a masterpiece. The Midas Touch.", talentBase: 95 },
    
    { name: "Christopher Nolan", handle: "@nolan_verse", followers: 1 * M, netWorth: 250 * M, tier: 'A_LIST', occupation: 'DIRECTOR', bias: 'PRESTIGE', gender: 'MALE', bio: "Film is tangible.", talentBase: 98 },
    { name: "Greta Gerwig", handle: "@gretagerwig_fans", followers: 500000, netWorth: 15 * M, tier: 'A_LIST', occupation: 'DIRECTOR', bias: 'MIXED', gender: 'FEMALE', bio: "I like pink.", talentBase: 92 },
    { name: "Steven Spielberg", handle: "@amblin", followers: 2 * M, netWorth: 8000 * M, tier: 'A_LIST', occupation: 'DIRECTOR', bias: 'COMMERCIAL', gender: 'MALE', bio: "Amblin Entertainment.", talentBase: 96 },
    { name: "Martin Scorsese", handle: "@martinscorsese_", followers: 2 * M, netWorth: 200 * M, tier: 'A_LIST', occupation: 'DIRECTOR', bias: 'PRESTIGE', gender: 'MALE', bio: "Cinema.", talentBase: 97 },
    { name: "Quentin Tarantino", handle: "@tarantinoxx", followers: 4 * M, netWorth: 120 * M, tier: 'A_LIST', occupation: 'DIRECTOR', bias: 'PRESTIGE', gender: 'MALE', bio: "Feet enthusiast.", talentBase: 94 },
    { name: "Denis Villeneuve", handle: "@denisvilleneuve_official", followers: 300000, netWorth: 30 * M, tier: 'ESTABLISHED', occupation: 'DIRECTOR', bias: 'PRESTIGE', gender: 'MALE', bio: "Dune.", talentBase: 93 },
    { name: "Jordan Peele", handle: "@jordanpeele", followers: 2 * M, netWorth: 50 * M, tier: 'ESTABLISHED', occupation: 'DIRECTOR', bias: 'MIXED', gender: 'MALE', bio: "Monkeypaw Productions.", talentBase: 88 },
    { name: "Wes Anderson", handle: "@wesandersonplanet", followers: 1 * M, netWorth: 50 * M, tier: 'ESTABLISHED', occupation: 'DIRECTOR', bias: 'PRESTIGE', gender: 'MALE', bio: "Symmetry.", talentBase: 90 },
    { name: "James Cameron", handle: "@jamescameron", followers: 1 * M, netWorth: 700 * M, tier: 'A_LIST', occupation: 'DIRECTOR', bias: 'COMMERCIAL', gender: 'MALE', bio: "I see you.", talentBase: 95 },
    { name: "David Fincher", handle: "@davidfincherfans", followers: 200000, netWorth: 100 * M, tier: 'ESTABLISHED', occupation: 'DIRECTOR', bias: 'PRESTIGE', gender: 'MALE', bio: "Perfectionist.", talentBase: 92 },
    { name: "Ryan Coogler", handle: "@proxymedia", followers: 150000, netWorth: 25 * M, tier: 'ESTABLISHED', occupation: 'DIRECTOR', bias: 'COMMERCIAL', gender: 'MALE', bio: "Wakanda Forever.", talentBase: 87 },
    { name: "Zack Snyder", handle: "@zacksnyder", followers: 6 * M, netWorth: 60 * M, tier: 'ESTABLISHED', occupation: 'DIRECTOR', bias: 'COMMERCIAL', gender: 'MALE', bio: "Slow motion.", talentBase: 78 },
    { name: "Chloé Zhao", handle: "@chloezhao", followers: 200000, netWorth: 5 * M, tier: 'RISING', occupation: 'DIRECTOR', bias: 'PRESTIGE', gender: 'FEMALE', bio: "Nomadland.", talentBase: 89 },
    { name: "James Gunn", handle: "@jamesgunn", followers: 3 * M, netWorth: 50 * M, tier: 'ESTABLISHED', occupation: 'DIRECTOR', bias: 'COMMERCIAL', gender: 'MALE', bio: "DC Studios CEO.", talentBase: 85 },
    { name: "Bong Joon-ho", handle: "@bongjoonho", followers: 100000, netWorth: 30 * M, tier: 'ESTABLISHED', occupation: 'DIRECTOR', bias: 'PRESTIGE', gender: 'MALE', bio: "Parasite.", talentBase: 96 },
    // CUSTOM DIRECTOR (Zeesh, 2026-11-09): good and dependable, never the best in the room. Talent 83 sits between
    // Zack Snyder (78) and James Gunn (85); kept last so his id is celeb_dir_16 and no other director's id moves.
    { name: "James Wilson", handle: "@jameswilsonfilms", followers: 420000, netWorth: 22 * M, tier: 'ESTABLISHED', occupation: 'DIRECTOR', bias: 'MIXED', gender: 'MALE', bio: "Tense, character-first thrillers on a sensible budget. Shoots on location whenever he can.", talentBase: 83, genres: ['THRILLER', 'DRAMA', 'CRIME'] }
];

const existingModTalentNames = new Set([
    ...REAL_ACTORS,
    ...REAL_DIRECTORS,
    ...GLOBAL_ACTOR_EXPANSION
].map(celeb => normalizeTalentName(celeb.name)));

const CSV_TALENT_EXPANSION: RealCeleb[] = MOD_TALENT_ROWS
    .concat(MOD_TALENT_SUPPLEMENT_ROWS)
    .filter(row => row.category === 'actor' || row.category === 'director')
    .filter(row => !existingModTalentNames.has(normalizeTalentName(row.name)))
    .map(modTalentToCeleb);

const GLOBAL_TALENT_EXPANSION: RealCeleb[] = [
    ...GLOBAL_ACTOR_EXPANSION,
    ...CSV_TALENT_EXPANSION
];

// --- RANDOM NPC GENERATOR (For low budget filler) ---
const FIRST_NAMES = ['Kai', 'Luna', 'Nova', 'Ezra', 'Milo', 'Ayla', 'Finn', 'Ivy', 'Leo', 'Mia', 'Jax', 'Zoey', 'Ash', 'Sky', 'River', 'Sage', 'Jett', 'Piper', 'Zane', 'Remi', 'Atlas', 'Cleo', 'Hugo', 'Eden', 'Theo', 'Jade', 'Nash', 'Faye', 'Otis', 'Vera'];
const LAST_NAMES = ['Rivers', 'Stone', 'Wilder', 'Frost', 'Knight', 'Woods', 'Black', 'Steel', 'Moon', 'Storm', 'Fox', 'Wolf', 'Hart', 'Drake', 'Cross', 'Banks', 'Reid', 'Cole', 'West', 'Gray', 'Brooks', 'Hayes', 'Price', 'Rice', 'Lane', 'Ford', 'King', 'Rose', 'Snow', 'Lake'];
const GENRES: Genre[] = ALL_GENRES;

const createGenreXP = (favored: Genre[], random: () => number = Math.random): Record<Genre, number> => {
    const xp: any = hydrateGenreXP();
    ALL_GENRES.forEach(g => {
        xp[g] = favored.includes(g) ? 80 + Math.floor(random() * 20) : Math.floor(random() * 20);
    });
    return xp;
};

const createNPCFromCeleb = (celeb: RealCeleb, id: string): NPCActor => {
    let openness = 0;
    if (celeb.tier === 'A_LIST' || celeb.tier === 'ICON') openness = 5 + Math.floor(Math.random() * 15);
    else if (celeb.tier === 'ESTABLISHED') openness = 20 + Math.floor(Math.random() * 20);
    else openness = 40 + Math.floor(Math.random() * 30);

    let fame = 0;
    if (celeb.tier === 'A_LIST' || celeb.tier === 'ICON') fame = 85 + Math.random() * 15;
    else if (celeb.tier === 'ESTABLISHED') fame = 60 + Math.random() * 25;
    else fame = 30 + Math.random() * 30;

    const faceSeed = celeb.name;
    const satireName = satirePersonName(celeb.name);
    /* 22 Nov 2026 (phone book): a person made after the book is set gets its name by id (pack actors are made when a
       career turns a pack on); the handle follows only an automatic one */
    const shownName = shownPersonName(id, satireName);
    const satireHandle = celeb.handle ? fictionalHandle(celeb.name, celeb.handle) : celeb.handle;
    return faceOnCreation({
        id,
        // Real people appear under their satire stand-in; the portrait stays seeded by the real name so faces never change.
        name: shownName,
        handle: satireHandle && shownName !== satireName ? renamedHandle([satireName, celeb.name], shownName, satireHandle) : satireHandle,
        gender: celeb.gender,
        /* 21 Nov 2026: drawn when first read, not at load (services/npcAvatar.ts drawLazyFace) */
        get avatar() { return drawLazyFace(this, celeb.gender, faceSeed); },
        set avatar(value: string) { keepFace(this, value); },
        tier: celeb.tier,
        prestigeBias: celeb.bias,
        openness,
        followers: celeb.followers,
        netWorth: celeb.netWorth,
        occupation: celeb.occupation,
        bio: celeb.bio || "Hollywood Icon.",
        stats: {
            talent: celeb.talentBase || 80,
            fame,
            genreXP: createGenreXP(celeb.genres || ['DRAMA'])
        },
        traits: celeb.traits || ['PROFESSIONAL'],
        potential: celeb.potential || 50,
        isIndependent: celeb.isIndependent ?? true,
        age: celeb.age ?? estimateTalentAge(celeb),
        forbesCategory: celeb.forbesCategory
    });
};

export const GLOBAL_ACTOR_PACKS = Array.from(
    new Set(GLOBAL_TALENT_EXPANSION.map(actor => actor.country).filter(Boolean))
).map(country => {
    const id = country!.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    const talent = GLOBAL_TALENT_EXPANSION.filter(actor => actor.country === country);
    return {
        id,
        country: country!,
        actorCount: talent.length
    };
});

export const getGlobalActorPackLabel = (pack: (typeof GLOBAL_ACTOR_PACKS)[number], language: GameLanguage = 'en'): string => (
    t(language, 'services.npc.globalActorPack.label', { country: pack.country })
);

export const getGlobalActorPackDescription = (pack: (typeof GLOBAL_ACTOR_PACKS)[number], language: GameLanguage = 'en'): string => (
    t(language, 'services.npc.globalActorPack.description', { count: pack.actorCount, country: pack.country })
);

/* 29 Nov 2026: a pack's catalogue as rows (id, issued name, source), worked out once. The load and every screen update look
   up what is missing by id and name and make only those profiles; before, they made all of every installed pack's
   profiles (ver, 17 packs: ~1,040 with their faces, ~20 ms of each screen update) only to keep the missing ones. */
type PackCatalogueRow = { id: string; name: string; celeb: RealCeleb };
const packCatalogueRows = new Map<string, PackCatalogueRow[]>();
const packRowsOf = (packId: string): PackCatalogueRow[] => {
    const known = packCatalogueRows.get(packId);
    if (known) return known;
    const pack = GLOBAL_ACTOR_PACKS.find(entry => entry.id === packId);
    const made = pack
        ? GLOBAL_TALENT_EXPANSION
            .filter(actor => actor.country === pack.country)
            .map((celeb, idx) => ({ id: `mod_actor_${pack.id}_${idx}`, name: satirePersonName(celeb.name), celeb }))
        : [];
    packCatalogueRows.set(packId, made);
    return made;
};

export const createGlobalActorPackNPCs = (packId: string): NPCActor[] => (
    packRowsOf(packId).map(row => createNPCFromCeleb(row.celeb, row.id))
);

/** Only the profiles `isMissing(id, issued name)` asks for, in catalogue order (it is asked once per row, in that order). */
export const createMissingGlobalActorPackNPCs = (packId: string, isMissing: (id: string, name: string) => boolean): NPCActor[] => (
    packRowsOf(packId).filter(row => isMissing(row.id, row.name)).map(row => createNPCFromCeleb(row.celeb, row.id))
);

/** 22 Nov 2026 (phone book): a pack's people as plain rows (id, the shown satire name, the real name, gender), with no
 *  person made, so listing them draws no face and queues none. The same ids and names createGlobalActorPackNPCs gives
 *  without a book. */
export const getGlobalActorPackPeopleRows = (packId: string): Array<{ id: string; name: string; realName: string; gender: Gender; country: string; handle?: string }> => (
    packRowsOf(packId).map(({ id, name, celeb }) => ({ id, name, realName: celeb.name, gender: celeb.gender, country: celeb.country,
        ...(celeb.handle ? { handle: fictionalHandle(celeb.name, celeb.handle) } : {}) }))
);

export const getEnabledGlobalActorPackIds = (player?: Pick<Player, 'flags'>): string[] => {
    const packIds = player?.flags?.enabledGlobalActorPacks;
    return Array.isArray(packIds) ? packIds.filter(id => typeof id === 'string') : [];
};

/** Old heirs lost the selection flags while retaining pack profiles. Recover only proven save-local packs. */
export const recoverInheritedGlobalActorPackIds = (flags: Player['flags']): string[] => {
    const selected = [...new Set(getEnabledGlobalActorPackIds({ flags }))];
    if (selected.length || !flags?.legacyParent) return selected;
    const valid = new Set(GLOBAL_ACTOR_PACKS.map(pack => pack.id));
    const recovered = new Set<string>((Array.isArray(flags.modHistory) ? flags.modHistory : [])
        .filter(row => row?.type === 'GLOBAL_ACTOR_PACK' && valid.has(row.packId)).map(row => row.packId));
    const profiles = Array.isArray(flags.extraNPCs) ? flags.extraNPCs : [];
    for (const pack of GLOBAL_ACTOR_PACKS) {
        const candidates = profiles.filter(npc => npc?.id?.startsWith(`mod_actor_${pack.id}_`));
        if (!candidates.length) continue;
        const names = new Map(packRowsOf(pack.id).map(row => [row.id, row.name]));
        // Compare real names: a save may hold the real name or its stand-in, the catalogue now issues the stand-in.
        if (candidates.some(npc => canonicalPersonName(names.get(npc.id) || '') === canonicalPersonName(String(npc.name || '')))) recovered.add(pack.id);
    }
    return [...recovered];
};

const generateRandomNPC = (seed: number | string, random: () => number = Math.random, id?: string): NPCActor => {
    const gender: Gender = random() > 0.5 ? 'MALE' : 'FEMALE';
    const first = FIRST_NAMES[Math.floor(random() * FIRST_NAMES.length)];
    const last = LAST_NAMES[Math.floor(random() * LAST_NAMES.length)];
    const name = `${first} ${last}`;
    const handle = `@${first.toLowerCase()}${last.toLowerCase()}${Math.floor(random()*99)}`;
    
    // Low stats for randoms
    const followers = 5000 + Math.floor(random() * 50000);
    const netWorth = 50000 + Math.floor(random() * 200000);
    const tier: NPCTier = random() > 0.8 ? 'RISING' : 'UNKNOWN';
    const openness = 50 + Math.floor(random() * 40); // Very open to networking

    const bios = [
        "Chasing dreams in LA.",
        "Actor. Dreamer. Coffee addict.",
        "Available for bookings.",
        "Just living life one script at a time.",
        "Art is life.",
        "Indie filmmaker.",
        "Represented by XYZ Talent.",
        "Catch me on my next project!",
        "Love the process.",
        "Storyteller."
    ];

    const randomGenres = [GENRES[Math.floor(random() * GENRES.length)], GENRES[Math.floor(random() * GENRES.length)]];
    
    // Random traits
    const traits: ActorTrait[] = [];
    const traitCount = Math.floor(random() * 2) + 1;
    for(let i=0; i<traitCount; i++) {
        const t = ACTOR_TRAITS[Math.floor(random() * ACTOR_TRAITS.length)];
        if(!traits.includes(t)) traits.push(t);
    }

    return faceOnCreation({
        id: id || `npc_rnd_${seed}_${Date.now()}`,
        name,
        handle,
        gender,
        /* 21 Nov 2026: drawn when first read, not at load (services/npcAvatar.ts drawLazyFace) */
        get avatar() { return drawLazyFace(this, gender, name); },
        set avatar(value: string) { keepFace(this, value); },
        tier,
        prestigeBias: 'MIXED',
        openness,
        followers,
        netWorth,
        occupation: 'ACTOR',
        bio: bios[Math.floor(random() * bios.length)],
        stats: {
            talent: 20 + random() * 50, // 20-70 for randoms
            fame: tier === 'RISING' ? 15 + random() * 15 : random() * 10,
            genreXP: createGenreXP(randomGenres, random)
        },
        traits,
        potential: 40 + random() * 60, // High potential for unknowns
        isIndependent: random() > 0.7
    });
};

/** #311: a built-in unknown's id, the same every session */
export const getBuiltinUnknownId = (index: number | string): string => `npc_rnd_${index}_1700000000000`;

// --- NPC DATABASE FACTORY ---
export const generateNPCs = (): NPCActor[] => {
    const npcs: NPCActor[] = [];
    
    // 1. Add Real Actors
    const actorCatalog = [...REAL_ACTORS]
        .filter((celeb, idx, arr) => arr.findIndex(existing => existing.name === celeb.name) === idx);

    actorCatalog.forEach((celeb, idx) => {
        npcs.push(createNPCFromCeleb(celeb, `celeb_act_${idx}`));
    });

    // 2. Add Real Directors
    REAL_DIRECTORS.forEach((celeb, idx) => {
        let openness = 10 + Math.floor(Math.random() * 20); // Directors usually private
        
        // Calc Fame from followers roughly
        let fame = 0;
        if (celeb.tier === 'A_LIST') fame = 85 + Math.random() * 15;
        else if (celeb.tier === 'ESTABLISHED') fame = 60 + Math.random() * 25;
        else fame = 30 + Math.random() * 30;

        npcs.push(faceOnCreation({
            id: `celeb_dir_${idx}`,
            name: celeb.name,
            handle: celeb.handle,
            gender: celeb.gender,
            /* 21 Nov 2026: drawn when first read, not at load (services/npcAvatar.ts drawLazyFace) */
            get avatar() { return drawLazyFace(this, celeb.gender, celeb.name); },
            set avatar(value: string) { keepFace(this, value); },
            tier: celeb.tier,
            prestigeBias: celeb.bias,
            openness,
            followers: celeb.followers,
            netWorth: celeb.netWorth,
            occupation: 'DIRECTOR',
            bio: celeb.bio || "Filmmaker.",
            stats: {
                talent: celeb.talentBase || 70,
                fame,
                genreXP: createGenreXP(celeb.genres || ['DRAMA'])
            }
        }));
    });

    // 3. Add Music Artists as world NPCs for Forbes, social, and industry surfaces.
    MUSIC_ARTISTS.forEach((artist) => {
        npcs.push(createNPCFromMusicArtist(artist));
    });

    // 4. Add investor principals and possible future CEOs as NPC-world people.
    createInvestorOwnerNPCs().forEach((npc) => {
        npcs.push(npc);
    });

    // 5. Add Random Directors (Cheap/Indie options)
    /* #313: the same 40 people every session. Their ids were fixed but their names were new each time the game opened. */
    for(let i=0; i<40; i++) {
        const random = createDeterministicRng(`builtin-director:${i}`);
        const gender: Gender = random() > 0.5 ? 'MALE' : 'FEMALE';
        const first = FIRST_NAMES[Math.floor(random() * FIRST_NAMES.length)];
        const last = LAST_NAMES[Math.floor(random() * LAST_NAMES.length)];
        
        const tier: NPCTier = random() > 0.8 ? 'RISING' : 'INDIE';

        npcs.push(faceOnCreation({
            id: `rnd_dir_${i}`,
            name: `${first} ${last}`,
            handle: `@${first.toLowerCase()}_films`,
            gender,
            /* 21 Nov 2026: drawn when first read, not at load (services/npcAvatar.ts drawLazyFace) */
            get avatar() { return drawLazyFace(this, gender, `${first} ${last}`); },
            set avatar(value: string) { keepFace(this, value); },
            tier,
            prestigeBias: random() > 0.5 ? 'PRESTIGE' : 'COMMERCIAL',
            openness: 40 + Math.floor(random() * 40),
            followers: 1000 + Math.floor(random() * 10000),
            netWorth: 10000 + Math.floor(random() * 50000),
            occupation: 'DIRECTOR',
            bio: "Aspiring director looking for a break.",
            stats: {
                talent: 25 + random() * 50, // 25-75 for randoms
                fame: 5 + random() * 10,
                genreXP: createGenreXP([GENRES[Math.floor(random() * GENRES.length)]], random)
            }
        }));
    }

    // 5. Add Random Actors (Filler for low budget)
    /* #311: the same 50 people in every session. Each game open used to roll new names and new ids, so a pitch or a draft saved with one of them found nobody after a reload: "Actor profile unavailable". */
    for(let i=0; i<50; i++) {
        npcs.push(generateRandomNPC(i, createDeterministicRng(`builtin-unknown:${i}`), getBuiltinUnknownId(i)));
    }

    return npcs.map(projectBuiltinPerson);
};

/** Streaming leaders are real world NPCs, so their portraits and identities are
 * shared anywhere the game needs to reference them after the founding table. */
export const STREAMING_EXECUTIVE_NPCS: NPCActor[] = STREAMING_EXECUTIVE_CANDIDATES.map(candidate => (faceOnCreation({
    id: `streaming_exec_${candidate.id}`,
    name: candidate.name,
    handle: `@${candidate.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`,
    gender: candidate.gender,
    /* 21 Nov 2026: drawn when first read, not at load (services/npcAvatar.ts drawLazyFace) */
    get avatar() { return drawLazyFace(this, candidate.gender, candidate.name); },
    set avatar(value: string) { keepFace(this, value); },
    tier: candidate.skill >= 88 ? 'A_LIST' : candidate.skill >= 82 ? 'ESTABLISHED' : 'RISING',
    prestigeBias: candidate.preferredStrategy === 'CREATIVE_FIRST' ? 'PRESTIGE' : 'COMMERCIAL',
    openness: Math.max(25, Math.min(90, candidate.loyalty)),
    followers: Math.round((candidate.skill * candidate.ambition) * 2_000),
    netWorth: candidate.weeklyCompensation * 220,
    occupation: 'EXECUTIVE',
    salary: candidate.weeklyCompensation,
    specialties: [candidate.roleLabel, candidate.specialty, candidate.style],
    bio: `${candidate.formerCompany} veteran. ${candidate.strength} ${candidate.caution}`,
    stats: {
        talent: candidate.skill,
        reputation: candidate.ethics,
    },
})));

// GLOBAL DB (Initialized once in app)
export const NPC_DATABASE = [...generateNPCs(), ...CREW_PROFESSIONALS, ...STREAMING_EXECUTIVE_NPCS, ...WRITER_NPC_LIBRARY].map(projectBuiltinPerson);
/* 22 Nov 2026 (phone book): every built-in person's name and handle as the game gave them, kept before any rename
   (services/nameBook.ts renames people on this list in place and puts these back on a reset). */
const NPC_ORIGINAL_NAMES = new Map(NPC_DATABASE.map(npc => [npc.id, { name: npc.name, handle: npc.handle }] as const));
/** The name (and handle) a built-in person had when the game code loaded, or undefined for anyone else. */
export const getBuiltinOriginalNpcName = (id: string): { name: string; handle?: string } | undefined => NPC_ORIGINAL_NAMES.get(id);

// --- TALENT AVAILABILITY LOGIC ---

// --- TALENT REFRESH LOGIC ---

export const isCastableActor = (npc?: Pick<NPCActor, 'occupation'> | null): boolean => (
    Boolean(npc) && npc?.occupation === 'ACTOR'
);

export const generateNewUnknowns = (count: number): NPCActor[] => {
    const newUnknowns: NPCActor[] = [];
    for(let i=0; i<count; i++) {
        newUnknowns.push(generateRandomNPC(`new_${i}`));
    }
    return newUnknowns;
};

export const updateNPCLives = (npcs: NPCActor[]): NPCActor[] => {
    return npcs.map(npc => {
        if(npc.occupation !== 'ACTOR') return npc;
        
        // Career progression
        const r = Math.random();
        if(r < 0.05) { // 5% chance of career growth per week
            const potential = npc.potential || 50;
            const talent = npc.stats?.talent || 50;
            const fame = npc.stats?.fame || 0;
            
            const newTalent = Math.min(100, talent + (potential / 100) * 2);
            const newFame = Math.min(100, fame + (potential / 100) * 1.5);
            
            // Tier promotion
            let newTier = npc.tier;
            if(newFame > 80) newTier = 'A_LIST';
            else if(newFame > 50) newTier = 'ESTABLISHED';
            else if(newFame > 20) newTier = 'RISING';
            
            // 21 Nov 2026: the same object a spread made, but a face not drawn yet stays undrawn (npcAvatar.ts)
            const grown = copyPersonKeepingFace(npc);
            grown.tier = newTier;
            grown.stats = {
                ...npc.stats,
                talent: newTalent,
                fame: newFame
            };
            return grown;
        }
        return npc;
    });
};

export const getAvailableTalent = (currentWeek: number, occupation: 'ACTOR' | 'DIRECTOR', extraNPCs: NPCActor[] = []): NPCActor[] => {
    // 1. Seed based on 3-week rotation
    const rotationSeed = Math.floor(currentWeek / 3);
    
    // 2. Filter DB by occupation
    const allTalent = [...new Map([...NPC_DATABASE, ...extraNPCs].map(npc => [npc.id, npc])).values()].filter(npc => (
        occupation === 'ACTOR' ? isCastableActor(npc) : npc.occupation === occupation
    ));
    
    // 3. Shuffle using a more robust seeded shuffle
    // We use a pseudo-random number generator based on the rotationSeed
    const seededRandom = (seed: number) => {
        const x = Math.sin(seed) * 10000;
        return x - Math.floor(x);
    };

    const shuffled = [...allTalent].map(value => {
        // Extract numeric part of ID for seeding
        const idNum = parseInt(value.id.replace(/\D/g, '') || '0');
        return { value, sort: seededRandom(idNum + rotationSeed * 1337) };
    })
    .sort((a, b) => a.sort - b.sort)
    .map(({ value }) => value);

    // 4. Return a smaller subset (e.g., 8-12 available for this period)
    // This makes it feel more exclusive and rotating
    const count = occupation === 'DIRECTOR' ? 8 : 15;
    return shuffled.slice(0, count);
};

// --- FEED GENERATION ---

const CAPTIONS = {
    'ANNOUNCEMENT': [
        "Excited to announce my next project!",
        "Script reading day. 🤐",
        "Something big is coming.",
        "Contract signed. Let's go.",
        "New character, new world.",
        "Back in the chair. Back in the game.",
        "This one means a lot to me.",
        "Told myself I would wait to share this, but I can't.",
        "Officially booked and still processing it.",
        "See you all sooner than you think."
    ],
    'BTS': [
        "Set life. 🎬",
        "Waiting for lighting...",
        "Night shoots are brutal but worth it.",
        "My trailer is my home now.",
        "The crew on this film is legendary.",
        "Running on cold brew and adrenaline.",
        "Wardrobe test today and the character finally clicked.",
        "Nobody warns you how much standing around acting involves.",
        "Covered in fake dust, fake blood, and real gratitude.",
        "We got the shot. Barely."
    ],
    'CELEBRATION': [
        "Thank you for the award nomination! 🙏",
        "Box office #1! You guys are amazing.",
        "It's a wrap! What a journey.",
        "Premiere night. Feeling grateful.",
        "Season 2 is a GO!",
        "Trying to act normal about this and failing.",
        "Dreams look loud when they come true.",
        "Tonight was bigger than I imagined.",
        "Still hugging everybody.",
        "One of those nights you never forget."
    ],
    'LIFESTYLE': [
        "Sunday reset.",
        "Gym time.",
        "Coffee first.",
        "Views.",
        "Family time.",
        "No glam team. No schedule. Just peace.",
        "Trying to become the kind of person who answers texts on time.",
        "Tiny luxury: disappearing for a few hours.",
        "Resetting the brain, not just the feed.",
        "A quiet day is still a flex."
    ],
    'SELFIE': [
        "Feeling cute.",
        "Selfie time.",
        "Good hair day.",
        "Just me.",
        "Mood.",
        "Golden hour.",
        "Hi.",
        "No filter, just expensive sleep.",
        "Proof I left the house.",
        "Face card still employed."
    ],
    'INDUSTRY_NEWS': [
        "Can't wait for everyone to see the next phase of the universe.",
        "Just saw the concept art for the new franchise. Mind blown.",
        "The fans are going to love what we have planned for the next saga.",
        "Crossover event of the century? Maybe. 😉",
        "Reading the script for the sequel... you guys are not ready.",
        "So proud to be part of this cinematic universe.",
        "The lore is getting deep. Who's caught up on the timeline?",
        "Suiting up again soon. 🦸‍♂️🦸‍♀️",
        "Streaming executives are panicking and honestly it's kind of fascinating.",
        "This town loves a rumor almost as much as it loves a franchise.",
        "Everyone is suddenly a box office expert on Mondays.",
        "The sequel conversations are getting very real.",
        "A casting board somewhere in town is causing chaos right now.",
        "If the trades knew half of what I know...",
        "One leaked photo and the whole internet becomes a detective."
    ]
};

export const generateWeeklyFeed = (player: Player): InstaPost[] => {
    const feed: InstaPost[] = [];
    const npcPool = [...NPC_DATABASE, ...(Array.isArray(player.flags?.extraNPCs) ? player.flags.extraNPCs : [])];
    const language = getPlayerLanguage(player);
    
    // 1. Add Player's posts from this week (Persist them in the new feed batch)
    const playerPosts = player.instagram.posts.filter(p => p.week === player.currentWeek);
    playerPosts.forEach(p => {
        feed.push({ ...p, authorId: 'PLAYER', authorName: player.name, authorHandle: player.instagram.handle, authorAvatar: player.avatar, isPlayer: true });
    });

    // 2. Generate NPC Posts
    // Goal: ~5-8 posts per week to feel alive
    
    const candidates: NPCActor[] = [];
    
    // A. Followed NPCs (High chance)
    npcPool.filter(n => player.instagram.npcStates[n.id]?.isFollowing).forEach(npc => {
        if (Math.random() < 0.6) candidates.push(npc);
    });

    // B. A-List / Established (Discovery - Medium chance)
    const celebs = npcPool.filter(n => !player.instagram.npcStates[n.id]?.isFollowing && (n.tier === 'A_LIST' || n.tier === 'ESTABLISHED'));
    // Pick 3-5 random celebs
    candidates.push(...celebs.sort(() => 0.5 - Math.random()).slice(0, 4));

    // C. Random Rising Stars (Low chance)
    const rising = npcPool.filter(n => n.tier === 'RISING');
    candidates.push(...rising.sort(() => 0.5 - Math.random()).slice(0, 1));

    // Deduplicate just in case
    const uniqueCandidates = Array.from(new Set(candidates));

    uniqueCandidates.forEach(npc => {
        const typeRoll = Math.random();
        let type: InstaPostType = 'LIFESTYLE';
        if (typeRoll > 0.90) type = 'INDUSTRY_NEWS';
        else if (typeRoll > 0.80) type = 'ANNOUNCEMENT';
        else if (typeRoll > 0.65) type = 'CELEBRATION';
        else if (typeRoll > 0.45) type = 'BTS';
        else if (typeRoll > 0.25) type = 'SELFIE';

        const caption = getInstagramPresetCaption(type, language);
        // Variance in likes based on followers
        const likes = Math.floor(npc.followers * (0.02 + Math.random() * 0.08)); 
        const comments = Math.floor(likes * 0.01);
        const shares = Math.floor(likes * 0.025);
        const saves = Math.floor(likes * 0.02);

        feed.push({
            id: `post_${npc.id}_${player.currentWeek}_${Math.random().toString(36).substr(2, 5)}`,
            authorId: npc.id,
            authorName: npc.name,
            authorHandle: npc.handle,
            authorAvatar: npc.avatar,
            type,
            caption,
            likes,
            comments,
            shares,
            saves,
            commentList: getInstagramPostComments(type, 5, language),
            engagementScore: Math.min(100, Math.round((likes + comments * 2 + shares * 3 + saves * 2) / Math.max(1, npc.followers) * 100)),
            week: player.currentWeek,
            year: player.age,
            isPlayer: false,
        });
    });

    // 3. Add Industry News (Flavor) - Higher chance
    if (Math.random() > 0.3) {
        feed.push({
            id: `news_${player.currentWeek}_${Math.random()}`,
            authorId: 'deadline',
            authorName: 'Deadline',
            authorHandle: '@deadline',
            authorAvatar: 'https://ui-avatars.com/api/?name=DL&background=000&color=fff',
            type: 'INDUSTRY_NEWS',
            caption: "BREAKING: " + (Math.random() > 0.5 ? "Major studio merger announced impacting upcoming slate." : "Box Office records shattered this weekend."),
            likes: 12000 + Math.floor(Math.random() * 5000),
            comments: 450,
            shares: 700 + Math.floor(Math.random() * 400),
            saves: 300 + Math.floor(Math.random() * 250),
            commentList: getInstagramPostComments('INDUSTRY_NEWS', 6, language),
            engagementScore: 72,
            week: player.currentWeek,
            year: player.age,
            isPlayer: false,
        });
    }

    // Shuffle and Sort
    return feed.sort((a, b) => b.likes - a.likes); 
};

// --- INTERACTION LOGIC ---

export interface InteractionResult {
    success: boolean;
    relationshipDelta: number;
    playerText: string;
    npcText: string;
    energyCost: number;
    isBefriended: boolean;
    isFollowing: boolean;
}

export const calculateInteraction = (player: Player, npc: NPCActor, type: InteractionType): InteractionResult => {
    let cost = 0;
    let delta = 0;
    let playerText = "";
    let npcText = "";
    let isBefriended = false;

    const state = player.instagram.npcStates[npc.id] || { relationshipScore: 0, isFollowing: false };
    const currentRel = getNpcRelationshipScore(player, npc.id);
    const playerFame = player.stats.fame;

    // Difficulty Modifier (A-List is hard)
    let difficulty = 0;
    if (npc.tier === 'A_LIST') difficulty = 50;
    else if (npc.tier === 'ESTABLISHED') difficulty = 30;
    else difficulty = 10;

    // Base Success Probability: (Openness + PlayerFame + CurrentRel) - Difficulty
    let chance = npc.openness + (playerFame * 0.5) + (currentRel * 0.5) - difficulty;
    
    // Ensure a minimum floor for chance so players can eventually break through
    // Even a nobody has a 10% chance to get a reply from an A-Lister
    const minChance = 10;

    // --- GREET (Start Here) ---
    if (type === 'GREET') {
        cost = 5;
        chance += 40; // Increased from 30
        playerText = "Hey! Huge fan of your work.";
        if (Math.random() * 100 < Math.max(minChance, chance)) {
            delta = 3; // Increased from 2
            npcText = "Hey thanks! 👋";
        } else {
            delta = 1; // Minimum gain for effort
            npcText = "Seen"; 
        }
    } 
    // --- COMPLIMENT (Requires Rel > 15) ---
    else if (type === 'COMPLIMENT') {
        cost = 10;
        if (currentRel < 15) {
            return { success: false, relationshipDelta: -1, playerText: "You are amazing!", npcText: "...", energyCost: cost, isBefriended: false, isFollowing: state.isFollowing || false };
        }
        chance += 30; // Increased from 20
        playerText = "Loved your recent performance. Really inspiring.";
        if (Math.random() * 100 < Math.max(minChance, chance)) {
            delta = 5; // Increased from 4
            npcText = "Appreciate that! Means a lot coming from you.";
        } else {
            delta = 1;
            npcText = "Seen";
        }
    }
    // --- COFFEE (Requires Rel > 40) ---
    else if (type === 'COFFEE') {
        cost = 15;
        if (currentRel < 40) {
            return { success: false, relationshipDelta: -5, playerText: "We should grab coffee sometime!", npcText: "I'm pretty busy right now.", energyCost: cost, isBefriended: false, isFollowing: state.isFollowing || false };
        }
        chance += 5; // Increased from -10
        playerText = "Are you in town? Let's grab a coffee.";
        if (Math.random() * 100 < Math.max(minChance, chance)) {
            delta = 10; // Increased from 8
            npcText = "Sounds fun! Let's do it.";
        } else {
            delta = 0;
            npcText = "My schedule is crazy, maybe another time.";
        }
    }
    // --- COLLAB (Requires Rel > 60) ---
    else if (type === 'COLLAB') {
        cost = 20;
        if (currentRel < 60) {
            return { success: false, relationshipDelta: -10, playerText: "I have a project idea for us.", npcText: "Let's stick to DMing for now.", energyCost: cost, isBefriended: false, isFollowing: state.isFollowing || false };
        }
        chance -= 5; // Increased from -20
        playerText = "I think we'd work great together. Thoughts on collaborating?";
        if (Math.random() * 100 < Math.max(minChance, chance)) {
            delta = 15; // Increased from 10
            npcText = "I was thinking the same thing. Have your agent call mine.";
        } else {
            delta = -2; // Reduced penalty
            npcText = "I'm booked solid for the next 2 years, sorry.";
        }
    }
    // --- BEFRIEND (Requires Rel > 80) ---
    else if (type === 'BEFRIEND') {
        cost = 0; // Free action to convert status
        if (currentRel >= 80) {
            isBefriended = true;
            delta = 5;
            playerText = "Let's make this official. Friends?";
            npcText = "Absolutely. I've got your back.";
        } else {
            return { success: false, relationshipDelta: 0, playerText: "Friends?", npcText: "Let's not rush things.", energyCost: 0, isBefriended: false, isFollowing: state.isFollowing || false };
        }
    }

    const success = npcText !== "" && npcText !== "...";
    const newCloseness = Math.min(100, Math.max(0, currentRel + delta));
    
    let isFollowing = state.isFollowing || false;
    if (!isFollowing && success && newCloseness > 40 && Math.random() > 0.5) {
        isFollowing = true;
    }

    return {
        success,
        relationshipDelta: delta,
        playerText,
        npcText,
        energyCost: cost,
        isBefriended,
        isFollowing
    };
};

/**
 * Calculates a box office multiplier based on the collective fame of the cast and director.
 * Legacy compatibility input: unique credited people only. The shared audience
 * market will replace this revenue multiplier with bounded recognition signals.
 */
export const calculateProjectFameMultiplier = (castIds: string[], directorName: string, playerFame: number, playerTalent?: number, extraFame: number = 0, fameByPersonId?: ReadonlyMap<string, number>): number => {
    const uniqueCastIds = new Set(castIds);
    const playerCredited = uniqueCastIds.has('player') || uniqueCastIds.has('PLAYER_SELF');
    const finiteScore = (value: number) => Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;
    let totalFame = (playerCredited ? finiteScore(playerFame) : 0) + (Number.isFinite(extraFame) ? Math.max(0, extraFame) : 0);
    
    // Find director fame
    const director = NPC_DATABASE.find(n => canonicalPersonName(n.name) === canonicalPersonName(directorName) && n.occupation === 'DIRECTOR');
    if (director?.stats?.fame) totalFame += director.stats.fame;
    
    // Find cast fame
    uniqueCastIds.forEach(id => {
        if (id === 'player' || id === 'PLAYER_SELF' || id === director?.id) return;
        const npc = NPC_DATABASE.find(n => n.id === id);
        totalFame += finiteScore(fameByPersonId?.get(id) ?? npc?.stats?.fame ?? 0);
    });
    
    // Base 1.0, +1.0 for every 50 points of total fame
    let multiplier = 1.0 + (totalFame / 50);
    if (playerCredited && playerTalent) {
        multiplier += (finiteScore(playerTalent) / 100) * 0.5;
    }
    return multiplier;
};
