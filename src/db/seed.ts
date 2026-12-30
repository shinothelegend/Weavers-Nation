/**
 * Resets the database and loads the demo marketplace: npm run seed
 * People, biographies and prices are sample data. Craft facts describe the real weaving traditions.
 */
import * as fs from 'fs';
import bcrypt from 'bcryptjs';
import { randomUUID as uid } from 'crypto';
import { openDb } from './index';
import { DDL } from './migrate';
import * as s from './schema';

if (fs.existsSync('.env')) process.loadEnvFile('.env');

const photo = (id: string, w = 1000) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;

const PHOTOS = {
  ikatLoom: ['1640292343595-889db1c8262e', 'Weaver bent over a black and white ikat cloth on the loom'],
  yarns: ['1669556289350-0e2480fe190e', 'Rows of dyed yarn drying in pink, green, blue and red'],
  knot: ['1773847099204-238d283b2845', 'Hands tying threads into a patterned cloth'],
  blueIkat: ['1788015737547-c54a34cbd562', 'Older weaver seated behind a blue and white ikat cloth'],
  warp: ['1773847099342-33b0381cbe0d', 'Golden warp threads stretched on a loom'],
  lamp: ['1638722661753-9b3ab8b4252b', 'Weaver at a handloom under a single warm lamp'],
  cones: ['1611574557351-00889b20a36b', 'Cones of white yarn feeding a warping frame'],
  goldWarp: ['1627705954911-940ac915d557', 'Woman weaving at a loom strung with golden silk'],
  beater: ['1524314010015-136ee8ae1ab3', 'Hands packing the weft with a curved beater'],
  hands: ['1650726583751-020bf2572dcb', 'Weathered hands holding bamboo at the loom'],
  charkha: ['1739185127141-bb4aa70ad22a', 'Two women winding yarn beside a large charkha'],
  hillLoom: ['1669765428675-efd41841bc80', 'Weaver in a blue headscarf working at a wooden loom'],
  elder: ['1595024982636-aeda377cb449', 'Elderly man in a white cap and grey waistcoat smiling'],
  sareeWoman: ['1628477116196-48afe0d209e0', 'Woman in a pink and white handloom saree'],
  scarfWoman: ['1463335361701-e90f4c5045d0', 'Smiling woman in a black and white block-printed scarf'],
  designerA: ['1770838447151-05a876cdee3d', 'Young woman in a green silk saree smiling outdoors'],
  designerB: ['1640583818579-740430212d27', 'Man in a grey kurta standing with folded arms'],
  designerC: ['1533128361669-69c065857a13', 'Woman in a pink printed kurta smiling'],
} as const;
type Pic = keyof typeof PHOTOS;

const CATEGORIES = [
  ['sarees', 'Sarees', 'Six yards from Kanchipuram, Banaras, Pochampally and beyond.', 'kanjeevaram-crimson-fold'],
  ['dupattas', 'Dupattas', 'Light drapes for a suit, a lehenga or a plain kurta.', 'banarasi-pink-hang'],
  ['shawls-stoles', 'Shawls & Stoles', 'Pashmina, Kullu and Kutch wool for cold evenings.', 'pashmina-kani-hang'],
  ['dress-material', 'Dress Material', 'Handloom fabric, cut by the metre for your tailor.', 'mangalagiri-saffron-fold'],
  ['dhoti-angavastram', 'Dhoti & Angavastram', 'Festival and wedding wear with a zari edge.', 'mangalagiri-green-dhoti-fold'],
  ['rumal-gamcha', 'Rumal & Gamcha', 'Everyday cloth with an old and clever weave.', 'telia-rumal-fold'],
] as const;

