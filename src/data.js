import strawberryImage from './assets/garden/strawberry.webp';
import tomatoImage from './assets/garden/tomato.webp';
import sunflowerImage from './assets/garden/sunflower.webp';
import mintImage from './assets/garden/mint.webp';
import carrotImage from './assets/garden/carrot.webp';
import roseImage from './assets/garden/rose.webp';
import orangeImage from './assets/garden/orange.webp';
import grapeImage from './assets/garden/grape.webp';
import lavenderImage from './assets/garden/lavender.webp';
import basilImage from './assets/garden/basil.webp';
import pumpkinImage from './assets/garden/pumpkin.webp';
import aloeImage from './assets/garden/aloe.webp';
import appleImage from './assets/garden/apple.webp';
import cornImage from './assets/garden/corn.webp';
import bambooImage from './assets/garden/bamboo.webp';
import lotusImage from './assets/garden/lotus.webp';
import blueberryImage from './assets/garden/blueberry.webp';
import cherryBlossomImage from './assets/garden/cherry-blossom.webp';
import moonflowerImage from './assets/garden/moonflower.webp';
import crystalCactusImage from './assets/garden/crystal-cactus.webp';
import glowshroomImage from './assets/garden/glowshroom.webp';
import goldenLotusImage from './assets/garden/golden-lotus.webp';
import { ACTIVITY_VISUALS } from './activityVisuals.js';


export const STAGES = [
 {name:'Seed',emoji:'🌱',description:'A new intention has been planted.'},
 {name:'Sprout',emoji:'🌿',description:'Momentum is beginning to emerge.'},
 {name:'Growing',emoji:'🪴',description:'Your consistency is taking root.'},
 {name:'Flowering',emoji:'🌸',description:'Your routine is producing visible results.'},
 {name:'Full Bloom',emoji:'🌺',description:'This habit is flourishing beautifully.'},
];
export const INITIAL_HABITS = [
 {id:'mind',index:'01',category:'Mindfulness',title:'Morning Meditation',description:'Begin the day with ten quiet minutes and one deliberate breath.',emoji:'🪷',stage:3,streak:12,completedToday:false,lastCompletedDate:null,completionHistory:[],scheduledDays:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],reminderTime:'07:30',verificationType:'timer',targetMinutes:10,targetCount:1,archived:false,image:ACTIVITY_VISUALS.meditation,plantRewardId:'lotus'},
 {id:'body',index:'02',category:'Fitness',title:'Move for 30 Minutes',description:'Walk, run, or train with enough real movement to count.',emoji:'🏃',stage:2,streak:8,completedToday:false,lastCompletedDate:null,completionHistory:[],scheduledDays:['Mon','Tue','Wed','Thu','Fri','Sat'],reminderTime:'17:30',verificationType:'gps',targetMinutes:30,targetCount:1,archived:false,image:ACTIVITY_VISUALS.running,plantRewardId:'sunflower'},
 {id:'learn',index:'03',category:'Learning',title:'Read & Learn',description:'Study one focused topic and record what changed in your understanding.',emoji:'📚',stage:1,streak:5,completedToday:false,lastCompletedDate:null,completionHistory:[],scheduledDays:['Mon','Tue','Wed','Thu','Fri'],reminderTime:'20:00',verificationType:'reflection',targetMinutes:20,targetCount:1,archived:false,image:ACTIVITY_VISUALS.reading,plantRewardId:'basil'},
 {id:'rest',index:'04',category:'Recovery',title:'Digital Sunset',description:'Put bright screens away and prepare the body for a calmer night.',emoji:'🌙',stage:0,streak:2,completedToday:false,lastCompletedDate:null,completionHistory:[],scheduledDays:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],reminderTime:'22:00',verificationType:'manual',targetMinutes:15,targetCount:1,archived:false,image:ACTIVITY_VISUALS.sleep,plantRewardId:'lavender'},
];

export function getHabitVerificationType(habit = {}) {
  if (['timer', 'gps', 'counter', 'reflection', 'manual'].includes(habit.verificationType)) return habit.verificationType;
  const category = String(habit.category || '').toLowerCase();
  if (category.includes('body') || category.includes('fitness') || category.includes('move')) return 'gps';
  if (category.includes('mind')) return 'timer';
  if (category.includes('grow') || category.includes('learn')) return 'reflection';
  return 'manual';
}

export const STARTER_HABIT_TEMPLATES = INITIAL_HABITS.map(habit => ({
  ...habit,
  stage: 0,
  streak: 0,
  completedToday: false,
  lastCompletedDate: null,
  completionHistory: [],
}));

export function createStarterHabits(ids = []) {
  const selected = new Set(ids);
  return STARTER_HABIT_TEMPLATES
    .filter(habit => selected.has(habit.id))
    .map((habit, index) => ({ ...habit, index: String(index + 1).padStart(2, '0') }));
}

export const SEED_CATALOG = [
 {id:'strawberry',name:'Strawberry',category:'Fruit',plantEmoji:'🌱',emoji:'🍓',fruit:'🍓 Strawberry',yield:4,price:25,image:strawberryImage,imageStyle:'tile',accent:'from-rose-100 to-red-50',thumbBg:'bg-rose-50',rarity:'Common',growthDays:5,requiredLevel:1,perennial:true,description:'A quick-growing berry patch that produces several harvest cycles.'},
 {id:'tomato',name:'Tomato',category:'Vegetable',plantEmoji:'🌿',emoji:'🍅',fruit:'🍅 Tomato',yield:5,price:22,image:tomatoImage,imageStyle:'tile',accent:'from-red-100 to-rose-50',thumbBg:'bg-rose-50',rarity:'Common',growthDays:5,requiredLevel:1,perennial:false,description:'A practical garden staple with fast growth and generous produce.'},
 {id:'sunflower',name:'Sunflower',category:'Flower',plantEmoji:'🌻',emoji:'🌻',fruit:'🌻 Sunflower Seed',yield:6,price:20,image:sunflowerImage,imageStyle:'tile',accent:'from-yellow-100 to-amber-50',thumbBg:'bg-yellow-50',rarity:'Common',growthDays:4,requiredLevel:1,perennial:false,description:'A bright flower that rewards a short, satisfying growth cycle.'},
 {id:'mint',name:'Mint',category:'Herb',plantEmoji:'🌿',emoji:'🍃',fruit:'🍃 Mint Leaf',yield:5,price:18,image:mintImage,imageStyle:'tile',accent:'from-emerald-100 to-lime-50',thumbBg:'bg-emerald-50',rarity:'Common',growthDays:4,requiredLevel:1,perennial:true,description:'A fresh herb that regrows quickly after each collection.'},
 {id:'carrot',name:'Carrot',category:'Vegetable',plantEmoji:'🌱',emoji:'🥕',fruit:'🥕 Carrot',yield:4,price:18,image:carrotImage,imageStyle:'tile',accent:'from-orange-100 to-lime-50',thumbBg:'bg-orange-50',rarity:'Common',growthDays:4,requiredLevel:1,perennial:false,description:'A simple root crop for the first corner of any garden.'},
 {id:'rose',name:'Rose',category:'Flower',plantEmoji:'🌹',emoji:'🌹',fruit:'🌹 Rose Bloom',yield:4,price:24,image:roseImage,imageStyle:'tile',accent:'from-rose-100 to-pink-50',thumbBg:'bg-rose-50',rarity:'Common',growthDays:5,requiredLevel:1,perennial:true,description:'A classic flowering plant that keeps blooming after careful watering.'},

 {id:'orange',name:'Orange Tree',category:'Fruit Tree',plantEmoji:'🌳',emoji:'🍊',fruit:'🍊 Orange',yield:3,price:30,image:orangeImage,imageStyle:'tile',accent:'from-orange-100 to-amber-50',thumbBg:'bg-orange-50',rarity:'Uncommon',growthDays:7,requiredLevel:2,perennial:true,description:'A patient citrus tree with repeat harvests and a warm canopy.'},
 {id:'grape',name:'Grape Vine',category:'Fruit',plantEmoji:'🌿',emoji:'🍇',fruit:'🍇 Grapes',yield:4,price:35,image:grapeImage,imageStyle:'tile',accent:'from-violet-100 to-indigo-50',thumbBg:'bg-violet-50',rarity:'Rare',growthDays:7,requiredLevel:2,perennial:true,description:'A climbing vine with rich colour and repeatable clusters.'},
 {id:'lavender',name:'Lavender',category:'Flower',plantEmoji:'🪻',emoji:'🪻',fruit:'🪻 Lavender Bundle',yield:5,price:28,image:lavenderImage,imageStyle:'tile',accent:'from-violet-100 to-fuchsia-50',thumbBg:'bg-violet-50',rarity:'Uncommon',growthDays:5,requiredLevel:2,perennial:true,description:'A calming purple flower that turns focus sessions into fragrant bundles.'},
 {id:'basil',name:'Basil',category:'Herb',plantEmoji:'🌿',emoji:'🌿',fruit:'🌿 Basil Leaf',yield:5,price:24,image:basilImage,imageStyle:'tile',accent:'from-green-100 to-emerald-50',thumbBg:'bg-green-50',rarity:'Uncommon',growthDays:5,requiredLevel:2,perennial:true,description:'A dependable herb with quick regrowth and lush green leaves.'},
 {id:'pumpkin',name:'Pumpkin',category:'Vegetable',plantEmoji:'🌿',emoji:'🎃',fruit:'🎃 Pumpkin',yield:3,price:30,image:pumpkinImage,imageStyle:'tile',accent:'from-orange-100 to-yellow-50',thumbBg:'bg-orange-50',rarity:'Uncommon',growthDays:6,requiredLevel:2,perennial:false,description:'A spreading vine that creates large, satisfying harvest targets.'},
 {id:'aloe',name:'Aloe Vera',category:'Herb',plantEmoji:'🪴',emoji:'🌵',fruit:'🌵 Aloe Cutting',yield:4,price:28,image:aloeImage,imageStyle:'tile',accent:'from-teal-100 to-emerald-50',thumbBg:'bg-teal-50',rarity:'Uncommon',growthDays:6,requiredLevel:2,perennial:true,description:'A resilient succulent that stores progress in thick green leaves.'},

 {id:'apple',name:'Apple Tree',category:'Fruit Tree',plantEmoji:'🌳',emoji:'🍎',fruit:'🍎 Apple',yield:5,price:40,image:appleImage,imageStyle:'tile',accent:'from-rose-100 to-amber-50',thumbBg:'bg-red-50',rarity:'Rare',growthDays:8,requiredLevel:3,perennial:true,description:'A premium orchard tree with one of the strongest repeat yields.'},
 {id:'corn',name:'Sweet Corn',category:'Vegetable',plantEmoji:'🌾',emoji:'🌽',fruit:'🌽 Corn Cob',yield:5,price:34,image:cornImage,imageStyle:'tile',accent:'from-yellow-100 to-green-50',thumbBg:'bg-yellow-50',rarity:'Rare',growthDays:6,requiredLevel:3,perennial:false,description:'A tall field crop that makes the garden feel full and lively.'},
 {id:'bamboo',name:'Bamboo',category:'Tree',plantEmoji:'🎋',emoji:'🎋',fruit:'🎋 Bamboo Shoot',yield:4,price:38,image:bambooImage,imageStyle:'tile',accent:'from-lime-100 to-emerald-50',thumbBg:'bg-lime-50',rarity:'Rare',growthDays:7,requiredLevel:3,perennial:true,description:'A fast vertical tree that unlocks a calm woodland feeling.'},
 {id:'lotus',name:'Lotus',category:'Water Flower',plantEmoji:'🪷',emoji:'🪷',fruit:'🪷 Lotus Bloom',yield:3,price:42,image:lotusImage,imageStyle:'tile',accent:'from-pink-100 to-cyan-50',thumbBg:'bg-pink-50',rarity:'Rare',growthDays:7,requiredLevel:3,perennial:true,description:'A serene water flower reserved for experienced garden keepers.'},

 {id:'blueberry',name:'Blueberry Bush',category:'Fruit',plantEmoji:'🫐',emoji:'🫐',fruit:'🫐 Blueberry',yield:6,price:48,image:blueberryImage,imageStyle:'tile',accent:'from-blue-100 to-violet-50',thumbBg:'bg-blue-50',rarity:'Epic',growthDays:7,requiredLevel:4,perennial:true,description:'A dense berry bush with a high-value repeat harvest.'},
 {id:'cherry-blossom',name:'Cherry Blossom',category:'Tree',plantEmoji:'🌸',emoji:'🌸',fruit:'🌸 Sakura Petal',yield:5,price:55,image:cherryBlossomImage,imageStyle:'tile',accent:'from-pink-100 to-rose-50',thumbBg:'bg-pink-50',rarity:'Epic',growthDays:8,requiredLevel:4,perennial:true,description:'An ornamental tree that fills the garden with drifting petals.'},
 {id:'moonflower',name:'Moonflower',category:'Fantasy',plantEmoji:'🌙',emoji:'🌙',fruit:'🌙 Moon Bloom',yield:4,price:60,image:moonflowerImage,imageStyle:'tile',accent:'from-indigo-100 to-slate-50',thumbBg:'bg-indigo-50',rarity:'Epic',growthDays:8,requiredLevel:4,perennial:true,description:'A luminous night flower earned through steady long-term progress.'},

 {id:'crystal-cactus',name:'Crystal Cactus',category:'Fantasy',plantEmoji:'🌵',emoji:'💎',fruit:'💎 Crystal Shard',yield:4,price:75,image:crystalCactusImage,imageStyle:'tile',accent:'from-cyan-100 to-violet-50',thumbBg:'bg-cyan-50',rarity:'Mythic',growthDays:9,requiredLevel:5,perennial:true,description:'A rare cactus that grows shimmering crystals instead of fruit.'},
 {id:'glowshroom',name:'Glowshroom',category:'Fantasy',plantEmoji:'🍄',emoji:'✨',fruit:'✨ Glow Spore',yield:6,price:80,image:glowshroomImage,imageStyle:'tile',accent:'from-fuchsia-100 to-indigo-50',thumbBg:'bg-fuchsia-50',rarity:'Mythic',growthDays:9,requiredLevel:5,perennial:true,description:'A magical mushroom that lights up the garden after dark.'},
 {id:'golden-lotus',name:'Golden Lotus',category:'Fantasy',plantEmoji:'🪷',emoji:'🌟',fruit:'🌟 Golden Bloom',yield:3,price:95,image:goldenLotusImage,imageStyle:'tile',accent:'from-amber-100 to-yellow-50',thumbBg:'bg-amber-50',rarity:'Legendary',growthDays:10,requiredLevel:6,perennial:true,description:'The final collection flower, reserved for a mythic gardener.'},
];

export const PLANT_CATEGORIES = ['All', ...new Set(SEED_CATALOG.map(seed => seed.category))];


export const getSeedById = id => SEED_CATALOG.find(seed => seed.id === id) || null;
export const getSeedByFruit = fruit => SEED_CATALOG.find(seed => seed.fruit === fruit) || null;