const WEAVERS: { slug: string; name: string; place: string; craft: string; tags: string[]; pic: Pic; gallery: Pic[]; short: string; bio: string; bg: string; tradition: string; featured?: boolean; status?: 'DRAFT' }[] = [
  { slug: 'rajaiah-kodam', name: 'Rajaiah Kodam', place: 'Pochampally, Telangana', craft: 'Pochampally Ikat', tags: ['Double ikat', 'Telia rumal', 'Natural dyes'], pic: 'ikatLoom', gallery: ['yarns', 'knot', 'blueIkat'], featured: true,
    short: 'Ties and dyes every thread before it reaches the loom, so the pattern appears as he weaves.',
    bio: 'Rajaiah learned to tie yarn from his father at the age of eleven. Today he works from a two-loom shed behind his house, with his wife Sujatha winding the bobbins and his son drawing new grids on graph paper.\n\nA single saree takes him about eighteen days. Ten of those are spent tying and dyeing, before any weaving begins.',
    bg: 'Third generation in a Padmashali weaving family. Member of the local weavers’ co-operative.',
    tradition: 'Pochampally ikat is resist-dyed yarn. The threads are bundled, tied with rubber strips and dyed again and again, so the design is already in the yarn when it is stretched on the loom. The soft, feathered edge of each diamond is the proof that it was done by hand.' },
  { slug: 'lakshmi-bandari', name: 'Lakshmi Bandari', place: 'Gadwal, Telangana', craft: 'Gadwal', tags: ['Interlocked border', 'Silk border', 'Cotton body'], pic: 'sareeWoman', gallery: ['warp', 'cones', 'yarns'], featured: true,
    short: 'Weaves a cotton body and a silk border as one cloth, joined thread by thread.',
    bio: 'Lakshmi runs a loom of her own and teaches six younger women in her lane. She is known for borders that stay perfectly flat after years of washing.\n\nShe weaves in the mornings, when the air is cool and the cotton does not snap.',
    bg: 'Weaving since 1998. Trains new weavers from her home.',
    tradition: 'A Gadwal saree joins two materials: a light cotton body with a heavy silk border and pallu. The join, called kuttu, is made by hand on the loom, one thread at a time.' },
  { slug: 'meenakshi-sundaram', name: 'Meenakshi Sundaram', place: 'Kanchipuram, Tamil Nadu', craft: 'Kanjeevaram', tags: ['Korvai', 'Temple border', 'Mulberry silk', 'Zari'], pic: 'goldWarp', gallery: ['warp', 'cones', 'hands'], featured: true,
    short: 'Weaves the body and border with three shuttles, then locks them together.',
    bio: 'Meenakshi grew up between two looms and a temple. The gopuram outside her window is the same stepped triangle she weaves into her borders.\n\nShe works with a partner who passes the third shuttle, and says a good pair never needs to speak.',
    bg: 'Fourth generation silk weaver. Works in a team of two.',
    tradition: 'In a true Kanjeevaram the border and body are woven separately and interlocked, a method called korvai. The join is so strong that the saree is said to tear before the border comes away.' },
  { slug: 'imran-ansari', name: 'Imran Ansari', place: 'Varanasi, Uttar Pradesh', craft: 'Banarasi', tags: ['Kadwa', 'Jangla', 'Meenakari', 'Zari'], pic: 'lamp', gallery: ['warp', 'hands', 'cones'], featured: true,
    short: 'Weaves each zari flower separately, by the kadwa method, with no loose threads behind.',
    bio: 'Imran works in a pit loom shed near the ghats, often late into the evening. He keeps his grandfather’s pattern cards tied in cloth and still uses four of them.\n\nA kadwa saree with a full jangla can take him two months.',
    bg: 'Pit loom weaver for 26 years. Keeps an archive of hand-punched pattern cards.',
    tradition: 'In kadwa weaving every motif is woven on its own, instead of running a thread across the back and cutting it. It is slow, but the reverse is as clean as the front.' },
  { slug: 'savitri-basak', name: 'Savitri Basak', place: 'Phulia, West Bengal', craft: 'Jamdani', tags: ['Fine cotton', 'Muslin', 'Bamboo needle'], pic: 'scarfWoman', gallery: ['hands', 'cones', 'knot'], featured: true,
    short: 'Adds each motif by hand between the threads, using a bamboo needle and memory.',
    bio: 'Savitri does not draw her designs. She counts threads under her breath and places each flower from memory.\n\nHer cotton is so light that a full saree folds to the size of a book.',
    bg: 'Learned from her mother, who came to Phulia from Tangail.',
    tradition: 'Jamdani motifs are laid in by hand while the cloth is being woven, so they seem to float in the sheer cotton. The craft is on UNESCO’s list of intangible cultural heritage.' },
  { slug: 'gulzar-wani', name: 'Gulzar Wani', place: 'Srinagar, Jammu & Kashmir', craft: 'Pashmina', tags: ['Kani', 'Hand-spun', 'Changthangi wool'], pic: 'elder', gallery: ['charkha', 'hillLoom', 'hands'], featured: true,
    short: 'Reads a coded script called talim to weave Kani paisleys, one row at a time.',
    bio: 'Gulzar has been weaving Kani for more than forty years. He reads the pattern aloud from a sheet of symbols while his nephew places the small wooden spools.\n\nOn a good day they finish about three centimetres.',
    bg: 'Kani weaver. The yarn is hand-spun by women in his neighbourhood.',
    tradition: 'Pashmina comes from the soft undercoat of the Changthangi goat of Ladakh. It is combed, hand-spun on a charkha and woven on a handloom, because the fibre is too fine for most machines.' },
  { slug: 'hari-meher', name: 'Hari Meher', place: 'Bargarh, Odisha', craft: 'Sambalpuri Ikat', tags: ['Bandha', 'Double ikat', 'Cotton'], pic: 'blueIkat', gallery: ['yarns', 'ikatLoom', 'knot'],
    short: 'Weaves bandha: patterns tied into the yarn, with bold black, red and white.',
    bio: 'Hari weaves on the veranda, where the light is best. His grandson often sleeps beside the loom and does not mind the noise.\n\nHe is happiest with strong colours and says a pale saree is an unfinished one.',
    bg: 'Second generation bandha weaver.',
    tradition: 'Sambalpuri bandha is tied and dyed before weaving, on the warp, the weft or both. Shells, wheels and flowers are common motifs, each with a meaning in Odia life.' },
  { slug: 'tashi-devi', name: 'Tashi Devi', place: 'Kullu, Himachal Pradesh', craft: 'Kullu Wool', tags: ['Tapestry weave', 'Sheep wool', 'Geometric'], pic: 'hillLoom', gallery: ['charkha', 'beater', 'yarns'],
    short: 'Weaves bright mountain geometry into warm local wool.',
    bio: 'Tashi weaves through the winter, when the road is closed and the orchard is asleep. Her patterns come from the doors and temple roofs of the valley.',
    bg: 'Part of a women’s weaving group in the Kullu valley.',
    tradition: 'Kullu shawls carry bands of geometric tapestry on a plain wool ground. Up to eight colours are worked in by hand along each edge.' },
  { slug: 'venkat-gurram', name: 'Venkat Gurram', place: 'Mangalagiri, Andhra Pradesh', craft: 'Mangalagiri Cotton', tags: ['Nizam border', 'Pit loom', 'Zari'], pic: 'beater', gallery: ['cones', 'yarns', 'warp'],
    short: 'Makes crisp cotton with a clean zari edge, strong enough for daily wear.',
    bio: 'Venkat’s cloth is made to be worn to work and washed at home. His pit loom sits in the coolest room of the house, with the threads close to damp earth so they stay supple.',
    bg: 'Pit loom weaver from a family of temple cloth makers.',
    tradition: 'Mangalagiri cotton is woven tight on a pit loom, with no motif on the body. Its sign is the Nizam border: small, sharp zari teeth along the edge.' },
  { slug: 'jignesh-vankar', name: 'Jignesh Vankar', place: 'Bhujodi, Gujarat', craft: 'Kutch Wool', tags: ['Extra weft', 'Desi wool'], pic: 'hands', gallery: ['charkha', 'yarns'], status: 'DRAFT',
    short: 'Weaves desi wool shawls with raised Kutch motifs.', bio: 'Profile in progress. Interview scheduled.', bg: '', tradition: 'Bhujodi weavers work small geometric motifs in raised extra weft on local wool.' },
];

const DESIGNERS: { slug: string; name: string; place: string; spec: string; tags: string[]; pic: Pic; gallery: Pic[]; short: string; bio: string; philosophy: string; featured?: boolean }[] = [
  { slug: 'ananya-reddy', name: 'Ananya Reddy', place: 'Hyderabad, Telangana', spec: 'Contemporary Ikat', tags: ['Ikat', 'Colour', 'Sarees'], pic: 'designerA', gallery: ['yarns', 'ikatLoom'], featured: true,
    short: 'Redraws old ikat grids in fresh colours, with the weaver at the table.',
    bio: 'Ananya studied textile design and then spent two years in Pochampally learning to tie yarn. She still sends every sketch to the weaver first and changes it if the loom says no.',
    philosophy: 'If a design makes the weaver’s day harder and the cloth no better, it is a bad design.' },
  { slug: 'kabir-malhotra', name: 'Kabir Malhotra', place: 'New Delhi, Delhi', spec: 'Wedding & Festive', tags: ['Zari', 'Bridal', 'Silk'], pic: 'designerB', gallery: ['warp', 'lamp'], featured: true,
    short: 'Works with Banaras and Kanchipuram weavers on wedding silks meant to be handed down.',
    bio: 'Kabir began by repairing old wedding sarees for families. He now designs new ones using what he learned from the ones that lasted.',
    philosophy: 'A wedding saree should look right on your daughter in thirty years.' },
  { slug: 'nandini-rao', name: 'Nandini Rao', place: 'Bengaluru, Karnataka', spec: 'Everyday Handloom', tags: ['Cotton', 'Workwear', 'Natural dyes'], pic: 'designerC', gallery: ['cones', 'charkha'], featured: true,
    short: 'Makes handloom easy to wear to the office, the metro and the market.',
    bio: 'Nandini wears a handloom saree to work every day and designs for people who would like to. She cares about weight, washing and whether it needs ironing.',
    philosophy: 'Handloom survives when it is worn on a Tuesday.' },
];

type V = [Record<string, string>, string | null, number, boolean?];
interface P { key: string; name: string; sku: string; cat: string; w: string; d?: string; craft: string; price: string; short: string; desc: string; prov: string; mat: string; color: string; dim: string; weave: string; care: string; featured?: boolean; off?: boolean; status?: 'DRAFT' | 'ARCHIVED'; v?: V[] }
const SAREE = '6.3 m × 1.15 m, including 0.8 m blouse piece';
const SILK = 'Dry clean. Store folded in cotton cloth and refold every few months.';
const COTTON = 'Hand wash in cold water with mild soap. Dry in shade. Iron while slightly damp.';
const WOOL = 'Dry clean only. Store with neem leaves, away from sunlight.';
const FALL: V[] = [[{ finish: 'As woven' }, null, 6], [{ finish: 'Fall & pico done' }, '+450', 4]];

const PRODUCTS: P[] = [
  { key: 'pochampally-ikat-indigo', name: 'Pochampally Ikat Silk Saree, Indigo & Saffron', sku: 'WOW-POC-001', cat: 'sarees', w: 'rajaiah-kodam', d: 'ananya-reddy', craft: 'Pochampally Ikat', price: '14800', featured: true, v: FALL,
    short: 'White silk with indigo diamonds and a saffron heart, tied and dyed by hand.', desc: 'The diamonds are drawn on graph paper, tied into the yarn and dyed twice, once in saffron and once in indigo. Look closely at the edges: the small, uneven steps are where one thread slipped past another.\n\nThe pallu is solid indigo, so it frames the face without shouting.', prov: 'Woven in Pochampally, about 50 km from Hyderabad. Tying and dyeing took ten days and weaving took eight.', mat: 'Mulberry silk', color: 'White, indigo, saffron', dim: SAREE, weave: 'Single ikat, plain weave', care: SILK },
  { key: 'pochampally-chevron', name: 'Pochampally Leheriya Ikat Dupatta', sku: 'WOW-POC-002', cat: 'dupattas', w: 'rajaiah-kodam', d: 'ananya-reddy', craft: 'Pochampally Ikat', price: '4200',
    short: 'Red and ivory waves with a deep navy edge.', desc: 'A lively dupatta that turns a plain kurta into an outfit. The waves are ikat, not print, so both sides look the same.', prov: 'Woven in Pochampally on a frame loom.', mat: 'Mulberry silk', color: 'Red, ivory, navy', dim: '2.5 m × 0.95 m', weave: 'Weft ikat', care: SILK },
  { key: 'telia-rumal', name: 'Telia Rumal, Madder & Black', sku: 'WOW-TEL-003', cat: 'rumal-gamcha', w: 'rajaiah-kodam', craft: 'Telia Rumal', price: '2650', featured: true,
    short: 'The old double ikat square of Telangana, in madder red, black and white.', desc: 'Telia means oily. The yarn is soaked in oil and plant ash for weeks before dyeing, which softens the cotton and deepens the red. Wear it at the neck, over the shoulder, or frame it.', prov: 'A tradition of Puttapaka and Chirala. This piece follows the classic chequered grid.', mat: 'Cotton, oil-treated yarn', color: 'Madder red, black, white', dim: '1.1 m × 1.1 m', weave: 'Double ikat', care: COTTON },
  { key: 'gadwal-green', name: 'Gadwal Cotton Saree with Green Silk Border', sku: 'WOW-GAD-004', cat: 'sarees', w: 'lakshmi-bandari', d: 'nandini-rao', craft: 'Gadwal', price: '8900', featured: true, v: FALL,
    short: 'Light checked cotton with a rich green silk border and gold zari.', desc: 'Cool cotton where it touches you and silk where it shows. The checks are fine and quiet, and the border has small temple steps climbing into the body.', prov: 'Woven in Gadwal, Telangana. The border is joined to the body by hand on the loom.', mat: 'Cotton body, silk border, zari', color: 'Cream, leaf green, gold', dim: SAREE, weave: 'Kuttu interlock', care: 'Dry clean the first time, then gentle hand wash.' },
  { key: 'mangalagiri-saffron', name: 'Mangalagiri Cotton Fabric, Saffron', sku: 'WOW-MAN-005', cat: 'dress-material', w: 'venkat-gurram', d: 'nandini-rao', craft: 'Mangalagiri Cotton', price: '1950', featured: true,
    v: [[{ length: '2.5 m (kurta)' }, null, 14], [{ length: '4 m (kurta set)' }, '2990', 9], [{ length: '6 m (saree length)' }, '4350', 0, false]],
    short: 'Tightly woven saffron cotton with a wine border, ready for your tailor.', desc: 'Strong, breathable cotton that gets softer with every wash. The zari edge works well along a kurta hem or sleeve.', prov: 'Woven on a pit loom in Mangalagiri, Andhra Pradesh.', mat: '80s combed cotton, zari', color: 'Saffron, wine, gold', dim: '1.15 m wide', weave: 'Plain weave, Nizam border', care: COTTON },
  { key: 'venkatagiri-white', name: 'Venkatagiri Jamdani Saree, White & Gold', sku: 'WOW-VEN-006', cat: 'sarees', w: 'venkat-gurram', craft: 'Venkatagiri', price: '11200',
    short: 'Feather-light white cotton scattered with small gold flowers.', desc: 'Venkatagiri cotton was once woven for the local royal family. It is fine enough to feel cool in May and dressy enough for a naming ceremony.', prov: 'Woven in Nellore district, Andhra Pradesh.', mat: '100s cotton, gold zari', color: 'White, gold', dim: SAREE, weave: 'Jamdani on fine cotton', care: COTTON },
  { key: 'kanjeevaram-crimson', name: 'Kanjeevaram Silk Saree, Crimson with Green Temple Border', sku: 'WOW-KAN-007', cat: 'sarees', w: 'meenakshi-sundaram', d: 'kabir-malhotra', craft: 'Kanjeevaram', price: '32500', featured: true,
    v: [[{ blouse: 'With blouse piece', finish: 'As woven' }, null, 3], [{ blouse: 'With blouse piece', finish: 'Fall & pico done' }, '32950', 2], [{ blouse: 'Without blouse piece', finish: 'As woven' }, '29900', 1], [{ blouse: 'Without blouse piece', finish: 'Fall & pico done' }, null, 0, false]],
    short: 'The classic wedding red, with a green border of temple towers and gold flowers.', desc: 'Heavy mulberry silk that falls in deep, slow folds. The green border rises into the red in stepped points, like the gopurams of Kanchipuram, and the pallu carries a row of gold mangoes.\n\nThis is the saree you wear to your own wedding and lend for your sister’s.', prov: 'Woven by two people on one loom in Kanchipuram over about 25 days.', mat: 'Three-ply mulberry silk, zari', color: 'Crimson, temple green, gold', dim: SAREE, weave: 'Korvai interlock', care: SILK },
  { key: 'kanjeevaram-navy', name: 'Kanjeevaram Kattam Saree, Navy & Rust', sku: 'WOW-KAN-008', cat: 'sarees', w: 'meenakshi-sundaram', craft: 'Kanjeevaram', price: '27800', v: FALL,
    short: 'Navy silk with fine gold checks and a rust border.', desc: 'Kattam means check. The gold grid is a single zari thread wide, so it glints when you move and settles when you sit.', prov: 'Woven in Kanchipuram, Tamil Nadu.', mat: 'Mulberry silk, zari', color: 'Navy, rust, gold', dim: SAREE, weave: 'Korvai interlock, zari checks', care: SILK },
  { key: 'kanjeevaram-emerald', name: 'Kanjeevaram Silk Saree, Emerald & Plum', sku: 'WOW-KAN-009', cat: 'sarees', w: 'meenakshi-sundaram', d: 'kabir-malhotra', craft: 'Kanjeevaram', price: '30900', off: true,
    short: 'Deep green silk, a plum border and gold buttis all over.', desc: 'A rich pairing made for evening light. This one has sold, and the next will take about four weeks on the loom.', prov: 'Woven in Kanchipuram, Tamil Nadu.', mat: 'Mulberry silk, zari', color: 'Emerald, plum, gold', dim: SAREE, weave: 'Korvai interlock', care: SILK },
  { key: 'banarasi-red', name: 'Banarasi Jangla Silk Saree, Sindoor Red', sku: 'WOW-BAN-010', cat: 'sarees', w: 'imran-ansari', d: 'kabir-malhotra', craft: 'Banarasi', price: '46500', featured: true, v: FALL,
    short: 'Red silk under a full garden of gold vines, with green meenakari.', desc: 'Jangla means jungle: the vines run without a break from one end to the other. Small touches of green silk inside the gold flowers are called meenakari, after enamel jewellery.\n\nTurn it over. The back is as neat as the front.', prov: 'Woven on a pit loom in Varanasi over about two months.', mat: 'Katan silk, zari', color: 'Sindoor red, gold, green', dim: SAREE, weave: 'Kadwa brocade', care: SILK },
  { key: 'banarasi-midnight', name: 'Banarasi Mango Butti Saree, Midnight Blue', sku: 'WOW-BAN-011', cat: 'sarees', w: 'imran-ansari', craft: 'Banarasi', price: '24900', v: FALL,
    short: 'Midnight blue silk with small gold mangoes and a full zari pallu.', desc: 'A quieter Banarasi. The body is mostly plain, so the heavy pallu does the talking.', prov: 'Woven in Varanasi, Uttar Pradesh.', mat: 'Katan silk, zari', color: 'Midnight blue, gold, vermilion', dim: SAREE, weave: 'Kadwa butti', care: SILK },
  { key: 'banarasi-pink', name: 'Banarasi Silver Zari Dupatta, Rani Pink', sku: 'WOW-BAN-012', cat: 'dupattas', w: 'imran-ansari', d: 'kabir-malhotra', craft: 'Banarasi', price: '9800', featured: true,
    short: 'Rani pink silk covered in silver vines, for sangeet and shaadi season.', desc: 'Wear it over a plain lehenga or a white kurta and stop there. It needs nothing else.', prov: 'Woven in Varanasi, Uttar Pradesh.', mat: 'Silk, silver-tone zari', color: 'Rani pink, silver, green', dim: '2.5 m × 0.95 m', weave: 'Jangla brocade', care: SILK },
  { key: 'paithani-purple', name: 'Paithani Silk Saree, Purple with Peacock Pallu', sku: 'WOW-PAI-013', cat: 'sarees', w: 'imran-ansari', craft: 'Paithani', price: '38000',
    short: 'Purple silk and a gold pallu with two rows of peacocks.', desc: 'In a Paithani the pallu is the painting. Each peacock is worked in coloured silk over a ground of solid gold zari, like a tapestry.', prov: 'A Maharashtra tradition named after the town of Paithan. This piece was woven as a guest design in Varanasi.', mat: 'Mulberry silk, zari', color: 'Purple, magenta, gold', dim: SAREE, weave: 'Tapestry pallu', care: SILK },
  { key: 'patola-patan', name: 'Patola Elephant Saree, Red & Green', sku: 'WOW-PAT-014', cat: 'sarees', w: 'hari-meher', craft: 'Patola', price: '58000',
    short: 'Yellow elephants in a red field, framed by green.', desc: 'The elephant panel is one of the oldest Patola patterns and was traded as far as Indonesia. The figures are drawn entirely in dyed thread.', prov: 'Follows the Patan grid from Gujarat, woven by an Odisha ikat master.', mat: 'Mulberry silk', color: 'Red, green, turmeric yellow', dim: SAREE, weave: 'Double ikat', care: SILK },
  { key: 'sambalpuri-black', name: 'Sambalpuri Bandha Saree, Black & Red', sku: 'WOW-SAM-015', cat: 'sarees', w: 'hari-meher', d: 'ananya-reddy', craft: 'Sambalpuri Ikat', price: '7600', featured: true, v: FALL,
    short: 'Bold black cotton with white diamonds and a red border.', desc: 'Strong, graphic and soft to wear. The cotton is thick enough for winter mornings and cool enough for the rest of the year.', prov: 'Woven in Bargarh, Odisha.', mat: 'Cotton', color: 'Black, white, red', dim: SAREE, weave: 'Bandha (ikat)', care: COTTON },
  { key: 'jamdani-white', name: 'Laal Paar Jamdani Saree, White & Red', sku: 'WOW-JAM-016', cat: 'sarees', w: 'savitri-basak', d: 'nandini-rao', craft: 'Jamdani', price: '9400', featured: true,
    short: 'White cotton with a red border, the way Bengal wears it for Durga Puja.', desc: 'Sheer white muslin with small red flowers placed by hand. The solid red border is the laal paar that every Bengali home knows.', prov: 'Woven in Phulia, Nadia district, West Bengal.', mat: 'Fine muslin cotton', color: 'White, red', dim: SAREE, weave: 'Jamdani', care: COTTON },
  { key: 'jamdani-teal', name: 'Jamdani Cotton Dupatta, Teal', sku: 'WOW-JAM-017', cat: 'dupattas', w: 'savitri-basak', craft: 'Jamdani', price: '3400',
    short: 'Sheer teal cotton with a floating white lattice.', desc: 'Light as air, with stepped motifs that show their threads. Lovely with white and lovelier with rust.', prov: 'Woven in Phulia, West Bengal.', mat: 'Muslin cotton', color: 'Teal, ivory', dim: '2.5 m × 0.9 m', weave: 'Jamdani', care: COTTON },
  { key: 'chanderi-mint', name: 'Chanderi Silk Cotton Fabric, Mint', sku: 'WOW-CHA-018', cat: 'dress-material', w: 'lakshmi-bandari', d: 'nandini-rao', craft: 'Chanderi', price: '3150',
    v: [[{ length: '2.5 m (kurta)' }, null, 8], [{ length: '5 m (suit set)' }, '5900', 5]],
    short: 'Glassy mint fabric with gold flowers, light enough for a summer suit.', desc: 'Chanderi has a soft shine that comes from raw silk in the warp. Line it lightly and it will hold its shape all day.', prov: 'A Madhya Pradesh tradition, woven here as a Gadwal study piece.', mat: 'Silk warp, cotton weft, zari', color: 'Mint, gold', dim: '1.1 m wide', weave: 'Chanderi butti', care: 'Dry clean.' },
  { key: 'maheshwari-blue', name: 'Maheshwari Striped Saree, River Blue', sku: 'WOW-MAH-019', cat: 'sarees', w: 'lakshmi-bandari', d: 'nandini-rao', craft: 'Maheshwari', price: '6800', v: FALL,
    short: 'Blue stripes with a silver edge, inspired by the Narmada ghats.', desc: 'The reversible border, called bugdi, means there is no wrong side. An easy saree for long days.', prov: 'Design from Maheshwar, Madhya Pradesh.', mat: 'Silk cotton, silver zari', color: 'Blue, navy, silver', dim: SAREE, weave: 'Reversible border', care: 'Gentle hand wash, separately.' },
  { key: 'pashmina-kani', name: 'Kani Pashmina Shawl, Ivory with Red Paisley', sku: 'WOW-PAS-020', cat: 'shawls-stoles', w: 'gulzar-wani', craft: 'Pashmina', price: '64000', featured: true,
    v: [[{ size: 'Stole, 70 × 200 cm' }, '48000', 2], [{ size: 'Shawl, 100 × 200 cm' }, null, 1]],
    short: 'Hand-spun pashmina with paisleys woven in, not embroidered.', desc: 'Every colour change is a small wooden spool set down and picked up by hand. It is warm enough for a Delhi January and folds small enough for a handbag.', prov: 'Woven in Srinagar from Ladakh pashmina. The shawl took about seven months.', mat: 'Hand-spun pashmina', color: 'Ivory, red, blue', dim: 'See size options', weave: 'Kani twill tapestry', care: WOOL },
  { key: 'pashmina-saffron', name: 'Pashmina Stole, Kesar', sku: 'WOW-PAS-021', cat: 'shawls-stoles', w: 'gulzar-wani', d: 'kabir-malhotra', craft: 'Pashmina', price: '21500',
    short: 'The colour of Pampore saffron, with wine paisleys at each end.', desc: 'Soft, light and very warm. The field is left plain so the colour can do its work.', prov: 'Woven in Srinagar, Jammu & Kashmir.', mat: 'Pashmina', color: 'Saffron, wine, cream', dim: '70 × 200 cm', weave: 'Twill with woven ends', care: WOOL },
  { key: 'kullu-grey', name: 'Kullu Wool Shawl, Mountain Grey', sku: 'WOW-KUL-022', cat: 'shawls-stoles', w: 'tashi-devi', craft: 'Kullu Wool', price: '3900', featured: true,
    v: [[{ size: 'Stole, 70 × 200 cm' }, '2600', 12], [{ size: 'Shawl, 100 × 200 cm' }, null, 7]],
    short: 'Thick grey wool with bright bands of Kullu geometry.', desc: 'Made for real winters. It is a little rough for the first week and then it is your favourite thing.', prov: 'Woven in the Kullu valley, Himachal Pradesh.', mat: 'Local sheep wool', color: 'Grey, red, green, yellow', dim: 'See size options', weave: 'Tapestry bands on twill', care: WOOL },
  { key: 'mangalagiri-green-dhoti', name: 'Mangalagiri Dhoti & Angavastram Set, Green Border', sku: 'WOW-MAN-023', cat: 'dhoti-angavastram', w: 'venkat-gurram', craft: 'Mangalagiri Cotton', price: '2850',
    v: [[{ length: '4 m (single)' }, null, 10], [{ length: '8 m (double)' }, '4400', 6]],
    short: 'Off-white cotton with a green and gold edge, for pujas and weddings.', desc: 'Crisp when new and comfortable by evening. The angavastram carries the same border, so the set matches.', prov: 'Woven on a pit loom in Mangalagiri, Andhra Pradesh.', mat: 'Cotton, zari', color: 'Off-white, green, gold', dim: 'Dhoti as selected, angavastram 2 m', weave: 'Plain weave, zari border', care: COTTON },
  { key: 'bhujodi-black', name: 'Bhujodi Wool Shawl, Black', sku: 'WOW-BHU-024', cat: 'shawls-stoles', w: 'jignesh-vankar', craft: 'Kutch Wool', price: '5200', status: 'DRAFT',
    short: 'Black desi wool with raised white and red motifs.', desc: 'Waiting for the weaver’s profile to be published.', prov: 'Woven in Bhujodi, Kutch.', mat: 'Desi wool', color: 'Black, white, red', dim: '100 × 200 cm', weave: 'Extra weft', care: WOOL },
];

async function seed() {
  const email = process.env.ADMIN_EMAIL || process.env.ADMIN_DEFAULT_EMAIL;
  const password = process.env.ADMIN_PASSWORD || process.env.ADMIN_DEFAULT_PASSWORD;
  if (!email || !password) throw new Error('Set ADMIN_DEFAULT_EMAIL and ADMIN_DEFAULT_PASSWORD in .env before seeding.');

  const { db, client } = await openDb();
  await client.exec('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  await client.exec(DDL);

  await db.insert(s.admins).values({ id: uid(), email: email.toLowerCase().trim(), password: await bcrypt.hash(password, 11) });

  const addMedia = async (url: string, alt: string, mime = 'image/webp') => {
    const id = uid();
    await db.insert(s.media).values({ id, url, alt_text: alt.slice(0, 255), mime_type: mime });
    return id;
  };
  const pics = new Map<string, string>();
  for (const [k, [id, alt]] of Object.entries(PHOTOS)) pics.set(k, await addMedia(photo(id), alt, 'image/jpeg'));

  let t = Date.now() - 90 * 864e5;
  const tick = () => new Date((t += 7e6));
  const cat = new Map<string, string>(), weaver = new Map<string, string>(), designer = new Map<string, string>();

  for (const [slug, name, description, img] of CATEGORIES) {
    const id = uid(), at = tick();
    cat.set(slug, id);
    await db.insert(s.categories).values({ id, slug, name, description, image_media_id: await addMedia(`/textiles/${img}.webp`, name), created_at: at, updated_at: at });
  }
  const addGallery = async (owner_id: string, keys: Pic[]) => {
    for (const [i, k] of keys.entries()) await db.insert(s.profileMedia).values({ id: uid(), owner_id, media_id: pics.get(k)!, sort_order: i });
  };
  for (const w of [...WEAVERS].reverse()) {
    const id = uid(), at = tick();
    weaver.set(w.slug, id);
    await db.insert(s.weavers).values({ id, slug: w.slug, name: w.name, location: w.place, primary_craft: w.craft, tags: w.tags, short_description: w.short, biography: w.bio, background: w.bg || null, craft_tradition: w.tradition, profile_media_id: pics.get(w.pic), featured: !!w.featured, status: w.status || 'PUBLISHED', created_at: at, updated_at: at });
    await addGallery(id, w.gallery);
  }
  for (const d of [...DESIGNERS].reverse()) {
    const id = uid(), at = tick();
    designer.set(d.slug, id);
    await db.insert(s.designers).values({ id, slug: d.slug, name: d.name, location: d.place, specialization: d.spec, tags: d.tags, short_description: d.short, biography: d.bio, design_philosophy: d.philosophy, profile_media_id: pics.get(d.pic), featured: !!d.featured, status: 'PUBLISHED', created_at: at, updated_at: at });
    await addGallery(id, d.gallery);
  }
  // Interleaved so "newest" shows a mix of crafts and colours.
  const order = PRODUCTS.map((_, i) => (i * 7) % PRODUCTS.length).map((i) => PRODUCTS[i]);
  const all = new Set(order).size === PRODUCTS.length ? order : PRODUCTS;
  for (const p of all) {
    const id = uid(), at = tick();
    const origin = WEAVERS.find((w) => w.slug === p.w)!.place;
    await db.insert(s.products).values({
      id, slug: p.key, sku: p.sku, name: p.name, short_description: p.short, description: p.desc, provenance: p.prov,
      attributes: { material: p.mat, color: p.color, dimensions: p.dim, weave: p.weave, origin, care: p.care },
      category_id: cat.get(p.cat), weaver_id: weaver.get(p.w), designer_id: p.d ? designer.get(p.d) : null, craft: p.craft, price: p.price, currency_code: 'INR',
      availability: !p.off, featured: !!p.featured, status: p.status || 'PUBLISHED', created_at: at, updated_at: at,
    });
    for (const [i, shot] of ['hang', 'fold', 'macro'].entries())
      await db.insert(s.productImages).values({ id: uid(), product_id: id, media_id: await addMedia(`/textiles/${p.key}-${shot}.webp`, `${p.name}, ${['hanging full length', 'folded', 'close-up of the weave'][i]}`), sort_order: i, is_primary: i === 0 });
    for (const [i, [attrs, price, stock, available]] of (p.v || []).entries())
      await db.insert(s.productVariants).values({ id: uid(), product_id: id, sku: `${p.sku}-${String.fromCharCode(65 + i)}`, attributes_json: attrs, price_override: price?.startsWith('+') ? String(Number(p.price) + Number(price)) : price, stock_qty: stock, available: available ?? true, sort_order: i });
  }
  await client.close();
  console.log(`Seeded ${WEAVERS.length} weavers, ${DESIGNERS.length} designers, ${CATEGORIES.length} categories, ${PRODUCTS.length} products. Admin: ${email}`);
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
